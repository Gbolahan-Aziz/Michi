# Michi 道 — project handoff (for Claude Code)

This file is the context bridge from the chat where Michi was designed into
Claude Code, where the real build continues. Read it first, then `README.md`.

> Quick start for the next session: "Read HANDOFF.md and README.md, then
> continue with the first item under **Next up**."

---

## What Michi is (the thesis — don't lose this)

Door-to-door wayfinding for **newcomers in Japan who can't read Japanese and
get anxious in transit**. The wedge is NOT "a better map than Google."

**Michi is a guide layer ON TOP of Google Maps.** Google Maps is a *tool Michi
calls* for the thing it's great at (walking/driving navigation). Michi owns the
parts Google can't do for a non-reader:

- the **station maze** (turn-by-turn inside, with the real signs + photos)
- **which train** (right line, right direction, express-vs-local, transfers)
- **the get-off moment** (reassuring, reliable even underground)
- **which bus** (stand, right bus, pay, press stop)
- **recovery** (wrong train, missed stop, Suica fails, lost) + **SOS**
- all **visual, minimal text, character-guided** — for people who can't read EN or JP

**Hard rule — never guess.** Station directions must be real/verified data.
Where we don't have it: show the official 構内図 + "ask staff" phrase and SAY
so. A guessed turn in a maze is the one thing that breaks trust for good.

How we get accurate in-station guidance:
1. **Curated per-station data** (real signs, photos, floors, transfers), hub
   stations first. Slow, hand-verified — this is the **moat**.
2. **Camera + AI** (later release): point the phone, a vision model reads the
   actual sign and guides. The scale layer; covers un-mapped stations.
3. **Honest fallback**: official station map + ask-staff when we have neither.

## Architecture

- **App:** React + Vite + TypeScript, wrapped by **Capacitor** → Android APK
  (iOS later). Runs as a PWA for local dev.
- **Google Maps handoff model:**
  - Walk/drive legs → **deep link** to Google Maps (`https://www.google.com/maps/dir/?api=1&...`).
    **No API key needed.**
  - Michi keeps **background GPS tracking** and a **geofence** to detect arrival
    at the station/stop, then **takes over** for the guide legs. Background
    location needs native → this is why the **Capacitor/APK path matters**.
  - In-app live map (optional, later) = Google Maps JS API + GPS → **needs an
    API key** on the user's Google Cloud billing.
- **Confidence engine** (`src/lib/confidence.ts`): high → direct command, low →
  verify-with-user, lost → count stops by motion. Handles underground / weak GPS.
- **Journey model** (`src/lib/journey.ts`): typed; currently the sample
  Aobadai→City Library trip as mock data. Replace with a routing adapter.

## Art direction (locked)

- **One consistent LIGHT mode**, warm & friendly. No more random dark screens.
- **Palette:** ground `#F3F1FB`, ink `#211F45`, ink-soft `#6B6A8F`,
  brand `#5B5BE6`, **walk `#12B5A3`**, **train `#6C5CE7`**, **bus `#FF7E5F`**,
  joy `#FFC94D`, Google-handoff `#1A73E8`. Travel modes are ALWAYS color-coded.
- **Type:** Baloo 2 (display), Nunito (UI), Noto Sans JP (Japanese). Big, rounded, minimal text.
- **"Michi"** — a friendly guide character (rounded pin-blob with a face) who
  reacts to state: calm / pointing / alert / happy. Shows, doesn't tell.
  Production tool for the reactive character: **Rive** (state-machine
  animation). Prototype uses CSS/SVG; app transitions should use Framer Motion.
- **Motion:** purposeful (signals state changes), Reduce-Motion respected.

## Current state

- **Design canvas (15 screens):** https://claude.ai/artifact/35b95c74-1012-4d4a-aff0-e844eaf2798d
- **Animated art-direction + Google-handoff prototype:** https://claude.ai/artifact/EXg4x63ETyLQT2kXFbKt2q
  (home → plan with Google/Michi split → Google Maps walk handoff → in-station
  maze turn-by-turn → get-off → arrive)
- **This repo (`Documents/Michi`):** Vite+React+TS+Capacitor, PWA. Prototype
  rebuilt (2026-12-19) as typed React components in the locked art direction
  (Framer Motion transitions, CSS Michi character with poses). Raw-HTML screens
  removed. Shibuya guide wired in: `src/data/stations/shibuya.ts` drives the
  in-station screen, the ride-car diagram, and the train leg's "ride car 6–7".
  APK CI workflow parked at `ci/android.yml`. Build verified green.
- **Hosted prototype (new):** https://claude.ai/artifact/WZfARXa8wUCb5L3ErzjRf4
- **Shibuya proof:** `docs/shibuya-proof.md`. Official Tokyu floor plans
  (2026-08-21) cover the DT platform → Hachiko / 109 / Toyoko routes. JR East and
  Tokyo Metro sites refuse automated fetches: JR/Ginza/Scramble Square still
  unverified. No sign photos yet. **Next: one on-site walk with a phone.**
- **GitHub:** `Gbolahan-Aziz` connected with push access. **Not pushed yet.**

## Decisions made

