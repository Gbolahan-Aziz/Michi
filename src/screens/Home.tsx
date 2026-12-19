import { trips } from "../lib/journey";
import { href } from "../lib/router";
import { mappedStations } from "../data/stations";
import { Eyebrow, Michi, Screen, Title } from "../components/ui";

export function Home() {
  return (
    <Screen label="Home">
      <Eyebrow>
        <span aria-hidden="true">📍</span> Aobadai
      </Eyebrow>
      <Michi />
      <Title ja="どこへ行く？" en="Where to?" size={32} />

      <label className="dest" style={{ cursor: "text" }}>
        <span aria-hidden="true" style={{ fontSize: 20 }}>
          🔎
        </span>
        <input
          aria-label="Destination"
          placeholder="Place, station or address"
          style={{ flex: 1, border: 0, outline: 0, font: "inherit", fontWeight: 700, fontSize: 15, background: "transparent", color: "var(--ink)" }}
        />
      </label>

      <div className="label" style={{ marginTop: 4 }}>
        Saved trips
      </div>
      <div className="stack">
        {trips.map((t) => (
          <a key={t.id} className="dest" href={href({ name: "plan", trip: t.id })}>
            <div className="tile" style={{ background: t.id === "shibuya" ? "var(--train)" : "var(--bus)" }} aria-hidden="true">
              {t.emoji}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="t">{t.title}</div>
              <div className="s">
                <span lang="ja">{t.titleJa}</span> · {t.tag}
              </div>
            </div>
            <div className="eta">{t.minutes}m</div>
          </a>
        ))}
      </div>

      <div className="label" style={{ marginTop: 6 }}>
        Station guides
      </div>
      {mappedStations.map((s) => (
        <a key={s.id} className="dest" href={href({ name: "station", id: s.id })}>
          <div className="tile" style={{ background: "var(--brand)" }} aria-hidden="true">
            🚉
          </div>
          <div style={{ flex: 1 }}>
            <div className="t">
              {s.name.en} <span lang="ja">{s.name.ja}</span>
            </div>
            <div className="s">{s.routes.length} routes from the Den-en-toshi platform</div>
          </div>
          <span className="chip ok">✓ Sourced</span>
        </a>
      ))}
    </Screen>
  );
}
