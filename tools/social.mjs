// The picture that is shown where someone shares a link to the site. Run it again when the first scene changes: node tools/social.mjs
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const at = (path) => resolve(import.meta.dirname, "..", path);
const inline = (path, type) => `data:${type};base64,${readFileSync(at(path)).toString("base64")}`;
const font = inline("node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2", "font/woff2");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  @font-face { font-family: Archivo; src: url(${font}); font-weight: 100 900; font-stretch: 62% 125%; }
  body { margin: 0; width: 1200px; height: 630px; position: relative; overflow: hidden; background: #d91c36; color: #fff; font-family: Archivo; }
  h1 { position: absolute; left: 52px; top: 70px; margin: 0; font-size: 172px; font-weight: 820; font-stretch: 116%; line-height: .84; letter-spacing: -.05em; }
  h1 span { display: block; }
  p { position: absolute; left: 64px; bottom: 54px; width: 560px; margin: 0; font-size: 33px; line-height: 1.3; font-weight: 520; }
  img { position: absolute; right: 74px; top: 22px; height: 586px; }
</style><h1><span>Show it</span><span>once.</span></h1><p>BDX records how a job is done, plays it back and builds the bot. Free for Windows.</p><img src="${inline("src/assets/stills/hero.webp", "image/webp")}">`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(200);
await page.screenshot({ path: at("public/social.jpg"), type: "jpeg", quality: 86 });
await browser.close();
