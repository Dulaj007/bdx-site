import { expect, test } from "@playwright/test";

const PAGES = { home: "/", documentation: "/documentation/" };
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1100 }, desktop: { width: 1440, height: 900 }, "large screen": { width: 2560, height: 1350 } };

/** Everything that goes wrong on a page while it is open. */
function watch(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

for (const [name, address] of Object.entries(PAGES)) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    test(`${name} opens on a ${size} without an error, and never scrolls sideways`, async ({ page }) => {
      const errors = watch(page);
      await page.setViewportSize(viewport);
      await page.goto(address);
      await expect(page.locator("h1")).toHaveCount(1);
      await page.waitForTimeout(600);
      for (let part = 0; part <= 10; part += 1) {
        const wide = await page.evaluate((n) => {
          window.scrollTo({ top: (document.documentElement.scrollHeight * n) / 10, behavior: "instant" });
          return document.documentElement.scrollWidth - document.documentElement.clientWidth;
        }, part);
        expect(wide).toBeLessThanOrEqual(0);
        await page.waitForTimeout(60);
      }
      expect(errors).toEqual([]);
    });
  }

  test(`every demo of ${name} plays to its end`, async ({ page }) => {
    const errors = watch(page);
    await page.goto(address);
    const shows = page.locator(".show");
    for (let n = 0; n < await shows.count(); n += 1) await shows.nth(n).evaluate((show) => show.show.all());
    expect(errors).toEqual([]);
  });

  test(`${name} can be read with less motion`, async ({ page }) => {
    const errors = watch(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(address);
    await page.waitForTimeout(400);
    await expect(page.locator("html")).not.toHaveClass(/live/);
    for (const words of await page.locator("main h2").all()) await expect(words).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("the download buttons lead to the released files", async ({ page, request }) => {
  await page.goto("/");
  const links = await page.locator("[data-get]").evaluateAll((all) => [...new Set(all.map((a) => a.href))]);
  expect(links).toHaveLength(2);
  for (const link of links) expect(link).toMatch(/^https:\/\/github\.com\/Dulaj007\/bdx-app\/releases\/download\/v[\d.]+\/bdx-[\d.]+-windows(?:-full)?\.zip$/);
  for (const link of links) expect((await request.head(link)).status()).toBe(200);
});

test("a part of the film starts there, and says what happens", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "In a Windows program" }).click();
  const part = page.locator(".film-parts button").nth(3);
  await part.click();
  await expect(part).toHaveClass(/on/);
  await expect(page.locator(".film-says")).toContainText("Picture");
  await expect.poll(() => page.locator(".film video").evaluate((film) => film.currentTime), { timeout: 20_000 }).toBeGreaterThan(30);
  await expect(part).toHaveClass(/on/);
});

test("the search finds a button, and its demo plays", async ({ page }) => {
  await page.goto("/documentation/");
  await page.getByRole("searchbox").fill("ctrl alt p");
  await expect(page.locator("#found a").first()).toContainText("Pause");
  await page.keyboard.press("Enter");
  await expect(page.locator("#window-pause")).toHaveClass(/on/);
  await expect(page.locator("#window-pause")).toBeInViewport();
  await page.getByRole("searchbox").fill("qqqq");
  await expect(page.locator("#found")).toContainText("Nothing has these words");
});

test("a link to a button opens the page there", async ({ page }) => {
  await page.goto("/documentation/#map-tilt");
  await expect(page.locator("#map-tilt")).toBeInViewport();
  await expect(page.locator("#map-tilt")).toHaveClass(/on/);
});

test("the files of both bots can be read", async ({ page }) => {
  await page.goto("/documentation/");
  await page.getByRole("button", { name: "t02_step_2.py" }).click();
  await expect(page.locator(".code code")).toContainText('bot.web.click("search")');
  await page.getByRole("button", { name: "Add an order, in a program" }).click();
  await page.getByRole("button", { name: "t03_step_3.py" }).click();
  await expect(page.locator(".code code")).toContainText("Release button");
  for (const link of await page.locator("a[download]").all()) expect((await page.request.head(await link.evaluate((a) => a.href))).status()).toBe(200);
});

