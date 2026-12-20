import { describe, expect, it } from "vitest";
import { denEnToshi as dt } from "../lines";
import { best, hhmm, minsUntil, sampleDepartures } from "../departures";

const at = (h: number, m: number) => new Date(2026, 11, 20, h, m, 30);

describe("sampleDepartures()", () => {
  it("returns one of each service, sorted by departure, all in the future", () => {
    const now = at(8, 0);
    const deps = sampleDepartures(dt, "aobadai", "shibuya", now);
    expect(deps.map((d) => d.service.id).sort()).toEqual(["express", "local", "semi"]);
    for (let i = 1; i < deps.length; i++) expect(deps[i].departs >= deps[i - 1].departs).toBe(true);
    for (const d of deps) expect(d.departs > now).toBe(true);
  });

  it("works across midnight", () => {
    const deps = sampleDepartures(dt, "aobadai", "shibuya", at(23, 59));
    for (const d of deps) expect(d.departs.getTime()).toBeGreaterThan(at(23, 59).getTime());
  });
});

describe("best()", () => {
  it("never picks a train that skips your station", () => {
    for (let m = 0; m < 60; m++) {
      const b = best(sampleDepartures(dt, "mizonokuchi", "takatsu", at(9, m)));
      expect(b?.service.id).toBe("local");
    }
  });
  it("picks the earliest arrival", () => {
    const deps = sampleDepartures(dt, "aobadai", "shibuya", at(9, 0));
    const b = best(deps)!;
    for (const d of deps.filter((x) => x.stopsAtTo)) expect(b.arrives <= d.arrives).toBe(true);
  });
});

describe("formatting", () => {
  it("hhmm pads", () => expect(hhmm(new Date(2026, 0, 1, 7, 5))).toBe("07:05"));
  it("minsUntil never negative", () => expect(minsUntil(at(8, 0), at(9, 0))).toBe(0));
});
