# uniShut Mobile

React Native + Expo + TypeScript landing-page prototype for Android and iOS.
The existing React website and Spring Boot backend are separate projects.

## Preview from VS Code

Open the repository, then open a terminal:

```powershell
cd Mobile
npm.cmd install
npm.cmd start
```

Keep the terminal running. Install a compatible Expo Go on your phone, connect
the phone and computer to the same Wi-Fi, and scan the development QR. This QR
only opens the development preview; uniShut boarding uses RFID.
For physical iPhone previews, use the same Expo account in Expo Go and Expo CLI
if requested. If LAN discovery fails, try `npm.cmd start -- --tunnel`.

- Press `a` with an Android emulator already running.
- Run `npm.cmd run web` to preview the same components in a browser.
- A local iOS Simulator requires macOS/Xcode. Windows users can preview on iPhone.

## Scope and interactions

- Screenshot-inspired white/orange landing page, university photo, route radar,
  speed, ETA and occupancy.
- Reserve Seat / Get Started: opens a 28-seat sample map. Select a free seat,
  confirm a demo reservation, or cancel it; the landing occupancy updates.
- Track Shuttle: opens route and arrival details.
- Arrival alert and notification bell: local preview toggle, no push delivery.
- Sign In: name/email preview form only. It never creates an account, sends
  credentials, or claims an authenticated session.

All data is explicitly a demo snapshot. No backend, GPS, FCM, RFID hardware,
Google Maps API or ML service is called. Preview state resets when the app restarts.

## Edit the design

- `src/screens/LandingScreen.tsx`: page and preview dialogs.
- `src/components/Icon.tsx`: local vector icons.
- `src/theme.ts`: orange/white palette.
- `src/data/demoShuttle.ts`: sample shuttle and seats; replace via a typed API
  adapter when backend work begins.
- `assets/campus-shuttle.png`: photo extracted from the user-supplied design
  reference. Replace with an original higher-resolution campus photo when available.

## Validation

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run export:web
npm.cmd run export:native
```

Native exports validate JavaScript bundles, not device behaviour or store builds.
The scaffold uses Expo SDK 58. Use a compatible Expo Go/development build.

### Verified in this workspace

TypeScript checking, lint, web export and Android/iOS Hermes bundle exports passed.
Browser checks at phone width covered seat selection, confirmation, cancellation,
occupancy changes, arrival alerts, tracking details and preview-form validation.
No physical Android/iPhone test or installable store build has been performed.

Dependency audit currently reports 8 upstream Expo tooling findings (5 low,
3 high, through deepmerge/Zod and their dependent packages). The suggested
automatic fix downgrades Expo to SDK 51, so it was not applied. Recheck upstream
compatible fixes before deployment; avoid exposing the development server publicly.
