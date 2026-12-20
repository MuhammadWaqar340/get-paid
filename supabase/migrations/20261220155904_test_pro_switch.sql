-- Test Pro switch for chosen tester accounts.
-- Pro status (profiles.pro_unlocked) stays server-only: the app still can't update that
-- column. Accounts listed in private.testers may flip their own Pro on and off through
-- set_test_pro(), to try the Pro screens and the free client limit. Everyone else gets
-- an error. The list lives in the private schema, which the API can't reach, so it can
-- only be changed from the Supabase dashboard or SQL editor:
--   insert into private.testers (user_id) values ('<auth user id>');
--   delete from private.testers where user_id = '<auth user id>';

create table private.testers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
revoke all on private.testers from public, anon, authenticated;

-- Whether the signed-in account may use the test switch (the app shows it only then).
create function public.is_tester()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.testers where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_tester() from public, anon;
grant execute on function public.is_tester() to authenticated;

-- Turns Pro on or off for the signed-in tester's own account only.
create function public.set_test_pro(p_on boolean)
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
  if not exists (select 1 from private.testers where user_id = v_user) then
    raise exception 'Only test accounts can switch Pro on here.'
      using errcode = '42501', hint = 'not_a_tester';
  end if;
  update public.profiles set pro_unlocked = p_on, updated_at = now() where id = v_user;
end;
$$;
revoke execute on function public.set_test_pro(boolean) from public, anon;
grant execute on function public.set_test_pro(boolean) to authenticated;
