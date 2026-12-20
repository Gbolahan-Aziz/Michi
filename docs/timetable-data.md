# Real train times

**Source:** Public Transportation Open Data Center (ODPT), Tokyu datasets
(checked 2026-12-20 on ckan.odpt.org). Tokyu's own website links its timetables
to NAVITIME.

| Tokyu dataset on ODPT | Use for Michi |
|---|---|
| 駅時刻表 Station timetable | train times (this script) |
| 運行情報 Train status | delays / suspensions, live |
| 運賃 Fare | fares on the plan screen |
| 駅情報 Station, 路線系統 Route | station codes, line data |
| 東急バス timetables, stops | bus legs (if the route is Tokyu Bus) |

**License — the blocker:** every Tokyu rail dataset is marked
"Challenge 2026 only" under the *Public Transport Open Data Challenge Limited
License*, served from `api-challenge.odpt.org` with a Challenge token. OK for
testing and for entering the ODPT Challenge; not enough for a public app.
For release we need one of: Tokyu publishing under the normal ODPT license,
a direct agreement with Tokyu, or a licensed provider (NAVITIME, Jorudan,
ekitan APIs — paid). Tokyu publishes **station** timetables, not per-train
ones; the script joins them by train number.

## How it flows
1. `ODPT_KEY=<Challenge token> npm run fetch:timetables` (on any machine with the token; never committed).
2. The script maps ODPT stations to ours by station code (DT01…DT27), joins the
   station timetables into one row per train (type, direction, destination, time at each station) and
   writes `src/data/timetables/dt.json`.
3. It also compares every train's stops with `src/lib/lines.ts` and lists any
   difference: this is how our stopping patterns (now from guide sites) get confirmed.
4. The app picks the file up automatically. Without it, the board shows sample
   times and says so.

## Rules in the code
- Japan time always (`src/lib/time.ts`), whatever the phone's zone.
- Service day starts 03:00; a 00:20 train is minute 1460 of the previous day.
- Two calendars: weekday, and Saturday/Sunday/public holiday (土休日). Holidays
  from `src/data/holidays.json` (`npm run gen:holidays`, yearly).
- "Fastest" = earliest arrival at your station among the next train of each type.

## Still open
- Release license (see above). Read the full Challenge license text when registering.
- Field names follow the ODPT v4 spec; first real run will confirm them (the script fails loudly if not).
- Timetable revisions: re-run the script when Tokyu changes its timetable.
- Delays / live data: ODPT train information (`odpt:TrainInformation`) — later.
