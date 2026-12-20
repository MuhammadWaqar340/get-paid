# Get Paid

An Android-first Expo (React Native) app for freelancers to track and chase late client payments.
Everything lives on the phone: no account, no server, no ads.

Built from the Get Paid feature list and prototype. The palette (Cocoa, Cream & Periwinkle: #3B2418, #F2EBDA, #BEC5FF) replaces the original Noir & Champagne colours; the type stays Cormorant Garamond and Manrope. Tokens live in `src/theme.ts`.

## Run it

```bash
npm install
npm run android      # starts Metro; open in a development build on an Android phone or emulator
npm test             # unit tests for the ladder, templates, money, limits and notification plan
npm run typecheck
npm run lint
```

The app uses native modules that Expo Go may not include in the same version (SQLite, notifications,
contacts, date picker), so use a development build: `npx expo run:android` with Android Studio
installed, or an EAS development build.

EAS build profiles (`eas.json`; the project is linked through `extra.eas.projectId` in `app.json`):

| Profile | Command | Output |
| --- | --- | --- |
| development | `eas build -p android --profile development` | APK with the dev client, for `npm start` |
| preview | `eas build -p android --profile preview` | installable APK to share for testing |
| production | `eas build -p android --profile production` | app bundle (.aab) for Google Play |

**Free test APK without EAS:** every push to `main` (or *Run workflow* on the "Android test APK"
workflow) builds an APK on GitHub Actions. Open the repository's Actions tab, pick the latest
"Android test APK" run, and download `get-paid-test-apk-<n>` under Artifacts (a zip holding the APK).
Each build is also attached to the **test-latest** pre-release, so this link always downloads the
newest APK directly: https://github.com/MuhammadWaqar340/get-paid/releases/download/test-latest/get-paid-test.apk
It's signed with a debug key, so it's for testing only, and built for 64-bit ARM phones.

Version codes are kept by EAS (`appVersionSource: remote`) and go up with each production build.
EAS cloud builds come out of your Expo account's build allowance.

## What's in the MVP

| Area | Where |
| --- | --- |
| First run: welcome, three skippable setup steps, tone, payment details, sample payment | `src/app/welcome.tsx`, `src/app/setup.tsx` |
| Add a payment in 10 seconds (amount keypad, client autocomplete and contacts, due chips, channel, note, save and add another) | `src/screens/add-payment.tsx` |
| Status board: Due, Overdue, Paid with counts, summary per currency, today strip, swipe to mark paid or send, search and filters, empty states | `src/screens/board/` |
| Payment detail: next reminder, timeline, mark paid with date, snooze, edit, delete with undo | `src/screens/payment-detail.tsx` |
| Message ladder: friendly, firm, final in three tones; preview and quick edit; share sheet, WhatsApp click-to-chat, email and SMS links; "Did you send it?" check | `src/screens/send-reminder.tsx`, `src/domain/templates.ts`, `src/domain/ladder.ts` |
| Clients and client history (Pro): average days late, on-time rate, longest wait, reliability label | `src/screens/clients.tsx`, `src/screens/client-profile.tsx` |
| Local notifications: stage notes, daily digest, Send / Mark paid / Snooze actions, reminder hour, rescheduled on every change | `src/notifications/` |
| Settings: profile, messages and ladder timing, reminders, theme, backup and restore, privacy | `src/screens/settings*.tsx` |
| Free tier of 3 active clients; one-time Pro unlock with custom template sets and a fourth stage | `src/domain/history.ts`, `src/app/pro.tsx`, `src/screens/settings-templates.tsx` |

## How it's built

- **Data**: one SQLite database (`expo-sqlite`), migrations in `src/data/db.ts`, queries in
  `src/data/repo.ts`. `src/data/store.tsx` loads everything into memory (a freelancer's payments are
  small), and every write reloads and reschedules notifications.
- **Money**: integer minor units per currency, never converted, so no exchange-rate API.
- **Dates**: local calendar days as `YYYY-MM-DD` strings (`src/domain/dates.ts`).
- **Ladder**: the next unsent stage becomes ready at due date + offset (0, 7, 14 by default), pushed
  back by a snooze. Sending a later stage skips earlier ones.
- **Notifications**: `planNotifications` (pure, tested) works out two weeks of notes; the scheduler
  cancels all and schedules the plan. One payment ready gets a stage note with actions; several get one
  digest.
- **Sending**: no messaging API. WhatsApp uses its free `wa.me` click-to-chat link when the client's
  number has a country code; email uses `mailto:`; SMS uses `sms:`; anything else uses the Android
  share sheet.
- **Design**: tokens in `src/theme.ts` mirror the design system's `tokens.json`. Fonts are Cormorant
  Garamond and Manrope (SIL OFL), icons are Phosphor Light (MIT).

- **Icon and splash**: a fine champagne ring around a Cormorant Garamond "G" with one gold
  diamond, on onyx. Sources are SVGs in `assets/brand/`, generated with the PNGs in `assets/images/`
  by `npm run brand` (`scripts/make-brand-assets.js`, uses Playwright's Chromium). The adaptive icon
  keeps the mark inside Android's safe zone, and the monochrome layer serves themed icons.

## Not done yet

- **Selling Pro.** `src/data/billing.ts` is a stub: purchases need a Google Play developer account, a
  product in Play Console and a billing library in a development build. Development builds show a
  "Test unlock" button so the Pro screens can be tried.
- **Not run on a device yet.** The code typechecks, lints, passes its unit tests and bundles for
  Android, but nobody has tapped through it on a phone.
- The Pro price is still open (the feature list suggests setting it after interviews).

## Updates without reinstalling

The test APK listens for over-the-air updates (EAS Update, Expo's free plan) on the `preview` channel.

- Every push to `main` is published as an update by `.github/workflows/eas-update.yml`. Phones download it in the background and show "A new version of Get Paid is ready · Restart"; otherwise it applies on the next cold start.
- A new APK is built only when the native runtime fingerprint changes (new native library, Expo SDK upgrade, native settings in `app.json`, icon or splash). `.github/workflows/android-apk.yml` compares the fingerprint with the one stored on the `test-latest` release. Run it by hand from the Actions tab to force a build.
- Publishing needs an `EXPO_TOKEN` repository secret (an access token from expo.dev → Account settings → Access tokens). Without it the update workflow skips.
