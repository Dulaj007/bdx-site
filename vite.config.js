import { resolve } from "node:path";
import { defineConfig } from "vite";
import { shows } from "./src/docs/content/index.js";
import { has } from "./src/shared/release.js";
import { listOf } from "./src/shared/render.js";

// Where the site is published. Links to it from elsewhere need the whole address; everything inside the pages is relative.
const SITE = (process.env.SITE_URL || "https://bdx.ydulaj.com").replace(/\/$/, "");

// What the demos explain is written into the pages here, so it can be read without any script. What is not released yet is left out.
const words = {
  name: "words-of-the-shows",
  transformIndexHtml: {
    order: "pre",
    handler: (html) => html
      .replaceAll("%SITE%", SITE)
      .replace(/<!-- show:(\w+) (\d) -->/g, (_all, id, level) => listOf({ ...shows[id], items: shows[id].items.filter((item) => !item.since || has(item.since)) }, Number(level)))
      .replace(/<(\w+)([^>]*) data-since="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g, (all, _tag, _a, since) => (has(since) ? all : "")),
  },
};

// Two pages, and the one for an address that is not there. The addresses of the files are relative, so the site works at a domain's root and in a folder of one.
export default defineConfig({
  base: "./",
  plugins: [words],
  build: {
    target: "es2022",
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        documentation: resolve(import.meta.dirname, "documentation/index.html"),
        missing: resolve(import.meta.dirname, "404.html"),
      },
    },
  },
});
