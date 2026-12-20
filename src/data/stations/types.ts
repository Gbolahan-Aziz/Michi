import type { IconName } from "../../components/icons";
/**
 * Station guide data model. See shibuya.ts for the rules (never guess).
 */

export type Verification = "official" | "secondary" | "unverified";
export type Mode = "walk" | "train" | "bus";

export interface Source {
  id: string;
  title: string;
  url: string;
  /** Date printed on the document ("…現在" / 更新日). */
  asOf: string;
}

export interface Sign {
  /** Exact Japanese text as printed on the official map (the sign wording may differ slightly — confirm on site). */
  ja: string;
  /** Romanized / English label for the UI. Not taken from a physical sign unless fieldVerified. */
  en: string;
}

export interface GuideStep {
  id: string;
  floor: "B5" | "B4" | "B3" | "B2" | "B1" | "1F";
  /** 2–4 words, shown big. The whole instruction at a glance. */
  short: string;
  /** Pictogram for the step. */
  icon: "up" | "down" | "gate" | "exit" | "train" | "walk" | "jr";
  /** Full sentence, shown only when the user taps for detail. */
  say: string;
  /** What to look for — the sign the user should match. */
  sign?: Sign;
  /** Michi character pose for this step. */
  pose: "calm" | "pointing" | "alert" | "happy";
  verification: Verification;
  sources: string[];
  /** Slot for the real on-site photo. Empty until someone takes it. */
  photo?: { src: string; takenOn: string } | null;
  fieldVerified?: { on: string; by: string } | null;
  note?: string;
}

export interface PlatformFeature {
  kind: "up" | "down" | "lift";
  nearCars: number[];
  to: Sign;
  /** 1–2 word label that fits under one car in the diagram. */
  short: string;
  verification: Verification;
  sources: string[];
}

export interface Route {
  /** Short label for the destination picker. */
  label: string;
  icon: IconName;
  /** Ask-staff phrase for this destination (shown on unverified steps). */
  ask: { ja: string; en: string };
  id: string;
  from: string;
  to: string;
  /** Best car(s) to ride in so you step off next to the right escalator. */
  boardCars?: { cars: number[]; verification: Verification; sources: string[] };
  steps: GuideStep[];
}

export interface Fallback {
  /** Official station map to show when a step is unverified or the user is lost. */
  mapUrl: string;
  /** Phrase card to show staff. */
  askStaff: { ja: string; en: string };
}

export interface StationGuide {
  id: string;
  name: { ja: string; en: string };
  codes: string[];
  sources: Source[];
  platform: {
    floor: string;
    layout: string;
    tracks: { track: number; toward: string; verification: Verification }[];
    /** Car 10 is at the 中央林間 / 道玄坂 end, car 1 at the 押上 / 宮益坂 end. */
    carOrientation: string;
    cars: number;
    /** Escalators / lifts along the platform, by nearest car. Drawn as the platform diagram. */
    features: PlatformFeature[];
  };
  routes: Route[];
  fallback: Fallback;
  /** Things we know we don't know. Surface these honestly. */
  openQuestions: string[];
}
