// Builds src/data/timetables/dt.json from Tokyu's station timetables on the
// Public Transportation Open Data Center (ODPT).
//
//   ODPT_KEY=<challenge token> npm run fetch:timetables
//   npm run fetch:timetables -- --stations stations.json --timetables station-timetables.json   (offline files)
//
// LICENSE: as of 2026-12-20 Tokyu's rail data on ODPT is only offered under the
// "Public Transport Open Data Challenge Limited License" (Challenge 2026 only),
// through api-challenge.odpt.org with a Challenge token. Fine for testing and a
// contest entry; NOT a basis for a public release. See docs/timetable-data.md.
//
// Tokyu publishes station timetables (not per-train timetables), so this script:
//   1. odpt:Station           -> our station order, matched by code (DT01…DT27)
//   2. odpt:StationTimetable  -> joins each train's departures across all
//      stations (by calendar + train number) into one row per train
//   3. checks every train's stops against src/lib/lines.ts and reports differences
// It stops loudly if the data doesn't look as expected.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const API = "https://api-challenge.odpt.org/api/v4";
const OPERATOR = "odpt.Operator:Tokyu";
const RAILWAY = "odpt.Railway:Tokyu.DenEnToshi";
const OUT = new URL("../src/data/timetables/dt.json", import.meta.url);

// Our line data, read from source so there is one truth (codes are DT01…DT27 in this order).
const linesSrc = readFileSync(new URL("../src/lib/lines.ts", import.meta.url), "utf8");
const ourIds = [...linesSrc.matchAll(/^\s*\["([a-z-]+)", "[^"]+", "[^"]+"\],$/gm)].map((m) => m[1]);
if (ourIds.length !== 27) throw new Error(`expected 27 stations in lines.ts, found ${ourIds.length}`);
const codes = ourIds.map((_, i) => `DT${String(i + 1).padStart(2, "0")}`);

const TYPES = { Express: "express", SemiExpress: "semi", Local: "local" };

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

