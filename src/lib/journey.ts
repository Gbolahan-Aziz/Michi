// The journey model. A trip is a list of legs, and each leg says WHO guides it:
//
//   walk    -> Google Maps (deep link; Michi keeps tracking and takes over on arrival)
//   station -> Michi, from curated station data (or an honest "not mapped yet")
//   train   -> Michi (right train, right service, the get-off moment)
//   bus     -> Michi (right stand, right bus, pay, press stop)
//
// Times, fares and platforms here are SAMPLE data. The shape is what a routing
// adapter (Google Routes / NAVITIME / ODPT) will fill in later.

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
  line: string;
  lineJa: string;
  /** Destination sign to match, e.g. 渋谷. */
  towardJa: string;
  toward: string;
  /** Service type matters: an express may skip your stop. */
  service: string;
  serviceJa: string;
  /** Only set when verified; otherwise the user reads it off the departure board. */
  platform?: string;
  /** The first stop after boarding, for the cheap "right train?" check. */
  nextStopJa: string;
  nextStop: string;
  alightJa: string;
  alight: string;
  /** Station id of the alighting station, if Michi has a guide for it. */
  alightStationId?: string;
  stops: number;
  minutes: number;
  /** Shown at the get-off moment. */
  getOffNote?: string;
  /** Where to ride, taken from the destination station's verified data. */
  boardCars?: { cars: number[]; why: string; verified: boolean };
  /** Change trains here: the next service, not "any train". */
  transfer?: { stationJa: string; station: string; takeServiceJa: string; takeService: string; samePlatform?: boolean; note: string };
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
  emoji: string;
  from: string;
  minutes: number;
  fare: string;
  lastTrain: string;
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
    emoji: "🐕",
    from: "Aobadai",
    minutes: 38,
    fare: "¥320",
    lastTrain: "00:10",
    tag: "Verified station guide",
    legs: [
      { kind: "walk", to: { name: "Aobadai Station", nameJa: "青葉台駅", query: "青葉台駅" }, minutes: 5, meters: 350 },
      { kind: "station", stationId: "aobadai", purpose: "board" },
      {
        kind: "train",
        line: "Den-en-toshi Line",
        lineJa: "田園都市線",
        towardJa: "渋谷",
        toward: "Shibuya",
        service: "Express",
        serviceJa: "急行",
        nextStopJa: "あざみ野",
        nextStop: "Azamino",
        alightJa: "渋谷",
        alight: "Shibuya",
        alightStationId: "shibuya",
        stops: 6,
        minutes: 28,
        getOffNote:
          "This train keeps going onto the Hanzomon Line. Shibuya is NOT the last stop. Get off here.",
        boardCars: { cars: [6, 7], why: "closest to the Hachiko Gate escalators at Shibuya", verified: true },
      },
      { kind: "station", stationId: "shibuya", routeId: "dt-to-hachiko", purpose: "exit" },
      { kind: "walk", to: { name: "Hachiko statue", nameJa: "ハチ公像", query: "ハチ公像 渋谷" }, minutes: 2 },
    ],
  },
  {
    id: "library",
    title: "City Library",
    titleJa: "市民図書館",
    emoji: "📚",
    from: "Aobadai",
    minutes: 52,
    fare: "¥430",
    lastTrain: "23:58",
    tag: "Train + bus · sample",
    legs: [
      { kind: "walk", to: { name: "Aobadai Station", nameJa: "青葉台駅", query: "青葉台駅" }, minutes: 5, meters: 350 },
      { kind: "station", stationId: "aobadai", purpose: "board" },
      {
        kind: "train",
        line: "Den-en-toshi Line",
        lineJa: "田園都市線",
        towardJa: "渋谷",
        toward: "Shibuya",
        service: "Express",
        serviceJa: "急行",
        nextStopJa: "あざみ野",
        nextStop: "Azamino",
        alightJa: "溝の口",
        alight: "Mizonokuchi",
        stops: 3,
        minutes: 14,
        transfer: {
          stationJa: "溝の口",
          station: "Mizonokuchi",
          takeServiceJa: "各駅停車",
          takeService: "Local",
          note: "The express skips Takatsu. Change to the local.",
        },
      },
      {
        kind: "train",
        line: "Den-en-toshi Line",
        lineJa: "田園都市線",
        towardJa: "渋谷",
        toward: "Shibuya",
        service: "Local",
        serviceJa: "各駅停車",
        nextStopJa: "高津",
        nextStop: "Takatsu",
        alightJa: "高津",
        alight: "Takatsu",
        stops: 1,
        minutes: 2,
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

export function tripById(id: string | undefined): Trip | undefined {
  return trips.find((t) => t.id === id);
}
