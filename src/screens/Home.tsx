import { tripMinutes, trips } from "../lib/journey";
import { href } from "../lib/router";
import { mappedStations } from "../data/stations";
import { Eyebrow, Michi, Screen, Title } from "../components/ui";

export function Home() {
  return (
    <Screen label="Home">
      <Eyebrow>📍 Aobadai</Eyebrow>
      <Michi />
      <Title>Where to?</Title>

      <label className="dest" style={{ cursor: "text" }}>
        <span aria-hidden="true">🔎</span>
        <input
          aria-label="Destination"
          placeholder="Place or station"
          style={{ flex: 1, border: 0, outline: 0, font: "inherit", fontWeight: 700, fontSize: 16, background: "transparent", color: "var(--ink)" }}
        />
      </label>

      <div className="stack">
        {trips.map((t) => (
          <a key={t.id} className="dest" href={href({ name: "plan", trip: t.id })}>
            <div className="tile" style={{ background: t.id === "shibuya" ? "var(--train)" : "var(--bus)" }} aria-hidden="true">
              {t.emoji}
            </div>
            <div className="t" style={{ flex: 1 }}>
              {t.title}
            </div>
            <div className="eta">{tripMinutes(t)}m</div>
          </a>
        ))}
        {mappedStations.map((s) => (
          <a key={s.id} className="dest" href={href({ name: "station", id: s.id })}>
            <div className="tile" style={{ background: "var(--brand)" }} aria-hidden="true">
              🚉
            </div>
            <div className="t" style={{ flex: 1 }}>
              {s.name.en} station guide
            </div>
            <span className="chip ok">✓</span>
          </a>
        ))}
      </div>
    </Screen>
  );
}
