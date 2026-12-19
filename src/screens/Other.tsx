import type { StationGuide } from "../data/stations";
import type { Trip } from "../lib/journey";
import { href, navigate } from "../lib/router";
import { FocusStep, RideCars, RoutePicker, StepDots } from "../components/station";
import { Michi, Phrase, Screen, Title, TopBar } from "../components/ui";

// --- Station browser: the same one-step-at-a-time guide, from the platform. ---

export function StationBrowse({ guide, routeId, at = 0 }: { guide: StationGuide; routeId?: string; at?: number }) {
  const route = guide.routes.find((r) => r.id === routeId) ?? guide.routes[0];
  const i = Math.min(at, route.steps.length - 1);
  const go = (rid: string, n = 0) => navigate({ name: "station", id: guide.id, route: `${rid}:${n}` });
  const last = i === route.steps.length - 1;
  return (
    <Screen mode="train" label={`${guide.name.en} station guide`}>
      <TopBar back="#/" />
      <Title sub="From the Den-en-toshi platform">{guide.name.en}</Title>
      <RoutePicker guide={guide} value={route.id} onChange={(id) => go(id)} />
      {i === 0 && route.boardCars && <RideCars guide={guide} cars={route.boardCars.cars} />}
      <StepDots n={route.steps.length} at={i} />
      <FocusStep key={`${route.id}:${i}`} step={route.steps[i]} route={route} mapUrl={guide.fallback.mapUrl} />
      <div className="grow" />
      {last ? (
        <button className="cta ghost" onClick={() => go(route.id, 0)}>
          ↺ From the start
        </button>
      ) : (
        <button className="cta" onClick={() => go(route.id, i + 1)}>
          Next
        </button>
      )}
    </Screen>
  );
}

// --- Arrived ------------------------------------------------------------------

export function Done({ trip }: { trip: Trip }) {
  const colors = ["var(--joy)", "var(--bus)", "var(--train)", "var(--walk)", "var(--brand)", "var(--gmap)"];
  return (
    <Screen mode="walk" label="You made it">
      <div className="confetti" aria-hidden="true">
        {colors.map((c, i) => (
          <i key={i} style={{ left: 40 + i * 62, background: c, animationDelay: `${(i % 3) * 0.15}s` }} />
        ))}
      </div>
      <div style={{ height: 60 }} />
      <Michi pose="happy" />
      <Title sub={trip.title} size={44}>
        You made it!
      </Title>
      <div className="grow" />
      <a className="cta ghost" href="#/">
        Home
      </a>
    </Screen>
  );
}

// --- Help: big buttons, no reading required. -----------------------------------

export function Help({ topic }: { topic?: string }) {
  const back = () => window.history.back();

  if (topic === "wrong-train")
    return (
      <Screen mode="train" label="Wrong train">
        <TopBar back="#/help" stuck={false} />
        <Michi pose="calm" small />
        <Title sub="Here's the way back">No problem</Title>
        <ol className="stack" style={{ margin: 0, padding: 0 }}>
          {[
            ["1", "Get off next stop"],
            ["2", "Cross to the other side"],
            ["3", "Take the local back"],
          ].map(([n, t]) => (
            <li key={n} className="leg" style={{ listStyle: "none" }}>
              <div className="tile" style={{ background: "var(--train)" }}>
                {n}
              </div>
              <div className="t">{t}</div>
            </li>
          ))}
        </ol>
        <div className="grow" />
        <button className="cta" onClick={back}>
          Back to my trip
        </button>
      </Screen>
    );

  if (topic === "staff")
    return (
      <Screen label="Show staff">
        <TopBar back="#/help" stuck={false} />
        <Title>Show staff</Title>
        <Phrase ja="すみません、道に迷いました。助けてください。" en="Excuse me, I'm lost. Could you help me?" />
        <Phrase ja="このホームで合っていますか？" en="Is this the right platform?" label="Platform" />
        <Phrase ja="ICカードが使えません。" en="My IC card isn't working." label="IC card" />
      </Screen>
    );

  if (topic === "sos")
    return (
      <Screen mode="bus" label="Emergency">
        <TopBar back="#/help" stuck={false} />
        <Title>You're okay</Title>
        <div className="row" style={{ gap: 10 }}>
          <a className="cta" href="tel:110" style={{ background: "var(--sos)", flexDirection: "column", minHeight: 96 }}>
            <span style={{ fontSize: 30 }}>110</span>
            <span style={{ fontSize: 13 }}>Police</span>
          </a>
          <a className="cta" href="tel:119" style={{ background: "var(--sos)", flexDirection: "column", minHeight: 96 }}>
            <span style={{ fontSize: 30 }}>119</span>
            <span style={{ fontSize: 13 }}>Ambulance</span>
          </a>
        </div>
        <Phrase ja="すみません、助けてください。" en="Excuse me, please help me." label="Show anyone" />
      </Screen>
    );

  const items: [string, string, string][] = [
    ["🚃", "Wrong train", href({ name: "help", topic: "wrong-train" })],
    ["⏭️", "Missed my stop", href({ name: "help", topic: "wrong-train" })],
    ["🙋", "Show staff", href({ name: "help", topic: "staff" })],
  ];
  return (
    <Screen label="Help">
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back to my trip">
          ✕
        </button>
      </div>
      <Michi pose="calm" small />
      <Title>It's okay</Title>
      <div className="stack">
        {items.map(([e, t, h]) => (
          <a key={t} className="dest" href={h}>
            <span aria-hidden="true" style={{ fontSize: 24 }}>
              {e}
            </span>
            <div className="t" style={{ flex: 1 }}>
              {t}
            </div>
            <span aria-hidden="true">›</span>
          </a>
        ))}
        <a className="dest" href={href({ name: "help", topic: "sos" })} style={{ background: "#fdeaea" }}>
          <span aria-hidden="true" style={{ fontSize: 24 }}>
            🆘
          </span>
          <div className="t" style={{ flex: 1, color: "var(--sos)" }}>
            Emergency
          </div>
          <span aria-hidden="true">›</span>
        </a>
      </div>
    </Screen>
  );
}
