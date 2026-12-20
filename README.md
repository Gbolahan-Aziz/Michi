# Michi 道 — door-to-door wayfinding for Japan

Michi guides a newcomer through the parts of a Japan trip that Google Maps
drops: reading the signs after the ticket gate, switching from an express to
a local, finding the right bus stand, and knowing exactly when to get off —
calmly enough for someone who can't read any Japanese yet.

Built for myself first, then for everyone.

## What this is right now

A clickable prototype in the locked art direction (light, warm, character-guided),
built as typed React components. Two trips:

- **Aobadai → Shibuya (Hachiko)**: uses the first **verified station guide**
  (`src/data/stations/shibuya.ts`, sourced from Tokyu's official floor plans).
  Every in-station step shows how sure it is: *Official map*, *Guide site*,
  or *Not checked yet*, which falls back to the official map plus an ask-staff card.
- **Aobadai → City Library**: sample data for the transfer + bus flow. Stations
  Michi hasn't mapped say so plainly instead of guessing.

Times and fares are sample data. See `docs/shibuya-proof.md` for what's verified.

## Run it locally (Scenario 1)

Requires Node 18+.

```bash
npm install
npm run dev
```

Open the URL Vite prints (http://localhost:5173). To test on your phone on
the same Wi-Fi, use the Network URL it also prints.

- The bar at the bottom (**Signal: Strong / Weak / Lost**) is a prototype control
  (hide it with `VITE_SIMULATOR=0`). It drives the confidence engine, and the
  get-off moment changes with it:
  - **Strong** → the confident command ("降りる! Get off now")
  - **Weak** → check-together ("Your stop may be next — does the display say 渋谷?")
  - **Lost** → counting stops by motion

## Build the app / APK (Scenario 2)

The UI is a web app wrapped by [Capacitor](https://capacitorjs.com) into a
native Android/iOS app — one codebase, a real APK, and native background
location + notifications (needed for get-off alerts with the screen off).

**Via GitHub Actions (recommended, no local Android SDK):** every push to `master` runs
`.github/workflows/android.yml`, which builds a debug APK and uploads it as a downloadable artifact
(Actions tab → latest run → `michi-debug-apk`).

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
  main.tsx                 app entry
  App.tsx                  hash router → screen, screen transitions, signal simulator
  styles.css               locked design tokens, Michi character, components
  components/
    ui.tsx                 Screen, Michi (poses), TopBar, SignPanel, Phrase, VerifyBadge
    station.tsx            PlatformDiagram, RouteSteps, RoutePicker, unmapped-station fallback
  screens/
    Home.tsx · Plan.tsx    where to? → Google/Michi split
    Legs.tsx               walk (Google Maps deep link) · station · train · bus
    Other.tsx              station browser · arrived · help / staff / SOS
  lib/
    journey.ts             typed trip model + sample trips
    confidence.ts          confidence engine + React store (high → command, low → verify, lost → count)
    router.ts              typed hash routes
    googleMaps.ts          Maps URLs deep link (no API key)
  data/stations/
    types.ts               station guide model (verification + sources on every step)
    shibuya.ts             the Shibuya proof
    index.ts               registry of mapped / unmapped stations
docs/shibuya-proof.md      what's verified, what isn't, field-check list
```

`npx vite build --mode preview-artifact` builds a static copy without the
service worker, for sharing the prototype as a hosted page.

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
- Field-check Shibuya (photos + sign wording), then the next hub stations.
