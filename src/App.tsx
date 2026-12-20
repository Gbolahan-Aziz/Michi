import { AnimatePresence, MotionConfig } from "framer-motion";
import { cloneElement, useEffect } from "react";
import { tripById } from "./lib/journey";
import { useRoute, type Route } from "./lib/router";
import { presets, setSignals, useSignals, type Confidence } from "./lib/confidence";
import { setSetting, useSettings } from "./lib/settings";
import { unlockAudio } from "./lib/alerts";
import { stationGuide } from "./data/stations";
import { Home } from "./screens/Home";
import { Plan } from "./screens/Plan";
import { BusScreen, StationScreen, TrainScreen, WalkScreen } from "./screens/Legs";
import { Done, Help, StationBrowse } from "./screens/Other";

// The signal simulator is a prototype tool: it drives the confidence engine so
// you can see the get-off moment change. Hide it with VITE_SIMULATOR=0.
const SHOW_SIMULATOR = import.meta.env.VITE_SIMULATOR !== "0";

function render(route: Route) {
  switch (route.name) {
    case "home":
      return <Home />;
    case "plan": {
      const trip = tripById(route.trip);
      return trip ? <Plan trip={trip} /> : <Home />;
    }
    case "go": {
      const trip = tripById(route.trip);
      const leg = trip?.legs[route.leg];
      if (!trip || !leg) return <Home />;
      const p = { trip, index: route.leg, phase: route.phase };
      switch (leg.kind) {
        case "walk":
          return <WalkScreen {...p} leg={leg} />;
        case "station":
          return <StationScreen {...p} leg={leg} />;
        case "train":
          return <TrainScreen {...p} leg={leg} />;
        case "bus":
          return <BusScreen {...p} leg={leg} />;
      }
      break;
    }
    case "done": {
      const trip = tripById(route.trip);
      return trip ? <Done trip={trip} /> : <Home />;
    }
    case "station": {
      const guide = stationGuide(route.id);
      if (!guide) return <Home />;
      const [rid, at] = (route.route ?? "").split(":");
      return <StationBrowse guide={guide} routeId={rid || undefined} at={Number(at) || 0} />;
    }
    case "help":
      return <Help topic={route.topic} />;
  }
  return <Home />;
}

function Simulator() {
  const { confidence } = useSignals();
  const { auto, locked } = useSettings();
  const label: Record<Confidence, string> = { high: "Strong", low: "Weak", lost: "Lost" };
  return (
    <div className="sim" role="group" aria-label="Sensor simulator (prototype)">
      <span>Signal</span>
      {(Object.keys(label) as Confidence[]).map((c) => (
        <button key={c} aria-pressed={confidence === c} onClick={() => setSignals(presets[c])}>
          {label[c]}
        </button>
      ))}
      <i aria-hidden="true" />
      <button aria-pressed={auto} onClick={() => setSetting("auto", !auto)} title="Steps move on by themselves, as sensors would">
        Auto
      </button>
      <button aria-pressed={locked} onClick={() => setSetting("locked", !locked)} title="Show alerts as on a locked phone">
        Lock
      </button>
    </div>
  );
}

export default function App() {
  const [route, hash] = useRoute();
  const { largeText } = useSettings();

  // Sound is only allowed after a tap: unlock it on the first one.
  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    return () => window.removeEventListener("pointerdown", unlockAudio);
  }, []);

  // Move focus to the new screen so screen readers announce it.
  useEffect(() => {
    document.querySelector<HTMLElement>("main.screen")?.focus({ preventScroll: true });
  }, [hash]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app${SHOW_SIMULATOR ? " with-sim" : ""}${largeText ? " large" : ""}`}>
        {/* Screens are absolutely positioned, so old and new cross-fade in place. */}
        <AnimatePresence initial={false}>{cloneElement(render(route), { key: hash })}</AnimatePresence>
        {SHOW_SIMULATOR && <Simulator />}
      </div>
    </MotionConfig>
  );
}
