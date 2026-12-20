import { describe, expect, it } from "vitest";
import { bestRide, searchStations, tripToStation } from "../planner";
import { denEnToshi as dt } from "../lines";
import { tripById } from "../journey";

describe("planner", () => {
  it("plans a trip to every station on the line except home", () => {
    for (const s of dt.stations) {
      const t = tripToStation(s.id);
      if (s.id === "aobadai") expect(t).toBeUndefined();
      else {
        expect(t?.legs[t.legs.length - 1]).toMatchObject({ kind: "station", stationId: s.id, purpose: "exit" });
        expect(tripById(`st-${s.id}`)?.title).toBe(s.en);
      }
    }
  });
  it("goes direct when the express stops there", () => {
    expect(bestRide(dt, "aobadai", "sangenjaya").via).toBeUndefined();
  });
  it("changes to a local when that's faster (Takatsu via Mizonokuchi)", () => {
    expect(bestRide(dt, "aobadai", "takatsu").via).toBe("mizonokuchi");
    const t = tripToStation("takatsu")!;
    expect(t.legs.filter((l) => l.kind === "train")).toHaveLength(2);
  });
  it("faces the right way", () => {
    const up = tripToStation("shibuya")!.legs.find((l) => l.kind === "train")!;
    const down = tripToStation("chuo-rinkan")!.legs.find((l) => l.kind === "train")!;
    expect(up).toMatchObject({ towardJa: "渋谷" });
    expect(down).toMatchObject({ towardJa: "中央林間" });
  });
  it("searches English, Japanese and station numbers", () => {
    expect(searchStations("sangen")[0].id).toBe("sangenjaya");
    expect(searchStations("溝の口")[0].id).toBe("mizonokuchi");
    expect(searchStations("dt01")[0].id).toBe("shibuya");
    expect(searchStations("aobadai")).toEqual([]);
  });
});
