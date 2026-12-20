import { describe, expect, it } from "vitest";
import { denEnToshi as dt } from "../lines";
import { best, departures } from "../departures";
import type { LineTimetable, TrainRun } from "../timetable/types";

// A tiny made-up timetable in the generated shape (not real times).
const idx = (id: string) => dt.stations.findIndex((s) => s.id === id);
function upTrain(id: string, type: TrainRun["type"], start: number, stops: string[]): TrainRun {
  const times: (number | null)[] = Array(27).fill(null);
  const order = stops.map(idx).sort((a, b) => b - a);
  order.forEach((i, k) => (times[i] = start + k * 3));
  return { id, type, dir: "up", dest: "押上", times };
}
const all = dt.stations.map((s) => s.id);
const exp = [...dt.services[0].stops];
const tt: LineTimetable = {
  line: "dt",
  stations: dt.stations.map((s) => s.code),
  source: { name: "test", url: "", license: "", retrieved: "2026-12-20" },
  calendars: {
    weekday: [
      upTrain("L1", "local", 8 * 60 + 2, all.slice(0, 20)),
      upTrain(
        "E1",
        "express",
        8 * 60 + 5,
        exp.filter((s) => idx(s) <= 19),
      ),
      upTrain("L2", "local", 8 * 60 + 12, all.slice(0, 20)),
      upTrain("LAST", "local", 24 * 60 + 10, all.slice(0, 20)),
    ],
    holiday: [upTrain("H1", "local", 9 * 60, all.slice(0, 20))],
  },
};
const at = (iso: string) => new Date(iso + "+09:00");

describe("departures() with a timetable", () => {
  it("shows the next train of each type, from the right calendar", () => {
    const b = departures(dt, "aobadai", "shibuya", at("2026-12-21T08:00:00"), tt); // Monday
    expect(b.kind).toBe("timetable");
    expect(b.deps.map((d) => d.trainId)).toEqual(["L1", "E1"]);
    expect(b.deps[0].dest).toBe("押上");
    const h = departures(dt, "aobadai", "shibuya", at("2026-12-20T08:00:00"), tt); // Sunday
    expect(h.deps.map((d) => d.trainId)).toEqual(["H1"]);
  });
  it("best = earliest arrival: the later express beats the earlier local", () => {
    const b = departures(dt, "aobadai", "shibuya", at("2026-12-21T08:00:00"), tt);
    expect(best(b.deps)?.trainId).toBe("E1");
    expect(b.deps.find((d) => d.trainId === "E1")!.stops).toBe(7);
  });
  it("finds the after-midnight last train", () => {
    const b = departures(dt, "aobadai", "shibuya", at("2026-12-22T00:05:00"), tt);
    expect(b.deps.map((d) => d.trainId)).toEqual(["LAST"]);
    expect(b.last).toBe("00:10");
  });
  it("falls back to sample times without a timetable", () => {
    expect(departures(dt, "aobadai", "shibuya", new Date(), undefined).kind).toBe("sample");
  });
});
