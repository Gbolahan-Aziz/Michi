import type { BusLeg, StationLeg, TrainLeg, Trip, WalkLeg } from "../lib/journey";
import { href, navigate } from "../lib/router";
import { directionsUrl } from "../lib/googleMaps";
import { useSignals } from "../lib/confidence";
import { lines, run, service, station, type ServiceId } from "../lib/lines";
import { stationGuide, stationName, unmappedStation } from "../data/stations";
import { FocusStep, NotMapped, RoutePicker, StepDots } from "../components/station";
import { DeparturesBoard, ServiceBadge } from "../components/departures";
import { Eyebrow, Michi, Phrase, Screen, SignPanel, Title, TopBar } from "../components/ui";

// Every screen: one action, ≤ 3-word headline, the thing to match, one button.

interface LegProps<L> {
  trip: Trip;
  index: number;
  leg: L;
  phase?: string;
}

const nextHref = (trip: Trip, i: number) =>
  i + 1 < trip.legs.length ? href({ name: "go", trip: trip.id, leg: i + 1 }) : href({ name: "done", trip: trip.id });
const backHref = (trip: Trip, i: number) => (i === 0 ? href({ name: "plan", trip: trip.id }) : href({ name: "go", trip: trip.id, leg: i - 1 }));
const phaseHref = (trip: Trip, i: number, phase: string) => href({ name: "go", trip: trip.id, leg: i, phase });

function Bar({ trip, index }: { trip: Trip; index: number }) {
  return <TopBar back={backHref(trip, index)} progress={{ at: index, of: trip.legs.length }} />;
}

// --- WALK ----------------------------------------------------------------------

export function WalkScreen({ trip, index, leg }: LegProps<WalkLeg>) {
  return (
    <Screen mode="walk" label={`Walk to ${leg.to.name}`}>
      <Bar trip={trip} index={index} />
      <Michi pose="pointing" />
      <Title sub={leg.to.name}>{leg.minutes} min walk</Title>
      <div className="grow" />
      <a className="cta google" href={directionsUrl(leg.to.query)} target="_blank" rel="noopener noreferrer">
        Google Maps ↗
      </a>
      <a className="cta ghost small" href={nextHref(trip, index)}>
        🔔 Simulate arrival
      </a>
    </Screen>
  );
}

// --- STATION -------------------------------------------------------------------

export function StationScreen({ trip, index, leg, phase }: LegProps<StationLeg>) {
  const guide = stationGuide(leg.stationId);
  const name = stationName(leg.stationId);
  const next = trip.legs[index + 1];
  const train = next?.kind === "train" ? next : undefined;

  if (!guide) {
    const st = unmappedStation(leg.stationId);
    return (
      <Screen mode="train" label={`${name.en} Station`}>
        <Bar trip={trip} index={index} />
        <Eyebrow>🚉 {name.en}</Eyebrow>
        <Title>{train ? "Follow" : "Exit"}</Title>
        {train ? <SignPanel ja={train.towardJa} en={train.toward} /> : <SignPanel ja="出口" en="Exit" />}
        <div className="grow" />
        {st && (
          <NotMapped
            station={st}
            askJa={train ? `${train.towardJa}方面のホームはどこですか？` : "出口はどこですか？"}
            askEn={train ? `Where is the platform for ${train.toward}?` : "Where is the exit?"}
          />
        )}
        <a className="cta" href={nextHref(trip, index)}>
          {train ? "On the platform" : "I'm out"}
        </a>
      </Screen>
    );
  }

  const [pr, ps] = (phase ?? "").split(":");
  const route = guide.routes.find((r) => r.id === pr) ?? guide.routes.find((r) => r.id === leg.routeId) ?? guide.routes[0];
  const first = route.steps[0]?.id === "get-off" && trip.legs[index - 1]?.kind === "train" ? 1 : 0;
  const steps = route.steps.slice(first);
  const at = Math.min(Math.max(Number(ps) || 0, 0), steps.length - 1);
  const go = (rid: string, i: number) => navigate({ name: "go", trip: trip.id, leg: index, phase: `${rid}:${i}` });
  const last = at === steps.length - 1;

  return (
    <Screen mode="train" label={`Inside ${guide.name.en} Station`}>
      <Bar trip={trip} index={index} />
      <RoutePicker guide={guide} value={route.id} onChange={(id) => go(id, 0)} />
      <StepDots n={steps.length} at={at} />
      <FocusStep key={`${route.id}:${at}`} step={steps[at]} route={route} mapUrl={guide.fallback.mapUrl} />
      <div className="grow" />
      {last ? (
        <a className="cta" href={nextHref(trip, index)}>
          I'm out
        </a>
      ) : (
        <button className="cta" onClick={() => go(route.id, at + 1)}>
          Next
        </button>
      )}
    </Screen>
  );
}

// --- TRAIN: next trains -> right train? -> ride -> get off ----------------------
// phase = "<step>:<service>", e.g. "check:express".

