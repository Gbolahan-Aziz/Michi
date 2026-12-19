import { useSyncExternalStore } from "react";

// The confidence engine is the heart of Michi's safety model.
//
// Michi can rarely be 100% certain where you are (no GPS underground,
// patchy real-time data, inferential motion sensing). So every guidance
// moment carries a confidence level, and the UI changes with it:
//
//   high   -> give a direct command ("Press the stop button")
//   low    -> check WITH the user ("Your stop may be next — does the sign say 高津?")
//   lost   -> degraded mode: count stops by motion, tell the user plainly
//
// Confidence is derived from the available signals. Today those signals
// are mocked and can be toggled from the dev bar; the inputs are where
// real Geolocation / DeviceMotion / live-feed data will plug in.

export type Confidence = "high" | "low" | "lost";

export interface Signals {
  hasGps: boolean; // false underground
  hasNetwork: boolean; // false when signal drops
  hasLiveFeed: boolean; // operator real-time data available
  motionConfirmed: boolean; // accelerometer stop-count is tracking
}

export function deriveConfidence(s: Signals): Confidence {
  if (!s.hasGps && !s.motionConfirmed) return "lost";
  if (s.hasGps && (s.hasLiveFeed || s.hasNetwork)) return "high";
  return "low";
}

// Simple global mock state for the prototype. Replace with a real
// signals provider wired to Capacitor Geolocation + DeviceMotion.
const KEY = "michi.signals";
const defaults: Signals = {
  hasGps: true,
  hasNetwork: true,
  hasLiveFeed: true,
  motionConfirmed: true,
};

export function loadSignals(): Signals {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    /* storage may be unavailable; fall back to defaults */
  }
  return { ...defaults };
}

export function saveSignals(s: Signals): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

// --- React binding ---------------------------------------------------------
// One shared store so the simulator and every screen agree on confidence.


let current: Signals = loadSignals();
const listeners = new Set<() => void>();

export function setSignals(s: Signals): void {
  current = s;
  saveSignals(s);
  listeners.forEach((l) => l());
}

export function useSignals(): { signals: Signals; confidence: Confidence } {
  const signals = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
  return { signals, confidence: deriveConfidence(signals) };
}

/** Simulator presets, one per confidence state. */
export const presets: Record<Confidence, Signals> = {
  high: { hasGps: true, hasNetwork: true, hasLiveFeed: true, motionConfirmed: true },
  low: { hasGps: false, hasNetwork: true, hasLiveFeed: false, motionConfirmed: true },
  lost: { hasGps: false, hasNetwork: false, hasLiveFeed: false, motionConfirmed: false },
};
