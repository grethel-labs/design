// The painter on plain HTML, served without a bundler and under `default-src 'self'`.
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { build, type Rollup } from "vite";

const root = new URL("../../", import.meta.url);
const TYPES: Record<string, string> = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
};
const place = (shape = "box") =>
  `<span class="gl-frame" data-gl-frame="${shape}" aria-hidden="true"></span>`;
const button = (id: string) =>
  `<button type="button" class="gl-button" id="${id}">${place()}Open</button>`;

let problems: string[];

async function open(page: Page, body: string) {
  problems = [];
  // A border that fades has no colour to compare yet.
  await page.emulateMedia({ reducedMotion: "reduce" });
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  await page.route("**/lab/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice("/lab/".length);
    const headers = { "Content-Security-Policy": "default-src 'self'" };
    if (path === "page")
      return route.fulfill({
        headers,
        contentType: "text/html",
        body: `<!doctype html><html lang="en"><title>Lab</title>
          <link rel="stylesheet" href="/lab/dist/elements.css">
          <link rel="stylesheet" href="/lab/dist/themes/sketch.css">
          <link rel="stylesheet" href="/lab/dist/themes/knot.css"><body>${body}</body></html>`,
      });
    const file = readFileSync(new URL(path, root));
    const type = TYPES[extname(path)]!;
    // A browser needs an address for a package; a bundler would put it in.
    const rough = '"/lab/node_modules/roughjs/bundled/rough.esm.js"';
    const content = type === "text/javascript" ? file.toString().replace('"roughjs"', rough) : file;
    return route.fulfill({ headers, contentType: type, body: content });
  });
  await page.goto("/lab/page");
}

/** Starts the painter in the page with the hand-drawn theme; `stop()` ends it. */
const start = (page: Page) =>
  page.evaluate(async () => {
    const at = (path: string) => import(/* @vite-ignore */ `/lab/dist/${path}`);
    const [{ paint }, { sketch }] = [
      await at("paint/index.js"),
      await at("themes/sketch/index.js"),
    ];
    Object.assign(window, { paint, sketch, stop: paint(sketch) });
  });
const drawn = (page: Page, selector: string) => page.locator(`${selector} > .gl-frame > .gl-ink`);
const border = (page: Page, selector: string) =>
  page.locator(selector).evaluate((node) => getComputedStyle(node).borderTopColor);
const CLEAR = "rgba(0, 0, 0, 0)";
const INK = "rgb(23, 46, 50)";

test("a frame is drawn at the size of its element, in the colours of its area", async ({
  page,
}) => {
  await open(
    page,
    `<main data-gl-theme="sketch" data-gl-scheme="light">${button("a")}
      <div data-gl-scheme="dark">${button("b")}</div></main>`,
  );
  expect(await border(page, "#a")).toBe(INK);
  await start(page);
  await expect(drawn(page, "#a")).toHaveCount(1);
  await expect(drawn(page, "#b")).toHaveCount(1);
  expect(await border(page, "#a")).toBe(CLEAR);
  const [box, view] = await page.locator("#a").evaluate((node) => {
    const { width, height } = node.getBoundingClientRect();
    return [
      `0 0 ${Math.round(width)} ${Math.round(height)}`,
      node.querySelector("svg")!.getAttribute("viewBox"),
    ];
  });
  expect(view).toBe(box);
  await expect(drawn(page, "#a").locator("path").first()).toHaveCSS("stroke", INK);
  await expect(drawn(page, "#b").locator("path").first()).toHaveCSS("stroke", "rgb(247, 248, 250)");
  // Decoration only: the name stays the words.
  await expect(page.getByRole("button", { name: "Open", exact: true })).toHaveCount(2);
  expect(problems).toEqual([]);
});

