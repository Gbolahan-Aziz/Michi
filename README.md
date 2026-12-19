# Michi 道 — door-to-door wayfinding for Japan

Michi guides a newcomer through the parts of a Japan trip that Google Maps
drops: reading the signs after the ticket gate, switching from an express to
a local, finding the right bus stand, and knowing exactly when to get off —
calmly enough for someone who can't read any Japanese yet.

Built for myself first, then for everyone.

## What this is right now

A runnable prototype of the full journey as 15 screens, plus the safety
model (recovery, honest uncertainty). The sample trip is **Aobadai → City
Library** and all times / fares / platforms are mock data — the data *shape*
is real so a routing engine can fill it in later.

## Run it locally (Scenario 1)

Requires Node 18+.

```bash
npm install
npm run dev
```

Open the URL Vite prints (http://localhost:5173). To test on your phone on
the same Wi-Fi, use the Network URL it also prints.

- The bar at the bottom (**Signal: Strong / Weak / Lost**) is a dev control.
  It drives the confidence engine: tap through to the bus, press **"I'm on
  the bus,"** and the get-off step changes with the signal —
  - **Strong** → the confident command ("Press the stop button")
  - **Weak** → check-together ("Your stop may be next — does the sign say 高津?")
  - **Lost** → counting stops by motion

## Build the app / APK (Scenario 2)

The UI is a web app wrapped by [Capacitor](https://capacitorjs.com) into a
native Android/iOS app — one codebase, a real APK, and native background
location + notifications (needed for get-off alerts with the screen off).

**Via GitHub Actions (recommended, no local Android SDK):** push to `main`
and `.github/workflows/android.yml` builds a debug APK and uploads it as a
downloadable artifact.

**Locally (if you have Android Studio + SDK):**

```bash
npm run build
npx cap add android      # first time only
npx cap sync android
npx cap open android      # build/run from Android Studio
```

## Architecture

```
src/
  main.tsx            app entry
  App.tsx             hash router + confidence-driven get-off + dev bar
  styles.css          Michi design tokens (indigo wayfinding system)
  lib/
    journey.ts        typed trip model + sample journey (mock data)
    confidence.ts     the confidence engine (high → command, low → verify, lost → count)
    screens.ts        route → screen registry
  screens/*.html      the 15 designed screens (verified visuals)
capacitor.config.ts   native wrapper config
.github/workflows/    APK build pipeline
```

The screens are currently imported as raw HTML to preserve the exact
approved visuals. Refactor them into typed React components incrementally —
the routing contract in `screens.ts` won't change.

## The hard problems (open, by design — see also the product review)

These are tracked honestly because they decide whether Michi can be trusted:

1. **Underground positioning.** No GPS in tunnels. The get-off alert relies
   on motion-based stop-counting + timetable + any live feed. This is the
   core engineering risk. The confidence engine is how the app stays safe
   when positioning is weak — it verifies with the user instead of guessing.
2. **Confirmation ≠ verification.** "I'm on the train" doesn't prove you're
   on the *right* one; the boarding check asks a cheap disambiguator.
3. **Data & licensing.** Google Directions terms, NAVITIME, ODPT coverage,
   and station-interior/exit data all need resolving before the routing
   engine is real.
4. **Offline + battery.** The service worker caches the shell; a long guided
   trip must stay light on power.
5. **Reroute must respect service type.** Going "one stop back" means the
   *local*, not any train — an express would skip the stop again.

## Next

- Wire `confidence.ts` signals to real Capacitor Geolocation + DeviceMotion.
- Replace mock `journey.ts` with a routing adapter.
- Refactor screens into components; extract shared pieces (sign panel,
  status row, confidence meter).
