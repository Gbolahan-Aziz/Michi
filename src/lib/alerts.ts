import { useEffect, useRef } from "react";
import { getSettings } from "./settings";

// The moments that matter reach you without looking: vibration, a chime and
// Michi's voice. Every call is best-effort: unsupported APIs are skipped.
// Native build: swap in Capacitor Haptics + LocalNotifications (lock screen).

let ctx: AudioContext | undefined;

/** Browsers only allow sound after a tap; call once on the first tap. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* no Web Audio */
  }
}

export function chime(strong = false): void {
  try {
    if (!ctx || ctx.state !== "running") return;
    const notes = strong ? [880, 1175, 880, 1175] : [784, 1047];
    notes.forEach((f, i) => {
      const t = ctx!.currentTime + i * 0.18;
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.17);
    });
  } catch {
    /* ignore */
  }
}

export function buzz(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
}

/** Michi speaks one short line. Respects the voice setting. */
export function say(text: string): void {
  try {
    if (!getSettings().voice || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

export type Level = "info" | "nudge" | "urgent";

export function notify(text: string, level: Level = "info"): void {
  if (level === "urgent") {
    buzz([250, 120, 250, 120, 500]);
    chime(true);
  } else if (level === "nudge") {
    buzz(150);
    chime();
  }
  say(text);
}

/** Speak (and buzz) once when a screen appears. Later text changes are ignored. */
export function useNotify(text: string | undefined, level: Level = "info"): void {
  const done = useRef(false);
  useEffect(() => {
    if (!text || done.current) return;
    done.current = true;
    notify(text, level);
  }, [text, level]);
}
