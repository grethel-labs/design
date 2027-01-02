// Drawings: a sentence for each, links that stay links, and arrows in every theme and direction.
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openApp(page, "fixtures/drawings.tsx");
  await expect(flow(page)).toBeVisible();
});
test.afterEach(() => expect(problems).toEqual([]));

const flow = (page: Page) => page.getByRole("group", { name: "The sensor sends to the broker" });
const strokes = (page: Page, label: string) =>
  page
    .getByRole("img", { name: label, exact: true })
    .evaluate((node) => [node.querySelectorAll(".gl-beat-done").length, node.children.length]);
const set = (page: Page, name: string, value: unknown) =>
  page.evaluate(
    ([name, value]) => (window as unknown as Record<string, (v: unknown) => void>)[name]!(value),
    [name, value] as const,
  );
/** Whether the line or the tip of an arrow in CSS is to be seen. */
const cssArrow = (page: Page) =>
  page
    .locator("#room .gl-flow-right")
    .evaluate((node) =>
      ["::before", "::after"].map((part) => getComputedStyle(node, part).display !== "none"),
    );

test("a link in a drawing is in the index of the page and leads somewhere", async ({ page }) => {
  const link = flow(page).getByRole("link", { name: "Broker" });
  await expect(link).toHaveAttribute("data-el", "flow/broker");
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await link.focus();
  await page.keyboard.press("Enter");
  expect(new URL(page.url()).hash).toBe("#/broker");
});

test("without a link it is one picture with a sentence", async ({ page }) => {
  for (const name of ["The server runs Wiki", "Installed on Monday", "From right to left"])
    await expect(page.getByRole("img", { name })).toHaveCount(1);
});

test("how far something is, also with odd numbers, in the language of the app", async ({
  page,
}) => {
  const steps = (count: number) => page.getByRole("img", { name: `Steps: ${count} von 4` });
  await expect(steps(1).locator(".gl-station-done")).toHaveCount(1);
  await expect(steps(1).locator(".gl-station-next")).toHaveCount(1);
  await set(page, "setStep", 4);
  await expect(steps(4).locator(".gl-station-done")).toHaveCount(4);
  await expect(steps(4).locator(".gl-station-next")).toHaveCount(0);
  expect(await strokes(page, "Many: 3 von 9")).toEqual([3, 9]);
  // Not full before it is.
  expect(await strokes(page, "$& Rows: 999 von 1000")).toEqual([23, 24]);
  expect(await strokes(page, "Too far: 5 von 5")).toEqual([5, 5]);
  expect(await strokes(page, "Odd: 0 von 0")).toEqual([0, 0]);
  expect(await strokes(page, "Endless: 0 von 2")).toEqual([0, 2]);
});

test("it turns when its room gets narrow, not the screen", async ({ page }) => {
  const [right, down] = ["right", "down"].map((way) => page.locator(`#room .gl-flow-${way}`));
  await expect(right!).toBeVisible();
  await expect(down!).toBeHidden();
  await page.locator("#room").evaluate((node) => (node.style.width = "320px"));
  await expect(right!).toBeHidden();
  await expect(down!).toBeVisible();
  const [from, to] = await flow(page)
    .locator(".gl-drawn-box")
    .evaluateAll((boxes) => boxes.map((box) => box.getBoundingClientRect().toJSON()));
  expect(to.top).toBeGreaterThan(from.bottom);
  expect(to.width).toBe(from.width);
});

test("an arrow points the way of reading", async ({ page }) => {
  const scale = (name: string) =>
    page
      .getByRole("img", { name })
      .locator(".gl-flow-right")
      .evaluate((node) => getComputedStyle(node).scale);
  expect(await scale("From right to left")).toBe("-1 1");
  expect(await scale("From left to right inside")).toBe("none");
});

test("the theme draws the arrow, and CSS where it does not", async ({ page, browserName }) => {
  const ink = page.locator("#room .gl-flow-right .gl-ink");
  await expect(ink).toHaveCount(0);
  expect(await cssArrow(page)).toEqual([true, true]);
  await set(page, "setTheme", "sketch");
  await expect(ink).toBeVisible();
  expect(await cssArrow(page)).toEqual([false, false]);
  await page.emulateMedia({ media: "print" });
  expect(await cssArrow(page)).toEqual([true, true]);
  if (browserName !== "chromium") return;
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  expect(await cssArrow(page)).toEqual([true, true]);
});

test("a name with a link stands as high as one without, and can be hit all the same", async ({
  page,
}) => {
  const [plain, linked] = await flow(page)
    .locator(".gl-drawn-box")
    .evaluateAll((boxes) =>
      boxes.map((box) => {
        const words = document.createRange();
        words.selectNodeContents(box.querySelector("b, a")!);
        return words.getBoundingClientRect().top - box.getBoundingClientRect().top;
      }),
    );
  expect(Math.abs(plain! - linked!)).toBeLessThanOrEqual(1);
  const link = flow(page).getByRole("link", { name: "Broker" });
  const box = (await link.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  // The note below it lies under the lower edge of the link.
  for (const y of [box.y + 1, box.y + box.height - 1])
    expect(
      await page.evaluate(
        ([x, y]) => document.elementFromPoint(x!, y!)?.closest("a")?.textContent,
        [box.x + 5, y],
      ),
    ).toBe("Broker");
});

test("a timeline with a link says who did it, in the language of the app", async ({ page }) => {
  const line = page.getByRole("group", { name: "Who did it" });
  await expect(line).toContainText("Von selbst: Restarted");
  await expect(line).toContainText("By a person: Installed");
  // Said, not shown.
  const said = line.getByText("Von selbst:");
  expect((await said.boundingBox())!.width).toBeLessThanOrEqual(1);
});
