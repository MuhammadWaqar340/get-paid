# Get Paid

An Android app (Expo, React Native) for freelancers to track late client payments and chase them
with friendly, firm and final reminders.

Each freelancer has an account. Clients, payments and reminder history live in a Supabase database,
so they follow the account to a new phone. The app keeps the last copy on the phone so it opens
instantly and can be read offline. No ads, no paid APIs.

Design: Cocoa, Cream & Periwinkle (#3B2418, #F2EBDA, #BEC5FF; light mode uses #4B56A6 for text
accents), with Cormorant Garamond and Manrope. Tokens live in `src/theme.ts`.

## Run it

```bash
npm install
npm run android      # starts Metro; open in a development build on an Android phone or emulator
npm test             # unit tests for the ladder, templates, money, limits, links and notification plan
npm run typecheck
npm run lint
```

The app uses native modules that Expo Go may not include in the same version (notifications,
contacts, date picker, updates), so use a development build: `npx expo run:android` with Android
Studio installed, or an EAS development build.

The Supabase project URL and publishable key are set in `src/lib/supabase.ts`. Set
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` to point the app at another project.

## What's in the app

| Area | Where |
| --- | --- |
| Accounts: sign in, create account, confirm email, forgot and update password | `src/app/(auth)/`, `src/screens/auth/`, `src/app/auth-callback.tsx`, `src/app/update-password.tsx` |
| First run: welcome, three skippable setup steps, tone, payment details, sample payment | `src/app/welcome.tsx`, `src/app/setup.tsx` |
| Add a payment in 10 seconds (amount keypad, client autocomplete and contacts, due chips, channel, note, save and add another) | `src/screens/add-payment.tsx` |
| Status board: Due, Overdue, Paid with counts, summary per currency, today strip, swipe to mark paid or send, search and filters, empty states | `src/screens/board/` |
| Payment detail: next reminder, timeline, mark paid with date, snooze, edit, delete with undo | `src/screens/payment-detail.tsx` |
| Message ladder: friendly, firm, final in three tones; preview and quick edit; share sheet, WhatsApp click-to-chat, email and SMS links; "Did you send it?" check | `src/screens/send-reminder.tsx`, `src/domain/templates.ts`, `src/domain/ladder.ts` |
| Clients and client history (Pro): average days late, on-time rate, longest wait, reliability label | `src/screens/clients.tsx`, `src/screens/client-profile.tsx` |
| Local notifications: stage notes, daily digest, Send / Mark paid / Snooze actions, reminder hour, rescheduled on every change | `src/notifications/` |
| Settings: profile and payment details, messages and ladder timing, reminders, theme, account (sign out, delete account), privacy, help and support links to the website, "Made by WackiSpace" footer with the app version | `src/screens/settings*.tsx`, `src/components/made-by.tsx` |
| Free tier of 3 active clients; one-time Pro unlock with custom template sets and a fourth stage | `src/domain/history.ts`, `src/app/pro.tsx`, `src/screens/settings-templates.tsx` |
| Update prompt: "A new version of Get Paid is ready · Restart" | `src/components/update-prompt.tsx` |

## How it's built

- **Backend**: Supabase (free plan) with email and password accounts. Tables `profiles`,
  `clients`, `payments`, `payment_events`, `template_sets` and `templates`, each with `user_id` and
  Row Level Security, so every account sees only its own rows. The schema is in
  `supabase/migrations/`; add a new migration file for every change rather than editing an applied one.
- **Rules the server enforces**: the free plan's limit of 3 active clients (a database trigger), and
  Pro status (`profiles.pro_unlocked`), which the app can read but never change. Deleting the account
  from Settings removes the user and all their rows (`delete_my_account()`).
- **Data in the app**: `src/data/repo.ts` reads and writes through supabase-js. `src/data/store.tsx`
  holds everything in memory (a freelancer's payments are small), caches the last snapshot per
  account in AsyncStorage for instant start and offline reading, and reschedules notifications after
  every write.
- **Testing Pro**: accounts listed in `private.testers` see "Test unlock" on the Pro screen and
  "Test lock (back to free)" once Pro is on. Both call `set_test_pro()`, which refuses any account
  not on the list. The list can only be changed from the Supabase dashboard or SQL editor:
  `insert into private.testers (user_id) values ('<auth user id>');`
- **Email links**: confirmation and password-reset emails open the app at `getpaid://auth-callback`.
  That redirect URL has to be allowed in the Supabase project's Auth settings.
