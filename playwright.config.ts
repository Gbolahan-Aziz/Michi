import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  use: { baseURL: "http://localhost:4174", trace: "off", ...devices["Pixel 7"] },
  webServer: {
    command:
      "npx vite build --mode preview-artifact --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --port 4174 --strictPort",
    port: 4174,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
