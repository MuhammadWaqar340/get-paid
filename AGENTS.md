This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Get Paid project notes

- Android only. iOS, bank linking, AI features, invoice generation and messaging APIs are out of scope.
- Backend: Supabase (free plan) is the source of truth. Email + password accounts (same flow as the owner's DoseDuck app); data reads and writes go through `src/data/repo.ts`, and the store (`src/data/store.tsx`) caches the last snapshot per account for offline reading. No local database, no backup feature.
- No paid APIs, no ads. Don't sign up for services, publish, or spend money without asking the owner.
- Keep copy and sample data global: no specific country or region.
- Design tokens live in `src/theme.ts` (Cocoa, Cream & Periwinkle; fonts Cormorant Garamond and Manrope). Use tokens, never hard-coded colours or sizes. `overdue` only on chips and figures; `accent` for accents.
- Domain logic in `src/domain/` and `src/notifications/plan.ts` is pure and unit-tested (`npm test`). Keep it free of React Native imports.
- Schema changes: add a new file in `supabase/migrations/` (never edit an applied one). Every table needs `user_id`, RLS with own-rows policies (`to authenticated`, `WITH CHECK` on update) and explicit grants. Pro status (`profiles.pro_unlocked`) is server-only.
- Releases: pushes to `main` ship as EAS Updates on the `preview` channel (needs the `EXPO_TOKEN` secret). A new APK is built only when the native fingerprint changes.
- This environment can't reach api.expo.dev: run `npx expo install` and `npx expo lint` with `EXPO_OFFLINE=1`.
