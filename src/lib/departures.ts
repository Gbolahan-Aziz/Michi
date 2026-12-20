// Next departures by service type. Uses the line's real timetable when one has
// been generated (src/data/timetables/<line>.json), otherwise a SAMPLE pattern
// so the board still works. The board only needs `Departure[]`.

import { run, type Line, type Run, type ServiceId } from "./lines";
import { atServiceMinute, calendarOf, clock, serviceDay } from "./time";
import type { LineTimetable, TrainRun } from "./timetable/types";
import { timetableFor } from "./timetable";

export interface Departure extends Run {
  departs: Date;
  arrives: Date;
  /** Destination shown on the train, when known. */
  dest?: string;
  /** Train number, when from a real timetable. */
  trainId?: string;
}

export interface Board {
  deps: Departure[];
  /** "timetable" = operator data; "sample" = made-up pattern. */
  kind: "timetable" | "sample";
  /** Last train today that gets you to `to`, if known ("HH:MM"). */
  last?: string;
}

// --- real timetable ------------------------------------------------------------

function realRun(line: Line, t: TrainRun, fi: number, ti: number): Omit<Run, "service"> & { dep: number; arr: number | null } {
  const step = fi < ti ? 1 : -1;
  const made: number[] = [];
  for (let i = fi + step; i !== ti + step; i += step) if (t.times[i] != null) made.push(i);
  const dep = t.times[fi]!;
  const arr = t.times[ti];
  return {
    dep,
    arr,
    stopsAtTo: arr != null,
    stops: made.length,
    nextStop: line.stations[made[0] ?? ti],
    minutes: arr != null ? arr - dep : 0,
  };
}

/** Trains leaving `from` toward `to` on service day `date`, from `minute` on. */
function upcoming(line: Line, tt: LineTimetable, from: string, to: string, date: string, minute: number) {
  const ids = line.stations.map((s) => s.id);
  const fi = ids.indexOf(from);
  const ti = ids.indexOf(to);
  const dir = ti < fi ? "up" : "down";
  return tt.calendars[calendarOf(date)]
    .filter((t) => t.dir === dir && t.times[fi] != null && t.times[fi]! >= minute)
    .sort((a, b) => a.times[fi]! - b.times[fi]!)
    .map((t) => ({ t, ...realRun(line, t, fi, ti) }));
}

function realBoard(line: Line, tt: LineTimetable, from: string, to: string, now: Date): Board {
  const { date, minute } = serviceDay(now);
  const all = upcoming(line, tt, from, to, date, minute);
  const firstOf = new Map<ServiceId, (typeof all)[number]>();
  for (const x of all) if (!firstOf.has(x.t.type)) firstOf.set(x.t.type, x);
  const deps: Departure[] = [...firstOf.values()].map((x) => {
    const departs = atServiceMinute(date, x.dep);
    return {
      service: line.services.find((s) => s.id === x.t.type)!,
      stopsAtTo: x.stopsAtTo,
      stops: x.stops,
      nextStop: x.nextStop,
      minutes: x.minutes,
      departs,
      arrives: x.arr != null ? atServiceMinute(date, x.arr) : departs,
      dest: x.t.dest,
      trainId: x.t.id,
    };
  });
  const lastStopping = upcoming(line, tt, from, to, date, 0)
    .filter((x) => x.stopsAtTo)
    .pop();
  return { deps: deps.sort((a, b) => +a.departs - +b.departs), kind: "timetable", last: lastStopping && clock(lastStopping.dep) };
}

// --- sample pattern ---------------------------------------------------------------

const PATTERN: Record<ServiceId, { every: number; offset: number }> = {
  express: { every: 10, offset: 3 },
  semi: { every: 15, offset: 8 },
  local: { every: 6, offset: 1 },
};

function sampleBoard(line: Line, from: string, to: string, now: Date): Board {
  const { date, minute } = serviceDay(now);
  const deps = line.services
    .map((sv) => {
      const p = PATTERN[sv.id];
      const r = run(line, sv, from, to);
      let next = Math.floor((minute - p.offset) / p.every) * p.every + p.offset;
      if (next <= minute) next += p.every;
      const departs = atServiceMinute(date, next);
      return { ...r, departs, arrives: new Date(+departs + r.minutes * 60_000) };
    })
    .sort((a, b) => +a.departs - +b.departs);
  return { deps, kind: "sample" };
}

// --- public ---------------------------------------------------------------------

/** The next train of each service type from `from`, judged against `to`. */
export function departures(line: Line, from: string, to: string, now = new Date(), tt = timetableFor(line.id)): Board {
  return tt ? realBoard(line, tt, from, to, now) : sampleBoard(line, from, to, now);
}

/** @deprecated use departures(); kept for the sample-only tests. */
export function sampleDepartures(line: Line, from: string, to: string, now = new Date()): Departure[] {
  return sampleBoard(line, from, to, now).deps;
}

/** The one to take: earliest arrival among trains that stop at `to`. */
export function best(deps: Departure[]): Departure | undefined {
  return deps.filter((d) => d.stopsAtTo).sort((a, b) => +a.arrives - +b.arrives)[0];
}

export { hhmm } from "./time";
export const minsUntil = (d: Date, now = new Date()) => Math.max(0, Math.round((+d - +now) / 60_000));
