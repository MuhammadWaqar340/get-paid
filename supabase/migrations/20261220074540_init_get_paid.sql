-- Get Paid: initial schema.
-- Mirrors the app's former on-device SQLite model. Every row belongs to one user
-- (user_id → auth.users, cascade on delete) and Row Level Security limits each user
-- to their own rows. Child rows reference their parent together with user_id, so a
-- row can never point at another user's client, payment or template set.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- profiles: one per user. settings holds the app preferences (tone, ladder,
-- reminder time, theme...). pro_unlocked is set only by the server (purchase check).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  settings jsonb not null default '{}'::jsonb,
  pro_unlocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
create table public.template_sets (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index template_sets_user_id_idx on public.template_sets (user_id);

create table public.templates (
  set_id bigint not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  stage text not null check (stage in ('friendly', 'firm', 'final', 'extra')),
  body text not null check (length(body) <= 4000),
  primary key (set_id, stage),
  foreign key (set_id, user_id) references public.template_sets (id, user_id) on delete cascade
);
create index templates_user_id_idx on public.templates (user_id);

-- ---------------------------------------------------------------------------
create table public.clients (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  phone text,
  email text,
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'email', 'sms', 'other')),
  notes text,
  template_set_id bigint,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (template_set_id, user_id)
    references public.template_sets (id, user_id) on delete set null (template_set_id)
);
create index clients_user_id_idx on public.clients (user_id);
create unique index clients_user_name_idx on public.clients (user_id, lower(name));
create index clients_template_set_idx on public.clients (template_set_id);

-- ---------------------------------------------------------------------------
create table public.payments (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id bigint not null,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  due_date date not null,
  channel text not null check (channel in ('whatsapp', 'email', 'sms', 'other')),
  note text,
  paid_on date,
  snoozed_until date,
  is_sample boolean not null default false,
  -- Deletes are soft for a few seconds so they can be undone, then purged.
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (client_id, user_id) references public.clients (id, user_id) on delete cascade
);
create index payments_user_id_idx on public.payments (user_id);
create index payments_client_id_idx on public.payments (client_id);

-- ---------------------------------------------------------------------------
-- History shown on a payment's timeline and used for client stats.
create table public.payment_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  payment_id bigint not null,
  kind text not null check (kind in ('created', 'reminder_sent', 'paid', 'snoozed', 'unpaid')),
  stage text check (stage in ('friendly', 'firm', 'final', 'extra')),
  channel text check (channel in ('whatsapp', 'email', 'sms', 'other')),
  happened_on date not null,
  created_at timestamptz not null default now(),
  foreign key (payment_id, user_id) references public.payments (id, user_id) on delete cascade
);
create index payment_events_user_id_idx on public.payment_events (user_id);
create index payment_events_payment_id_idx on public.payment_events (payment_id);

-- ---------------------------------------------------------------------------
-- Row Level Security: each user reaches only their own rows.
alter table public.profiles enable row level security;
alter table public.template_sets enable row level security;
alter table public.templates enable row level security;
alter table public.clients enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;

create policy "Own profile: read" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Own profile: update" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

do $$
declare
  t text;
begin
  foreach t in array array['template_sets', 'templates', 'clients', 'payments', 'payment_events'] loop
    execute format(
      'create policy "Own rows: read" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Own rows: insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Own rows: update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Own rows: delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- API access: signed-in users only, nothing for anon. RLS still decides which rows.
revoke all on public.profiles, public.template_sets, public.templates, public.clients,
  public.payments, public.payment_events from anon, authenticated;
grant select on public.profiles to authenticated;
-- Only these profile columns are editable from the app; pro_unlocked is server-only.
grant update (display_name, settings, updated_at) on public.profiles to authenticated;
grant select, insert, update, delete on public.template_sets, public.templates,
  public.clients, public.payments, public.payment_events to authenticated;

-- ---------------------------------------------------------------------------
-- A profile row for every new account.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''));
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Free plan: at most 3 active clients (a client with an open, unpaid, real payment).
-- Pro removes the limit. The app checks too, but this is the rule that holds.
create function private.enforce_free_client_limit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_pro boolean;
  v_active int;
begin
  if new.paid_on is not null or new.deleted_at is not null or new.is_sample then
    return new;
  end if;

  select pro_unlocked into v_pro from public.profiles where id = new.user_id;
  if coalesce(v_pro, false) then
    return new;
  end if;

  -- Already active: another open payment for the same client changes nothing.
  if exists (
    select 1 from public.payments p
    where p.user_id = new.user_id and p.client_id = new.client_id and p.id is distinct from new.id
      and p.paid_on is null and p.deleted_at is null and not p.is_sample
  ) then
    return new;
  end if;

  select count(distinct p.client_id) into v_active
  from public.payments p
  where p.user_id = new.user_id and p.client_id <> new.client_id and p.id is distinct from new.id
    and p.paid_on is null and p.deleted_at is null and not p.is_sample;

  if v_active >= 3 then
    raise exception 'The free plan covers 3 active clients. Unlock Pro for unlimited clients.'
      using errcode = 'P0001', hint = 'free_client_limit';
  end if;
  return new;
end;
$$;
-- Trigger-only: never callable through the API (trigger firing doesn't need EXECUTE).
revoke execute on function private.enforce_free_client_limit() from public, anon, authenticated;

create trigger payments_free_client_limit
  before insert or update of client_id, paid_on, deleted_at, is_sample on public.payments
  for each row execute function private.enforce_free_client_limit();

-- ---------------------------------------------------------------------------
-- In-app account deletion (Google Play requirement): removes the auth user, and the
-- cascade removes every row the user owns.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = v_user;
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
