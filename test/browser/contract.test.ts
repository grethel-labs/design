// The element contract: what a page says about itself, and marks on its elements.
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

const app = async (page: Page) => {
  await openApp(page, "fixtures/page.tsx");
  await page.evaluate(() => window.page!.ready());
};
const gallery = async (page: Page, theme: string) => {
  await page.goto("/");
  await page.getByRole("button", { name: theme, exact: true }).click();
  await page.locator('[data-el="page/new/row"]').scrollIntoViewIfNeeded();
  // `ready` never comes here: the gallery always shows something that loads.
  await expect(page.locator('[data-el="page/done/row"]')).toHaveAttribute("title", /^Done/);
};
const under = (page: Page, kind: string, shape = "box") =>
  page.locator(`[data-el="page/${kind}/${shape}"] .gl-mark`);

test("a secret is nowhere: not in the index, a mark, an error or an event", async ({ page }) => {
  const said: string[] = [];
  page.on("console", (message) => said.push(message.text()));
  await page.addInitScript(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    const dispatch = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (event) {
      heard.push(event.type + JSON.stringify((event as CustomEvent).detail ?? null));
      return dispatch.call(this, event);
    };
  });
  await app(page);
  await page.getByLabel("Token").fill("hunter3");
  const all = await page.evaluate(async () => {
    const view = window.page!;
    const out: unknown[] = [];
    for (const id of ["token", "pass", "keys", "keys/0"]) {
      out.push(view.find(id), view.spec(id), view.index({ under: id }), view.mark(id, "problem"));
      out.push(view.find(id), view.reveal(id));
    }
    out.push(view.index(), view.tree(), view.twice());
    const release = view.hold();
    out.push(await view.ready().catch((error: Error) => `${error.message} ${error.stack}`));
    release();
    await view.ready();
    // The field itself holds what a person typed; everything else must not.
    const copy = document.documentElement.cloneNode(true) as Element;
    copy.querySelector("input")!.remove();
    copy.querySelectorAll("script").forEach((node) => node.remove());
    out.push(copy.outerHTML, (window as unknown as { heard: string[] }).heard);
    return JSON.stringify(out);
  });
  expect(all).toContain('"id":"token"');
  expect(all).toContain("still hold the page");
  expect(all + said.join()).not.toContain("hunter");
});

test("an element without a page says so, a plain button needs none", async ({ page }) => {
  await app(page);
  await expect(page.locator("#caught")).toHaveText("an element outside of <Page>");
  await expect(page.getByRole("button", { name: "Without a page" })).toBeVisible();
});

test("texts and addresses come from the app", async ({ page }) => {
  await app(page);
  const words = page.locator('[data-el="words"]');
  const marks = () => page.evaluate(() => window.page!.find("words")!.marks);
  await page.evaluate(() => window.page!.mark("words", "problem", "Zu lang."));
  await expect(words).toHaveAccessibleDescription("Fehler: Zu lang.");
  const go = (to: string) =>
    page.evaluate((to) => (window as unknown as { go: (to: string) => void }).go(to), to);
  await go("/start?tab=2");
  expect(await marks()).toEqual(["problem"]);
  await go("/other");
  expect(await marks()).toEqual([]);
  await expect(words).not.toHaveAttribute("title");
  await expect(words).not.toHaveAttribute("aria-describedby");
});

test("what is not drawn yet is not on the page", async ({ page }) => {
  await app(page);
  const known = () =>
    page.evaluate(() => {
      const view = window.page!;
      const ids = view.index().map(({ id }) => id);
      return [ids.includes("later/in"), Boolean(view.find("later")), view.mark("later", "new")];
    });
  expect(await known()).toEqual([false, false, false]);
  await page.locator("[data-later]").evaluate((node) => node.removeAttribute("data-later"));
  expect(await known()).toEqual([true, true, true]);
});

test("every mark differs without colour, drawn or not", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gallery(page, "plain");
  const kinds = ["important", "edited", "missing", "problem", "new", "done"];
  const look = (kind: string) =>
    page.locator(`[data-el="page/${kind}/box"]`).evaluate((node) => {
      const { borderTopStyle } = getComputedStyle(node.querySelector(".gl-mark")!);
      return `${getComputedStyle(node, "::after").content.slice(0, 3)} ${borderTopStyle}`;
    });
  const looks = [];
  for (const kind of kinds) looks.push(await look(kind));
  expect(looks).toEqual([
    '"→" solid',
    '"•" solid',
    '"?" dashed',
    '"!" double',
    '"+" dotted',
    '"✓" solid',
  ]);
  await expect(page.locator('[data-el="page/missing/field"]')).toHaveCSS("outline-style", "dashed");
  await expect(page.locator('[data-el="page/problem/box"]')).toHaveAccessibleDescription(
    "Problem: This port is taken.",
  );

  await gallery(page, "sketch");
  await expect(under(page, "problem").locator(".gl-ink")).toBeVisible();
  await expect(under(page, "problem")).toHaveCSS("border-top-width", "0px");
  await page.locator('[data-el="page/missing/box"]').scrollIntoViewIfNeeded();
  await expect(under(page, "missing").locator("path").first()).toHaveCSS(
    "stroke-dasharray",
    /^9(px)?, 7(px)?$/,
  );
  await page.emulateMedia({ media: "print" });
  await expect(under(page, "problem").locator(".gl-ink")).toBeHidden();
  await expect(under(page, "problem")).toHaveCSS("border-top-width", "5px");
});

