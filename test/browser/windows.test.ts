// The windows of a page and the save band: focus, keyboard, and what an assistant may do with them.
import { expect, test, type Page } from "@playwright/test";
import type { ActionResult, Held } from "@grethel-labs/design/elements";
import { openApp } from "../app.ts";

declare global {
  var next: {
    keeps: boolean;
    save: (held: Held) => Promise<ActionResult>;
    fail: (error: Error) => void;
  };
  var ran: string[];
}

test.beforeEach(async ({ page }) => {
  await openApp(page, "fixtures/windows.tsx");
  await page.evaluate(() => window.page!.ready());
});
const known = (page: Page, under: string) =>
  page.evaluate(
    (under) =>
      window
        .page!.index()
        .map(({ id }) => id)
        .filter((id) => id.startsWith(under)),
    under,
  );
const go = (page: Page, to: string) => page.evaluate((to) => void (location.hash = to), to);

test("a dialog keeps the focus, closes with Escape and gives the focus back", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "Remove Photos?" });
  const opener = page.getByRole("button", { name: "Remove Photos" });
  for (let time = 0; time < 2; time++) {
    expect(await known(page, "sure")).toEqual([]);
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Keep" })).toBeFocused();
    expect(await known(page, "sure")).toEqual(["sure", "sure/keep"]);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  }
});

test("a dialog going out shows what it showed, and nobody can press it", async ({ page }) => {
  await page.getByRole("button", { name: "Remove Photos" }).click();
  const going = await page.evaluate(() => {
    window.page!.invoke("sure/keep", "press");
    const sheet = document.querySelector<HTMLDialogElement>("dialog.gl-dialog")!;
    return new Promise((done) =>
      new MutationObserver((_, watch) => {
        if (sheet.dataset.glLeave === undefined || sheet.open) return;
        watch.disconnect();
        // Now, not a frame later: on a slow machine it is gone by then.
        done({
          words: sheet.querySelector("h2")!.textContent,
          seen: getComputedStyle(sheet).display,
          inert: sheet.inert,
          index: window.page!.index().filter(({ id }) => id.startsWith("sure")).length,
        });
      }).observe(sheet, { attributes: true }),
    );
  });
  expect(going).toEqual({ words: "Remove Photos?", seen: "flex", inert: true, index: 0 });
  await expect(page.locator("dialog.gl-dialog").first()).toBeHidden();
});

test("a window asks before an assistant tests something; only a person says yes", async ({
  page,
}) => {
  const ask = () => page.evaluate(() => void window.page!.invoke("ping", "press"));
  const window_ = page.getByRole("dialog", { name: "Ping" });
  await ask();
  await expect(window_).toContainText("It sends one packet to host-b.");
  await expect(window_.getByRole("button", { name: "Cancel" })).toBeFocused();
  const own = await page.evaluate(() => window.page!.invoke("asking/yes", "press"));
  expect(own.ok).toBe(false);
  await page.keyboard.press("Escape");
  await expect(window_).toBeHidden();
  expect(await page.evaluate(() => ran)).toEqual([]);
  await ask();
  await window_.getByRole("button", { name: "Yes, do it" }).click();
  await expect(window_).toBeHidden();
  expect(await page.evaluate(() => ran)).toEqual(["ping"]);
});

