import { useEffect } from "react";
import { navigateTo } from "./router";
import { useSettings } from "./settings";

/** Prototype stand-in for sensors: go to `href` after `ms` when Auto is on. */
export function useAutoAdvance(href: string | undefined, ms: number): boolean {
  const { auto } = useSettings();
  useEffect(() => {
    if (!auto || !href) return;
    const t = setTimeout(() => navigateTo(href), ms);
    return () => clearTimeout(t);
  }, [auto, href, ms]);
  return auto && !!href;
}
