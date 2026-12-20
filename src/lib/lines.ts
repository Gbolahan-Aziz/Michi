// Rail lines: station order and which service stops where. Stop counts and the
// "next stop?" check are DERIVED from this, never typed by hand.

import type { Verification } from "../data/stations";

export type ServiceId = "express" | "semi" | "local";

export interface Service {
  id: ServiceId;
  ja: string;
  en: string;
  /** Badge colour. Text is always shown too. */
  color: string;
  /** Station ids this service stops at. */
  stops: Set<string>;
}

export interface Line {
  id: string;
  ja: string;
  en: string;
  /** Line letters and colour as on the operator's station-number signs. */
  code: string;
  color: string;
  /** In order from 渋谷 (index 0) outward. code = station number, e.g. DT01. */
  stations: { id: string; ja: string; en: string; code: string }[];
  services: Service[];
  sources: { order: string; stops: string; stopsVerification: Verification };
}

const DT_STATIONS: [string, string, string][] = [
  ["shibuya", "渋谷", "Shibuya"],
  ["ikejiri-ohashi", "池尻大橋", "Ikejiri-Ohashi"],
  ["sangenjaya", "三軒茶屋", "Sangen-jaya"],
  ["komazawa-daigaku", "駒沢大学", "Komazawa-daigaku"],
  ["sakura-shimmachi", "桜新町", "Sakura-shimmachi"],
  ["yoga", "用賀", "Yoga"],
  ["futako-tamagawa", "二子玉川", "Futako-tamagawa"],
  ["futako-shinchi", "二子新地", "Futako-shinchi"],
  ["takatsu", "高津", "Takatsu"],
  ["mizonokuchi", "溝の口", "Mizonokuchi"],
  ["kajigaya", "梶が谷", "Kajigaya"],
  ["miyazakidai", "宮崎台", "Miyazakidai"],
  ["miyamaedaira", "宮前平", "Miyamaedaira"],
  ["saginuma", "鷺沼", "Saginuma"],
  ["tama-plaza", "たまプラーザ", "Tama-plaza"],
  ["azamino", "あざみ野", "Azamino"],
  ["eda", "江田", "Eda"],
  ["ichigao", "市が尾", "Ichigao"],
  ["fujigaoka", "藤が丘", "Fujigaoka"],
  ["aobadai", "青葉台", "Aobadai"],
  ["tana", "田奈", "Tana"],
  ["nagatsuta", "長津田", "Nagatsuta"],
  ["tsukushino", "つくし野", "Tsukushino"],
  ["suzukakedai", "すずかけ台", "Suzukakedai"],
  ["minami-machida", "南町田グランベリーパーク", "Minami-machida GP"],
  ["tsukimino", "つきみ野", "Tsukimino"],
  ["chuo-rinkan", "中央林間", "Chuo-rinkan"],
];

const all = DT_STATIONS.map(([id]) => id);
const except = (...skip: string[]) => new Set(all.filter((id) => !skip.includes(id)));

export const denEnToshi: Line = {
  id: "dt",
  ja: "田園都市線",
  en: "Den-en-toshi Line",
  // Colour #00AA8E and numbers DT01–DT27 (in this order) read from Tokyu's
  // official station-number badges, tokyu.co.jp/railway/station/, 2026-12-20.
  code: "DT",
  color: "#00AA8E",
  stations: DT_STATIONS.map(([id, ja, en], i) => ({ id, ja, en, code: `DT${String(i + 1).padStart(2, "0")}` })),
  services: [
    {
      id: "express",
      ja: "急行",
      en: "Express",
      color: "#C42B36",
      stops: new Set([
        "shibuya",
        "sangenjaya",
        "futako-tamagawa",
        "mizonokuchi",
        "saginuma",
        "tama-plaza",
        "azamino",
        "aobadai",
        "nagatsuta",
        "minami-machida",
        "chuo-rinkan",
      ]),
    },
    {
      id: "semi",
      ja: "準急",
      en: "Semi-exp",
      color: "#9E5A00",
      stops: except("futako-shinchi", "takatsu", "kajigaya", "miyazakidai", "miyamaedaira", "eda", "ichigao", "fujigaoka", "tana"),
    },
    { id: "local", ja: "各停", en: "Local", color: "#5C5B80", stops: new Set(all) },
  ],
  sources: {
    order: "Tokyu official line page (田園都市線の停車駅), retrieved 2026-12-20",
    // The official page lists stations but not per-service stops. These come
    // from route-map sites (rosen-zu.net / ekitan). Confirm against Tokyu's
    // timetable feed when it's wired in.
    stops: "rosen-zu.net / ekitan.com route maps, retrieved 2026-12-20",
    stopsVerification: "secondary",
  },
};

export const lines: Record<string, Line> = { dt: denEnToshi };

export function station(line: Line, id: string) {
  const s = line.stations.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown station ${id} on ${line.id}`);
  return s;
}

export function service(line: Line, id: ServiceId): Service {
  return line.services.find((s) => s.id === id)!;
}

/** Stations passed through from `from` (exclusive) to `to` (inclusive), in travel order. */
export function between(line: Line, from: string, to: string) {
  const ids = line.stations.map((s) => s.id);
  const a = ids.indexOf(from);
  const b = ids.indexOf(to);
  return a < b ? line.stations.slice(a + 1, b + 1) : line.stations.slice(b, a).reverse();
}

export interface Run {
  service: Service;
  stopsAtTo: boolean;
  /** Stops made after boarding, counting the destination. */
  stops: number;
  nextStop: Line["stations"][number];
  /** Sample running time in minutes (until a real timetable feed is wired). */
  minutes: number;
}

export function run(line: Line, sv: Service, from: string, to: string): Run {
  const path = between(line, from, to);
  const made = path.filter((s) => sv.stops.has(s.id));
  // Sample model until the timetable is loaded: 1.5 min per segment + 1 min per
  // stop made (Aobadai→Shibuya: express ≈36, local ≈48; real ≈33 and ≈45).
  const minutes = Math.round(path.length * 1.5 + made.length * 1);
  return { service: sv, stopsAtTo: sv.stops.has(to), stops: made.length, nextStop: made[0] ?? path[path.length - 1], minutes };
}
