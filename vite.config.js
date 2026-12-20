/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
// Michi runs as an installable PWA in the browser and is wrapped by
// Capacitor into a native Android/iOS app for the store-free APK build.
// `--mode preview-artifact` builds a plain static copy (no service worker) for
// sharing the prototype as a hosted page, where service workers are blocked.
export default defineConfig(function (_a) {
    var mode = _a.mode;
    return ({
        base: "./",
        plugins: [
            react(),
            mode !== "preview-artifact" &&
                VitePWA({
                    registerType: "autoUpdate",
                    includeAssets: ["icons/icon-192.png", "icons/icon-512.png"],
                    manifest: {
                        name: "Michi — way-finding for Japan",
                        short_name: "Michi",
                        description: "Door-to-door guidance for newcomers in Japan: which platform, which bus, when to get off.",
                        theme_color: "#5B5BE6",
                        background_color: "#F3F1FB",
                        display: "standalone",
                        orientation: "portrait",
                        start_url: "./",
                        icons: [
                            { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
                            { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
                            {
                                src: "icons/icon-512.png",
                                sizes: "512x512",
                                type: "image/png",
                                purpose: "maskable",
                            },
                        ],
                    },
                    workbox: {
                        // Cache the app shell so Michi keeps working with no signal —
                        // a core requirement (underground, lost connection).
                        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"],
                        navigateFallback: "index.html",
                        // Fonts come from Google Fonts; cache them so the UI keeps its type offline.
                        runtimeCaching: [
                            {
                                urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
                                handler: "CacheFirst",
                                options: { cacheName: "google-fonts", expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 } },
                            },
                        ],
                    },
                }),
        ],
        server: { host: true, port: 5173 },
        test: { include: ["src/**/*.test.ts"] },
    });
});
