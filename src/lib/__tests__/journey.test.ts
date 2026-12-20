import { describe, expect, it } from "vitest";
import { tripMinutes, trips } from "../journey";
import { lines, station } from "../lines";
import { deriveConfidence } from "../confidence";
import { stationGuide } from "../../data/stations";

describe("trips", () => {
  it("every train leg references real stations on its line", () => {
    for (const t of trips)
      for (const l of t.legs)
        if (l.kind === "train") {
          expect(() => station(lines[l.line], l.from)).not.toThrow();
          expect(() => station(lines[l.line], l.to)).not.toThrow();
        }
  });
  it("every station leg route exists in its guide", () => {
    for (const t of trips)
      for (const l of t.legs)
        if (l.kind === "station" && l.routeId) expect(stationGuide(l.stationId)?.routes.some((r) => r.id === l.routeId)).toBe(true);
  });
  it("trip minutes are plausible", () => {
    for (const t of trips) expect(tripMinutes(t)).toBeGreaterThan(15);
  });
});

describe("confidence", () => {
  it("maps signals to states", () => {
    expect(deriveConfidence({ hasGps: true, hasNetwork: true, hasLiveFeed: true, motionConfirmed: true })).toBe("high");
    expect(deriveConfidence({ hasGps: false, hasNetwork: true, hasLiveFeed: false, motionConfirmed: true })).toBe("low");
    expect(deriveConfidence({ hasGps: false, hasNetwork: false, hasLiveFeed: false, motionConfirmed: false })).toBe("lost");
  });
});