- Name **Michi (道)**. Stack: React/Vite/TS + Capacitor. APK via **GitHub
  Actions** (GitHub's Ubuntu runners have the Android SDK — no local SDK needed).
- Local dev first → push to GitHub when good.
- Art direction locked (above). Google Maps handoff model (deep link + geofence
  takeover). In-station = real signs + photos + camera-AI fallback; never guess.
- **AI-enabled later release:** connect the user's own AI tool, conversation
  mode, + the camera sign-reader.

## Next up (in order)

1. **PROVE ONE STATION (desk research done; field check next): Shibuya** — the terminus of the user's Den-en-toshi line and the
   canonical maze. Research the REAL layout (Den-en-toshi/Hanzomon platform
   floor B3–B5, gates, transfer to JR Yamanote, Hachiko exit, Scramble
   Square/Hikarie exits, official 構内図 from Tokyu / Tokyo Metro / JR East).
   Turn it into honest turn-by-turn with real signs + photos + per-step
   confidence; mark anything unverified as "confirm on site / ask staff." Goal:
   prove per-station depth is achievable and worth it.
2. **Build the app shell** in the art direction: the Plan screen (Google/Michi
   split) → Google Maps deep-link handoff → geofence takeover → guide screens.
3. Wire `confidence.ts` signals to real **Capacitor Geolocation + DeviceMotion**.
4. Replace mock `journey.ts` with a **routing adapter**.
5. ~~Refactor screens into React components, Framer Motion transitions~~ (done).
   Still to do: plan the **Rive** character.
6. When pushing: move `ci/android.yml` → `.github/workflows/android.yml` (the
   desktop bridge blocked writing into `.github/`).

## Core build started (2026-12-20)

- **Real train times:** timetable layer + ODPT import script (see `docs/timetable-data.md`). Tokyu rail data is Challenge-2026-only licensed; token from https://developer.odpt.org/challengesignup. Without data the board shows sample times and says so.
- **Search:** Home search finds any Den-en-toshi station (English, Japanese, DT number) and plans the trip from Aobadai (`src/lib/planner.ts`): direct, or one change to a local when faster. Home is fixed to Aobadai until location is wired.
- **Approach:** build forward, fix when needed. Next: load real times (token), fares + live status from ODPT, current location → nearest station.

## Quality, UI and UX pass (2026-12-20)

- **Gate:** `npm run check` = types + ESLint + Prettier + unit tests (Vitest: line data, departures, router, journeys, station-data rules) + browser click-through of both trips (Playwright) with axe accessibility checks and a 45-word-per-screen limit. CI file ready at `ci/test.yml` (copy to `.github/workflows/` on push).
- **Accessibility:** all text meets WCAG AA. Bright mode colours stay for fills; text sits on `--walk-ink / --train-ink / --bus-ink`. Large-text toggle on Home (Aa). Every screen has a label; focus moves to each new screen.
- **Station field check:** same steps for every station, `docs/station-checklist.md`.
- **Icons:** one set (lucide) via `components/icons.tsx`; no emoji in the UI. Data refers to icons by name.
- **Signs:** station number badges (DT01…DT27, line colour #00AA8E, from Tokyu's official badges), departure board styled like the platform LED board, yellow exit pictograms.
- **Scale:** spacing `--s1…--s6`, type `--t-xs…--t-xxl`; inline styles moved to classes.
- **Alerts:** `lib/alerts.ts` — vibration, chime, and Michi's voice (speechSynthesis; toggle on Home). Get-off and Press STOP are "urgent". Native build: Capacitor Haptics + LocalNotifications.
- **Sensors (prototype):** simulator has **Auto** (walk and ride screens move on by themselves; button stays as backup) and **Lock** (get-off alert shown on a mock lock screen). Bus now: Your bus → Relax → Press STOP.
- **Install from a link:** works once hosted on a normal site (PWA). The claude.ai preview can't install (sandbox blocks service workers).
- **Next:** test with 2–3 people (one clumsy-with-phones), watch where they hesitate.

## UX rule (user feedback, 2026-12-19): less text

Benchmark is **Japan Travel by NAVITIME**: convenient, scannable. Every guided
screen = one action, a headline of ≤ 4 words, the sign to match, one big button.
Detail hides behind a tap ("More ⓘ", "Ask staff"). Japanese appears only where
the user must match it on a real sign. Station steps show one at a time with a
pictogram (yellow = exit, like real 出口 signs).

## Product decisions (2026-12-20)

- **Train schedule is the core convenience.** The train leg opens on a "Next
  trains" board: the next Express / Semi-express / Local from where you are,
  each with ✓ stops at your station / ✗ skips it, and the fastest one that stops
  marked. Tap the one you board. (`src/lib/departures.ts`, `components/departures.tsx`)
  Times are a SAMPLE pattern; swap in a real timetable feed (operator / ODPT).
- **Stopping patterns** live in `src/lib/lines.ts`. Station order is from
  Tokyu's official line page; per-service stops come from route-map sites
  (marked `secondary`). Stop counts and the "next stop?" check are derived, never typed.
- **No car-position advice.** Trains are packed; it's unrealistic. Removed from the
  UI (the verified `boardCars` data stays in shibuya.ts, unused, e.g. for step-free later).
- Even less text: headlines ≤ 3 words, ✓/✗ instead of sentences.

## Notes from the prototype rebuild

- The old animated artifact's Aobadai steps ("中央改札", "past the FamilyMart")
  were invented. That broke the never-guess rule, so they're gone. Unmapped
  stations now show "not mapped yet" + official map index + ask-staff.
- Sample-trip claims that weren't verified were removed too (Aobadai "platform 2",
  Mizonokuchi "same platform").
- Fixed: SOS 110/119 linked back to the same screen (now `tel:`); pinch-zoom
  was disabled (`maximum-scale=1`); dev bar hid bottom buttons.

## Dependencies / open items

- **Google Maps API key** (only for the in-app live map/Directions; the deep-link
  handoff needs none) — user to create on Google Cloud.
- **Per-station curated data** — the moat and the real cost; start with hubs.
- **Underground positioning** — the core engineering risk; the confidence engine
  is how the UX degrades gracefully.
