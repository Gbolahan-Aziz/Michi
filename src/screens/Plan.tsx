import type { Leg, Trip } from "../lib/journey";
import { guideFor, modeOf } from "../lib/journey";
import { href } from "../lib/router";
import { stationGuide, stationName } from "../data/stations";
import { Screen, Title, TopBar, modeColor, modeEmoji } from "../components/ui";

function describe(leg: Leg): { t: string; s: string } {
  switch (leg.kind) {
    case "walk":
      return { t: `Walk to ${leg.to.name}`, s: `${leg.minutes} min${leg.meters ? ` · ${leg.meters} m` : ""}` };
    case "station": {
      const n = stationName(leg.stationId);
      const what = leg.purpose === "board" ? "to the platform" : leg.purpose === "exit" ? "to the exit" : "transfer";
      return { t: `Inside ${n.en} Station`, s: `Gates → ${what}` };
    }
    case "train":
      return { t: `${leg.line} · ${leg.service}`, s: `${leg.stops} stops · get off at ${leg.alight}` };
    case "bus":
      return { t: `Bus ${leg.route}`, s: `${leg.stand} · ${leg.minutes} min` };
  }
}

function Badge({ leg }: { leg: Leg }) {
  if (guideFor(leg) === "google") return <span className="chip google">Google Maps ↗</span>;
  if (leg.kind === "station") {
    return stationGuide(leg.stationId) ? <span className="chip ok">✓ Michi guide</span> : <span className="chip warn">Not mapped yet</span>;
  }
  return <span className="chip by-michi">Michi guides</span>;
}

export function Plan({ trip }: { trip: Trip }) {
  return (
    <Screen label={`Plan: ${trip.title}`}>
      <TopBar back="#/" stuck={false} />
      <Title ja={`${trip.titleJa} まで`} en={`${trip.minutes} min · ${trip.fare} · Google Maps + Michi`} size={26} />

      <ol className="stack" style={{ margin: "6px 0 0", padding: 0 }}>
        {trip.legs.map((leg, i) => {
          const d = describe(leg);
          const g = guideFor(leg);
          return (
            <li key={i} className="leg" style={{ listStyle: "none" }}>
              <div className="tile" style={{ background: g === "google" ? modeColor.gmap : modeColor[modeOf(leg)] }} aria-hidden="true">
                {leg.kind === "station" ? "🚉" : modeEmoji[modeOf(leg)]}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="t">{d.t}</div>
                <div className="s">{d.s}</div>
              </div>
              <Badge leg={leg} />
            </li>
          );
        })}
      </ol>

      <div className="card row" style={{ padding: "12px 14px" }}>
        <span style={{ fontSize: 20 }} aria-hidden="true">
          🧭
        </span>
        <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.35 }}>
          Google Maps walks you. <b>Michi</b> handles stations, trains and buses, and keeps tracking you the whole way.
        </div>
      </div>
      <div style={{ textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--ink-soft)" }}>
        Sample times and fares · last train {trip.lastTrain}
      </div>

      <div className="grow" />
      <a className="cta" href={href({ name: "go", trip: trip.id, leg: 0 })}>
        はじめる · Start →
      </a>
    </Screen>
  );
}
