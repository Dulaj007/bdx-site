import { resolve } from "node:path";
import { defineConfig } from "vite";

// Two pages. The addresses of the files are relative, so the site works at a domain's root and in a folder of one.
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        documentation: resolve(import.meta.dirname, "documentation/index.html"),
      },
    },
  },
});
