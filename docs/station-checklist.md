# Station field check

Every station guide is checked on site the same way before a step loses its
"Not checked" label. One visit per station, one sheet per route.

## Before you go
- Print the official floor plan (構内図) for each floor. Note its date.
- List the routes and their steps from `src/data/stations/<station>.ts`.

## For each step, on site
1. Stand where the previous step ends. Photograph the first sign you see.
2. Does the sign text match `sign` in the data (Japanese and English)?
3. Does the direction match `short` (≤ 4 words)? Count escalators/stairs.
4. Is the floor right (B2, 1F …)?
5. Note any lift / step-free alternative.
6. Time the step with a stopwatch at normal walking pace.

## Mark it
- All yes → `verification: "official"` stays, add `fieldVerified: "YYYY-MM-DD"` and `photo`.
- Any no → fix the step, or set `verification: "unverified"` (the app then
  shows the staff phrase and the official map — never a guess).
- Construction or a closed exit → add `note` and re-check in 3 months.

## After
- `npm test` (the data rules must pass).
- Update `openQuestions` in the station file.