- **Money**: integer minor units per currency, never converted, so no exchange-rate API.
- **Dates**: local calendar days as `YYYY-MM-DD` strings (`src/domain/dates.ts`).
- **Ladder**: the next unsent stage becomes ready at due date + offset (0, 7, 14 days by default),
  pushed back by a snooze. Sending a later stage skips earlier ones.
- **Notifications**: `planNotifications` (pure, tested) works out two weeks of notes; the scheduler
  cancels all and schedules the plan. One payment ready gets a stage note with actions; several get
  one digest.
- **Sending**: no messaging API. WhatsApp uses its free `wa.me` click-to-chat link when the client's
  number has a country code; email uses `mailto:`; SMS uses `sms:`; anything else uses the Android
  share sheet.
- **Icon and splash**: "The Hourglass", sand that runs out and lands as a coin with a tick. Sources
  are SVGs in `assets/brand/`, generated with the PNGs in `assets/images/` by `npm run brand`
  (`scripts/make-brand-assets.js`, uses Playwright's Chromium). The adaptive icon keeps the mark
  inside Android's safe zone, and the monochrome layer serves themed icons.

## Website

The Get Paid website lives in `site/` and is planned for https://getpaid.wackispace.com
(Cloudflare Pages, serving `site/` from `main` with no build step). Pages: home, help, privacy
policy, terms of use, delete your data, and a 404 page. Support email: support@wackispace.com.

- The pages are generated by `scripts/site/build-site.mjs`. The privacy policy text comes from
  `src/lib/privacy-policy.ts` and the support email and page addresses from `src/lib/site.ts`,
  which the app's Settings links use too. After editing any of them, run:

  ```bash
  node --experimental-strip-types --no-warnings --import ./scripts/site/register.mjs scripts/site/build-site.mjs
  ```

  `src/lib/site.test.ts` fails if `site/` is out of date. (There is no npm script for this on
  purpose: `package.json` scripts are part of the native fingerprint, so adding one forces a new APK.)
- `site/assets/` (styles, logo, fonts, social image) is kept by hand.
- The privacy policy and terms were written from the code, not by a lawyer; have them checked
  before launch.

## Builds and updates

Most changes reach installed phones as over-the-air updates, with no reinstall.

| Workflow | Runs on | Does |
| --- | --- | --- |
| Checks (`checks.yml`) | every push to `main` and every pull request | typecheck, lint, unit tests |
| Over-the-air update (`eas-update.yml`) | every push to `main` | publishes an EAS Update on the `preview` channel |
| Android test APK (`android-apk.yml`) | every push to `main`, or by hand from the Actions tab | builds a new APK only when the native side changes |

- **Over-the-air updates** use EAS Update on Expo's free plan. Phones download an update in the
  background and show "A new version of Get Paid is ready · Restart"; otherwise it applies on the
  next cold start. Publishing needs an `EXPO_TOKEN` repository secret (an access token from
  expo.dev → Account settings → Access tokens). Without it the update workflow skips quietly.
- **A new APK** is built only when the native runtime fingerprint changes: a new native library, an
  Expo SDK upgrade, native settings in `app.json`, a new icon or splash. The workflow compares the
  fingerprint with the one stored on the `test-latest` release. Each update is tied to that
  fingerprint, so it only reaches an install that can run it.
- **Test APK download**: this link always points at the newest test build:
  https://github.com/MuhammadWaqar340/get-paid/releases/download/test-latest/get-paid-test.apk
  It's built on GitHub Actions (not EAS Build), signed with a debug key, for 64-bit ARM phones, and
  is for testing only, not for Google Play.

EAS build profiles (`eas.json`; the project is linked through `extra.eas.projectId` in `app.json`):

| Profile | Command | Output |
| --- | --- | --- |
| development | `eas build -p android --profile development` | APK with the dev client, for `npm start` |
| preview | `eas build -p android --profile preview` | installable APK on the `preview` update channel |
| production | `eas build -p android --profile production` | app bundle (.aab) for Google Play, on the `production` channel |

Version codes are kept by EAS (`appVersionSource: remote`) and go up with each production build.
EAS cloud builds come out of your Expo account's build allowance.

## Not done yet

- **Selling Pro.** `src/data/billing.ts` is a stub: purchases need a product in Play Console, a
  billing library in a development build and a server-side purchase check that sets
  `profiles.pro_unlocked`.
- **The Pro price** is still open.
