import { useEffect, useState } from "react";

// Hash routes. Hash routing keeps deep links and the back button working
// inside Capacitor's file:// webview and as a static PWA.
//
//   #/                          home
//   #/plan/:trip                plan (Google / Michi split)
//   #/go/:trip/:leg[/:phase]    guided leg
//   #/done/:trip                arrived
//   #/station/:id[/:route]      browse a station guide
//   #/help[/:topic]             recovery, staff phrases, SOS

export type Route =
  | { name: "home" }
  | { name: "plan"; trip: string }
  | { name: "go"; trip: string; leg: number; phase?: string }
  | { name: "done"; trip: string }
  | { name: "station"; id: string; route?: string }
  | { name: "help"; topic?: string };

export function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [head, a, b, c] = parts;
  switch (head) {
    case "plan":
      if (a) return { name: "plan", trip: a };
      break;
    case "go": {
      const leg = Number(b);
      if (a && Number.isInteger(leg) && leg >= 0) return { name: "go", trip: a, leg, phase: c };
      break;
    }
    case "done":
      if (a) return { name: "done", trip: a };
      break;
    case "station":
      if (a) return { name: "station", id: a, route: b };
      break;
    case "help":
      return { name: "help", topic: a };
  }
  return { name: "home" };
}

export function href(r: Route): string {
  const enc = encodeURIComponent;
  switch (r.name) {
    case "home":
      return "#/";
    case "plan":
      return `#/plan/${enc(r.trip)}`;
    case "go":
      return `#/go/${enc(r.trip)}/${r.leg}${r.phase ? `/${enc(r.phase)}` : ""}`;
    case "done":
      return `#/done/${enc(r.trip)}`;
    case "station":
      return `#/station/${enc(r.id)}${r.route ? `/${enc(r.route)}` : ""}`;
    case "help":
      return `#/help${r.topic ? `/${enc(r.topic)}` : ""}`;
  }
}

export function navigate(r: Route): void {
  window.location.hash = href(r);
}

export function navigateTo(h: string): void {
  window.location.hash = h.startsWith("#") ? h.slice(1) : h;
}

export function useRoute(): [Route, string] {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return [parse(hash), hash];
}
