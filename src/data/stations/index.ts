import { shibuya } from "./shibuya";
import type { StationGuide } from "./types";

export type { StationGuide, GuideStep, Route, Verification, PlatformFeature, Sign, Source } from "./types";

/** Stations with a curated, sourced in-station guide. */
const guides: Record<string, StationGuide> = { [shibuya.id]: shibuya };

/**
 * Stations Michi passes through but has NOT mapped. For these we never invent
 * directions: we show the operator's official map index and an ask-staff card.
 */
export interface UnmappedStation {
  id: string;
  name: { ja: string; en: string };
  /** Official page where the user can find the station's 構内図. Verified to resolve. */
  officialMapIndex: string;
}

const TOKYU_STATION_INDEX = "https://www.tokyu.co.jp/railway/station/";

const unmapped: Record<string, UnmappedStation> = {
  aobadai: { id: "aobadai", name: { ja: "青葉台", en: "Aobadai" }, officialMapIndex: TOKYU_STATION_INDEX },
  mizonokuchi: { id: "mizonokuchi", name: { ja: "溝の口", en: "Mizonokuchi" }, officialMapIndex: TOKYU_STATION_INDEX },
  takatsu: { id: "takatsu", name: { ja: "高津", en: "Takatsu" }, officialMapIndex: TOKYU_STATION_INDEX },
};

export function stationGuide(id: string): StationGuide | undefined {
  return guides[id];
}

export function unmappedStation(id: string): UnmappedStation | undefined {
  return unmapped[id];
}

export function stationName(id: string): { ja: string; en: string } {
  return guides[id]?.name ?? unmapped[id]?.name ?? { ja: id, en: id };
}

export const mappedStations: StationGuide[] = Object.values(guides);
