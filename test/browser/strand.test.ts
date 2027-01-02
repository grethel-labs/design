// The Knotenstrang in a real page: it lays its threads past the text and takes itself away again.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const dist = (path: string) => readFileSync(new URL(`../../dist/${path}`, import.meta.url), "utf8");

const section = (i: number) => `
  <section>
    <div data-gl-tap="heading"><h2>Abschnitt ${i}</h2></div>
    <p>Ein Absatz, der lang genug ist, um über die ganze Breite zu laufen und umzubrechen, damit
    ein Faden viel Gelegenheit hätte, ihn zu treffen. ${"Noch ein Satz. ".repeat(6)}</p>
    <div data-gl-tap="row">Eine Zeile</div>
    <div style="display:flex;gap:12px;margin-top:40px">
      <div data-gl-tap="frame" style="width:140px;height:90px;background:#888"></div>
      <div data-gl-tap="frame" style="width:140px;height:90px;background:#666"></div>
    </div>
    <p>Danach. <a href="#x">Ein Verweis</a></p>
    <div data-gl-tap="divider"></div>
  </section>`;

/** Starts a strand in a page of six sections; `window.handle` is what it gave back. */
async function open(page: Page, options: object = {}) {
  await page.route(/\/strand-test\/.*/, (route) => {
    const path = new URL(route.request().url()).pathname.slice("/strand-test/".length);
    if (path.endsWith(".js"))
      return route.fulfill({ contentType: "text/javascript", body: dist(path) });
    if (path.endsWith(".css")) return route.fulfill({ contentType: "text/css", body: dist(path) });
    return route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><link rel="stylesheet" href="elements.css"><main>${Array.from({ length: 6 }, (_, i) => section(i)).join("")}</main>`,
    });
  });
  await page.goto("/strand-test/index.html");
  await page.evaluate(async (given) => {
    const url = "/strand-test/paint/strand/strand.js";
    const { strand } = await import(url);
    Object.assign(window, { handle: strand(document.querySelector("main")!, given) });
  }, options);
}

/** Points of drawn threads that lie on a line of text or on a link. */
const onText = (page: Page) =>
  page.evaluate(() => {
    const boxes: DOMRect[] = [];
    const texts = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      if (!node.textContent!.trim()) continue;
      range.selectNodeContents(node);
      boxes.push(...range.getClientRects());
    }
    let found = 0;
    for (const path of document.querySelectorAll<SVGPathElement>(".gl-strand-thread path")) {
      const matrix = path.getScreenCTM()!;
      const length = path.getTotalLength();
      for (let at = 0; at <= length; at += 3) {
        const p = path.getPointAtLength(at).matrixTransform(matrix);
        if (boxes.some((b) => p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom))
          found++;
      }
    }
    return found;
  });

for (const [name, width, side] of [
  ["wide", 1200, "left"],
  ["wide, on the right", 1200, "right"],
  ["on a phone", 390, "left"],
] as const)
  test(`threads pass the text: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, { side });
    await expect(page.locator(".gl-strand-thread").first()).toBeAttached();
    expect(await onText(page)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });

test("it draws again when the content shrinks", async ({ page }) => {
  await open(page);
  const height = () =>
    page.evaluate(() => Number(document.querySelector(".gl-strand-braid")!.getAttribute("height")));
  const before = await height();
  await page.evaluate(() => {
    for (const node of [...document.querySelectorAll("section")].slice(2)) node.remove();
  });
  await expect.poll(height).toBeLessThan(before / 2);
});

test("with reduced motion all of it is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const threads = await page.locator(".gl-strand-thread").count();
  await expect(page.locator(".gl-strand-thread.gl-strand-on")).toHaveCount(threads);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("destroy takes everything away", async ({ page }) => {
  await open(page, { navigate: "Abschnitte" });
  await expect(page.getByRole("navigation", { name: "Abschnitte" })).toBeAttached();
  await page.evaluate(() =>
    (window as unknown as { handle: { destroy(): void } }).handle.destroy(),
  );
  await expect(page.locator(".gl-strand-layer")).toHaveCount(0);
  expect(await page.locator("main").getAttribute("style")).toBe("");
  await expect(page.locator("main")).not.toHaveAttribute("data-gl-strand");
});