export function TrainScreen({ trip, index, leg, phase = "board" }: LegProps<TrainLeg>) {
  const line = lines[leg.line];
  const [step, sid] = phase.split(":") as [string, ServiceId | undefined];
  const to = station(line, leg.to);
  const ph = (p: string) => phaseHref(trip, index, `${p}:${sid}`);

  if (step === "board" || !sid) {
    return (
      <Screen mode="train" label="Next trains">
        <Bar trip={trip} index={index} />
        <Title sub={<>to <span lang="ja">{to.ja}</span> {to.en}</>}>Next trains</Title>
        <DeparturesBoard line={line} from={leg.from} to={leg.to} onPick={(id) => navigate({ name: "go", trip: trip.id, leg: index, phase: `check:${id}` })} />
        <div style={{ textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--ink-soft)" }}>Tap the train you board · sample times</div>
      </Screen>
    );
  }

  const sv = service(line, sid);
  const r = run(line, sv, leg.from, leg.to);

  if (step === "check")
    return (
      <Screen mode="train" label="Right train?">
        <Bar trip={trip} index={index} />
        <ServiceBadge ja={sv.ja} en={sv.en} color={sv.color} />
        <Title>Next stop?</Title>
        <SignPanel ja={r.nextStop.ja} en={r.nextStop.en} />
        <div className="grow" />
        <a className="cta" href={ph("ride")}>
          ✓ Yes
        </a>
        <a className="cta ghost small" href="#/help/wrong-train">
          ✗ No
        </a>
      </Screen>
    );

  if (step === "ride")
    return (
      <Screen mode="train" label="On the train">
        <Bar trip={trip} index={index} />
        <Michi pose="happy" />
        <Title>Relax</Title>
        <div className="stat">
          <div>
            <b>{r.stops}</b>
            <span>stops</span>
          </div>
          <div>
            <b>{r.minutes}</b>
            <span>min</span>
          </div>
          <div>
            <b>🔔</b>
            <span>alarm</span>
          </div>
        </div>
        <div className="grow" />
        <a className="cta ghost small" href={ph("off")}>
          Simulate: arriving
        </a>
      </Screen>
    );

  return <GetOff trip={trip} index={index} leg={leg} toJa={to.ja} toEn={to.en} rideHref={ph("ride")} />;
}

/** Get-off moment. Confidence picks: command / check together / counting. */
function GetOff({ trip, index, leg, toJa, toEn, rideHref }: { trip: Trip; index: number; leg: TrainLeg; toJa: string; toEn: string; rideHref: string }) {
  const { confidence } = useSignals();
  const after = nextHref(trip, index);
  const sign = <SignPanel ja={toJa} en={toEn} />;
  const word = leg.changeFor ? "Change here!" : "Get off!";

  if (confidence === "high")
    return (
      <Screen mode="bus" label="Get off now">
        <Bar trip={trip} index={index} />
        <div className="alertwrap">
          <div className="ring" />
          <div className="ring" />
          <div className="ring" />
          <Michi pose="alert" />
        </div>
        <Title size={44}>{word}</Title>
        {sign}
        {leg.warn && <div style={{ textAlign: "center", fontWeight: 800 }}>⚠️ {leg.warn}</div>}
        <div className="grow" />
        <a className="cta" href={after}>
          I'm off
        </a>
      </Screen>
    );

  if (confidence === "low")
    return (
      <Screen mode="train" label="Check together">
        <Bar trip={trip} index={index} />
        <Eyebrow>📶 Weak signal</Eyebrow>
        <Title>Is it this?</Title>
        {sign}
        <div className="grow" />
        <a className="cta" href={after}>
          ✓ Yes, I'm off
        </a>
        <a className="cta ghost small" href={rideHref}>
          Not yet
        </a>
      </Screen>
    );

  return (
    <Screen mode="train" label="Counting stops">
      <Bar trip={trip} index={index} />
      <Eyebrow>📵 No signal · counting</Eyebrow>
      <Title>1 more stop</Title>
      {sign}
      <div className="grow" />
      <a className="cta" href={after}>
        I see it, I'm off
      </a>
    </Screen>
  );
}

// --- BUS -------------------------------------------------------------------------

export function BusScreen({ trip, index, leg, phase = "stand" }: LegProps<BusLeg>) {
  if (phase === "ride")
    return (
      <Screen mode="bus" label="Press stop">
        <Bar trip={trip} index={index} />
        <div className="alertwrap">
          <div className="ring" />
          <div className="ring" />
          <div className="ring" />
          <Michi pose="pointing" />
        </div>
        <Title size={40}>Press STOP</Title>
        <div className="grow" />
        <a className="cta" href={nextHref(trip, index)}>
          I'm off
        </a>
      </Screen>
    );

  return (
    <Screen mode="bus" label={`Bus ${leg.route}`}>
      <Bar trip={trip} index={index} />
      <Title sub="sample data">Your bus</Title>
      <SignPanel num={leg.route} numColor="var(--bus)" ja={leg.headsignJa} en={leg.headsign} />
      <div className="stat">
        <div>
          <b>{leg.stand}</b>
          <span>wait here</span>
        </div>
        <div>
          <b>{leg.fare}</b>
          <span>or IC</span>
        </div>
      </div>
      <div className="grow" />
      <Phrase ja={`${leg.alightJa}に行きますか？`} en={`Does this go to ${leg.alight}?`} label="Ask the driver" />
      <a className="cta" href={phaseHref(trip, index, "ride")}>
        I'm on
      </a>
    </Screen>
  );
}
