import type { BusLeg, StationLeg, TrainLeg, Trip, WalkLeg } from "../lib/journey";
import { href, navigate } from "../lib/router";
import { directionsUrl } from "../lib/googleMaps";
import { useSignals } from "../lib/confidence";
import { useNotify } from "../lib/alerts";
import { useAutoAdvance } from "../lib/auto";
import { lines, run, service, station, type Line, type ServiceId } from "../lib/lines";
import { best, departures, minsUntil } from "../lib/departures";
import { stationGuide, stationName, unmappedStation } from "../data/stations";
import { FocusStep, NotMapped, RoutePicker, StepDots } from "../components/station";
import { DeparturesBoard, ServiceBadge, useNow } from "../components/departures";
import { Icon } from "../components/icons";
import { LockAlert } from "../components/lock";
import { AutoBar, Eyebrow, Hint, Michi, Phrase, Screen, SignPanel, Title, TopBar } from "../components/ui";

// Every screen: one action, ≤ 3-word headline, the thing to match, one button.
// With Auto on (simulated sensors), screens that wait for the world move on by
// themselves; the button stays as a backup.

const WALK_MS = 6000;
const RIDE_MS = 7000;

type Stop = Line["stations"][number];

interface LegProps<L> {
  trip: Trip;
  index: number;
  leg: L;
  phase?: string;
}

const nextHref = (trip: Trip, i: number) =>
  i + 1 < trip.legs.length ? href({ name: "go", trip: trip.id, leg: i + 1 }) : href({ name: "done", trip: trip.id });
const backHref = (trip: Trip, i: number) =>
  i === 0 ? href({ name: "plan", trip: trip.id }) : href({ name: "go", trip: trip.id, leg: i - 1 });
const phaseHref = (trip: Trip, i: number, phase: string) => href({ name: "go", trip: trip.id, leg: i, phase });

function Bar({ trip, index }: { trip: Trip; index: number }) {
  return <TopBar back={backHref(trip, index)} progress={{ at: index, of: trip.legs.length }} />;
}

// --- WALK ----------------------------------------------------------------------

