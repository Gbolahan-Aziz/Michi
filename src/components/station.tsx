import { useState } from "react";
import type { GuideStep, Route, StationGuide, UnmappedStation } from "../data/stations";
import { Phrase, SignChip } from "./ui";

// ---------------------------------------------------------------------------
// Pictograms. Big, simple, colour-coded: they carry the instruction, the words
// only confirm it.

export type Pict = GuideStep["icon"] | "ask";

export function Pictogram({ kind, size = 84 }: { kind: Pict; size?: number }) {
  const exit = kind === "exit";
  const bg = exit ? "#FFD400" : kind === "jr" ? "#1F9E3A" : kind === "ask" ? "var(--joy)" : "var(--mode)";
  const fg = exit || kind === "ask" ? "#211F45" : "#fff";
  const p = { fill: "none", stroke: fg, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const icon = {
    up: <path {...p} d="M6 26h7l12-14h5M24 10h7v7" />,
    down: <path {...p} d="M6 10h7l12 14h5M24 26h7v-7" />,
    gate: <path {...p} d="M8 30V12M28 30V12M8 18h8M28 18h-8M18 6v4" />,
    exit: <path {...p} d="M8 6h12v24H8zM20 18h11M27 14l4 4-4 4" />,
    train: (
      <>
        <rect {...p} x="9" y="5" width="18" height="21" rx="5" />
        <path {...p} d="M9 17h18M13 31l3-5M23 31l-3-5" />
      </>
    ),
    walk: (
      <>
        <circle {...p} cx="19" cy="6" r="2" />
        <path {...p} d="M17 31l2-9-4-3 2-7 5 5 4 1M12 31l3-7" />
      </>
    ),
    jr: (
      <text x="18" y="24" textAnchor="middle" fontFamily="Baloo 2, sans-serif" fontWeight="800" fontSize="15" fill={fg}>
        JR
      </text>
    ),
    ask: <path {...p} d="M13 13a5 5 0 1 1 7 4.6c-1.3.6-2 1.4-2 2.9V22M18 28v.1" />,
  }[kind];
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flex: "0 0 auto",
        boxShadow: "0 10px 22px rgba(33,31,69,.16)",
      }}
    >
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 36 36">
        {icon}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Platform diagram: cars as you see them (中央林間 left, 押上 right, per the
// official B3 map). Only the cars you want are coloured.

export function PlatformDiagram({ guide, pick }: { guide: StationGuide; pick: number[] }) {
  const { cars, features } = guide.platform;
  const col = (car: number) => cars - car + 1;
  const grid = { gridTemplateColumns: `repeat(${cars}, 1fr)` };
  const hit = features.filter((f) => f.kind !== "lift" && f.nearCars.some((c) => pick.includes(c)));
  return (
    <figure className="platform" style={{ margin: 0 }} aria-label={`Ride car ${pick.join(" or ")}.`}>
      <div className="cars" style={grid} aria-hidden="true">
        {Array.from({ length: cars }, (_, i) => cars - i).map((car) => (
          <div key={car} className={`car${pick.includes(car) ? " pick" : ""}`}>
            {car}
          </div>
        ))}
      </div>
      <div className="feats" style={grid} aria-hidden="true">
        {hit.map((f, i) => {
          const cols = f.nearCars.map(col);
          return (
            <div key={i} className="feat pick" style={{ gridColumn: `${Math.min(...cols)} / ${Math.max(...cols) + 1}`, gridRow: 1 }}>
              {f.kind === "up" ? "⬆" : "⬇"}
            </div>
          );
        })}
      </div>
    </figure>
  );
}

export function RideCars({ guide, cars }: { guide?: StationGuide; cars: number[] }) {
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 22 }}>Car {cars.join("–")}</div>
        <span className="chip ok" title="From the official platform diagram">
          ✓
        </span>
      </div>
      {guide && <PlatformDiagram guide={guide} pick={cars} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// One step, big. Detail only on tap. Unchecked steps say so and offer staff.

export function FocusStep({ step, route, mapUrl }: { step: GuideStep; route: Route; mapUrl: string }) {
  const [more, setMore] = useState(false);
  const [ask, setAsk] = useState(false);
  const unsure = step.verification === "unverified";
  return (
    <div className="card focus">
      <div className="row" style={{ gap: 16 }}>
        <Pictogram kind={unsure ? "ask" : step.icon} />
        <div style={{ minWidth: 0 }}>
          <div className="big">{step.short}</div>
          <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            <span className="chip muted">{step.floor}</span>
            {unsure ? (
              <span className="chip warn">Not checked</span>
            ) : (
              <span className="chip ok" title="From the official station map">
                ✓
              </span>
            )}
          </div>
        </div>
      </div>
      {step.sign && (
        <div style={{ marginTop: 14 }}>
          <SignChip ja={step.sign.ja} en={step.sign.en} big />
        </div>
      )}
      {unsure ? (
        ask ? (
          <div className="stack" style={{ marginTop: 12 }}>
            <Phrase ja={route.ask.ja} en={route.ask.en} />
            <a className="link" href={mapUrl} target="_blank" rel="noopener noreferrer">
              Official map ↗
            </a>
          </div>
        ) : (
          <button className="cta ghost small" style={{ marginTop: 12, background: "var(--warn-soft)" }} onClick={() => setAsk(true)}>
            🙋 Ask staff
          </button>
        )
      ) : (
        <>
          <button className="more" onClick={() => setMore((m) => !m)} aria-expanded={more}>
            {more ? "Less" : "More"} ⓘ
          </button>
          {more && (
            <div className="note">
              {step.say}
              {step.note && <> {step.note}</>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function StepDots({ n, at }: { n: number; at: number }) {
  return (
    <div className="progress" style={{ justifyContent: "center" }} aria-label={`Step ${at + 1} of ${n}`}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i < at ? "done" : i === at ? "now" : ""} />
      ))}
    </div>
  );
}

export function RoutePicker({ guide, value, onChange }: { guide: StationGuide; value: string; onChange: (id: string) => void }) {
  return (
    <div className="picker" role="group" aria-label="Where to in the station?">
      {guide.routes.map((r) => (
        <button key={r.id} aria-pressed={r.id === value} onClick={() => onChange(r.id)}>
          {r.emoji} {r.label}
        </button>
      ))}
    </div>
  );
}

/** A station we haven't mapped: say it in one line, offer staff. */
export function NotMapped({ station, askJa, askEn }: { station: UnmappedStation; askJa: string; askEn: string }) {
  const [ask, setAsk] = useState(false);
  return ask ? (
    <div className="stack">
      <Phrase ja={askJa} en={askEn} />
      <a className="link" href={station.officialMapIndex} target="_blank" rel="noopener noreferrer">
        Official map ↗
      </a>
    </div>
  ) : (
    <button className="card row" style={{ border: 0, textAlign: "left", width: "100%", font: "inherit", color: "inherit" }} onClick={() => setAsk(true)}>
      <Pictogram kind="ask" size={44} />
      <div style={{ flex: 1, fontWeight: 800 }}>No station map yet</div>
      <span className="chip warn">Ask staff ›</span>
    </button>
  );
}
