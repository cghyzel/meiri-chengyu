import { resolve } from "node:path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { licensesPlugin } from "./data/build/licenses-plugin";

// Relative base so the build works at https://<user>.github.io/<repo>/ whatever the repo is called.
export default defineConfig({
  base: "./",
  // R-60: the About page is a second entry.
  build: { rollupOptions: { input: { main: resolve(__dirname, "index.html"), about: resolve(__dirname, "about.html") } } },
  plugins: [
    licensesPlugin(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "每日成语 Daily Idiom",
        short_name: "每日成语",
        description: "每天一个成语：猜字、看部件、写句子。",
        lang: "zh-CN",
        theme_color: "#7a1f1f",
        background_color: "#f7f2e8",
        display: "standalone",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      // R-36: cache the app shell and the word data for offline play.
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,json}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // R-60: the About and license pages are real pages, never replaced by the game shell.
        navigateFallbackDenylist: [/about\.html$/, /\/licenses\//],
      },
    }),
  ],
});
