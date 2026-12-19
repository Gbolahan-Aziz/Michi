// The 15 designed screens, imported as raw HTML (Vite ?raw) and served by
// the hash router. This keeps the verified visuals intact for the first
// build; screens can be refactored into typed React components one by one
// without changing the routing contract.

import home from "../screens/home.html?raw";
import options from "../screens/options.html?raw";
import walk from "../screens/walk.html?raw";
import platform from "../screens/platform.html?raw";
import boarding from "../screens/boarding.html?raw";
import switchTrains from "../screens/switch.html?raw";
import bus from "../screens/bus.html?raw";
import arrive from "../screens/arrive.html?raw";
import overview from "../screens/overview.html?raw";
import help from "../screens/help.html?raw";
import wrongTrain from "../screens/wrong-train.html?raw";
import lowConfidence from "../screens/low-confidence.html?raw";
import signalLost from "../screens/signal-lost.html?raw";
import safety from "../screens/safety.html?raw";
import talk from "../screens/talk.html?raw";

export const screens: Record<string, string> = {
  "/": home,
  "/options": options,
  "/walk": walk,
  "/platform": platform,
  "/boarding": boarding,
  "/switch": switchTrains,
  "/bus": bus,
  "/arrive": arrive,
  "/overview": overview,
  "/help": help,
  "/wrong-train": wrongTrain,
  "/low-confidence": lowConfidence,
  "/signal-lost": signalLost,
  "/safety": safety,
  "/talk": talk,
};

export function screenAt(path: string): string {
  return screens[path] ?? screens["/"];
}
