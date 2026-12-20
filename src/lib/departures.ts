// Next departures by service type. SAMPLE timetable: a repeating pattern per
// service, so the board looks and behaves like the real thing. Swap
// `sampleDepartures` for a real feed (operator / ODPT timetable) later; the
// board only needs `Departure[]`.

import { run, type Line, type Run } from "./lines";

export interface Departure extends Run {
  departs: Date;
  arrives: Date;
}

const PATTERN: Record<string, { every: number; offset: number }> = {
  express: { every: 10, offset: 3 },
  semi: { every: 15, offset: 8 },
  local: { every: 6, offset: 1 },
};

function nextAt(now: Date, every: number, offset: number): Date {
  const m = now.getHours() * 60 + now.getMinutes();
  let next = Math.floor((m - offset) / every) * every + offset;
  if (next <= m) next += every;
  const d = new Date(now);
  d.setHours(0, next, 0, 0);
  return d;
}

/** The next train of each service type from `from`, judged against `to`. */
export function sampleDepartures(line: Line, from: string, to: string, now = new Date()): Departure[] {
  return line.services
    .map((sv) => {
      const p = PATTERN[sv.id];
      const r = run(line, sv, from, to);
      const departs = nextAt(now, p.every, p.offset);
      return { ...r, departs, arrives: new Date(departs.getTime() + r.minutes * 60_000) };
    })
    .sort((a, b) => a.departs.getTime() - b.departs.getTime());
}

/** The one to take: earliest arrival among trains that stop at `to`. */
export function best(deps: Departure[]): Departure | undefined {
  return deps.filter((d) => d.stopsAtTo).sort((a, b) => a.arrives.getTime() - b.arrives.getTime())[0];
}

export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
export const minsUntil = (d: Date, now = new Date()) => Math.max(0, Math.round((d.getTime() - now.getTime()) / 60_000));
