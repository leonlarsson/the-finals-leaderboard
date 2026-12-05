import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, type Plugin } from "vite";

// import mkcert from "vite-plugin-mkcert";

/** Preloads the Latin Saira files so the first paint already uses the real font. */
const preloadFonts = (): Plugin => ({
  name: "preload-fonts",
  transformIndexHtml: {
    order: "post",
    handler: (_, ctx) => {
      if (!ctx.bundle) return;

      return Object.keys(ctx.bundle)
        .filter((file) =>
          /saira-latin-wght-(normal|italic)-.*\.woff2$/.test(file),
        )
        .map((file) => ({
          tag: "link",
          attrs: {
            rel: "preload",
            href: `/${file}`,
            as: "font",
            type: "font/woff2",
            crossorigin: "",
          },
          injectTo: "head-prepend" as const,
        }));
    },
  },
});

// Note: Add mkcert() to the plugins array to enable HTTPS
// This was originally added to test the navigator.share API
export default defineConfig({
  plugins: [TanStackRouterVite(), react(), preloadFonts()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
