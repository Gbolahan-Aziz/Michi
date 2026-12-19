import type { BusLeg, StationLeg, TrainLeg, Trip, WalkLeg } from "../lib/journey";
import { href, navigate } from "../lib/router";
import { directionsUrl } from "../lib/googleMaps";
import { useSignals } from "../lib/confidence";
import { stationGuide, stationName, unmappedStation } from "../data/stations";
import { PlatformDiagram, RoutePicker, RouteSteps, UnmappedStationCard } from "../components/station";
import { Eyebrow, Michi, Phrase, Screen, SignPanel, Title, TopBar } from "../components/ui";

interface LegProps<L> {
  trip: Trip;
  index: number;
  leg: L;
  phase?: string;
}

function nextHref(trip: Trip, index: number): string {
  return index + 1 < trip.legs.length ? href({ name: "go", trip: trip.id, leg: index + 1 }) : href({ name: "done", trip: trip.id });
}

function backHref(trip: Trip, index: number): string {
  return index === 0 ? href({ name: "plan", trip: trip.id }) : href({ name: "go", trip: trip.id, leg: index - 1 });
}

function Bar({ trip, index }: { trip: Trip; index: number }) {
  return <TopBar back={backHref(trip, index)} progress={{ at: index, of: trip.legs.length }} />;
}

const phaseHref = (trip: Trip, index: number, phase: string) => href({ name: "go", trip: trip.id, leg: index, phase });

// ---------------------------------------------------------------------------
// WALK: hand off to Google Maps. Michi keeps tracking (geofence) and takes over
// on arrival. In the app this is background GPS via Capacitor; here, simulated.