test("a step leads into the film", async ({ page }) => {
  await page.goto("/documentation/");
  await page.locator('#web [data-at="2"] .see').click();
  await expect(page.locator("#web .film-parts button").nth(2)).toHaveClass(/on/);
});

test("on a phone the contents open and close", async ({ page }) => {
  await page.setViewportSize(SIZES.phone);
  await page.goto("/documentation/");
  await page.getByRole("button", { name: "Contents" }).click();
  await page.locator("#contents").getByRole("link", { name: "The flow map" }).click();
  await expect(page.locator("#contents")).toBeHidden();
  await expect(page.locator("#map h2")).toBeInViewport();
});

/** How much of the words that can be read now has something of the 3D scene over or under it, from 0 to 1. */
async function covered(page) {
  const lines = await page.evaluate(() => [...document.querySelectorAll(":is(.scene, .end) :is(h1, h2, h3, p, small, .press, .more)")].flatMap((part) => {
    let seen = 1;
    for (let up = part; up; up = up.parentElement) seen *= Number(getComputedStyle(up).opacity);
    if (seen < 0.25 || (part.tagName === "P" && part.closest(".turns li:not(.on)"))) return [];
    const words = document.createRange();
    words.selectNodeContents(part);
    return [...words.getClientRects()].filter((line) => line.bottom > 0 && line.top < innerHeight).map(({ left, top, right, bottom }) => [left, top, right, bottom]);
  }));
  const style = await page.addStyleTag({ content: "html, body { background: transparent !important } body > *:not(#stage), main * { visibility: hidden !important }" });
  await page.waitForTimeout(100);
  const picture = (await page.screenshot({ omitBackground: true })).toString("base64");
  await style.evaluate((element) => element.remove());
  return page.evaluate(async ([from, all]) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${from}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d");
    canvas.drawImage(image, 0, 0);
    const { data } = canvas.getImageData(0, 0, image.width, image.height);
    const unit = image.width / innerWidth;
    let [every, under] = [0, 0];
    for (const [left, top, right, bottom] of all) {
      for (let y = Math.max(0, Math.floor(top * unit)); y < Math.min(image.height, bottom * unit); y += 1) {
        for (let x = Math.max(0, Math.floor(left * unit)); x < Math.min(image.width, right * unit); x += 1) {
          every += 1;
          if (data[(y * image.width + x) * 4 + 3] > 200) under += 1;  // a shadow or a glow is not in the way
        }
      }
    }
    return every ? under / every : 0;
  }, [picture, lines]);
}

for (const [width, height] of [[2560, 1350], [1920, 950], [1366, 650], [1024, 768], [820, 1180], [360, 640]]) {
  test(`the 3D scene leaves the words free on ${width} by ${height}`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 0.5 });
    await page.goto("/");
    await page.waitForSelector("html[data-stage=ready]");
    for (const place of [0, 0.1, 0.45, 1.3, 2.15, 2.5, 3.35, 4.55, 5.5, 6.7, 6.95, 7]) {
      await page.evaluate((s) => {
        const scene = document.querySelectorAll(".scene")[Math.floor(s)];
        const end = document.querySelector(".end");
        window.scrollTo({ top: scene ? scene.offsetTop + (s % 1) * scene.offsetHeight : end.offsetTop + (s - 7) * innerHeight, behavior: "instant" });
      }, place);
      await page.waitForTimeout(600);
      expect(await covered(page), `at ${place}`).toBeLessThan(0.005);
    }
    await page.close();
  });
}

test("a phone turned on its side gets the pictures, and the 3D scene when it is turned back", async ({ page }) => {
  await page.setViewportSize(SIZES.phone);
  await page.goto("/");
  await page.waitForSelector("html.live[data-stage=ready]");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("html")).not.toHaveClass(/live/);
  await expect(page.locator(".press-it .still")).toBeVisible();
  await page.setViewportSize(SIZES.phone);
  await expect(page.locator("html")).toHaveClass(/live/);
  await expect(page.locator(".press-it .still")).toBeHidden();
});
