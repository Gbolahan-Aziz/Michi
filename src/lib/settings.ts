import { useSyncExternalStore } from "react";

// User settings (voice, large text) plus two prototype switches that stand in
// for real sensors: `auto` (steps advance by themselves, as GPS / motion
// would) and `locked` (show the get-off alert as it would arrive on a locked
// phone). Saved on the device.

export interface Settings {
  voice: boolean;
  largeText: boolean;
  auto: boolean;
  locked: boolean;
}

const KEY = "michi.settings";
const defaults: Settings = { voice: true, largeText: false, auto: true, locked: true };

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return { ...defaults };
}

let current = load();
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  return current;
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  current = { ...current, [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
