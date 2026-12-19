// The journey model. Today it carries the sample Aobadai -> City Library
// trip as mock data; the shape is what a real routing engine (Google
// Routes / NAVITIME / ODPT) would fill in later.

export type LegMode = "walk" | "train" | "bus";

export interface TransferRule {
  /** Where you change. */
  station: string;
  stationJa: string;
  /** Must you change platform/line/station, or stay put? */
  changePlatform: boolean;
  /** The service you must take next — NOT "any train". */
  takeService: string; // e.g. "local" | "express"
  takeServiceJa: string; // e.g. "各駅停車"
  note?: string;
}

export interface Leg {
  mode: LegMode;
  /** Short, human instruction. */
  title: string;
  line?: string;
  /** Service type matters: an express may skip your stop. */
  service?: string;
  serviceJa?: string;
  platform?: string;
  carHint?: string;
  boardAt: string;
  alightAt: string;
  alightAtJa: string;
  minutes: number;
  transfer?: TransferRule;
}

export interface Journey {
  from: string;
  to: string;
  toJa: string;
  etaText: string;
  fareText: string;
  lastTrain: string; // honest safety info
  legs: Leg[];
}

export const sampleJourney: Journey = {
  from: "Aobadai",
  to: "City Library",
  toJa: "市民図書館",
  etaText: "about 16:32",
  fareText: "¥430",
  lastTrain: "23:58",
  legs: [
    {
      mode: "walk",
      title: "Walk to Aobadai Station",
      boardAt: "Home",
      alightAt: "Aobadai Station",
      alightAtJa: "青葉台駅",
      minutes: 5,
    },
    {
      mode: "train",
      title: "Express toward Shibuya",
      line: "Den-en-toshi Line",
      service: "express",
      serviceJa: "急行",
      platform: "2",
      boardAt: "Aobadai",
      alightAt: "Mizonokuchi",
      alightAtJa: "溝の口",
      minutes: 14,
      transfer: {
        station: "Mizonokuchi",
        stationJa: "溝の口",
        changePlatform: false,
        takeService: "local",
        takeServiceJa: "各駅停車",
        note: "The express skips your stop — change to the local on the same platform.",
      },
    },
    {
      mode: "train",
      title: "Local to Takatsu",
      line: "Den-en-toshi Line",
      service: "local",
      serviceJa: "各駅停車",
      boardAt: "Mizonokuchi",
      alightAt: "Takatsu",
      alightAtJa: "高津",
      minutes: 4,
    },
    {
      mode: "bus",
      title: "Bus 溝18 to City Library",
      line: "溝18",
      boardAt: "Takatsu (Stand 3)",
      alightAt: "City Library",
      alightAtJa: "市民図書館",
      minutes: 18,
    },
    {
      mode: "walk",
      title: "Walk to the door",
      boardAt: "City Library bus stop",
      alightAt: "City Library",
      alightAtJa: "市民図書館",
      minutes: 3,
    },
  ],
};
