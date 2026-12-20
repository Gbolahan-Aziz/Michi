// Builds src/data/timetables/dt.json from the Public Transportation Open Data
// Center (ODPT) feed for the Tokyu Den-en-toshi line.
//
//   ODPT_KEY=<your consumer key> npm run fetch:timetables
//   npm run fetch:timetables -- --stations stations.json --trains trains.json   (offline, from downloaded files)
//
// Get a free key at https://developer.odpt.org/ (registration required).
// What it does:
//   1. odpt:Station   -> map ODPT station ids to our order via station code (DT01…DT27)
//   2. odpt:TrainTimetable -> one row per train: type, direction, destination, time at each station
//   3. checks every train's stops against the stopping patterns in src/lib/lines.ts and reports differences
//
// ODPT field names follow the ODPT API v4 spec. The script stops loudly if the
// data doesn't look as expected rather than writing something half-right.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const API = "https://api.odpt.org/api/v4";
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
  if (!key) throw new Error("Set ODPT_KEY (free key from https://developer.odpt.org/), or pass --stations and --trains files.");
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
const trains = await load(arg("trains"), "odpt:TrainTimetable", { "odpt:operator": OPERATOR, "odpt:railway": RAILWAY });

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

// 2. trains
const calendars = { weekday: [], holiday: [] };
const unknown = { types: new Set(), calendars: new Set(), stations: new Set() };
for (const t of trains) {
  const cal = t["odpt:calendar"] ?? "";
  const c = /Weekday/.test(cal) ? "weekday" : /Holiday|Saturday/.test(cal) ? "holiday" : null;
  if (!c) {
    unknown.calendars.add(cal);
    continue;
  }
  const typeKey = (t["odpt:trainType"] ?? "").split(".").pop();
  const type = TYPES[typeKey];
  if (!type) {
    unknown.types.add(t["odpt:trainType"]);
    continue;
  }
  const times = Array(27).fill(null);
  let prev = -1;
  const order = [];
  for (const o of t["odpt:trainTimetableObject"] ?? []) {
    const st = o["odpt:departureStation"] ?? o["odpt:arrivalStation"];
    const tm = o["odpt:departureTime"] ?? o["odpt:arrivalTime"];
    const i = indexOf.get(st);
    if (i === undefined) {
      if (st) unknown.stations.add(st); // through-running beyond the line
      continue;
    }
    let m = toMin(tm);
    if (m < 180) m += 1440; // after midnight belongs to the service day
    if (m < prev) m += 1440;
    prev = m;
    times[i] = m;
    order.push(i);
  }
  if (order.length < 2) continue;
  const dir = order[order.length - 1] < order[0] ? "up" : "down";
  const destId = (t["odpt:destinationStation"] ?? [])[0];
  const dest = nameOf.get(destId) ?? (destId ? destId.split(".").pop() : "");
  calendars[c].push({ id: t["odpt:trainNumber"] ?? t["owl:sameAs"], type, dir, dest, times });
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
    name: "Public Transportation Open Data Center (ODPT), Tokyu Corporation",
    url: "https://www.odpt.org/",
    license: "ODPT Basic License (check the dataset's terms before release)",
    retrieved: new Date().toISOString().slice(0, 10),
  },
  calendars,
};
mkdirSync(new URL(".", OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out) + "\n");

console.log(`dt.json: ${calendars.weekday.length} weekday + ${calendars.holiday.length} holiday trains`);
if (unknown.types.size) console.warn("Skipped unknown train types:", [...unknown.types]);
if (unknown.calendars.size) console.warn("Skipped unknown calendars:", [...unknown.calendars]);
if (unknown.stations.size) console.log(`Ignored ${unknown.stations.size} stations off the line (through-running).`);
if (diffs.size) {
  console.warn("Stopping patterns differ from src/lib/lines.ts (train count):");
  for (const [k, n] of [...diffs].sort((a, b) => b[1] - a[1])) console.warn(`  ${k}: ${n}`);
} else console.log("Stopping patterns match src/lib/lines.ts.");
