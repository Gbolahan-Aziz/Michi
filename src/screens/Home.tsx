import { useState } from "react";
import { tripMinutes, trips } from "../lib/journey";
import { searchStations, tripToStation } from "../lib/planner";
import { href } from "../lib/router";
import { setSetting, useSettings } from "../lib/settings";
import { say } from "../lib/alerts";
import { mappedStations } from "../data/stations";
import { Icon } from "../components/icons";
import { Eyebrow, Michi, Screen, StationCode, Title } from "../components/ui";
import { lines } from "../lib/lines";

export function Home() {
  const { voice, largeText } = useSettings();
  const [q, setQ] = useState("");
  const results = searchStations(q);
  return (
    <Screen label="Home">
      <div className="topbar">
        <button className="iconbtn" aria-pressed={largeText} aria-label="Large text" onClick={() => setSetting("largeText", !largeText)}>
          <Icon name="text" />
        </button>
        <Eyebrow icon="pin">Aobadai</Eyebrow>
        <button
          className="iconbtn"
          aria-pressed={voice}
          aria-label="Michi speaks"
          onClick={() => {
            setSetting("voice", !voice);
            if (!voice) setTimeout(() => say("Hi! I'll guide you."), 0);
          }}
        >
          <Icon name={voice ? "voice" : "mute"} />
        </button>
      </div>
      <Michi />
      <Title>Where to?</Title>

      <label className="dest search">
        <Icon name="search" />
        <input aria-label="Destination" placeholder="Station" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>

      {q.trim() && (
        <div className="stack" role="list" aria-label="Stations">
          {results.map((s) => {
            const t = tripToStation(s.id)!;
            return (
              <a key={s.id} role="listitem" className="dest" href={href({ name: "plan", trip: t.id })}>
                <StationCode code={s.code} color={lines.dt.color} />
                <div className="t">
                  {s.en}{" "}
                  <span lang="ja" className="ja-soft">
                    {s.ja}
                  </span>
                </div>
                <div className="eta">{tripMinutes(t)}m</div>
              </a>
            );
          })}
          {!results.length && <div className="hint">No station found. Den-en-toshi Line only for now.</div>}
        </div>
      )}

      <div className="stack" hidden={!!q.trim()}>
        {trips.map((t) => (
          <a key={t.id} className="dest" href={href({ name: "plan", trip: t.id })}>
            <div className="tile" style={{ background: t.id === "shibuya" ? "var(--train-ink)" : "var(--bus-ink)" }} aria-hidden="true">
              <Icon name={t.icon} size={24} />
            </div>
            <div className="t">{t.title}</div>
            <div className="eta">{tripMinutes(t)}m</div>
          </a>
        ))}
        {mappedStations.map((s) => (
          <a key={s.id} className="dest" href={href({ name: "station", id: s.id })}>
            <div className="tile" style={{ background: "var(--brand-ink)" }} aria-hidden="true">
              <Icon name="station" size={24} />
            </div>
            <div className="t">{s.name.en} station guide</div>
            <span className="chip ok">
              <Icon name="check" size={13} /> Map
            </span>
          </a>
        ))}
      </div>
    </Screen>
  );
}
