import { describe, expect, it } from "vitest";
import { between, denEnToshi as dt, run, service } from "../lines";

describe("Den-en-toshi line data", () => {
  it("has 27 stations from Shibuya to Chuo-rinkan", () => {
    expect(dt.stations).toHaveLength(27);
    expect(dt.stations[0].ja).toBe("渋谷");
    expect(dt.stations[dt.stations.length - 1].ja).toBe("中央林間");
  });

  it("every service stops only at real stations, and at both terminals", () => {
    const ids = new Set(dt.stations.map((s) => s.id));
    for (const sv of dt.services) {
      for (const id of sv.stops) expect(ids.has(id), `${sv.id}: ${id}`).toBe(true);
      expect(sv.stops.has("shibuya")).toBe(true);
      expect(sv.stops.has("chuo-rinkan")).toBe(true);
    }
  });

  it("Takatsu is local-only", () => {
    expect(service(dt, "express").stops.has("takatsu")).toBe(false);
    expect(service(dt, "semi").stops.has("takatsu")).toBe(false);
    expect(service(dt, "local").stops.has("takatsu")).toBe(true);
  });
});

describe("between()", () => {
  it("walks inbound in travel order", () => {
    expect(between(dt, "fujigaoka", "eda").map((s) => s.id)).toEqual(["ichigao", "eda"]);
  });
  it("walks outbound in travel order", () => {
    expect(between(dt, "eda", "fujigaoka").map((s) => s.id)).toEqual(["ichigao", "fujigaoka"]);
  });
});

describe("run()", () => {
  it("Aobadai → Shibuya by express: 7 stops, first stop Azamino", () => {
    const r = run(dt, service(dt, "express"), "aobadai", "shibuya");
    expect(r.stops).toBe(7);
    expect(r.nextStop.ja).toBe("あざみ野");
    expect(r.stopsAtTo).toBe(true);
  });

  it("Aobadai → Shibuya by local: next stop Fujigaoka, and slower than express", () => {
    const local = run(dt, service(dt, "local"), "aobadai", "shibuya");
    const exp = run(dt, service(dt, "express"), "aobadai", "shibuya");
    expect(local.nextStop.ja).toBe("藤が丘");
    expect(local.stops).toBe(19);
    expect(local.minutes).toBeGreaterThan(exp.minutes);
  });

  it("express to Takatsu is flagged as not stopping", () => {
    expect(run(dt, service(dt, "express"), "mizonokuchi", "takatsu").stopsAtTo).toBe(false);
  });
});

describe("station numbers", () => {
  it("match Tokyu's official badges", () => {
    const code = (id: string) => dt.stations.find((s) => s.id === id)!.code;
    expect(code("shibuya")).toBe("DT01");
    expect(code("takatsu")).toBe("DT09");
    expect(code("mizonokuchi")).toBe("DT10");
    expect(code("aobadai")).toBe("DT20");
    expect(code("chuo-rinkan")).toBe("DT27");
  });
});