export function WalkScreen({ trip, index, leg }: LegProps<WalkLeg>) {
  const last = index === trip.legs.length - 1;
  return (
    <Screen mode="walk" label={`Walk to ${leg.to.name}`}>
      <Bar trip={trip} index={index} />
      <Eyebrow>
        <span aria-hidden="true">🚶</span> Walk · {leg.minutes} min
      </Eyebrow>
      <Michi pose="pointing" />
      <Title ja={<>Google Maps で<br />{leg.to.nameJa ?? leg.to.name}へ</>} en={`Walk to ${leg.to.name}. Google does this best.`} size={26} />
      <div className="grow" />
      <a className="cta google" href={directionsUrl(leg.to.query)} target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">📍</span> Open in Google Maps ↗
      </a>
      <div className="card row track">
        <div className="mini" aria-hidden="true">
          <div className="rt" />
          <div className="dot" />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>Michi is tracking you 🔔</div>
          <div style={{ color: "var(--ink-soft)", fontWeight: 700, fontSize: 12.5 }}>
            {last ? "I'll celebrate when you get there." : `I'll ping you the moment you reach ${leg.to.name}.`}
          </div>
        </div>
      </div>
      <a className="cta" href={nextHref(trip, index)}>
        Simulate arrival →
      </a>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// STATION: verified turn-by-turn where we have data; honest fallback where not.

export function StationScreen({ trip, index, leg, phase }: LegProps<StationLeg>) {
  const guide = stationGuide(leg.stationId);
  const name = stationName(leg.stationId);
  const nextLeg = trip.legs[index + 1];
  const train = nextLeg?.kind === "train" ? nextLeg : undefined;

  if (!guide) {
    const st = unmappedStation(leg.stationId);
    return (
      <Screen mode="train" label={`Inside ${name.en} Station`}>
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">🚉</span> Inside {name.en} <span lang="ja">{name.ja}</span>
        </Eyebrow>
        <Michi pose="unsure" small />
        {train ? (
          <>
            <Title ja="改札を通って、ホームへ" en={`Tap your IC card at the gate, then find the platform for ${train.toward}`} size={24} />
            <div className="card stack">
              <div className="label">On the overhead signs, look for</div>
              <SignPanel num={train.platform} ja={train.towardJa} en={`${train.line} · for ${train.toward}`} />
            </div>
          </>
        ) : (
          <Title ja="改札を出よう" en="Leave through the ticket gates" size={24} />
        )}
        {st && (
          <UnmappedStationCard
            station={st}
            askJa={train ? `${train.towardJa}方面のホームはどこですか？` : "出口はどこですか？"}
            askEn={train ? `Where is the platform for ${train.toward}?` : "Where is the exit?"}
            exiting={!train}
          />
        )}
        <div className="grow" />
        <a className="cta" href={nextHref(trip, index)}>
          {train ? "I'm on the platform →" : "I'm out →"}
        </a>
      </Screen>
    );
  }

  // Mapped station. phase = "<routeId>:<stepIndex>"
  const [pr, ps] = (phase ?? "").split(":");
  const route = guide.routes.find((r) => r.id === pr) ?? guide.routes.find((r) => r.id === leg.routeId) ?? guide.routes[0];
  // The train leg already handled the get-off moment, so skip that step here.
  const first = route.steps[0]?.id === "get-off" && trip.legs[index - 1]?.kind === "train" ? 1 : 0;
  const at = Math.min(Math.max(ps === undefined || ps === "" ? first : Number(ps) || 0, 0), route.steps.length - 1);
  const set = (rid: string, i: number) => navigate({ name: "go", trip: trip.id, leg: index, phase: `${rid}:${i}` });
  const lastStep = at === route.steps.length - 1;

  return (
    <Screen mode="train" label={`Inside ${guide.name.en} Station`}>
      <Bar trip={trip} index={index} />
      <Eyebrow>
        <span aria-hidden="true">🚉</span> Inside {guide.name.en} <span lang="ja">{guide.name.ja}</span>
      </Eyebrow>
      <Title ja="駅の中も迷わない" en={`${route.emoji} ${route.label}: step by step`} size={24} />
      <RoutePicker guide={guide} value={route.id} onChange={(id) => navigate({ name: "go", trip: trip.id, leg: index, phase: id })} />
      <RouteSteps guide={guide} route={route} at={at} onAt={(i) => set(route.id, i)} />
      <div className="grow" />
      <div className="dock">
        {lastStep ? (
          <a className="cta" href={nextHref(trip, index)}>
            I'm out →
          </a>
        ) : (
          <button className="cta" onClick={() => set(route.id, at + 1)}>
            Done, next step →
          </button>
        )}
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// TRAIN: board (right platform, right service, right car) -> check (cheap
// disambiguator) -> ride -> off (confidence-driven) [-> switch].

export function TrainScreen({ trip, index, leg, phase = "board" }: LegProps<TrainLeg>) {
  const ph = (p: string) => phaseHref(trip, index, p);

  if (phase === "check") {
    return (
      <Screen mode="train" label="Right train check">
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">🚃</span> Michi sensed you're moving
        </Eyebrow>
        <Michi pose="calm" small />
        <Title ja="次の駅は…？" en="Quick check: is your next stop…" size={26} />
        <SignPanel ja={leg.nextStopJa} en={leg.nextStop} />
        <p className="sub">Look at the display above the doors, or listen for the announcement.</p>
        <div className="grow" />
        <a className="cta" href={ph("ride")}>
          Yes, that's it ✓
        </a>
        <a className="cta ghost small" href="#/help/wrong-train">
          No, or I'm not sure
        </a>
      </Screen>
    );
  }

  if (phase === "ride") {
    return (
      <Screen mode="train" label="On the train">
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">🔔</span> Get-off alarm is set
        </Eyebrow>
        <Michi pose="happy" />
        <Title ja="座ってOK" en={`Relax. ${leg.stops} stops to ${leg.alight}. I'll tell you when.`} size={30} />
        <StopDots total={leg.stops} passed={0} />
        <div className="card" style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.4 }}>
          The alarm works with no signal. If I lose track underground, I'll say so and check with you.
        </div>
        <div className="grow" />
        <a className="cta" href={ph("off")}>
          Simulate: next stop is {leg.alight} →
        </a>
      </Screen>
    );
  }

  if (phase === "off") return <GetOff trip={trip} index={index} leg={leg} />;

  if (phase === "switch" && leg.transfer) {
    const t = leg.transfer;
    return (
      <Screen mode="train" label="Switch trains">
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">⇄</span> Switch at {t.station}
        </Eyebrow>
        <Title ja={`${t.takeServiceJa}に乗り換え`} en={t.note} size={26} />
        <div className="card stack">
          <div className="label">Take the train marked</div>
          <div className="row">
            <SignPanel ja={t.takeServiceJa} en={`✓ ${t.takeService}`} />
            <div style={{ textAlign: "center", fontWeight: 800, color: "var(--sos)", opacity: 0.8 }}>
              <div lang="ja" style={{ fontSize: 18, textDecoration: "line-through" }}>
                {leg.serviceJa}
              </div>
              <div style={{ fontSize: 11 }}>✗ not {leg.service}</div>
            </div>
          </div>
        </div>
        {t.samePlatform === undefined ? (
          <div className="card row">
            <span aria-hidden="true" style={{ fontSize: 22 }}>
              🪧
            </span>
            <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>
              Check the departure board for the next <span lang="ja">{t.takeServiceJa}</span>. I haven't checked which platform it uses here.
            </div>
          </div>
        ) : t.samePlatform && (
          <div className="card row">
            <span aria-hidden="true" style={{ fontSize: 22 }}>
              🧍
            </span>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Stay on this platform. No stairs needed.</div>
          </div>
        )}
        <div className="grow" />
        <a className="cta" href={nextHref(trip, index)}>
          I'm on the {t.takeService.toLowerCase()} →
        </a>
      </Screen>
    );
  }

  // board
  return (
    <Screen mode="train" label={`Board the ${leg.line}`}>
      <Bar trip={trip} index={index} />
      <Eyebrow>
        <span aria-hidden="true">🚃</span> {leg.line} · <span lang="ja">{leg.serviceJa}</span> {leg.service}
      </Eyebrow>
      <Title
        ja={leg.platform ? `${leg.platform}番線へ` : `${leg.towardJa}方面のホームへ`}
        en={leg.platform ? `Go to platform ${leg.platform}` : `Find the platform for ${leg.toward}`}
        size={28}
      />
      <div className="card stack">
        <div className="label">Match this on the train and the signs</div>
        <SignPanel num={leg.platform} ja={leg.towardJa} en={`for ${leg.toward} · ${leg.service} ${leg.serviceJa}`} />
      </div>
      {leg.boardCars && <RideCars leg={leg} />}
      <div className="grow" />
      <a className="cta" href={ph("check")}>
        乗った · I'm on →
      </a>
    </Screen>
  );
}

function RideCars({ leg }: { leg: TrainLeg }) {
  const bc = leg.boardCars!;
  const guide = leg.alightStationId ? stationGuide(leg.alightStationId) : undefined;
  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 19 }}>Ride car {bc.cars.join("–")}</div>
        {bc.verified ? <span className="chip ok">✓ Official map</span> : <span className="chip warn">Not checked yet</span>}
      </div>
      <div style={{ color: "var(--ink-soft)", fontWeight: 700, fontSize: 13 }}>It's {bc.why}.</div>
      {guide && <PlatformDiagram guide={guide} pick={bc.cars} />}
    </div>
  );
}

