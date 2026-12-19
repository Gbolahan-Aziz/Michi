import { useEffect, useRef, useState } from "react";
import { screenAt } from "./lib/screens";
import {
  deriveConfidence,
  getOffRoute,
  loadSignals,
  saveSignals,
  type Confidence,
  type Signals,
} from "./lib/confidence";

function currentPath(): string {
  const h = window.location.hash.replace(/^#/, "");
  return h || "/";
}

// Presets wired to the confidence engine, for testing the three states.
const presets: Record<Confidence, Signals> = {
  high: { hasGps: true, hasNetwork: true, hasLiveFeed: true, motionConfirmed: true },
  low: { hasGps: false, hasNetwork: true, hasLiveFeed: false, motionConfirmed: true },
  lost: { hasGps: false, hasNetwork: false, hasLiveFeed: false, motionConfirmed: false },
};

export default function App() {
  const [path, setPath] = useState<string>(currentPath());
  const [signals, setSignals] = useState<Signals>(loadSignals());
  const frameRef = useRef<HTMLDivElement>(null);
  const confidence = deriveConfidence(signals);

  useEffect(() => {
    const onHash = () => setPath(currentPath());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Scroll to top whenever the screen changes.
  useEffect(() => {
    frameRef.current?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  }, [path]);

  // The get-off moment is confidence-driven: a tap that would go to the
  // confident "arrive" screen is redirected to the check-together or
  // signal-lost screen when Michi isn't sure. This is the safety model,
  // made live.
  function onFrameClick(e: React.MouseEvent) {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (href === "#/arrive") {
      e.preventDefault();
      window.location.hash = getOffRoute(confidence);
    }
  }

  function setConfidence(c: Confidence) {
    const s = presets[c];
    setSignals(s);
    saveSignals(s);
  }

  return (
    <>
      <div
        className="app-frame"
        ref={frameRef}
        onClick={onFrameClick}
        dangerouslySetInnerHTML={{ __html: screenAt(path) }}
      />

      {/* Dev-only simulator. Remove for production builds. */}
      <div className="dev-bar" role="group" aria-label="Signal simulator (dev)">
        <span>Signal</span>
        {(["high", "low", "lost"] as Confidence[]).map((c) => (
          <button
            key={c}
            className={confidence === c ? "active" : ""}
            onClick={() => setConfidence(c)}
          >
            {c === "high" ? "Strong" : c === "low" ? "Weak" : "Lost"}
          </button>
        ))}
      </div>
    </>
  );
}
