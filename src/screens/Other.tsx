import type { StationGuide } from "../data/stations";
import type { Trip } from "../lib/journey";
import { href, navigate } from "../lib/router";
import { BoardCars, RoutePicker, RouteSteps } from "../components/station";
import { Eyebrow, Michi, Phrase, Screen, Title, TopBar } from "../components/ui";

// ---------------------------------------------------------------------------
// Station browser: read any route through a mapped station, with its sources.

export function StationBrowse({ guide, routeId, at = 0 }: { guide: StationGuide; routeId?: string; at?: number }) {
  const route = guide.routes.find((r) => r.id === routeId) ?? guide.routes[0];
  const go = (rid: string, i = 0) => navigate({ name: "station", id: guide.id, route: `${rid}${i ? `:${i}` : ""}` });
  const counts = route.steps.reduce<Record<string, number>>((m, s) => ((m[s.verification] = (m[s.verification] ?? 0) + 1), m), {});
  return (
    <Screen mode="train" label={`${guide.name.en} station guide`}>
      <TopBar back="#/" />
      <Eyebrow>
        <span aria-hidden="true">🚉</span> {guide.name.en} <span lang="ja">{guide.name.ja}</span> · B3 platform
      </Eyebrow>
      <Title ja="どこへ行く？" en="From the Den-en-toshi / Hanzomon platform to…" size={26} />
      <RoutePicker guide={guide} value={route.id} onChange={(id) => go(id)} />
      <BoardCars guide={guide} route={route} />
      <RouteSteps guide={guide} route={route} at={Math.min(at, route.steps.length - 1)} onAt={(i) => go(route.id, i)} />
      <div className="card" style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink-soft)", lineHeight: 1.5 }}>
        <div className="label" style={{ marginBottom: 6 }}>
          How sure is this route?
        </div>
        {counts.official ?? 0} from the official map · {counts.secondary ?? 0} from a guide site · {counts.unverified ?? 0} not checked yet.
        <br />
        Sources:{" "}
        {guide.sources
          .filter((s) => s.id !== "tokyu-shibuya-page")
          .map((s, i) => (
            <span key={s.id}>
              {i > 0 && " · "}
              <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--brand)" }}>
                {s.title.split(" (")[0].slice(0, 28)}
              </a>{" "}
              ({s.asOf})
            </span>
          ))}
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------------------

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
      <Title ja="着いた！" en={`You made it to ${trip.title} 🎉`} size={40} />
      <div className="card" style={{ textAlign: "center", fontWeight: 800, fontSize: 13, lineHeight: 1.5, color: "var(--ink-soft)" }}>
        <span style={{ color: "var(--gmap)" }}>Google Maps</span> walked you · <span style={{ color: "var(--brand)" }}>Michi</span> handled every station, train &amp; bus
      </div>
      <div className="grow" />
      <a className="cta ghost" href="#/">
        ↺ もう一度 · Plan another trip
      </a>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Help: recovery, talk to staff, SOS. Reached from "I'm stuck" on every screen.

export function Help({ topic }: { topic?: string }) {
  const back = () => window.history.back();

  if (topic === "wrong-train") {
    return (
      <Screen mode="train" label="Wrong train">
        <TopBar back="#/help" stuck={false} />
        <Michi pose="calm" small />
        <Title ja="大丈夫！" en="No problem. Here's how to get back." size={30} />
        <ol className="stack" style={{ margin: 0, padding: 0 }}>
          {[
            ["1", "Get off at the next stop.", "Don't rush. Trains come often."],
            ["2", "Cross to the other side.", "Follow 反対方面 (opposite direction)."],
            ["3", "Take the LOCAL back.", "Not the express: it could skip your stop again."],
          ].map(([n, t, s]) => (
            <li key={n} className="leg" style={{ listStyle: "none" }}>
              <div className="tile" style={{ background: "var(--train)" }}>
                {n}
              </div>
              <div>
                <div className="t">{t}</div>
                <div className="s">{s}</div>
              </div>
            </li>
          ))}
        </ol>
        <div className="card" style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.4 }}>
          In the app, Michi re-plans from where you are and keeps your get-off alarm armed.
        </div>
        <div className="grow" />
        <button className="cta" onClick={back}>
          Back to my trip
        </button>
      </Screen>
    );
  }

  if (topic === "staff") {
    return (
      <Screen label="Talk to staff">
        <TopBar back="#/help" stuck={false} />
        <Title ja="駅員さんに見せる" en="Show this to staff" size={28} />
        <Phrase ja="すみません、道に迷いました。助けてください。" en="Excuse me, I'm lost. Could you help me?" />
        <Phrase ja="このホームで合っていますか？" en="Is this the right platform?" label="Platform" />
        <Phrase ja="出口はどこですか？" en="Where is the exit?" label="Exit" />
        <Phrase ja="ICカードが使えません。" en="My IC card isn't working." label="Ticket / Suica" />
        <div className="card" style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.4, color: "var(--ink-soft)" }}>
          Coming later: point the phone at them and hear their answer in English.
        </div>
      </Screen>
    );
  }

  if (topic === "sos") {
    return (
      <Screen mode="bus" label="Emergency">
        <TopBar back="#/help" stuck={false} />
        <Title ja="大丈夫。" en="You're okay. Help is here." size={32} />
        <div className="row" style={{ gap: 10 }}>
          <a className="cta" href="tel:110" style={{ background: "var(--sos)", flexDirection: "column", minHeight: 84 }}>
            <span style={{ fontSize: 26 }}>110</span>
            <span style={{ fontSize: 13 }}>Police</span>
          </a>
          <a className="cta" href="tel:119" style={{ background: "var(--sos)", flexDirection: "column", minHeight: 84 }}>
            <span style={{ fontSize: 26 }}>119</span>
            <span style={{ fontSize: 13 }}>Ambulance / Fire</span>
          </a>
        </div>
        <Phrase ja="すみません、助けてください。" en="Excuse me, please help me." label="Show anyone nearby" />
        <div className="card" style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.4, color: "var(--ink-soft)" }}>
          Coming later: share your live location with an emergency contact.
        </div>
      </Screen>
    );
  }

  const items: [string, string, string][] = [
    ["🚃", "I'm on the wrong train", href({ name: "help", topic: "wrong-train" })],
    ["⏭️", "I missed my stop", href({ name: "help", topic: "wrong-train" })],
    ["🪧", "I can't find the platform or sign", href({ name: "help", topic: "staff" })],
    ["💳", "My Suica won't tap", href({ name: "help", topic: "staff" })],
  ];
  return (
    <Screen label="Help">
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back to my trip">
          ✕
        </button>
      </div>
      <Michi pose="calm" small />
      <Title ja="大丈夫だよ" en="It's okay. What happened?" size={30} />
      <div className="stack">
        {items.map(([e, t, h]) => (
          <a key={t} className="dest" href={h}>
            <span aria-hidden="true" style={{ fontSize: 22 }}>
              {e}
            </span>
            <div className="t" style={{ flex: 1 }}>
              {t}
            </div>
            <span aria-hidden="true">›</span>
          </a>
        ))}
        <a className="dest" href={href({ name: "help", topic: "sos" })} style={{ background: "#fdeaea" }}>
          <span aria-hidden="true" style={{ fontSize: 22 }}>
            🆘
          </span>
          <div className="t" style={{ flex: 1, color: "var(--sos)" }}>
            I feel unsafe, get help
          </div>
          <span aria-hidden="true">›</span>
        </a>
      </div>
    </Screen>
  );
}
