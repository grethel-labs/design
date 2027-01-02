// The gallery runs the built package under `default-src 'self'`.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Gallery" })).toBeVisible();
  // In a narrow place a diagram gets higher when it is drawn, and what is below it moves.
  await expect(page.locator(".gl-diagram")).not.toHaveCount(0);
  await expect(page.locator('.gl-diagram[aria-busy="true"]')).toHaveCount(0);
});
test.afterEach(() => expect(problems).toEqual([]));

const THEMES = ["plain", "sketch", "knot"] as const;
/** The parts of the gallery that are areas of their own, `data-area`. */
const AREAS = [...THEMES, "scheme-only"];
const areaOf = (name: string) => `[data-area="${name}"]`;
const choose = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const outside = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Everything a finger has to hit, and text that is too small. */
const tooSmall = (page: Page) =>
  page.evaluate(() => {
    const seen = [...document.querySelectorAll("body *")].filter((node) => node.checkVisibility());
    // A link inside a sentence is as high as its line: WCAG leaves it out (2.5.5, "Inline").
    const inline = (node: Element) =>
      node.matches("a") &&
      getComputedStyle(node).display === "inline" &&
      [...node.parentElement!.childNodes].some((one) => one instanceof Text && one.data.trim());
    const targets = seen.filter(
      (node) => node.matches("button, input, select, textarea, a[href]") && !inline(node),
    );
    return [
      ...targets
        // A box to tick is pressed by its label too.
        .map(
          (node) =>
            (node.matches("[type=checkbox], [type=radio]") && node.closest("label")) || node,
        )
        .map((node) => ({ node, box: node.getBoundingClientRect() }))
        .filter(({ box }) => box.width < 44 || box.height < 44)
        .map(({ node, box }) => `${node.outerHTML.slice(0, 80)} ${box.width}x${box.height}`),
      ...seen
        .filter((node) => Number.parseFloat(getComputedStyle(node).fontSize) < 12)
        .map((node) => `small text: ${node.outerHTML.slice(0, 80)}`),
    ];
  });

