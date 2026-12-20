# Real train times

**Source:** Public Transportation Open Data Center (ODPT), Tokyu Corporation datasets.
Tokyu's own website links its timetables to NAVITIME, so ODPT is the licensed
open route. Registration for a key is at https://developer.odpt.org/.

## How it flows
1. `ODPT_KEY=… npm run fetch:timetables` (on any machine with the key; the key is never committed).
2. The script maps ODPT stations to ours by station code (DT01…DT27), turns every
   train into one row (type, direction, destination, time at each station) and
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
- Confirm Tokyu's datasets on ODPT, their license and attribution text.
- Timetable revisions: re-run the script when Tokyu changes its timetable.
- Delays / live data: ODPT train information (`odpt:TrainInformation`) — later.