function StopDots({ total, passed }: { total: number; passed: number }) {
  return (
    <div className="stops" aria-label={`${total - passed} stops to go`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < passed ? "passed" : i === total - 1 ? "target" : ""} />
      ))}
    </div>
  );
}

/** The get-off moment. Confidence decides between command, check-together, and counting. */
function GetOff({ trip, index, leg }: { trip: Trip; index: number; leg: TrainLeg }) {
  const { confidence } = useSignals();
  const after = leg.transfer ? phaseHref(trip, index, "switch") : nextHref(trip, index);

  if (confidence === "high") {
    return (
      <Screen mode="bus" label="Get off now">
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">🔔</span> Now! · sure · live
        </Eyebrow>
        <div className="alertwrap">
          <div className="ring" />
          <div className="ring" />
          <div className="ring" />
          <Michi pose="alert" />
        </div>
        <Title ja="降りる！" en={<>Get off now · <span lang="ja">{leg.alightJa}</span> {leg.alight}</>} size={40} />
        {leg.getOffNote && (
          <div className="card row">
            <span aria-hidden="true" style={{ fontSize: 22 }}>
              ⚠️
            </span>
            <div style={{ fontWeight: 800, fontSize: 13.5, lineHeight: 1.35 }}>{leg.getOffNote}</div>
          </div>
        )}
        <div className="grow" />
        <a className="cta" href={after}>
          降りた · I'm off →
        </a>
      </Screen>
    );
  }

  if (confidence === "low") {
    return (
      <Screen mode="train" label="Check together">
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">📶</span> Not fully sure · weak signal
        </Eyebrow>
        <Michi pose="unsure" small />
        <Title ja="次かも？" en="Your stop may be next. Let's check together." size={30} />
        <div className="card stack">
          <div className="label">Does the next-stop display say</div>
          <SignPanel ja={leg.alightJa} en={leg.alight} />
          <div style={{ fontWeight: 700, fontSize: 13, color: "var(--ink-soft)" }}>
            Or listen for: <span lang="ja">次は{leg.alightJa}</span> (“next is {leg.alight}”)
          </div>
        </div>
        <div className="grow" />
        <a className="cta" href={after}>
          Yes, it says {leg.alight} → get off
        </a>
        <a className="cta ghost small" href={phaseHref(trip, index, "ride")}>
          Not yet
        </a>
      </Screen>
    );
  }

  return (
    <Screen mode="train" label="Signal lost: counting stops">
      <Bar trip={trip} index={index} />
      <Eyebrow>
        <span aria-hidden="true">📵</span> Signal lost underground
      </Eyebrow>
      <Michi pose="calm" small />
      <Title ja="駅を数えています" en="No GPS down here, so I'm counting stops by motion." size={26} />
      <StopDots total={leg.stops} passed={leg.stops - 1} />
      <div className="card stack">
        <div className="label">Watch the display for</div>
        <SignPanel ja={leg.alightJa} en={`${leg.alight}, about 1 stop to go`} />
      </div>
      <p className="sub">If I lose count, I'll tell you and show you how to check.</p>
      <div className="grow" />
      <a className="cta" href={after}>
        I see {leg.alight}, I'm off →
      </a>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// BUS: right stand, right bus, pay, then press stop.

export function BusScreen({ trip, index, leg, phase = "stand" }: LegProps<BusLeg>) {
  if (phase === "ride") {
    return (
      <Screen mode="bus" label="Press the stop button">
        <Bar trip={trip} index={index} />
        <Eyebrow>
          <span aria-hidden="true">🔔</span> Next stop · {leg.alight}
        </Eyebrow>
        <div className="alertwrap">
          <div className="ring" />
          <div className="ring" />
          <div className="ring" />
          <Michi pose="pointing" />
        </div>
        <Title ja="ボタンを押す！" en="Press the stop button" size={34} />
        <div className="card" style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.4 }}>
          Push the button on the pole or wall so the driver stops at <span lang="ja">{leg.alightJa}</span>.
        </div>
        <div className="grow" />
        <a className="cta" href={nextHref(trip, index)}>
          降りた · I'm off →
        </a>
      </Screen>
    );
  }
  return (
    <Screen mode="bus" label={`Bus ${leg.route}`}>
      <Bar trip={trip} index={index} />
      <Eyebrow>
        <span aria-hidden="true">🚌</span> Bus {leg.route} · <span lang="ja">{leg.standJa}</span>
      </Eyebrow>
      <Title ja={`${leg.standJa}で待つ`} en={`Wait at ${leg.stand}`} size={28} />
      <div className="card stack">
        <div className="label">This is your bus</div>
        <SignPanel num={leg.route} numColor="var(--bus)" ja={leg.headsignJa} en={leg.headsign} />
        <div style={{ fontWeight: 700, fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.4 }}>
          A different number or destination isn't yours. Let it go.
        </div>
        <span className="chip warn" style={{ alignSelf: "flex-start" }}>
          Sample data · stand not checked yet
        </span>
      </div>
      <div className="card row">
        <span aria-hidden="true" style={{ fontSize: 22 }}>
          💳
        </span>
        <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>
          Board at the front. Tap your IC card, or pay {leg.fare}.
        </div>
      </div>
      <Phrase ja={`${leg.alightJa}に行きますか？`} en={`Does this go to ${leg.alight}?`} label="Ask the driver" />
      <div className="grow" />
      <a className="cta" href={phaseHref(trip, index, "ride")}>
        乗った · I'm on →
      </a>
    </Screen>
  );
}
