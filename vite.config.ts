import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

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

export default defineConfig({
  plugins: [
    tanstackRouter({ autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    preloadFonts(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  define: {
    __BUILD_ID__: JSON.stringify(Date.now().toString(36)),
  },
});
