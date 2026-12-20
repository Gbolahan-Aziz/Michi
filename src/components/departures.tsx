import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { best, hhmm, minsUntil, type Board, type Departure } from "../lib/departures";
import type { ServiceId } from "../lib/lines";

export function useNow(everyMs = 15_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

export function ServiceBadge({ ja, en, color }: { ja: string; en: string; color: string }) {
  return (
    <span className="svc" style={{ background: color }}>
      <span lang="ja">{ja}</span>
      <small>{en}</small>
    </span>
  );
}

/**
 * Next train of each type, styled like the platform departure board.
 * One glance: type, time, minutes, stops here or skips. The fastest train that
 * stops at your station is marked; tap any stopping row to take it.
 */
export function DeparturesBoard({ board, now, onPick }: { board: Board; now: Date; onPick: (id: ServiceId) => void }) {
  const deps = board.deps;
  const pick = best(deps);
  return (
    <div className="board" role="list" aria-label="Next trains">
      {deps.map((d) => (
        <Row key={d.service.id} d={d} now={now} isBest={d === pick} onPick={() => d.stopsAtTo && onPick(d.service.id)} />
      ))}
    </div>
  );
}

function Row({ d, now, isBest, onPick }: { d: Departure; now: Date; isBest: boolean; onPick: () => void }) {
  const m = minsUntil(d.departs, now);
  return (
    <button
      role="listitem"
      className={`dep${isBest ? " best" : ""}${d.stopsAtTo ? "" : " skip"}`}
      onClick={onPick}
      disabled={!d.stopsAtTo}
      aria-label={`${d.service.en}${d.dest ? ` for ${d.dest}` : ""} at ${hhmm(d.departs)}, in ${m} minutes, ${d.stopsAtTo ? "stops at your station" : "does not stop at your station"}`}
    >
      <ServiceBadge ja={d.service.ja} en={d.service.en} color={d.service.color} />
      <span className="time">
        {hhmm(d.departs)}
        {d.dest && (
          <small lang="ja" className="dest-ja">
            {d.dest}
          </small>
        )}
      </span>
      <span className="mins">{m === 0 ? "now" : `${m} min`}</span>
      <span className={`ok${d.stopsAtTo ? "" : " no"}`}>
        <Icon name={d.stopsAtTo ? "check" : "x"} size={18} stroke={3} />
      </span>
      {isBest && <span className="fast">Fastest</span>}
    </button>
  );
}