export function WalkScreen({ trip, index, leg }: LegProps<WalkLeg>) {
  const next = nextHref(trip, index);
  const auto = useAutoAdvance(next, WALK_MS);
  useNotify(`${leg.minutes} minute walk.`);
  return (
    <Screen mode="walk" label={`Walk to ${leg.to.name}`}>
      <Bar trip={trip} index={index} />
      <Michi pose="pointing" />
      <Title sub={leg.to.name}>{leg.minutes} min walk</Title>
      <div className="grow" />
      <a className="cta google" href={directionsUrl(leg.to.query)} target="_blank" rel="noopener noreferrer">
        Google Maps <Icon name="external" size={18} />
      </a>
      <a className="cta ghost small" href={next}>
        <AutoBar on={auto} ms={WALK_MS} />
        <Icon name="bell" size={18} /> {auto ? "Arriving…" : "Simulate arrival"}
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

  const [pr, ps] = (phase ?? "").split(":");
  const route = guide && (guide.routes.find((r) => r.id === pr) ?? guide.routes.find((r) => r.id === leg.routeId) ?? guide.routes[0]);
  const first = route?.steps[0]?.id === "get-off" && trip.legs[index - 1]?.kind === "train" ? 1 : 0;
  const steps = route?.steps.slice(first) ?? [];
  const at = Math.min(Math.max(Number(ps) || 0, 0), Math.max(steps.length - 1, 0));
  const step = steps[at];

  useNotify(
    step
      ? step.verification === "unverified"
        ? "Not checked here. Ask staff."
        : step.short
      : train
        ? `Follow signs for ${train.toward}.`
        : "Follow the exit signs.",
  );

  if (!guide || !route || !step) {
    const st = unmappedStation(leg.stationId);
    return (
      <Screen mode="train" label={`${name.en} Station`}>
        <Bar trip={trip} index={index} />
        <Eyebrow icon="station">{name.en}</Eyebrow>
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

  const go = (rid: string, i: number) => navigate({ name: "go", trip: trip.id, leg: index, phase: `${rid}:${i}` });
  const last = at === steps.length - 1;

  return (
    <Screen mode="train" label={`Inside ${guide.name.en} Station`}>
      <Bar trip={trip} index={index} />
      <RoutePicker guide={guide} value={route.id} onChange={(id) => go(id, 0)} />
      <StepDots n={steps.length} at={at} />
      <FocusStep key={`${route.id}:${at}`} step={step} route={route} mapUrl={guide.fallback.mapUrl} />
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
  const [step, sid] = phase.split(":") as [string, ServiceId | undefined];
  if (step === "board" || !sid) return <Board trip={trip} index={index} leg={leg} />;

  const line = lines[leg.line];
  const sv = service(line, sid);
  const r = run(line, sv, leg.from, leg.to);
  const to = station(line, leg.to);
  const ph = (p: string) => phaseHref(trip, index, `${p}:${sid}`);

  if (step === "check") return <Check trip={trip} index={index} badge={sv} next={r.nextStop} color={line.color} rideHref={ph("ride")} />;
  if (step === "ride") return <Ride trip={trip} index={index} stops={r.stops} minutes={r.minutes} offHref={ph("off")} />;
  return <GetOff trip={trip} index={index} leg={leg} to={to} color={line.color} rideHref={ph("ride")} />;
}

function Board({ trip, index, leg }: { trip: Trip; index: number; leg: TrainLeg }) {
  const line = lines[leg.line];
  const to = station(line, leg.to);
  const now = useNow();
  const board = departures(line, leg.from, leg.to, now);
  const pick = best(board.deps);
  useNotify(pick && `Fastest: ${pick.service.en}, in ${minsUntil(pick.departs, now)} minutes.`);
  return (
    <Screen mode="train" label="Next trains">
      <Bar trip={trip} index={index} />
      <Title
        sub={
          <>
            to <span lang="ja">{to.ja}</span> {to.en}
          </>
        }
      >
        Next trains
      </Title>
      <DeparturesBoard board={board} now={now} onPick={(id) => navigate({ name: "go", trip: trip.id, leg: index, phase: `check:${id}` })} />
      <Hint>
        Tap the train you board · {board.kind === "sample" ? "sample times" : "timetable"}
        {board.last && ` · last ${board.last}`}
      </Hint>
    </Screen>
  );
}

function Check({
  trip,
  index,
  badge,
  next,
  color,
  rideHref,
}: {
  trip: Trip;
  index: number;
  badge: { ja: string; en: string; color: string };
  next: Stop;
  color: string;
  rideHref: string;
}) {
  useNotify(`Next stop should be ${next.en}.`);
  return (
    <Screen mode="train" label="Right train?">
      <Bar trip={trip} index={index} />
      <ServiceBadge ja={badge.ja} en={badge.en} color={badge.color} />
      <Title>Next stop?</Title>
      <SignPanel code={{ code: next.code, color }} ja={next.ja} en={next.en} />
      <div className="grow" />
      <a className="cta" href={rideHref}>
        <Icon name="check" /> Yes
      </a>
      <a className="cta ghost small" href="#/help/wrong-train">
        <Icon name="x" /> No
      </a>
    </Screen>
  );
}

function Ride({ trip, index, stops, minutes, offHref }: { trip: Trip; index: number; stops: number; minutes: number; offHref: string }) {
  const auto = useAutoAdvance(offHref, RIDE_MS);
  useNotify("Relax. I'll tell you when to get off.");
  return (
    <Screen mode="train" label="On the train">
      <Bar trip={trip} index={index} />
      <Michi pose="happy" />
      <Title>Relax</Title>
      <div className="stat">
        <div>
          <b>{stops}</b>
          <span>stops</span>
        </div>
        <div>
          <b>{minutes}</b>
          <span>min</span>
        </div>
        <div>
          <b>
            <Icon name="bell" size={22} />
          </b>
          <span>alarm on</span>
        </div>
      </div>
      <div className="grow" />
      <a className="cta ghost small" href={offHref}>
        <AutoBar on={auto} ms={RIDE_MS} />
        {auto ? "Arriving…" : "Simulate: arriving"}
      </a>
    </Screen>
  );
}

/** Get-off moment. Confidence picks: command / check together / counting. */
function GetOff({
  trip,
  index,
  leg,
  to,
  color,
  rideHref,
}: {
  trip: Trip;
  index: number;
  leg: TrainLeg;
  to: Stop;
  color: string;
  rideHref: string;
}) {
  const { confidence } = useSignals();
  const after = nextHref(trip, index);
  const sign = <SignPanel code={{ code: to.code, color }} ja={to.ja} en={to.en} />;
  const change = !!leg.changeFor;
  const word = change ? "Change here!" : "Get off!";

  useNotify(
    confidence === "high"
      ? `${change ? "Change here" : "Get off now"}. ${to.en}.`
      : confidence === "low"
        ? `Is this ${to.en}? Check the sign.`
        : "One more stop.",
    confidence === "high" ? "urgent" : "nudge",
  );

  if (confidence === "high")
    return (
      <Screen mode="bus" label="Get off now">
        <LockAlert title={`${change ? "Change at" : "Get off at"} ${to.en}`} body={`${to.ja} · ${to.code} · next stop`} />
        <Bar trip={trip} index={index} />
        <div className="alertwrap">
          <div className="ring" />
          <div className="ring" />
          <div className="ring" />
          <Michi pose="alert" />
        </div>
        <Title huge>{word}</Title>
        {sign}
        {leg.warn && (
          <div className="warnline">
            <Icon name="warn" size={18} /> {leg.warn}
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
        <LockAlert title={`Next: ${to.en}?`} body="Check the sign" />
        <Bar trip={trip} index={index} />
        <Eyebrow icon="weak">Weak signal</Eyebrow>
        <Title>Is it this?</Title>
        {sign}
        <div className="grow" />
        <a className="cta" href={after}>
          <Icon name="check" /> Yes, I'm off
        </a>
        <a className="cta ghost small" href={rideHref}>
          Not yet
        </a>
      </Screen>
    );

  return (
    <Screen mode="train" label="Counting stops">
      <Bar trip={trip} index={index} />
      <Eyebrow icon="offline">No signal · counting</Eyebrow>
      <Title>1 more stop</Title>
      {sign}
      <div className="grow" />
      <a className="cta" href={after}>
        I see it, I'm off
      </a>
    </Screen>
  );
}

// --- BUS: your bus -> ride -> press stop ----------------------------------------

export function BusScreen({ trip, index, leg, phase = "stand" }: LegProps<BusLeg>) {
  if (phase === "ride") return <BusRide trip={trip} index={index} leg={leg} />;
  if (phase === "stop") return <BusStop trip={trip} index={index} leg={leg} />;
  return <BusStand trip={trip} index={index} leg={leg} />;
}

function BusStand({ trip, index, leg }: LegProps<BusLeg>) {
  useNotify(`Bus ${leg.route}. Wait at stand ${leg.stand}.`);
  return (
    <Screen mode="bus" label={`Bus ${leg.route}`}>
      <Bar trip={trip} index={index} />
      <Title sub="sample data">Your bus</Title>
      <SignPanel num={leg.route} numColor="var(--bus-ink)" ja={leg.headsignJa} en={leg.headsign} />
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

function BusRide({ trip, index, leg }: LegProps<BusLeg>) {
  const stopHref = phaseHref(trip, index, "stop");
  const auto = useAutoAdvance(stopHref, RIDE_MS);
  useNotify("Relax. I'll tell you when to press stop.");
  return (
    <Screen mode="bus" label="On the bus">
      <Bar trip={trip} index={index} />
      <Michi pose="happy" />
      <Title sub={leg.alight}>Relax</Title>
      <div className="stat">
        <div>
          <b>{leg.minutes}</b>
          <span>min</span>
        </div>
        <div>
          <b>
            <Icon name="bell" size={22} />
          </b>
          <span>alarm on</span>
        </div>
      </div>
      <div className="grow" />
      <a className="cta ghost small" href={stopHref}>
        <AutoBar on={auto} ms={RIDE_MS} />
        {auto ? "Arriving…" : "Simulate: arriving"}
      </a>
    </Screen>
  );
}

function BusStop({ trip, index, leg }: LegProps<BusLeg>) {
  useNotify("Press the stop button now.", "urgent");
  return (
    <Screen mode="bus" label="Press stop">
      <LockAlert title="Press STOP" body={`Next: ${leg.alight} · ${leg.alightJa}`} />
      <Bar trip={trip} index={index} />
      <div className="alertwrap">
        <div className="ring" />
        <div className="ring" />
        <div className="ring" />
        <Michi pose="pointing" />
      </div>
      <Title huge sub={leg.alight}>
        Press STOP
      </Title>
      <div className="grow" />
      <a className="cta" href={nextHref(trip, index)}>
        I'm off
      </a>
    </Screen>
  );
}