test("leaving is asked in a window: staying keeps what is typed, leaving drops it", async ({
  page,
}) => {
  const note = page.getByLabel("Note");
  const asked = page.getByRole("dialog", { name: "Leave this page?" });
  await go(page, "#/start");
  await note.fill("typed");
  for (const stay of ["Enter", "Escape"]) {
    await go(page, "#/away");
    await expect(asked).toContainText("1 change, not saved");
    await expect(asked.getByRole("button", { name: "Stay" })).toBeFocused();
    const own = await page.evaluate(() => window.page!.invoke("leave/go", "press"));
    expect(own.ok).toBe(false);
    await page.keyboard.press(stay);
    await expect(asked).toBeHidden();
    await expect(note).toHaveValue("typed");
    await expect(page).toHaveURL(/#\/start$/);
  }
  await go(page, "#/away");
  await asked.getByRole("button", { name: "Leave and drop them" }).click();
  await expect(page).toHaveURL(/#\/away$/);
  await expect(note).toHaveValue("");
});

test("the save band is seen while something is typed, and holds it until a save took it", async ({
  page,
}) => {
  const band = page.getByRole("region", { name: "Unsaved changes" });
  const note = page.getByLabel("Note");
  const lost = () => page.evaluate(() => window.page!.forms.lostAt(null).length);
  await expect(band).toHaveCount(0);
  await note.fill("one");
  await expect(band).toBeInViewport({ ratio: 1 });
  expect(await lost()).toBe(1);
  await band.getByRole("button", { name: "Save" }).click();
  await expect.poll(lost).toBe(0);
  await note.fill("two");
  expect(await lost()).toBe(1);

  // Held as soon as the page says so, though the save goes on; and no longer once that fails.
  await page.evaluate(() => {
    next.save = (held) => {
      held(new Promise((_, fail) => (next.fail = fail)));
      return new Promise(() => undefined);
    };
  });
  await band.getByRole("button", { name: "Save" }).click();
  await expect.poll(lost).toBe(0);
  await page.evaluate(() => next.fail(new Error("turned down")));
  await expect.poll(lost).toBe(1);

  // What a person typed is gone for good then, so an assistant may not.
  const own = await page.evaluate(() => window.page!.invoke("band/discard", "press"));
  expect(own).toEqual({ ok: false, reason: "Only you can do this." });
  await expect(note).toHaveValue("two");
  await band.getByRole("button", { name: "Discard" }).click();
  await expect(band).toHaveCount(0);
  expect(await lost()).toBe(0);
});

test("a button that works keeps the focus and answers no one", async ({ page }) => {
  const busy = page.getByRole("button", { name: "Copy" });
  await busy.press("Enter");
  await expect(busy).toBeFocused();
  expect(await page.evaluate(() => window.page!.invoke("busy", "press"))).toEqual({
    ok: false,
    reason: "It is still working.",
  });
  expect(await page.evaluate(() => ran)).toEqual([]);
});

test("another tab asks too: by mouse, by arrow keys, by going back and by code", async ({
  page,
}) => {
  const asked = page.getByRole("dialog", { name: "Leave this page?" });
  const note = page.getByLabel("Note");
  const links = page.getByRole("navigation", { name: "Links" });
  const keys = page.getByRole("tablist", { name: "Keys" });
  await go(page, "#/settings?tab=mail");
  await links.getByRole("link", { name: "Side log" }).click();
  await expect(page).toHaveURL(/tab=log$/); // nothing is typed yet
  await note.fill("host-b");
  const ways: Record<string, () => Promise<unknown>> = {
    mouse: () => links.getByRole("link", { name: "Side time" }).click(),
    enter: () => links.getByRole("link", { name: "Side time" }).press("Enter"),
    arrow: () => keys.getByRole("tab", { name: "Side log" }).press("ArrowRight"),
    back: () => page.evaluate(() => history.back()),
    "code, a link": () => page.evaluate(() => window.page!.invoke("links/time", "open")),
    "code, a tab": () => page.evaluate(() => window.page!.invoke("keys/time", "open")),
  };
  for (const [way, take] of Object.entries(ways)) {
    await take();
    await expect(asked, way).toContainText("1 change, not saved");
    await expect(page, way).toHaveURL(/tab=log$/);
    await expect(keys.getByRole("tab", { selected: true }), way).toHaveText("Side log");
    await asked.getByRole("button", { name: "Stay" }).click();
    await expect(asked).toBeHidden();
    await expect(note, way).toHaveValue("host-b");
  }
  await ways.arrow!();
  await asked.getByRole("button", { name: "Leave and drop them" }).click();
  await expect(page).toHaveURL(/tab=time$/);
  await expect(note).toHaveValue("");
});

test("what is typed after leaving counts again, also when the number stays the same", async ({
  page,
}) => {
  const lost = () => page.evaluate(() => window.page!.forms.lostAt(null).length);
  await page.evaluate(() => (next.keeps = true));
  await go(page, "#/start");
  await page.getByLabel("Note").fill("one");
  await go(page, "#/away");
  await page.getByRole("button", { name: "Leave and drop them" }).click();
  await expect(page).toHaveURL(/#\/away$/);
  expect(await lost()).toBe(0);
  await page.getByLabel("Note").fill("two");
  expect(await lost()).toBe(1);
});
