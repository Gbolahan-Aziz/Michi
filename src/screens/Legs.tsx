import type { BusLeg, StationLeg, TrainLeg, Trip, WalkLeg } from "../lib/journey";
import { href, navigate } from "../lib/router";
import { directionsUrl } from "../lib/googleMaps";
import { useSignals } from "../lib/confidence";
import { stationGuide, stationName, unmappedStation } from "../data/stations";
import { FocusStep, NotMapped, RideCars, RoutePicker, StepDots } from "../components/station";
import { Eyebrow, Michi, Phrase, Screen, SignPanel, Title, TopBar } from "../components/ui";

// Rule for every screen here: one action, a headline of ≤ 4 words, the sign to
// match, one big button. Anything else hides behind a tap.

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

// --- WALK: Google Maps does this. Michi waits and takes over on arrival. -----

export function WalkScreen({ trip, index, leg }: LegProps<WalkLeg>) {
  return (
    <Screen mode="walk" label={`Walk to ${leg.to.name}`}>
      <Bar trip={trip} index={index} />
      <Michi pose="pointing" />
      <Title sub={leg.to.name}>Walk {leg.minutes} min</Title>
      <div className="grow" />
      <a className="cta google" href={directionsUrl(leg.to.query)} target="_blank" rel="noopener noreferrer">
        Google Maps ↗
      </a>
      <div className="row" style={{ justifyContent: "center", gap: 8, fontWeight: 800, fontSize: 13, color: "var(--ink-soft)" }}>
        <span aria-hidden="true">🔔</span> I'll ping you on arrival
      </div>
      <a className="cta ghost small" href={nextHref(trip, index)}>
        Simulate arrival
      </a>
    </Screen>
  );
}

// --- STATION ---------------------------------------------------------------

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
        {train ? (
          <>
            <Title sub="Tap your IC card, then follow this sign">Find platform</Title>
            <SignPanel num={train.platform} ja={train.towardJa} en={train.toward} />
          </>
        ) : (
          <>
            <Title sub="Follow the yellow signs">Exit</Title>
            <SignPanel ja="出口" en="Exit" />
          </>
        )}
        <div className="grow" />
        {st && (
          <NotMapped
            station={st}
            askJa={train ? `${train.towardJa}方面のホームはどこですか？` : "出口はどこですか？"}
            askEn={train ? `Where is the platform for ${train.toward}?` : "Where is the exit?"}
          />
        )}
        <a className="cta" href={nextHref(trip, index)}>
          {train ? "I'm on the platform" : "I'm out"}
        </a>
      </Screen>
    );
  }

  const [pr, ps] = (phase ?? "").split(":");
  const route = guide.routes.find((r) => r.id === pr) ?? guide.routes.find((r) => r.id === leg.routeId) ?? guide.routes[0];
  // The train leg already did "get off", so start after it.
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

// --- TRAIN: board -> check -> ride -> off [-> switch] ------------------------

