import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.michi.wayfinding",
  appName: "Michi",
  webDir: "dist",
  // Native plugins used by the guidance engine:
  //  - @capacitor/geolocation        (position when GPS is available)
  //  - @capacitor/local-notifications (get-off / switch alerts with screen off)
};

export default config;
