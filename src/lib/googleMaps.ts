// Google Maps handoff. Walking legs open Google Maps via the documented
// Maps URLs scheme (no API key): https://developers.google.com/maps/documentation/urls/get-started
// On Android/iOS the URL opens the Google Maps app when it is installed.

export type TravelMode = "walking" | "driving" | "transit" | "bicycling";

export function directionsUrl(destination: string, mode: TravelMode = "walking", origin?: string): string {
  const p = new URLSearchParams({ api: "1", destination, travelmode: mode });
  if (origin) p.set("origin", origin);
  return `https://www.google.com/maps/dir/?${p.toString()}`;
}