export function TrainScreen({ trip, index, leg, phase = "board" }: LegProps<TrainLeg>) {
  const ph = (p: string) => phaseHref(trip, index, p);

  if (phase === "check")
    return (
      <Screen mode="train" label="Right train?">
        <Bar trip={trip} index={index} />
        <Michi pose="calm" small />
        <Title sub="Check the screen above the doors">Next stop?</Title>
        <SignPanel ja={leg.nextStopJa} en={leg.nextStop} />
        <div className="grow" />
        <a className="cta" href={ph("ride")}>
          Yes ✓
        </a>
        <a className="cta ghost small" href="#/help/wrong-train">
          No / not sure
        </a>
      </Screen>
    );

  if (phase === "ride")
    return (
      <Screen mode="train" label="On the train">
        <Bar trip={trip} index={index} />
        <Michi pose="happy" />
        <Title sub="I'll tell you when">Relax</Title>
        <div className="stat">
          <div>
            <b>{leg.stops}</b>
            <span>stops</span>
          </div>
          <div>
            <b>{leg.minutes}</b>
            <span>min</span>
          </div>
          <div>
            <b>🔔</b>
            <span>alarm on</span>
          </div>
        </div>
        <div className="grow" />
        <a className="cta ghost small" href={ph("off")}>
          Simulate: arriving
        </a>
      </Screen>
    );

  if (phase === "off") return <GetOff trip={trip} index={index} leg={leg} />;

  if (phase === "switch" && leg.transfer) {
    const t = leg.transfer;
    return (
      <Screen mode="train" label="Switch trains">
        <Bar trip={trip} index={index} />
        <Title sub={t.station}>Switch trains</Title>
        <SignPanel ja={t.takeServiceJa} en={`✓ ${t.takeService}`} />
        <div className="row" style={{ justifyContent: "center", gap: 8, fontWeight: 800, color: "var(--sos)" }}>
          <span lang="ja" style={{ textDecoration: "line-through", fontSize: 18 }}>
            {leg.serviceJa}
          </span>
          ✗ not {leg.service.toLowerCase()}
        </div>
        <div className="grow" />
        <a className="cta" href={nextHref(trip, index)}>
          I'm on
        </a>
      </Screen>
    );
  }

  const guide = leg.alightStationId ? stationGuide(leg.alightStationId) : undefined;
  return (
    <Screen mode="train" label={`Board to ${leg.toward}`}>
      <Bar trip={trip} index={index} />
      <Title sub={`${leg.service} · ${leg.stops} stops`}>Board</Title>
      <SignPanel num={leg.platform} ja={`${leg.serviceJa}  ${leg.towardJa}`} en={`${leg.service} · ${leg.toward}`} />
      {leg.boardCars && <RideCars guide={guide} cars={leg.boardCars.cars} />}
      <div className="grow" />
      <a className="cta" href={ph("check")}>
        I'm on
      </a>
    </Screen>
  );
}

/** Get-off moment. Confidence picks: command / check together / counting. */
function GetOff({ trip, index, leg }: { trip: Trip; index: number; leg: TrainLeg }) {
  const { confidence } = useSignals();
  const after = leg.transfer ? phaseHref(trip, index, "switch") : nextHref(trip, index);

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
        <Title size={44}>Get off!</Title>
        <SignPanel ja={leg.alightJa} en={leg.alight} />
        {leg.getOffNote && (
          <div className="row" style={{ justifyContent: "center", gap: 8, fontWeight: 800, fontSize: 13.5 }}>
            ⚠️ Not the last stop
          </div>
        )}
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
        <Michi pose="unsure" small />
        <Title sub="Weak signal. Check the screen.">Is it this?</Title>
        <SignPanel ja={leg.alightJa} en={leg.alight} />
        <div className="grow" />
        <a className="cta" href={after}>
          Yes, getting off
        </a>
        <a className="cta ghost small" href={phaseHref(trip, index, "ride")}>
          Not yet
        </a>
      </Screen>
    );

  return (
    <Screen mode="train" label="Counting stops">
      <Bar trip={trip} index={index} />
      <Michi pose="calm" small />
      <Title sub="No signal. Counting stops.">1 more stop</Title>
      <SignPanel ja={leg.alightJa} en={leg.alight} />
      <div className="grow" />
      <a className="cta" href={after}>
        I see it, I'm off
      </a>
    </Screen>
  );
}

// --- BUS ---------------------------------------------------------------------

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
        <Title sub={leg.alight} size={40}>
          Press STOP
        </Title>
        <div className="grow" />
        <a className="cta" href={nextHref(trip, index)}>
          I'm off
        </a>
      </Screen>
    );

  return (
    <Screen mode="bus" label={`Bus ${leg.route}`}>
      <Bar trip={trip} index={index} />
      <Title sub={`${leg.stand} · sample data`}>Your bus</Title>
      <SignPanel num={leg.route} numColor="var(--bus)" ja={leg.headsignJa} en={leg.headsign} />
      <div className="stat">
        <div>
          <b>Front</b>
          <span>get on</span>
        </div>
        <div>
          <b>{leg.fare}</b>
          <span>or IC card</span>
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
