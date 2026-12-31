import { expect, test } from "@playwright/test";

const PAGES = { home: "/", documentation: "/documentation/" };
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1100 }, desktop: { width: 1440, height: 900 } };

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
});
