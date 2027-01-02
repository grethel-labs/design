// The forms for data: read by eye, by keyboard, by finger, as a table and by code, and never a secret.
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openApp(page, "fixtures/data.tsx");
  await expect(form(page, "Memory")).toBeVisible();
});
test.afterEach(() => expect(problems).toEqual([]));

const form = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const set = (page: Page, name: string, value: unknown) =>
  page.evaluate(
    ([name, value]) => (window as unknown as Record<string, (v: unknown) => void>)[name]!(value),
    [name, value] as const,
  );
/** How much of the bar is filled, as it is drawn. */
const filled = (page: Page, name: string) =>
  form(page, name)
    .locator(".gl-measure-bar")
    .evaluate((bar) => {
      const rect = bar.querySelector(".gl-measure-fill rect");
      return rect ? rect.getBoundingClientRect().width / bar.getBoundingClientRect().width : 0;
    });
const told = (page: Page, id: string) =>
  page.evaluate((id) => {
    const all = window.page!.index();
    const { value, state } = all.find((one) => one.id === id)!;
    return { value, state };
  }, id);

test("a measure is filled as far as it is full, and says it in words", async ({ page }) => {
  const memory = form(page, "Memory");
  expect(await filled(page, "Memory")).toBeCloseTo(27 / 32, 2);
  await expect(memory).toContainText("27 GB");
  await expect(memory).toContainText("wird knapp");
  expect(await told(page, "memory")).toEqual({
    value: "27 GB, Limit 32 GB: wird knapp",
    state: "warning",
  });
  // Over the limit the whole bar is the value, and the limit is a line in it.
  await set(page, "setValue", 64);
  expect(await filled(page, "Memory")).toBeCloseTo(0.5, 2);
  await expect(memory.locator("line")).toHaveCount(1);
  expect((await told(page, "memory")).state).toBe("problem");
  // Next to nothing is not nothing, and unknown is neither.
  await set(page, "setValue", 0.01);
  expect(await filled(page, "Memory")).toBeGreaterThan(0.01);
  await set(page, "setValue", 0);
  expect(await filled(page, "Memory")).toBe(0);
  await set(page, "setValue", null);
  await expect(memory).toContainText("unknown");
  expect((await told(page, "memory")).state).toBe("empty");
});

test("from right to left a bar fills from the right", async ({ page }) => {
  const [bar, fill] = await form(page, "Right to left")
    .locator(".gl-measure-bar, .gl-measure-fill rect")
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().right));
  expect(Math.abs(bar! - fill!)).toBeLessThan(1);
});

test("the theme draws the bar, and nothing is drawn beyond what is filled", async ({ page }) => {
  const bar = form(page, "Memory").locator(".gl-measure-bar");
  await set(page, "setTheme", "sketch");
  await expect(bar.locator("> .gl-frame .gl-ink")).toBeVisible();
  // The cover stands over the strokes of the theme.
  const order = await bar.evaluate((node) =>
    [...node.children].map((child) => child.getAttribute("class")),
  );
  expect(order.indexOf("gl-measure-rest")).toBeGreaterThan(order.indexOf("gl-frame"));
});

test("a trend can be read off with the keyboard", async ({ page }) => {
  const keys = form(page, "Load").getByRole("slider", { name: "Load: read the values" });
  await expect(keys).toHaveAttribute("aria-valuetext", "today, 12:00: 120 %");
  await page.keyboard.press("Tab");
  await expect(keys).toBeFocused();
  const tip = page.locator(".gl-trend-tip");
  await expect(tip).toContainText("120 %");
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft");
  await expect(keys).toHaveAttribute("aria-valuetext", "today, 6:00: keine Daten");
  await expect(tip).toContainText("keine Daten");
  await keys.blur();
  await expect(tip).toHaveCount(0);
});

test("a trend can be read off where the mouse is, and survives fewer values", async ({ page }) => {
  const plot = form(page, "Load").locator(".gl-trend-plot");
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width - 12, box.y + 60);
  const tip = page.locator(".gl-trend-tip");
  await expect(tip).toContainText("120 %");
  await set(page, "setCount", 3);
  await expect(tip).toContainText("20 %");
  await set(page, "setCount", 1);
  await expect(form(page, "Load")).toContainText("Only one value so far");
  await set(page, "setCount", 0);
  await expect(form(page, "Load")).toContainText("No values yet");
  await set(page, "setCount", 13);
  await expect(plot.locator("svg")).toBeVisible();
});

test("the line is broken where there is no value, and the table says so", async ({ page }) => {
  const load = form(page, "Load");
  await expect(load.locator(".gl-trend-line")).toHaveCount(2);
  await expect(load).toContainText("No data: today, 5:00 to today, 6:00");
  await expect(load.getByRole("row")).toHaveCount(0);
  await load.getByText("As a table").click();
  await expect(load.getByRole("row")).toHaveCount(14);
  // The newest is the first.
  await expect(load.getByRole("row").nth(1)).toContainText("120 %");
  await expect(load.getByRole("row", { name: /^today, 5:00/ })).toContainText("keine Daten");
});

test("lines are copied without their numbers, and a secret stays one", async ({ page }) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) },
    }),
  );
  await page.getByRole("figure").getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("figure").getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  expect(copied.split("\n")[1]).toBe("password [hidden]");
  // What matters of it is in the index: the marked line and what it means.
  expect(await told(page, "log")).toEqual({
    value: "password [hidden] – It failed.",
    state: "problem",
  });
});

test("where it cannot be copied it says so", async ({ page }) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
  );
  await page.getByRole("figure").getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("status")).toContainText("It cannot be copied here.");
});

test("what gets lost is never folded away; the rest unfolds by hand and by code", async ({
  page,
}) => {
  const effects = form(page, "Effects");
  await expect(effects.getByText(/^Draft \d/)).toHaveCount(9);
  await expect(effects.getByText(/^App \d/)).toHaveCount(4);
  const more = effects.getByRole("button", { name: "5 weitere zeigen" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await more.click();
  await expect(effects.getByText(/^App \d/)).toHaveCount(9);
  await page.evaluate(() => window.page!.invoke("effects/more-stops", "press"));
  await expect(effects.getByText(/^App \d/)).toHaveCount(4);
  await expect(effects).toContainText("It cannot be undone.");
});

test("where nothing is touched the index says no more than the page", async ({ page }) => {
  await expect(form(page, "Untouched")).toHaveText("UntouchedNothing else is touched by it.");
  expect((await told(page, "untouched")).value).toBe("Nothing else is touched by it.");
});

test("a change stands side by side where there is room, and below each other on a phone", async ({
  page,
}) => {
  const both = form(page, "Settings").locator(".gl-change-both").first();
  const places = () =>
    both
      .locator("del, ins")
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
  const [from, to] = await places();
  expect(to.left).toBeGreaterThan(from.right);
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(async () => {
    const [from, to] = await places();
    expect(to.top).toBeGreaterThanOrEqual(from.bottom);
  }).toPass();
});

test("nothing is wider than a phone, with long words too", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const theme of ["plain", "sketch"]) {
    await set(page, "setTheme", theme);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(320);
  }
});

test("without colours the filled part is still to be seen", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be told to");
  await page.emulateMedia({ forcedColors: "active" });
  const fills = await form(page, "Memory")
    .locator("rect")
    .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fill));
  expect(new Set(fills).size).toBe(2);
});