async function get(kind, params) {
  const key = process.env.ODPT_KEY;
  if (!key) throw new Error("Set ODPT_KEY (ODPT Challenge token), or pass --stations and --timetables files.");
  const q = new URLSearchParams({ ...params, "acl:consumerKey": key });
  const res = await fetch(`${API}/${kind}?${q}`);
  if (!res.ok) throw new Error(`${kind}: HTTP ${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
  return res.json();
}

const load = async (file, kind, params) => (file ? JSON.parse(readFileSync(file, "utf8")) : get(kind, params));

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const stations = await load(arg("stations"), "odpt:Station", { "odpt:operator": OPERATOR, "odpt:railway": RAILWAY });
const tables = await load(arg("timetables"), "odpt:StationTimetable", { "odpt:operator": OPERATOR, "odpt:railway": RAILWAY });

// 1. station id -> index, by station code
const indexOf = new Map();
const nameOf = new Map();
for (const s of stations) {
  const i = codes.indexOf(s["odpt:stationCode"]);
  if (i >= 0) {
    indexOf.set(s["owl:sameAs"], i);
    nameOf.set(s["owl:sameAs"], s["odpt:stationTitle"]?.ja ?? s["dc:title"]);
  }
}
if (indexOf.size !== 27) throw new Error(`matched ${indexOf.size}/27 stations by code; check odpt:stationCode values`);

// 2. join station timetables into trains
const unknown = { types: new Set(), calendars: new Set(), stations: new Set() };
const byTrain = new Map(); // "calendar|trainNumber" -> { cal, number, type, destId, stops: [[index, minute]] }
for (const tbl of tables) {
  const i = indexOf.get(tbl["odpt:station"]);
  if (i === undefined) {
    unknown.stations.add(tbl["odpt:station"]);
    continue;
  }
  const cal = tbl["odpt:calendar"] ?? "";
  const c = /Weekday/.test(cal) ? "weekday" : /Holiday|Saturday/.test(cal) ? "holiday" : null;
  if (!c) {
    unknown.calendars.add(cal);
    continue;
  }
  for (const o of tbl["odpt:stationTimetableObject"] ?? []) {
    const type = TYPES[(o["odpt:trainType"] ?? "").split(".").pop()];
    if (!type) {
      unknown.types.add(o["odpt:trainType"]);
      continue;
    }
    const number = o["odpt:trainNumber"] ?? o["odpt:train"];
    const tm = o["odpt:departureTime"] ?? o["odpt:arrivalTime"];
    if (!number || !tm) continue;
    const k = `${c}|${number}`;
    if (!byTrain.has(k)) byTrain.set(k, { c, number, type, destId: (o["odpt:destinationStation"] ?? [])[0], stops: [] });
    let m = toMin(tm);
    if (m < 180) m += 1440; // after midnight belongs to the service day
    byTrain.get(k).stops.push([i, m]);
  }
}

const calendars = { weekday: [], holiday: [] };
let estimated = 0;
for (const t of byTrain.values()) {
  t.stops.sort((a, b) => a[1] - b[1]);
  if (t.stops.length < 1) continue;
  const times = Array(27).fill(null);
  for (const [i, m] of t.stops) times[i] = m;
  const first = t.stops[0][0];
  const last = t.stops[t.stops.length - 1][0];
  // Station timetables list departures only: add the arrival at an on-line terminus.
  const destIdx = indexOf.get(t.destId);
  let dir = last < first ? "up" : last > first ? "down" : destIdx !== undefined && destIdx < first ? "up" : "down";
  if (destIdx !== undefined && times[destIdx] == null) {
    const prev = t.stops[t.stops.length - 1][1];
    times[destIdx] = prev + 2 * Math.abs(destIdx - last); // ~2 min per station; marked below
    estimated++;
    dir = destIdx < first ? "up" : "down";
  }
  if (times.filter((x) => x != null).length < 2) continue;
  const dest = nameOf.get(t.destId) ?? (t.destId ? t.destId.split(".").pop() : "");
  calendars[t.c].push({ id: t.number, type: t.type, dir, dest, times });
}

// 3. compare with our stopping patterns
const stopsSrc = { express: null, semi: null, local: null };
const exprMatch = linesSrc.match(/id: "express"[\s\S]*?stops: new Set\(\[([\s\S]*?)\]\)/);
stopsSrc.express = new Set([...exprMatch[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]));
const semiMatch = linesSrc.match(/id: "semi"[\s\S]*?stops: except\(([^)]*)\)/);
const semiSkip = new Set([...semiMatch[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]));
stopsSrc.semi = new Set(ourIds.filter((id) => !semiSkip.has(id)));
stopsSrc.local = new Set(ourIds);

const diffs = new Map();
for (const c of Object.values(calendars))
  for (const t of c) {
    const served = t.times.map((m, i) => (m != null ? i : -1)).filter((i) => i >= 0);
    const lo = Math.min(...served);
    const hi = Math.max(...served);
    for (let i = lo; i <= hi; i++) {
      const stops = t.times[i] != null;
      const expect = stopsSrc[t.type].has(ourIds[i]);
      if (stops !== expect) {
        const k = `${t.type} ${stops ? "stops at" : "passes"} ${ourIds[i]}`;
        diffs.set(k, (diffs.get(k) ?? 0) + 1);
      }
    }
  }

const out = {
  line: "dt",
  stations: codes,
  source: {
    name: "Tokyu Corporation station timetables via ODPT",
    url: "https://ckan.odpt.org/dataset/tokyu__r_station_timetable",
    license: "Public Transport Open Data Challenge Limited License (Challenge 2026 only) — not for public release",
    retrieved: new Date().toISOString().slice(0, 10),
  },
  calendars,
};
mkdirSync(new URL(".", OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out) + "\n");

console.log(`dt.json: ${calendars.weekday.length} weekday + ${calendars.holiday.length} holiday trains`);
if (estimated) console.log(`Estimated ${estimated} terminus arrivals (station timetables list departures only).`);
if (unknown.types.size) console.warn("Skipped unknown train types:", [...unknown.types]);
if (unknown.calendars.size) console.warn("Skipped unknown calendars:", [...unknown.calendars]);
if (unknown.stations.size) console.log(`Ignored ${unknown.stations.size} stations off the line (through-running).`);
if (diffs.size) {
  console.warn("Stopping patterns differ from src/lib/lines.ts (train count):");
  for (const [k, n] of [...diffs].sort((a, b) => b[1] - a[1])) console.warn(`  ${k}: ${n}`);
} else console.log("Stopping patterns match src/lib/lines.ts.");
