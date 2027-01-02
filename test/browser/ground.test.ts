// Patterns behind a page and behind a part of it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openApp(page, "fixtures/ground.tsx");
  await expect(page.getByRole("group", { name: "Pattern of the app" }).first()).toBeVisible();
});
const nothingWrong = () => expect(problems).toEqual([]);

const whole = (page: Page) => page.locator(".gl-ground-page > .gl-ground-place");
const part = (page: Page) => page.getByTestId("part").locator(".gl-ground-place");
const drawn = (page: Page) =>
  whole(page).evaluate((node) => [...node.querySelectorAll("path")].map((path) => path.outerHTML));

test("it lies behind the page, stays while the page scrolls, and takes no press", async ({
  page,
}) => {
  await expect(whole(page).locator("path")).toHaveCount(1);
  const box = () => whole(page).evaluate((node) => node.getBoundingClientRect().toJSON());
  const before = await box();
  expect(before).toMatchObject({ x: 0, y: 0, height: page.viewportSize()!.height });
  await page.evaluate(() => scrollTo(0, 600));
  expect(await box()).toEqual(before);
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole("link", { name: "a link" }).click();
  expect(new URL(page.url()).hash).toBe("#/somewhere");
  nothingWrong();
});

test("what is far away is not drawn, and odd numbers do no harm", async ({ page }) => {
  await expect(whole(page).locator("path")).toHaveCount(1);
  await expect(part(page).locator("svg")).toHaveCount(0);
  await part(page).scrollIntoViewIfNeeded();
  await expect(part(page).locator("path")).toHaveCount(1);
  expect(Number(await part(page).evaluate((node) => getComputedStyle(node).opacity))).toBeLessThan(
    0.5,
  );
  nothingWrong();
});

test("the same value gives the same picture, another seed another one", async ({ page }) => {
  await expect(whole(page).locator("path")).toHaveCount(1);
  const first = await drawn(page);
  await page.getByRole("button", { name: "Another one" }).click();
  await expect.poll(() => drawn(page)).not.toEqual(first);
  await page.evaluate(() =>
    (window as unknown as { setPattern: (value: object) => void }).setPattern({
      pattern: "labyrinth",
      seed: 7,
      density: 3,
      strength: 100,
    }),
  );
  await expect.poll(() => drawn(page)).toEqual(first);
  nothingWrong();
});

test("it is chosen with the keyboard, and with code", async ({ page }) => {
  await page.getByRole("button", { name: "Labyrinth" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Plait" })).toHaveAttribute("aria-pressed", "true");
  await expect(whole(page).locator("path")).toHaveCount(5);
  await page.getByLabel("Density").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("Density")).toHaveValue("4");
  const set = (id: string, value: unknown) =>
    page.evaluate(([at, given]) => window.page!.invoke(at as string, "set", given), [id, value]);
  expect(await set("ground/density", 9)).toEqual({
    ok: false,
    reason: "Give a number from 1 to 5.",
  });
  expect(await set("ground/strength", 0)).toEqual({ ok: true });
  await expect(whole(page)).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "None" }).click();
  await expect(whole(page).locator("svg")).toHaveCount(0);
  await expect(page.getByLabel("Strength")).toBeDisabled();
  nothingWrong();
});

test("a pattern that is no path data draws nothing and is told once", async ({ page }) => {
  await page.getByRole("button", { name: "Broken" }).click();
  await expect(whole(page).locator("path")).toHaveCount(0);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain('The pattern "broken" could not draw.');
});

test("not on paper, and not for more contrast", async ({ page }) => {
  await expect(whole(page)).toHaveCSS("display", "block");
  await page.emulateMedia({ media: "print" });
  await expect(whole(page)).toHaveCSS("display", "none");
  await page.emulateMedia({ media: "screen", contrast: "more" });
  await expect(whole(page)).toHaveCSS("display", "none");
  nothingWrong();
});

for (const scheme of ["light", "dark"] as const)
  test(`axe finds nothing, and nothing is wider than 320 px, ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.evaluate(
      (next) => (window as unknown as { setScheme: (to: string) => void }).setScheme(next),
      scheme,
    );
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
    nothingWrong();
  });
