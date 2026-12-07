import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { landingAtRoot } from "./vite.landing";

// Vendor chunking keeps the app entry small and lets browsers cache libraries
// across deploys. Order matters: more specific groups first.
function manualChunks(id: string): string | undefined {
  if (!id.includes("node_modules")) return undefined;
  const has = (...names: string[]) => names.some((n) => id.includes(`/node_modules/${n}/`) || id.includes(`/node_modules/${n}`));

  if (has("leaflet", "react-leaflet", "@react-leaflet")) return "vendor-maps";
  // recharts is only used by lazy-loaded chart components; visx/d3 are used by a few routes statically
  if (has("recharts", "victory-vendor", "decimal.js-light", "recharts-scale", "es-toolkit", "immer", "reselect", "redux", "@reduxjs", "react-redux")) return "vendor-recharts";
  if (has("@visx", "d3-", "internmap", "delaunator", "robust-predicates")) return "vendor-visx";
  if (has("html5-qrcode")) return "vendor-qr-scanner";
  if (has("@tanstack")) return "vendor-tanstack";
  if (has("radix-ui", "@radix-ui", "@floating-ui", "cmdk", "react-remove-scroll", "aria-hidden")) return "vendor-radix";
  if (has("react-hook-form", "@hookform", "zod")) return "vendor-forms";
  if (has("i18next", "react-i18next")) return "vendor-i18n";
  if (has("date-fns", "react-day-picker")) return "vendor-dates";
  if (has("sweetalert2", "canvas-confetti", "@react-spring", "@dnd-kit")) return "vendor-ui-extras";
  if (has("react", "react-dom", "scheduler", "use-sync-external-store")) return "vendor-react";
  return undefined;
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // Splits each route into its own chunk so the first page load only fetches what it needs.
    // Must run before react(). Reads tsr.config.json.
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    landingAtRoot(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: { manualChunks },
    },
  },
});
