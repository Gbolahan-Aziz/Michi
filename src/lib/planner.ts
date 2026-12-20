// Plans a trip from home to any station on a line we know, from the line's
// stopping patterns: ride direct, or take a faster train and change to a
// local when that's quicker. Home is fixed to Aobadai until location is wired.

import { lines, run, station, type Line } from "./lines";
import type { Leg, Trip } from "./journey";

export const HOME = { line: "dt", station: "aobadai", walk: 5, meters: 350 };

const WAIT = 4; // typical wait per train, minutes

function toward(line: Line, from: string, to: string) {
  const ids = line.stations.map((s) => s.id);
  const end = ids.indexOf(to) < ids.indexOf(from) ? line.stations[0] : line.stations[line.stations.length - 1];
  return { towardJa: end.ja, toward: end.en };
}

/** Fastest way between two stations on one line: direct, or one change to a local. */
export function bestRide(line: Line, from: string, to: string): { via?: string; minutes: number } {
  const direct = Math.min(
    ...line.services
      .map((sv) => run(line, sv, from, to))
      .filter((r) => r.stopsAtTo && r.stops > 0)
      .map((r) => r.minutes + WAIT),
  );
  let best: { via?: string; minutes: number } = { minutes: direct };
  const ids = line.stations.map((s) => s.id);
  const [a, b] = [ids.indexOf(from), ids.indexOf(to)];
  const step = a < b ? 1 : -1;
  const local = line.services.find((s) => s.stops.size === ids.length)!;
  for (const sv of line.services) {
    if (sv === local || !sv.stops.has(from) || sv.stops.has(to)) continue;
    // last station this faster train stops at before `to`
    let via: string | undefined;
    for (let i = a + step; i !== b; i += step) if (sv.stops.has(ids[i])) via = ids[i];
    if (!via) continue;
    const m = run(line, sv, from, via).minutes + WAIT + run(line, local, via, to).minutes + WAIT;
    if (m < best.minutes) best = { via, minutes: m };
  }
  return best;
}

export function tripToStation(stationId: string): Trip | undefined {
  const line = lines[HOME.line];
  if (stationId === HOME.station || !line.stations.some((s) => s.id === stationId)) return undefined;
  const from = station(line, HOME.station);
  const dest = station(line, stationId);
  const ride = bestRide(line, from.id, dest.id);
  const dir = toward(line, from.id, dest.id);
  const trains: Leg[] = ride.via
    ? [
        { kind: "train", line: line.id, from: from.id, to: ride.via, ...dir, changeFor: dest.id },
        { kind: "train", line: line.id, from: ride.via, to: dest.id, ...dir },
      ]
    : [{ kind: "train", line: line.id, from: from.id, to: dest.id, ...dir }];
  return {
    id: `st-${dest.id}`,
    title: dest.en,
    titleJa: dest.ja,
    icon: "station",
    from: from.en,
    tag: "Station",
    legs: [
      {
        kind: "walk",
        to: { name: `${from.en} Station`, nameJa: `${from.ja}駅`, query: `${from.ja}駅` },
        minutes: HOME.walk,
        meters: HOME.meters,
      },
      { kind: "station", stationId: from.id, purpose: "board" },
      ...trains,
      { kind: "station", stationId: dest.id, purpose: "exit" },
    ],
  };
}

/** Stations matching a search, by English, Japanese or station number. */
export function searchStations(q: string) {
  const line = lines[HOME.line];
  const s = q.trim().toLowerCase().replace(/[\s-]/g, "");
  if (!s) return [];
  return line.stations
    .filter((st) => st.id !== HOME.station)
    .filter((st) => st.en.toLowerCase().replace(/[\s-]/g, "").includes(s) || st.ja.includes(q.trim()) || st.code.toLowerCase() === s)
    .slice(0, 6);
}
