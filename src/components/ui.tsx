import type { ReactNode } from "react";
import { motion, type MotionStyle } from "framer-motion";
import type { Mode } from "../lib/journey";
import type { Verification } from "../data/stations";

export const modeColor: Record<Mode | "brand" | "gmap", string> = {
  walk: "var(--walk)",
  train: "var(--train)",
  bus: "var(--bus)",
  brand: "var(--brand)",
  gmap: "var(--gmap)",
};

export const modeEmoji: Record<Mode, string> = { walk: "🚶", train: "🚃", bus: "🚌" };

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
      style={{ "--mode": modeColor[mode] } as MotionStyle}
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
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </a>
      ) : (
        <span style={{ width: 42 }} />
      )}
      {progress && (
        <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={progress.of} aria-valuenow={progress.at + 1} aria-label="Trip progress">
          {Array.from({ length: progress.of }, (_, i) => (
            <i key={i} className={i < progress.at ? "done" : i === progress.at ? "now" : ""} />
          ))}
        </div>
      )}
      {stuck ? (
        <a className="stuck" href="#/help">
          <span aria-hidden="true">🆘</span> I'm stuck
        </a>
      ) : (
        <span style={{ width: 42 }} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Verification badge — never guess, and never hide how sure we are.

const verifyCopy: Record<Verification, { cls: string; text: string; title: string }> = {
  official: { cls: "ok", text: "✓ Official map", title: "Read from the operator's official station map" },
  secondary: { cls: "warn", text: "Guide site", title: "From a dated third-party guide; agrees with official maps where they overlap" },
  unverified: { cls: "warn", text: "Not checked yet", title: "Not confirmed. Ask staff to confirm." },
};

export function VerifyBadge({ v, field }: { v: Verification; field?: boolean }) {
  if (field) return <span className="chip ok" title="Walked and photographed on site">✓ Checked on site</span>;
  const c = verifyCopy[v];
  return (
    <span className={`chip ${c.cls}`} title={c.title}>
      {c.text}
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

/** Overhead sign to match: big number tile + the destination in a yellow box. */
export function SignPanel({ num, numColor, ja, en }: { num?: string; numColor?: string; ja: string; en: string }) {
  return (
    <div className="sign">
      {num && (
        <div
          className="num"
          style={{ background: numColor ?? "var(--train)", ...(num.length > 2 ? { width: "auto", padding: "0 10px", fontSize: 20 } : {}) }}
        >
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
      <div className="label" style={{ color: "#9fe6c4" }}>
        {label}
      </div>
      <div className="ja" lang="ja" style={{ marginTop: 6 }}>
        {ja}
      </div>
      <div className="en">“{en}”</div>
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <div className="eyebrow">{children}</div>
    </div>
  );
}

/** One short headline (≤ 4 words). Optional sub-line, also short. */
export function Title({ children, sub, size }: { children: ReactNode; sub?: ReactNode; size?: number }) {
  return (
    <h1 className="h1" style={size ? { fontSize: size } : undefined}>
      {children}
      {sub && <span className="en">{sub}</span>}
    </h1>
  );
}
