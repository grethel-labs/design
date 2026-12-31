// A page appears from the top down, and words appear as if typed.
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

declare global {
  var wait: (now: Record<string, boolean>) => void;
  var say: (words: string) => void;
  var typeOut: () => () => void;
}

const part = (page: Page, id: string) => page.locator(`[data-el="${id}"]`);
const known = (page: Page, id: string) =>
  page.evaluate((id) => window.page!.index().some((entry) => entry.id === id), id);
const open = async (page: Page) => {
  await openApp(page, "fixtures/order.tsx");
  await expect(part(page, "first")).toBeVisible();
};

test("what stands after something that waits is not drawn, and nobody's to press", async ({
  page,
}) => {
  await open(page);
  await expect(part(page, "third")).toBeHidden();
  expect(await known(page, "third/go")).toBe(false);
  expect(await known(page, "first/go")).toBe(true);
  // Where news is read out later, the place is there from the start.
  await expect(page.locator("[data-announces]")).not.toHaveAttribute("data-later");
  const ready = page.evaluate(() => window.page!.ready().then(() => "ready"));
  await page.evaluate(() => wait({}));
  await expect(part(page, "third")).toBeVisible();
  expect(await known(page, "third/go")).toBe(true);
  // It is drawn by hand as well, though it had no size at first.
  await expect(part(page, "third").locator("> .gl-frame > svg")).toHaveCount(1);
  // The closed group still loads, so the page does.
  expect(await Promise.race([ready.catch(() => "late"), page.waitForTimeout(200)])).toBeFalsy();
});

test("what was drawn once stays when something above it waits again", async ({ page }) => {
  await open(page);
  await page.evaluate(() => wait({}));
  await expect(part(page, "third")).toBeVisible();
  await page.evaluate(() => wait({ first: true }));
  await expect(part(page, "first")).toHaveCount(0);
  await expect(part(page, "second")).toBeVisible();
  await expect(part(page, "third")).toBeVisible();
});

test("after ten seconds nothing is held back, and a new page starts anew", async ({ page }) => {
  await page.clock.install();
  await open(page);
  await expect(part(page, "third")).toBeHidden();
  await page.clock.fastForward(10_000);
  await expect(part(page, "third")).toBeVisible();
  await page.evaluate(() => (location.hash = "#/other"));
  await expect(part(page, "third")).toBeHidden();
});

test("typed words are all there for a screen reader, and a key shows the rest", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => wait({}));
  const typed = page.locator(".gl-typed");
  const later = typed.locator(".gl-typed-later");
  const text = "It copies the photos to the other machine, then it checks them. ".repeat(3);
  const at = await page.evaluate((text) => {
    say(text);
    const whole = document.querySelector(".gl-typed > .gl-unseen")!.textContent;
    const box = document.querySelector(".gl-typed")!.getBoundingClientRect();
    return {
      whole,
      left: document.querySelector(".gl-typed-later")!.textContent,
      height: box.height,
    };
  }, text);
  expect(at.whole).toBe(text);
  expect(at.left).toBe(text);
  await page.keyboard.press("Shift");
  await expect(later).toHaveText("");
  expect(await typed.evaluate((node) => node.getBoundingClientRect().height)).toBe(at.height);
  // An answer that grows goes on where it was.
  const grown = await page.evaluate((text) => {
    say(`${text}Done.`);
    return document.querySelector(".gl-typed-later")!.textContent;
  }, text);
  expect(grown).toBe("Done.");
  await expect(later).toHaveText("");
});

test("nothing is typed with less movement, or in a theme that does not type", async ({ page }) => {
  const left = (words: string) =>
    page.evaluate((words) => {
      say(words);
      return document.querySelector(".gl-typed-later")!.textContent;
    }, words);
  await open(page);
  await page.evaluate(() => wait({}));
  expect(await left("One sentence.")).toBe("One sentence.");
  await page.evaluate(
    () => (document.querySelector<HTMLElement>("main")!.dataset.glTheme = "plain"),
  );
  expect(await left("Another sentence.")).toBe("");
  await page.evaluate(() => delete document.querySelector<HTMLElement>("main")!.dataset.glTheme);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The browser tells the page a moment later. New words each time, read at once.
  let time = 0;
  await expect.poll(() => left(`Sentence ${time++}.`)).toBe("");
});

test("rich text is typed without touching it", async ({ page }) => {
  await open(page);
  await page.evaluate(() => wait({}));
  const state = await page.evaluate(() => {
    const rich = document.querySelector<HTMLElement>("#rich")!;
    const before = rich.textContent;
    const stop = typeOut();
    const during = {
      typing: "glTyping" in rich.dataset,
      held: rich.querySelectorAll("[data-gl-untyped]").length,
    };
    stop();
    const after = {
      typing: "glTyping" in rich.dataset,
      held: rich.querySelectorAll("[data-gl-untyped]").length,
    };
    return { same: before === rich.textContent, can: "highlights" in CSS, during, after };
  });
  expect(state.same).toBe(true);
  expect(state.after).toEqual({ typing: false, held: 0 });
  if (state.can) expect(state.during).toEqual({ typing: true, held: 2 });
});
