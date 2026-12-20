// Station data rules (never guess). These run on every station guide, so a new
// station can't ship with an unsourced or half-filled step.
import { describe, expect, it } from "vitest";
import { mappedStations } from ".";

describe.each(mappedStations.map((g) => [g.name.en, g] as const))("%s guide", (_name, g) => {
  const sourceIds = new Set(g.sources.map((s) => s.id));

  it("every source has a URL and a date", () => {
    for (const s of g.sources) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.asOf).toMatch(/^\d{4}-\d{2}-\d{2}/);
    }
  });

  it("every checked step cites a known source; unchecked steps don't pretend to", () => {
    for (const r of g.routes)
      for (const st of r.steps) {
        if (st.verification === "unverified") continue;
        expect(st.sources.length, `${r.id}/${st.id}`).toBeGreaterThan(0);
        for (const id of st.sources) expect(sourceIds.has(id), `${r.id}/${st.id} → ${id}`).toBe(true);
      }
  });

  it("every step is short enough to read at a glance", () => {
    for (const r of g.routes) for (const st of r.steps) expect(st.short.split(" ").length, st.short).toBeLessThanOrEqual(4);
  });

  it("every route has an ask-staff phrase in Japanese and English", () => {
    for (const r of g.routes) {
      expect(r.ask.ja).toMatch(/[ぁ-んァ-ン一-龯]/);
      expect(r.ask.en.length).toBeGreaterThan(5);
    }
  });

  it("step ids are unique within a route", () => {
    for (const r of g.routes) expect(new Set(r.steps.map((s) => s.id)).size).toBe(r.steps.length);
  });
});
