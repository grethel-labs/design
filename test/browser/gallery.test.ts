// The gallery runs the built package under `default-src 'self'`.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Gallery" })).toBeVisible();
});
test.afterEach(() => expect(problems).toEqual([]));

for (const colorScheme of ["light", "dark"] as const)
  test(`axe finds nothing, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  });

for (const width of [320, 375, 1280])
  test(`targets are large enough and nothing sticks out at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const small = await page.locator("button").evaluateAll((nodes) =>
      nodes
        .map((node) => ({
          box: node.getBoundingClientRect(),
          size: Number.parseFloat(getComputedStyle(node).fontSize),
          text: node.textContent,
        }))
        .filter(({ box, size }) => box.width < 44 || box.height < 44 || size < 12),
    );
    expect(small).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
  });

test("the scheme is chosen with the keyboard", async ({ page }) => {
  const dark = page.getByRole("button", { name: "dark", exact: true });
  await dark.focus();
  await page.keyboard.press("Enter");
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(17, 20, 23)");
  await expect(page.locator(".gl-button-primary").first()).toHaveCSS(
    "background-color",
    "rgb(138, 180, 248)",
  );
});

// Vite rewrites light-dark() for older browsers. Colours must follow an inner scheme all the same.
test("an area that only sets a scheme is right after bundling", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  const area = page.locator('[data-area="scheme-only"]');
  await expect(area).toHaveCSS("background-color", "rgb(17, 20, 23)");
  await expect(area.locator(".gl-button-primary").first()).toHaveCSS(
    "background-color",
    "rgb(138, 180, 248)",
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
});
