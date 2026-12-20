import { describe, expect, it } from "vitest";
import { atServiceMinute, calendarOf, clock, serviceDay, tokyo } from "../time";

describe("Tokyo time", () => {
  it("reads Tokyo clock whatever the device zone", () => {
    expect(tokyo(new Date("2026-12-20T23:30:00Z"))).toEqual({ date: "2026-12-21", minute: 8 * 60 + 30 });
  });
  it("before 03:00 belongs to the previous service day", () => {
    expect(serviceDay(new Date("2026-12-22T00:20:00+09:00"))).toEqual({ date: "2026-12-21", minute: 1460 });
    expect(serviceDay(new Date("2026-12-22T03:00:00+09:00"))).toEqual({ date: "2026-12-22", minute: 180 });
  });
  it("service minutes map back to real moments", () => {
    expect(atServiceMinute("2026-12-21", 1460).toISOString()).toBe(new Date("2026-12-22T00:20:00+09:00").toISOString());
    expect(clock(1460)).toBe("00:20");
  });
});

describe("calendarOf()", () => {
  it("weekday, weekend and public holidays", () => {
    expect(calendarOf("2026-12-21")).toBe("weekday"); // Monday
    expect(calendarOf("2026-12-20")).toBe("holiday"); // Sunday
    expect(calendarOf("2026-12-19")).toBe("holiday"); // Saturday
    expect(calendarOf("2027-01-11")).toBe("holiday"); // Coming of Age Day (Monday)
  });
});
