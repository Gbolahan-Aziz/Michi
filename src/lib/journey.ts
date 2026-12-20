import type { IconName } from "../components/icons";
// The journey model. A trip is a list of legs, and each leg says WHO guides it:
//
//   walk    -> Google Maps (deep link; Michi keeps tracking and takes over on arrival)
//   station -> Michi, from curated station data (or an honest "not mapped yet")
//   train   -> Michi (right train, right service, the get-off moment)
//   bus     -> Michi (right stand, right bus, pay, press stop)
//
// Times, fares and platforms here are SAMPLE data. The shape is what a routing
// adapter (Google Routes / NAVITIME / ODPT) will fill in later.

import { lines, run } from "./lines";
import { tripToStation } from "./planner";

export type Mode = "walk" | "train" | "bus";
export type Guide = "google" | "michi";

export interface Place {
  name: string;
  nameJa?: string;
  /** Google Maps query: a place name or "lat,lng". Used for the deep link. */
  query: string;
}

export interface WalkLeg {
  kind: "walk";
  to: Place;
  minutes: number;
  meters?: number;
}

export interface StationLeg {
  kind: "station";
  stationId: string;
  /** Which route through the station (for mapped stations), e.g. "dt-to-hachiko". */
  routeId?: string;
  purpose: "board" | "exit" | "transfer";
}

export interface TrainLeg {
  kind: "train";
  /** Line id in lib/lines.ts. Stops, next stop and sample times are derived from it. */
  line: string;
  from: string;
  to: string;
  /** Destination sign to match on the train, e.g. 渋谷. */
  towardJa: string;
  toward: string;
  /** Shown at the get-off moment. */
  warn?: string;
  /** Change trains at `to`: take a service that stops at `then`. */
  changeFor?: string;
}

export interface BusLeg {
  kind: "bus";
  route: string;
  standJa: string;
  stand: string;
  headsignJa: string;
  headsign: string;
  alightJa: string;
  alight: string;
  fare: string;
  minutes: number;
}

export type Leg = WalkLeg | StationLeg | TrainLeg | BusLeg;

export interface Trip {
  id: string;
  title: string;
  titleJa: string;
  icon: IconName;
  from: string;
  /** Unknown until fares are wired (ODPT fare data). */
  fare?: string;
  /** Fixed sample; planned trips derive it from the timetable. */
  lastTrain?: string;
  /** Short tag for the home card. */
  tag: string;
  legs: Leg[];
}

export function guideFor(leg: Leg): Guide {
  return leg.kind === "walk" ? "google" : "michi";
}

export function modeOf(leg: Leg): Mode {
  if (leg.kind === "walk") return "walk";
  if (leg.kind === "bus") return "bus";
  return "train";
}

// ---------------------------------------------------------------------------

export const trips: Trip[] = [
  {
    id: "shibuya",
    title: "Shibuya · Hachiko",
    titleJa: "渋谷・ハチ公",
    icon: "dog",
    from: "Aobadai",
    fare: "¥320",
    lastTrain: "00:10",
    tag: "Verified station guide",
    legs: [
      { kind: "walk", to: { name: "Aobadai Station", nameJa: "青葉台駅", query: "青葉台駅" }, minutes: 5, meters: 350 },
      { kind: "station", stationId: "aobadai", purpose: "board" },
      {
        kind: "train",
        line: "dt",
        from: "aobadai",
        to: "shibuya",
        towardJa: "渋谷",
        toward: "Shibuya",
        warn: "Not the last stop",
      },
      { kind: "station", stationId: "shibuya", routeId: "dt-to-hachiko", purpose: "exit" },
      { kind: "walk", to: { name: "Hachiko statue", nameJa: "ハチ公像", query: "ハチ公像 渋谷" }, minutes: 2 },
    ],
  },
  {
    id: "library",
    title: "City Library",
    titleJa: "市民図書館",
    icon: "book",
    from: "Aobadai",
    fare: "¥430",
    lastTrain: "23:58",
    tag: "Train + bus · sample",
    legs: [
      { kind: "walk", to: { name: "Aobadai Station", nameJa: "青葉台駅", query: "青葉台駅" }, minutes: 5, meters: 350 },
      { kind: "station", stationId: "aobadai", purpose: "board" },
      {
        kind: "train",
        line: "dt",
        from: "aobadai",
        to: "mizonokuchi",
        towardJa: "渋谷",
        toward: "Shibuya",
        changeFor: "takatsu",
      },
      {
        kind: "train",
        line: "dt",
        from: "mizonokuchi",
        to: "takatsu",
        towardJa: "渋谷",
        toward: "Shibuya",
      },
      { kind: "station", stationId: "takatsu", purpose: "exit" },
      {
        kind: "bus",
        route: "溝18",
        standJa: "3番のりば",
        stand: "Stand 3",
        headsignJa: "市民図書館 行",
        headsign: "for City Library",
        alightJa: "市民図書館",
        alight: "City Library",
        fare: "¥230",
        minutes: 18,
      },
      { kind: "walk", to: { name: "City Library", nameJa: "市民図書館", query: "City Library Takatsu" }, minutes: 3 },
    ],
  },
];

/** Door-to-door minutes, derived from the legs (sample running times). */
export function tripMinutes(t: Trip): number {
  return t.legs.reduce((sum, leg) => {
    if (leg.kind === "walk" || leg.kind === "bus") return sum + leg.minutes;
    if (leg.kind === "station") return sum + 3;
    const line = lines[leg.line];
    const fastest = Math.min(
      ...line.services
        .map((sv) => run(line, sv, leg.from, leg.to))
        .filter((r) => r.stopsAtTo)
        .map((r) => r.minutes),
    );
    return sum + fastest + 4; // + typical wait
  }, 0);
}

export function tripById(id: string | undefined): Trip | undefined {
  if (id?.startsWith("st-")) return tripToStation(id.slice(3));
  return trips.find((t) => t.id === id);
}
