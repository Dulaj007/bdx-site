// The picture that is shown where someone shares a link to the site. Run it again when the first scene changes: node tools/social.mjs
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const at = (path) => resolve(import.meta.dirname, "..", path);
const inline = (path, type) => `data:${type};base64,${readFileSync(at(path)).toString("base64")}`;
const font = inline("node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2", "font/woff2");
const browser = await chromium.launch({ args: ["--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  @font-face { font-family: Archivo; src: url(${font}); font-weight: 100 900; font-stretch: 62% 125%; }
  body { margin: 0; width: 1200px; height: 630px; position: relative; overflow: hidden; background: #f5f5f7; color: #1c1d21; font-family: Archivo; text-align: center; }
  h1 { margin: 40px 0 0; font-size: 138px; font-weight: 680; line-height: 1; letter-spacing: -.048em; word-spacing: .05em; }
  p { margin: 12px 0 0; font-size: 30px; line-height: 1.3; letter-spacing: -.008em; color: #43464f; }
  img { position: absolute; left: 50%; top: 262px; width: 560px; translate: -50% 0; }
</style><h1>Show it once.</h1><p>BDX does the job again, and builds the bot. Free for Windows.</p><img src="${inline("src/assets/stills/hero.webp", "image/webp")}">`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(200);
await page.screenshot({ path: at("public/social.jpg"), type: "jpeg", quality: 88 });
await browser.close();
