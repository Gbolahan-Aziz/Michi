import type { StationGuide, Route, GuideStep } from "../data/stations";
import type { UnmappedStation } from "../data/stations";
import { Phrase, SignChip, VerifyBadge } from "./ui";

// ---------------------------------------------------------------------------
// Platform diagram: cars in the order you see them (official B3 map: 中央林間
// on the left, 押上 on the right), with every escalator/lift under its car.

export function PlatformDiagram({ guide, pick }: { guide: StationGuide; pick: number[] }) {
  const { cars, features } = guide.platform;
  const col = (car: number) => cars - car + 1; // car 10 -> column 1
  const grid = { gridTemplateColumns: `repeat(${cars}, 1fr)` };
  const picked = (f: { nearCars: number[] }) => f.nearCars.some((c) => pick.includes(c));
  return (
    <figure className="platform" style={{ margin: 0 }} aria-label={`Platform diagram. Ride car ${pick.join(" or ")}.`}>
      <div className="ends" aria-hidden="true">
        <span>← 中央林間</span>
        <span>押上 →</span>
      </div>
      <div className="cars" style={grid} aria-hidden="true">
        {Array.from({ length: cars }, (_, i) => cars - i).map((car) => (
          <div key={car} className={`car${pick.includes(car) ? " pick" : ""}`}>
            {car}
          </div>
        ))}
      </div>
      <div className="feats" style={grid} aria-hidden="true">
        {features.map((f, i) => {
          const cols = f.nearCars.map(col);
          // Two escalators side by side to the same place: label once.
          const repeat = i > 0 && features[i - 1].short === f.short;
          return (
            <div
              key={i}
              className={`feat${picked(f) ? " pick" : ""}`}
              style={{ gridColumn: `${Math.min(...cols)} / ${Math.max(...cols) + 1}`, gridRow: 1 }}
              title={`${f.to.ja} · ${f.to.en}`}
            >
              <span>{f.kind === "up" ? "⬆" : f.kind === "down" ? "⬇" : "🛗"}</span>
              <b>{repeat ? "" : f.short}</b>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

// ---------------------------------------------------------------------------

function Step({ step, n, state, onPick, route, mapUrl }: { step: GuideStep; n: number; state: "past" | "now" | "next"; onPick: () => void; route: Route; mapUrl: string }) {
  const unverified = step.verification === "unverified";
  return (
    <li style={{ listStyle: "none" }}>
      <button className={`istep ${state}`} onClick={onPick} aria-current={state === "now" ? "step" : undefined}>
        <div className="n">{state === "past" ? "✓" : n}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="say">{step.say}</div>
          <div className="meta">
            {step.sign && <SignChip ja={step.sign.ja} en={step.sign.en} />}
            <span className="chip muted">{step.floor}</span>
            <VerifyBadge v={step.verification} field={!!step.fieldVerified} />
          </div>
          {state === "now" && step.note && <div className="note">{step.note}</div>}
          {state === "now" && !step.photo && !unverified && (
            <div className="photo-slot">
              <span aria-hidden="true">📷</span> Real photo of this sign coming after the on-site check
            </div>
          )}
        </div>
      </button>
      {state === "now" && unverified && (
        <div className="card fallback stack" style={{ marginTop: 8 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>I haven't checked this part yet, so I won't guess.</div>
          <Phrase ja={route.ask.ja} en={route.ask.en} />
          <a className="cta ghost small" href={mapUrl} target="_blank" rel="noopener noreferrer">
            Open the official station map ↗
          </a>
        </div>
      )}
    </li>
  );
}

export function RouteSteps({ guide, route, at, onAt }: { guide: StationGuide; route: Route; at: number; onAt: (i: number) => void }) {
  return (
    <ol className="steps" style={{ margin: 0, padding: 0 }}>
      {route.steps.map((s, i) => (
        <Step
          key={s.id}
          step={s}
          n={i + 1}
          state={i < at ? "past" : i === at ? "now" : "next"}
          onPick={() => onAt(i)}
          route={route}
          mapUrl={guide.fallback.mapUrl}
        />
      ))}
    </ol>
  );
}

export function BoardCars({ guide, route }: { guide: StationGuide; route: Route }) {
  if (!route.boardCars) return null;
  const { cars, verification } = route.boardCars;
  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 20 }}>
          Ride car {cars.join("–")}
        </div>
        <VerifyBadge v={verification} />
      </div>
      <PlatformDiagram guide={guide} pick={cars} />
    </div>
  );
}

export function RoutePicker({ guide, value, onChange }: { guide: StationGuide; value: string; onChange: (id: string) => void }) {
  return (
    <div className="picker" role="group" aria-label="Where are you going in the station?">
      {guide.routes.map((r) => (
        <button key={r.id} aria-pressed={r.id === value} onClick={() => onChange(r.id)}>
          <span aria-hidden="true">{r.emoji}</span> {r.label}
        </button>
      ))}
    </div>
  );
}

/** A station we haven't mapped: say so plainly, and give the honest fallback. */
export function UnmappedStationCard({ station, askJa, askEn, exiting = false }: { station: UnmappedStation; askJa: string; askEn: string; exiting?: boolean }) {
  return (
    <>
      <div className="card fallback stack">
        <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.35 }}>
          I don't have checked directions inside {station.name.en} yet, so I won't guess the turns.
        </div>
        <div style={{ color: "var(--ink-soft)", fontWeight: 700, fontSize: 13, lineHeight: 1.4 }}>
          {exiting ? "Follow the overhead exit signs (出口)." : "Follow the overhead signs to the platform shown below."} If you're unsure, show staff this card.
        </div>
        <a className="cta ghost small" href={station.officialMapIndex} target="_blank" rel="noopener noreferrer">
          Find the official station map ↗
        </a>
      </div>
      <Phrase ja={askJa} en={askEn} />
    </>
  );
}