for (const theme of THEMES) {
  for (const colorScheme of ["light", "dark"] as const)
    // The page and each area by itself: all at once takes longer than one test may.
    for (const part of ["page", ...AREAS])
      test(`${theme}: axe finds nothing, ${colorScheme}, ${part}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await choose(page, theme);
        const check = async (include: string, exclude: string[] = []) => {
          const axe = new AxeBuilder({ page }).include(include);
          for (const one of exclude) axe.exclude(one);
          const { violations } = await axe
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
            .analyze();
          return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
        };
        if (part !== "page") {
          expect(await check(areaOf(part))).toEqual([]);
          return;
        }
        expect(await page.locator("[data-area]").count()).toBe(AREAS.length);
        expect(await check("html", AREAS.map(areaOf))).toEqual([]);
        await page.getByRole("button", { name: "Open the dialog" }).first().click();
        // What is behind it is locked and was looked at already.
        expect(await check("dialog[open]")).toEqual([]);
      });

  for (const width of [320, 375, 1280])
    test(`${theme}: targets are large enough and nothing sticks out at ${width} px`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 800 });
      await choose(page, theme);
      expect(await tooSmall(page)).toEqual([]);
      expect(await outside(page)).toBeLessThanOrEqual(0);
      await page.evaluate(() => (document.documentElement.dir = "rtl"));
      expect(await outside(page)).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: "Open the dialog" }).first().click();
      expect(await tooSmall(page)).toEqual([]);
      const box = (await page.locator("dialog[open]").boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(800);
    });

  test(`${theme}: the dialog works with the keyboard`, async ({ page }) => {
    await choose(page, theme);
    const opener = page.getByRole("button", { name: "Open the dialog" }).first();
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Remove photos?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Keep" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await page.keyboard.press("Enter");
    await dialog.getByRole("button", { name: "Keep" }).press("Enter");
    await expect(dialog).toBeHidden();
  });
}

/** The addresses of all pictures in the style of an element. */
const pictures = (page: Page, selector: string, pseudo?: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((node, pseudo) => {
      const style = getComputedStyle(node, pseudo);
      const found = `${style.backgroundImage} ${style.borderImageSource}`.matchAll(
        /([a-z]+-(?:light|dark))[^/]*\.svg/g,
      );
      return [...found].map(([, name]) => name);
    }, pseudo);

test("knot draws in the colours of its area", async ({ page }) => {
  const asked: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes(".svg")) asked.push(`${response.status()}`);
  });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await choose(page, "knot");
  expect(await pictures(page, "h1", "::before")).toEqual(["triquetra-light"]);
  expect(await pictures(page, ".gl-card-main")).toEqual(["corners-light"]);
  expect(await pictures(page, ".gl-dialog")).toEqual(["band-light"]);
  expect(await pictures(page, '[data-area="knot"] .gl-card-main')).toEqual(["corners-dark"]);
  expect(await pictures(page, '[data-area="plain"] .gl-card-main')).toEqual([]);
  await choose(page, "dark");
  expect(await pictures(page, ".gl-card-main")).toEqual(["corners-dark"]);
  expect(await pictures(page, '[data-area="scheme-only"] .gl-card-main')).toEqual([
    "corners-light",
  ]);
  await page.waitForLoadState("networkidle");
  expect(asked.length).toBeGreaterThan(3);
  expect(new Set(asked)).toEqual(new Set(["200"]));
});

test("knot only moves where motion is welcome", async ({ page }) => {
  await choose(page, "knot");
  await choose(page, "light");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await pictures(page, ".gl-loading", "::before")).toEqual(["way-light"]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await pictures(page, ".gl-loading", "::before")).toEqual(["walk-light"]);
});

test("knot leaves its ornament out on paper", async ({ page }) => {
  await choose(page, "knot");
  await page.emulateMedia({ media: "print" });
  expect(await pictures(page, ".gl-card-main")).toEqual([]);
  expect(await pictures(page, ".gl-empty", "::before")).toEqual([]);
  await expect(page.locator(".gl-card-main").first()).toHaveCSS("border-top-width", "1px");
});

test("sketch draws its area with its own font, and only there", async ({ page }) => {
  const ink = (area: string) => page.locator(`[data-area="${area}"] .gl-button .gl-ink`);
  await page.locator('[data-area="sketch"] .gl-button').first().scrollIntoViewIfNeeded();
  await expect(ink("sketch").first()).toBeVisible();
  await expect(ink("plain")).toHaveCount(0);
  await expect(page.locator("main > section").first().locator(".gl-ink")).toHaveCount(0);
  expect(await page.evaluate(() => document.fonts.check('16px "Excalifont"'))).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await choose(page, "sketch");
  await expect(page.locator('[data-example="button/plain"] .gl-ink').first()).toBeVisible();
  await choose(page, "knot");
  await expect(page.locator("main > section").first().locator(".gl-ink")).toHaveCount(0);
});

test("a table follows the room it has, not the screen", async ({ page }) => {
  const look = (name: string) =>
    page
      .locator(`[data-example="table/${name}"]`)
      .first()
      .evaluate((place) => {
        const table = place.querySelector("table")!;
        const { left, right } = place.getBoundingClientRect();
        const out = [...table.querySelectorAll("tbody *")].filter((node) => {
          const box = node.getBoundingClientRect();
          return (
            box.left < left - 0.5 ||
            box.right > right + 0.5 ||
            (node.scrollWidth > node.clientWidth + 1 && node.clientWidth > 0)
          );
        });
        return {
          row: getComputedStyle(table.querySelector("tbody tr")!).display,
          out: out.map((node) => node.outerHTML),
        };
      });
  for (const theme of ["plain", "sketch", "knot"]) {
    await choose(page, theme);
    for (const [screen, room, three, six] of [
      [1280, "", "table-row", "table-row"],
      [700, "", "table-row", "grid"], // six columns on 700 px
      [1280, "400px", "grid", "grid"], // in a small card on a large screen
      [320, "", "grid", "grid"],
    ] as const) {
      await page.setViewportSize({ width: screen, height: 800 });
      await page.locator('[data-example^="table/"]').evaluateAll((places, room) => {
        for (const place of places) (place as HTMLElement).style.width = room;
      }, room);
      const where = `${theme}, ${screen} px, ${room || "all of it"}`;
      expect(await look("plain"), where).toEqual({ row: three, out: [] });
      expect(await look("six"), where).toEqual({ row: six, out: [] });
    }
  }
});

test("a cell may hold several things, and keeps away from the edge of its card", async ({
  page,
}) => {
  for (const theme of ["plain", "sketch", "knot"]) {
    await choose(page, theme);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const found = await page
        .locator('[data-example="table/card"]')
        .first()
        .evaluate((place) => {
          const card = place.querySelector(".gl-card")!.getBoundingClientRect();
          const cell = place.querySelector("tbody td")!;
          const words = [...cell.childNodes].filter((node) => node.textContent!.trim());
          const boxes = words.map((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return range.getClientRects()[0]!;
          });
          return {
            edge: boxes[0]!.left - card.left,
            // The second part follows the first, in the same line or in the next one.
            follows: boxes[1]!.top >= boxes[0]!.top - 2 && boxes[1]!.left - boxes[0]!.right < 12,
          };
        });
      expect(found.edge, `${theme} ${width}`).toBeGreaterThanOrEqual(12);
      expect(found.follows, `${theme} ${width}`).toBe(true);
    }
  }
});

test("a table does not tear short words apart", async ({ page }) => {
  for (const theme of ["plain", "sketch", "knot"]) {
    await choose(page, theme);
    const lines = await page
      .locator('[data-example="table/six"]')
      .first()
      .evaluate((place) => {
        (place as HTMLElement).style.width = "810px";
        return [...place.querySelectorAll("tbody th, tbody .gl-state")].map((node) => {
          const words = document.createRange();
          words.selectNodeContents(node);
          return new Set([...words.getClientRects()].map((box) => Math.round(box.top))).size;
        });
      });
    expect(lines, theme).toEqual([1, 1, 1, 1]);
  }
});

test("a table is still one on a phone", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const table = page.locator('[data-example="table/plain"] table').first();
  await expect(table.locator("tbody tr").first()).toHaveCSS("display", "grid");
  await expect(table).toMatchAriaSnapshot(`
    - table:
      - rowgroup:
        - row:
          - columnheader "App"
          - columnheader "State"
          - columnheader "Memory"
      - rowgroup:
        - row:
          - rowheader "Photos"
          - cell "running"
          - cell "1,240 MB"
        - row:
          - rowheader "Wiki"
          - cell "stopped"
          - cell "0 MB"
  `);
  if (browserName !== "chromium") return;
  // What the browser itself tells screen readers. Only Chromium lets a test ask.
  const session = await page.context().newCDPSession(page);
  await session.send("DOM.enable");
  const { root } = await session.send("DOM.getDocument");
  const { nodeId } = await session.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: '[data-example="table/plain"] table',
  });
  const { nodes } = await session.send("Accessibility.queryAXTree", { nodeId });
  const roles = nodes.filter(({ ignored }) => !ignored).map(({ role }) => String(role?.value));
  const count = (name: string) => roles.filter((role) => role === name).length;
  expect(["table", "row", "columnheader", "rowheader", "cell"].map(count)).toEqual([1, 3, 3, 2, 4]);
});

test("the scheme is chosen with the keyboard", async ({ page }) => {
  const dark = page.getByRole("button", { name: "dark", exact: true });
  await dark.focus();
  await page.keyboard.press("Enter");
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(17, 20, 23)");
  await expect(page.locator("[data-example] .gl-button-primary").first()).toHaveCSS(
    "background-color",
    "rgb(138, 180, 248)",
  );
});

// Bundlers rewrite and shorten CSS. Colours must follow an inner scheme all the same.
test("an area that only sets a scheme is right after bundling", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const area = page.locator('[data-area="scheme-only"]');
  await expect(area).toHaveCSS("background-color", "rgb(246, 247, 249)");
  await expect(area.locator(".gl-button-primary").first()).toHaveCSS(
    "background-color",
    "rgb(36, 86, 166)",
  );
});

test("a button that is off or at work stays reachable", async ({ page }) => {
  for (const name of ["button/off", "button/busy"]) {
    const button = page.locator(`[data-example="${name}"] button`).first();
    await button.focus();
    await expect(button).toBeFocused();
    await expect(button).toBeDisabled();
  }
});

test("forced colours keep an outline on every button", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can emulate them");
  await page.emulateMedia({ forcedColors: "active" });
  const [pressed, plain] = await Promise.all(
    ["button/pressed", "button/plain"].map((name) =>
      page
        .locator(`[data-example="${name}"] button`)
        .first()
        .evaluate((node) => getComputedStyle(node).borderTopWidth),
    ),
  );
  expect([pressed, plain]).toEqual(["3px", "1px"]);
  await choose(page, "knot");
  expect(await pictures(page, ".gl-card-main")).toEqual([]);
  expect(await pictures(page, ".gl-dialog")).toEqual([]);
});

test("a plain link has the colour of the theme and can be read", async ({ page }) => {
  await page
    .locator('[data-example="note/warn"] .gl-note')
    .first()
    .evaluate((note) => {
      note.insertAdjacentHTML("beforeend", ' <a href="#why">Why</a>');
    });
  for (const theme of ["plain", "sketch", "knot"]) {
    for (const scheme of ["light", "dark"]) {
      await choose(page, theme);
      await choose(page, scheme);
      const links = await page.evaluate(() => {
        const paper = document
          .createElement("canvas")
          .getContext("2d", { willReadFrequently: true })!;
        const light = (colour: string) => {
          paper.fillStyle = colour;
          paper.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...paper.getImageData(0, 0, 1, 1).data].map((part) => {
            const one = part / 255;
            return one <= 0.04045 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const behind = (node: Element): string => {
          const { backgroundColor } = getComputedStyle(node);
          return /^(transparent|rgba\(.*, 0\))$/.test(backgroundColor) && node.parentElement
            ? behind(node.parentElement)
            : backgroundColor;
        };
        const named = ["text/link", "fact/plain", "note/warn"];
        return named.map((name) => {
          const link = document.querySelector(`[data-example="${name}"] a`)!;
          const { color, textDecorationLine } = getComputedStyle(link);
          const [a, b] = [light(color), light(behind(link))].toSorted((x, y) => y - x);
          return { name, line: textDecorationLine, enough: (a! + 0.05) / (b! + 0.05) >= 4.5 };
        });
      });
      for (const link of links)
        expect(link, `${theme}, ${scheme}`).toMatchObject({ line: "underline", enough: true });
    }
  }
});

test("a note says its tone with a sign, and in a word where a person has to act", async ({
  page,
}) => {
  const note = (tone: string) => page.locator(`[data-example="note/${tone}"] .gl-note`).first();
  const signs = await Promise.all(
    ["info", "ok", "warn", "bad"].map((tone) =>
      note(tone).evaluate((node) => getComputedStyle(node, "::before").content[1]),
    ),
  );
  expect(new Set(signs).size).toBe(4);
  await expect(note("warn")).toHaveText(/^Warning: /);
  await expect(note("bad")).toHaveText(/^Error: /);
});

test("only what is off looks off, and the reason can be read", async ({ page }) => {
  for (const theme of ["plain", "sketch", "knot"]) {
    await choose(page, theme);
    const looks = await page.evaluate(() => {
      const one = (selector: string) => document.querySelector(selector)!;
      const look = (name: string) => {
        const { opacity, borderStyle, color } = getComputedStyle(
          one(`[data-example="${name}"] .gl-box`),
        );
        return [opacity, borderStyle, color].join();
      };
      const faint = (node: Element | null): number =>
        node ? Number(getComputedStyle(node).opacity) * faint(node.parentElement) : 1;
      return {
        menu: look("choice/menu"),
        field: look("field/plain"),
        off: look("field/off"),
        reason: faint(one('[data-example="choice/list"] .gl-choice:last-child .gl-sub')),
        frame: getComputedStyle(one('[data-example="switch/off"] .gl-tick')).borderTopWidth,
      };
    });
    expect(looks.menu, theme).toBe(looks.field);
    expect(looks.menu, theme).not.toBe(looks.off);
    expect(looks.reason, theme).toBe(1);
    expect(looks.frame, theme).toBe("0px");
  }
});
