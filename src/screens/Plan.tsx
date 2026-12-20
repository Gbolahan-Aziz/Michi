import type { Leg, Trip } from "../lib/journey";
import { guideFor, modeOf, tripMinutes } from "../lib/journey";
import { href } from "../lib/router";
import { stationGuide, stationName } from "../data/stations";
import { lines, station } from "../lib/lines";
import { departures } from "../lib/departures";
import { Hint, Screen, Title, TopBar, modeColor, modeIcon } from "../components/ui";
import { Icon } from "../components/icons";

function line(leg: Leg): { t: string; s?: string } {
  switch (leg.kind) {
    case "walk":
      return { t: `Walk ${leg.minutes} min`, s: leg.to.name };
    case "station":
      return { t: `${stationName(leg.stationId).en} Station` };
    case "train": {
      const line = lines[leg.line];
      return { t: `Train · ${station(line, leg.to).en}`, s: leg.changeFor ? "then change" : undefined };
    }
    case "bus":
      return { t: `Bus ${leg.route}`, s: `${leg.minutes} min` };
  }
}

function Tag({ leg }: { leg: Leg }) {
  if (guideFor(leg) === "google")
    return (
      <span className="chip google">
        Maps <Icon name="external" size={13} />
      </span>
    );
  if (leg.kind === "station")
    return stationGuide(leg.stationId) ? (
      <span className="chip ok">
        <Icon name="check" size={13} /> Guide
      </span>
    ) : (
      <span className="chip warn">No map</span>
    );
  return null;
}

/** Route at a glance: a coloured timeline, like a transit map. */
export function Plan({ trip }: { trip: Trip }) {
  const changes = trip.legs.filter((l) => l.kind === "train").length - 1 + trip.legs.filter((l) => l.kind === "bus").length;
  const firstTrain = trip.legs.find((l) => l.kind === "train");
  const singleLine = trip.legs.every((l) => l.kind !== "bus");
  const last =
    trip.lastTrain ?? (firstTrain && singleLine ? departures(lines[firstTrain.line], firstTrain.from, firstTrain.to).last : undefined);
  return (
    <Screen label={`Plan: ${trip.title}`}>
      <TopBar back="#/" stuck={false} />
      <Title sub={trip.title}>{tripMinutes(trip)} min</Title>
      <div className="stat">
        {trip.fare && (
          <div>
            <b>{trip.fare}</b>
            <span>fare</span>
          </div>
        )}
        <div>
          <b>{changes}</b>
          <span>{changes === 1 ? "change" : "changes"}</span>
        </div>
        {last && (
          <div>
            <b>{last}</b>
            <span>last train</span>
          </div>
        )}
      </div>

      <ol className="timeline card">
        {trip.legs.map((leg, i) => {
          const c = leg.kind === "station" ? "var(--train)" : guideFor(leg) === "google" ? modeColor.gmap : modeColor[modeOf(leg)];
          const d = line(leg);
          return (
            <li key={i} className="tl">
              <div className="rail">
                <div className="dot" style={{ background: c }} aria-hidden="true">
                  <Icon name={leg.kind === "station" ? "station" : modeIcon[modeOf(leg)]} size={16} />
                </div>
                {i < trip.legs.length - 1 && <div className="bar" style={{ background: c, opacity: 0.35 }} />}
              </div>
              <div className="body">
                <div>
                  <div className="t">{d.t}</div>
                  {d.s && <div className="s">{d.s}</div>}
                </div>
                <Tag leg={leg} />
              </div>
            </li>
          );
        })}
      </ol>
      <Hint>Sample times</Hint>
      <div className="grow" />
      <a className="cta" href={href({ name: "go", trip: trip.id, leg: 0 })}>
        Start
      </a>
    </Screen>
  );
}
