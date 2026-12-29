import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) =>
  mode === "page"
    ? {
        // injected scripts cannot use imports, so this one is built apart, in a single file
        build: {
          emptyOutDir: false,
          copyPublicDir: false,
          rolldownOptions: { input: "src/page.ts", output: { format: "iife", entryFileNames: "page.js" } },
        },
      }
    : {
        base: "./",
        // inlined data: URLs would be blocked by the manifest CSP
        build: { assetsInlineLimit: 0 },
        plugins: [tailwindcss()],
      },
);