test("a mark is drawn stroke by stroke, or at once with reduced motion", async ({ page }) => {
  await gallery(page, "sketch");
  await page.locator('[data-el="page/edited/box"]').scrollIntoViewIfNeeded();
  const mark = () =>
    page.evaluate(async () => {
      const view = window.page!;
      view.clear("form");
      view.mark("page/edited/box", "edited", undefined, "form");
      const find = () => document.querySelector('[data-el="page/edited/box"] .gl-ink-line');
      while (!find()) await new Promise(requestAnimationFrame);
      const { animationName, animationDuration } = getComputedStyle(find()!);
      return [animationName, parseFloat(animationDuration) > 0];
    });
  expect(await mark()).toEqual(["gl-draw", true]);
  await expect(under(page, "edited")).not.toHaveAttribute("data-gl-enter");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await mark())[0]).toBe("none");
});

test("a mark on a drawing keeps its look, whatever the drawing says about its classes", async ({
  page,
}) => {
  await gallery(page, "sketch");
  const looks = await page.evaluate(() =>
    ["problem", "missing"].map((kind) => {
      const node = document.querySelector(`[data-el="page/${kind}/node"]`)!;
      const lines = [...node.querySelectorAll(".gl-mark-svg rect")].map((line) => {
        const { fill, stroke, strokeWidth, strokeDasharray } = getComputedStyle(line);
        return [fill, stroke, strokeWidth, strokeDasharray].join(" ");
      });
      const { fill } = getComputedStyle(node.querySelector(".gl-mark-badge circle")!);
      return { lines: lines.map((line) => line.replace(fill, "mark")) };
    }),
  );
  expect(looks[0]!.lines).toHaveLength(3); // double: line, gap, line
  expect(looks[0]!.lines[0]).toBe("none mark 20px none");
  expect(looks[0]!.lines[1]).not.toContain("mark");
  expect(looks[0]!.lines[2]).toBe("none mark 6px none");
  expect(looks[1]!.lines).toEqual(["none mark 12px 18px, 14px"]);
});

test("a marked link in a drawing is reached once with the keyboard, as before", async ({
  page,
}) => {
  await app(page);
  const stops = async () => {
    const seen: string[] = [];
    await page.locator("#start").focus();
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() => document.activeElement!.getAttribute("aria-label") ?? ""),
      );
    }
    return seen;
  };
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "afterbegin",
      `<button id="start">Start</button><div data-gl-theme="plain"><svg width="300" height="60">
        <g id="node"><a href="#/x" aria-label="link"><rect width="80" height="40" /></a>
        <g tabindex="0" role="button" focusable="true" aria-label="group"><rect x="90" width="80" height="40" /></g>
        <foreignObject x="180" width="80" height="40"><button aria-label="button">B</button></foreignObject></g>
      </svg></div>`,
    );
    const spec = { id: "drawn", kind: "node", name: "Drawn" } as const;
    window.page!.enter(spec, null, document.querySelector("#node")!);
  });
  const before = await stops();
  expect(before).toEqual(expect.arrayContaining(["link", "group", "button"]));
  await page.evaluate(() => window.page!.mark("drawn", "problem"));
  await expect(page.locator(".gl-mark-svg rect")).toHaveCount(6);
  expect(await stops()).toEqual(before);
  const left = await page
    .locator(".gl-mark-svg *")
    .evaluateAll((nodes) => [...new Set(nodes.flatMap((node) => node.getAttributeNames()))]);
  expect(left.toSorted()).toEqual(["class", "height", "width", "x"]);
});

test("marks at the edge never make the page scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gallery(page, "sketch");
  const part = page.locator('[data-el="page/problem/box"]');
  await part.evaluate((node) => {
    node.style.setProperty("position", "fixed");
    node.style.setProperty("right", "0");
    node.style.setProperty("top", "40px");
  });
  await page.setViewportSize({ width: 321, height: 700 });
  await expect(part).toHaveAttribute("data-mark-edge", "");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
});

test("forced colours: the borders of the system, told apart by border and badge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium can emulate them");
  await page.emulateMedia({ forcedColors: "active" });
  await gallery(page, "sketch");
  await expect(page.locator(".gl-ink:visible")).toHaveCount(0);
  await expect(under(page, "problem")).toHaveCSS("border-top-style", "double");
  await expect(under(page, "new")).toHaveCSS("border-top-style", "dotted");
});
