import type { ReactNode } from "react";
import { motion, type MotionStyle } from "framer-motion";
import type { Mode } from "../lib/journey";
import type { Verification } from "../data/stations";
import { Icon, type IconName } from "./icons";

const modeInk: Record<Mode | "brand" | "gmap", string> = {
  walk: "var(--walk-ink)",
  train: "var(--train-ink)",
  bus: "var(--bus-ink)",
  brand: "var(--brand-ink)",
  gmap: "var(--gmap-ink)",
};

export const modeColor: Record<Mode | "brand" | "gmap", string> = {
  walk: "var(--walk)",
  train: "var(--train)",
  bus: "var(--bus)",
  brand: "var(--brand)",
  gmap: "var(--gmap)",
};

export const modeIcon: Record<Mode, IconName> = { walk: "walk", train: "train", bus: "bus" };

// ---------------------------------------------------------------------------
// Screen: one page of the app. Sets the travel-mode color for everything inside
// and animates in/out. Motion signals a state change; Reduce Motion is honoured
// globally via <MotionConfig reducedMotion="user"> in App.

export function Screen({ mode = "brand", children, label }: { mode?: keyof typeof modeColor; children: ReactNode; label: string }) {
  return (
    <motion.main
      className="screen"
      tabIndex={-1}
      aria-label={label}
      style={{ "--mode": modeColor[mode], "--mode-ink": modeInk[mode] } as MotionStyle}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <div className="blobs" aria-hidden="true">
        <b />
        <b />
        <b />
      </div>
      <div className="pad">{children}</div>
    </motion.main>
  );
}

// ---------------------------------------------------------------------------
// Michi, the guide character. Shows state, doesn't tell.
// Prototype in CSS; production plan is a Rive state machine with the same poses.

export type Pose = "calm" | "pointing" | "alert" | "happy" | "unsure";

export function Michi({ pose = "calm", small = false }: { pose?: Pose; small?: boolean }) {
  return (
    <div className={`michi ${pose}${small ? " sm" : ""}`} role="img" aria-label={`Michi looks ${pose}`}>
      <div className="body" />
      <div className="tail" />
      <div className="face">
        <div className="eye l" />
        <div className="eye r" />
        <div className="cheek l" />
        <div className="cheek r" />
        <div className="mouth" />
      </div>
      <div className="arm" />
    </div>
  );
}

// ---------------------------------------------------------------------------

export function TopBar({ back, progress, stuck = true }: { back?: string; progress?: { at: number; of: number }; stuck?: boolean }) {
  return (
    <div className="topbar">
      {back ? (
        <a className="iconbtn" href={back} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      ) : (
        <span className="spacer" />
      )}
      {progress && (
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={progress.of}
          aria-valuenow={progress.at + 1}
          aria-label="Trip progress"
        >
          {Array.from({ length: progress.of }, (_, i) => (
            <i key={i} className={i < progress.at ? "done" : i === progress.at ? "now" : ""} />
          ))}
        </div>
      )}
      {stuck ? (
        <a className="stuck" href="#/help">
          <Icon name="help" size={18} /> I'm stuck
        </a>
      ) : (
        <span className="spacer" />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Verification badge — never guess, and never hide how sure we are.

const verifyCopy: Record<Verification, { cls: string; text: string; title: string }> = {
  official: { cls: "ok", text: "Official map", title: "Read from the operator's official station map" },
  secondary: { cls: "warn", text: "Guide site", title: "From a dated third-party guide; agrees with official maps where they overlap" },
  unverified: { cls: "warn", text: "Not checked yet", title: "Not confirmed. Ask staff to confirm." },
};

export function VerifyBadge({ v, field }: { v: Verification; field?: boolean }) {
  if (field)
    return (
      <span className="chip ok" title="Walked and photographed on site">
        <Icon name="check" size={14} /> Checked on site
      </span>
    );
  const c = verifyCopy[v];
  return (
    <span className={`chip ${c.cls}`} title={c.title}>
      {v === "official" && <Icon name="check" size={14} />} {c.text}
    </span>
  );
}

export function SignChip({ ja, en, big }: { ja: string; en: string; big?: boolean }) {
  return (
    <span className={`isign${big ? " big" : ""}`}>
      <span className="j">{ja}</span>
      <span className="e">{en}</span>
    </span>
  );
}

/** Station number badge as on the platform signs: line letters over number, framed in the line colour. */
export function StationCode({ code, color }: { code: string; color: string }) {
  const m = /^([A-Z]+)(\d+)$/.exec(code);
  return (
    <span className="scode" style={{ borderColor: color }} role="img" aria-label={`Station ${code}`}>
      <b>{m?.[1] ?? code}</b>
      <span>{m?.[2] ?? ""}</span>
    </span>
  );
}

/** Overhead sign to match: number tile or station badge + the destination in a yellow box. */
export function SignPanel({
  num,
  numColor,
  code,
  ja,
  en,
}: {
  num?: string;
  numColor?: string;
  code?: { code: string; color: string };
  ja: string;
  en: string;
}) {
  return (
    <div className="sign">
      {code && <StationCode {...code} />}
      {num && (
        <div className={`num${num.length > 2 ? " wide" : ""}`} style={{ background: numColor ?? "var(--train-ink)" }}>
          {num}
        </div>
      )}
      <div>
        <span className="match" lang="ja">
          {ja}
        </span>
        <div className="en">{en}</div>
      </div>
    </div>
  );
}

export function Phrase({ ja, en, label = "Show this to staff" }: { ja: string; en: string; label?: string }) {
  return (
    <div className="phrase">
      <div className="label">{label}</div>
      <div className="ja" lang="ja">
        {ja}
      </div>
      <div className="en">“{en}”</div>
    </div>
  );
}

export function Eyebrow({ children, icon }: { children: ReactNode; icon?: IconName }) {
  return (
    <div className="eyebrow">
      {icon && <Icon name={icon} size={16} />}
      {children}
    </div>
  );
}

/** Small grey line under a board or plan. */
export function Hint({ children }: { children: ReactNode }) {
  return <div className="hint">{children}</div>;
}

/** Button label that fills up while Auto (simulated sensors) counts down. */
export function AutoBar({ on, ms }: { on: boolean; ms: number }) {
  return on ? <span className="autobar" style={{ animationDuration: `${ms}ms` }} aria-hidden="true" /> : null;
}

/** One short headline (≤ 4 words). Optional sub-line, also short. */
export function Title({ children, sub, huge }: { children: ReactNode; sub?: ReactNode; huge?: boolean }) {
  return (
    <h1 className={`h1${huge ? " huge" : ""}`}>
      {children}
      {sub && <span className="en">{sub}</span>}
    </h1>
  );
}
