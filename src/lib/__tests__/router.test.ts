import { describe, expect, it } from "vitest";
import { href, parse, type Route } from "../router";

describe("router", () => {
  const cases: Route[] = [
    { name: "home" },
    { name: "plan", trip: "shibuya" },
    { name: "go", trip: "shibuya", leg: 2, phase: "check:express" },
    { name: "go", trip: "library", leg: 0 },
    { name: "done", trip: "shibuya" },
    { name: "station", id: "shibuya", route: "dt-to-jr:1" },
    { name: "help", topic: "sos" },
  ];
  it.each(cases)("round-trips %o", (r) => expect(parse(href(r))).toEqual(r));

  it("falls back to home on junk", () => {
    expect(parse("#/go/shibuya/-1")).toEqual({ name: "home" });
    expect(parse("#/nope")).toEqual({ name: "home" });
    expect(parse("")).toEqual({ name: "home" });
  });
});