test("it follows size, theme and what comes later, and stops", async ({ page }) => {
  await open(
    page,
    `<main data-gl-theme="sketch">${button("a")}</main><aside data-gl-theme="knot"></aside>`,
  );
  await start(page);
  const view = () => drawn(page, "#a").getAttribute("viewBox");
  await expect(drawn(page, "#a")).toHaveCount(1);
  const before = await view();
  await page.locator("#a").evaluate((node) => node.append(" the whole catalogue"));
  await expect.poll(view).not.toBe(before);

  await page.locator("main").evaluate((node) => (node.dataset.glTheme = "knot"));
  await expect(drawn(page, "#a")).toHaveCount(0);
  expect(await border(page, "#a")).not.toBe(CLEAR);
  await page.locator("main").evaluate((node) => (node.dataset.glTheme = "sketch"));
  await expect(drawn(page, "#a")).toHaveCount(1);

  // Moved into an area with another theme, and back.
  const move = (to: string) =>
    page.evaluate((to) => document.querySelector(to)!.append(document.querySelector("#a")!), to);
  await move("aside");
  await expect(drawn(page, "#a")).toHaveCount(0);
  await move("main");
  await expect(drawn(page, "#a")).toHaveCount(1);

  await page.evaluate((html) => {
    document
      .querySelector("main")!
      .append(new DOMParser().parseFromString(html, "text/html").body.firstChild!);
  }, button("late"));
  await expect(drawn(page, "#late")).toHaveCount(1);

  await page.evaluate(() => (window as unknown as { stop: () => void }).stop());
  await expect(page.locator(".gl-ink")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("a painter that fails leaves the CSS border", async ({ page }) => {
  await open(
    page,
    ["throws", "junk", "script", "nothing", "newer"]
      .map((name) => `<div data-gl-theme="${name}">${button(name)}${button(`${name}-2`)}</div>`)
      .join("") + `<div data-gl-theme="sketch">${button("good")}</div>`,
  );
  await page.evaluate(async () => {
    const { paint } = await import(/* @vite-ignore */ `/lab/dist/paint/index.js` as string);
    const theme = (name: string, frame: () => unknown, contract = 1) => ({
      name,
      contract,
      painters: { frame },
    });
    paint([
      theme("throws", () => {
        throw new Error("broken");
      }),
      theme("junk", () => "M0 0"),
      theme("script", () => [{ part: "line", d: '"><img src=x onerror=alert(1)>' }]),
      theme("nothing", () => []),
      theme("newer", () => [{ part: "line", d: "M0 0h9" }], 2),
    ]);
  });
  await start(page);
  await expect(drawn(page, "#good")).toHaveCount(1);
  await expect(page.locator(".gl-ink")).toHaveCount(1);
  for (const name of ["throws", "junk", "script", "nothing", "newer"])
    expect(await border(page, `#${name}`), name).not.toBe(CLEAR);
  // Said once for each theme, not for each place.
  expect(problems.map((text) => /The theme "(\w+)" could not draw/.exec(text)?.[1])).toEqual([
    "throws",
    "junk",
    "script",
  ]);
});

test("a table with 500 rows shares two observers and draws what is near", async ({ page }) => {
  const rows = Array.from(
    { length: 500 },
    (_, i) => `<tr><td>${i}</td><td>${button(`r${i}`)}</td></tr>`,
  );
  await open(
    page,
    `<main data-gl-theme="sketch"><table class="gl-table"><tbody>${rows.join("")}</tbody></table></main>`,
  );
  await page.evaluate(() => {
    const made: string[] = [];
    for (const name of ["ResizeObserver", "IntersectionObserver"] as const) {
      const Real = window[name] as unknown as new (...args: unknown[]) => object;
      (window as unknown as Record<string, unknown>)[name] = class extends Real {
        constructor(...args: unknown[]) {
          super(...args);
          made.push(name);
        }
      };
    }
    Object.assign(window, { made });
  });
  await start(page);
  await expect(drawn(page, "#r0")).toHaveCount(1);
  await expect(drawn(page, "#r499")).toHaveCount(0);
  expect(await page.locator(".gl-ink").count()).toBeLessThan(60);
  expect(await border(page, "#r499")).toBe(INK);
  await page.locator("#r499").scrollIntoViewIfNeeded();
  await expect(drawn(page, "#r499")).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { made: string[] }).made)).toEqual([
    "ResizeObserver",
    "IntersectionObserver",
  ]);
  expect(problems).toEqual([]);
});

test("too many at once: the rest keeps its border until there is room", async ({ page }) => {
  const small = (i: number) => `<span class="gl-box" id="s${i}">${place()}</span>`;
  await open(
    page,
    `<main data-gl-theme="sketch">${Array.from({ length: 450 }, (_, i) => small(i)).join("")}</main>`,
  );
  // All of them near the screen.
  await page.addStyleTag({ url: "/lab/test/fixtures/crowd.css" });
  await start(page);
  await expect(page.locator(".gl-ink")).toHaveCount(400);
  await expect(drawn(page, "#s449")).toHaveCount(0);
  await page.evaluate(() => {
    for (let i = 0; i < 100; i++) document.querySelector(`#s${i}`)!.remove();
  });
  await expect(page.locator(".gl-ink")).toHaveCount(350);
  await expect(drawn(page, "#s449")).toHaveCount(1);
});

test("on paper and with forced colours the CSS border stands", async ({ page, browserName }) => {
  await open(page, `<main data-gl-theme="sketch" data-gl-scheme="light">${button("a")}</main>`);
  await start(page);
  await expect(drawn(page, "#a")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(drawn(page, "#a")).toBeHidden();
  expect(await border(page, "#a")).toBe(INK);
  await page.emulateMedia({ media: "screen" });
  await expect(drawn(page, "#a")).toBeVisible();
  if (browserName !== "chromium") return; // only Chromium can emulate them
  await page.emulateMedia({ forcedColors: "active" });
  await expect(drawn(page, "#a")).toBeHidden();
  expect(await border(page, "#a")).not.toBe(CLEAR);
});

test("it draws in a shadow root", async ({ page }) => {
  await open(page, `<div id="host"></div>`);
  await start(page);
  await page.evaluate(
    (html) => {
      const { paint, sketch } = window as unknown as {
        paint: (theme: unknown, root: ShadowRoot) => void;
        sketch: unknown;
      };
      const shadow = document.querySelector("#host")!.attachShadow({ mode: "open" });
      const { head, body } = new DOMParser().parseFromString(html, "text/html");
      shadow.append(...head.children, ...body.children);
      paint(sketch, shadow);
    },
    `<link rel="stylesheet" href="/lab/dist/elements.css"><div data-gl-theme="sketch">${button("in")}</div>`,
  );
  await expect(drawn(page, "#in")).toHaveCount(1);
});

test("React takes over a page that is already drawn", async ({ page }) => {
  const input = fileURLToPath(new URL("test/fixtures/hydrate.js", root));
  // The development build of React, because only that one complains.
  const { output } = (await build({
    configFile: false,
    mode: "development",
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"' },
    build: { write: false, minify: false, rollupOptions: { input } },
  })) as Rollup.RollupOutput;
  await open(page, "");
  await page.route("**/app.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: output[0].code }),
  );
  await page.addScriptTag({ url: "/app.js", type: "module" });
  await expect(page.locator("body")).toHaveAttribute("data-same", "true");
  await expect(drawn(page, "#a")).toHaveCount(1);
  expect(problems).toEqual([]);
});
