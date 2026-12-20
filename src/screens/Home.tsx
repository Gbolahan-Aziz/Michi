import { tripMinutes, trips } from "../lib/journey";
import { href } from "../lib/router";
import { setSetting, useSettings } from "../lib/settings";
import { say } from "../lib/alerts";
import { mappedStations } from "../data/stations";
import { Icon } from "../components/icons";
import { Eyebrow, Michi, Screen, Title } from "../components/ui";

export function Home() {
  const { voice, largeText } = useSettings();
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
        <input aria-label="Destination" placeholder="Place or station" />
      </label>

      <div className="stack">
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
