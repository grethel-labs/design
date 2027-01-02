// Chosen colours on a page, in an area and for one element, and the element that picks them.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { accentOn, palette, type ThemeFile } from "@grethel-labs/design/contract";
import { openApp } from "../app.ts";

const load = (name: string): ThemeFile =>
  JSON.parse(readFileSync(new URL(`../../src/themes/${name}/theme.json`, import.meta.url), "utf8"));
const [plain, sketch] = [load("plain"), load("sketch")];

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openApp(page, "fixtures/colours.tsx");
  await expect(page.getByTestId("page")).toBeVisible();
});
test.afterEach(() => expect(problems).toEqual([]));

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
const ground = (page: Page, name: string, hex: string) =>
  expect(page.getByTestId(name), name).toHaveCSS("background-color", rgb(hex));
const design = (page: Page, next: object) =>
  page.evaluate(
    (given) => (window as unknown as { setDesign: (next: object) => void }).setDesign(given),
    next,
  );

test("a colour holds on the page and in areas inside, in light and dark", async ({ page }) => {
  await ground(page, "page", plain.colours.accent.light);
  await page.getByRole("button", { name: "Red" }).first().click();
  const red = palette(plain.colours, "#c62828").colours;
  await ground(page, "page", red.accent.light);
  await expect(page.locator("html")).toHaveCSS("background-color", rgb(red.bg.light));
  await ground(page, "inside", palette(sketch.colours, "#c62828").colours.accent.dark);
  await ground(page, "own", plain.colours.accent.light);
  await design(page, { scheme: "dark" });
  await ground(page, "page", red.accent.dark);
  await expect(page.locator("html")).toHaveCSS("background-color", rgb(red.bg.dark));
  await page.getByRole("button", { name: "As the theme" }).click();
  await ground(page, "page", plain.colours.accent.dark);
  expect(await page.evaluate(() => document.documentElement.style.length)).toBe(0);
});

test("a single colour by its name", async ({ page }) => {
  await design(page, { colours: { card: { light: "#fff7e0" } } });
  await expect(page.locator(".gl-card")).toHaveCSS("background-color", "rgb(255, 247, 224)");
  await ground(page, "page", plain.colours.accent.light);
});

test("one element has its own, and its hint too; nothing around it changes", async ({ page }) => {
  const own = accentOn(plain.colours, "#6a3fc4").colours;
  await ground(page, "element", own.accent.light);
  await expect(page.getByRole("button", { name: "Yes" })).toHaveCSS(
    "background-color",
    rgb(own.soft.light),
  );
  await expect(page.locator(".gl-card")).toHaveCSS(
    "background-color",
    rgb(plain.colours.card.light),
  );
  await ground(page, "page", plain.colours.accent.light);
  await ground(page, "junk", plain.colours.accent.light);
  await page.getByTestId("off").click({ force: true });
  await expect(page.locator(".gl-tint > .gl-tip")).toHaveText("It is off.");
});

test("it says when a colour is moved, and shows both tones", async ({ page }) => {
  const said = page.getByRole("status");
  const picker = page.getByRole("group", { name: "Colour of the app" });
  const tones = picker.locator(".gl-colours-tones .gl-dot circle");
  await expect(said).toHaveText("As the theme");
  await expect(tones).toHaveCount(0);
  await page.getByLabel("Another colour").fill("#ffe08a");
  await expect(said).toHaveText(
    "#ffe08a · A little darker in the light view, so that it can be read.",
  );
  const { to } = palette(plain.colours, "#ffe08a").moved[0]!;
  await expect(tones).toHaveCount(2);
  await expect(tones.first()).toHaveAttribute("fill", "#ffe08a");
  await expect(tones.last()).toHaveAttribute("fill", to);
  await expect(picker.locator("[aria-pressed=true]:visible").first()).not.toHaveClass(/swatch/);
});

test("with the keyboard, and with code under the same rules", async ({ page }) => {
  const blue = page.getByRole("button", { name: "Blue" });
  await page.getByRole("button", { name: "Teal" }).focus();
  await page.keyboard.press("Tab");
  await expect(blue).toBeFocused();
  await page.keyboard.press("Space");
  await expect(blue).toHaveAttribute("aria-pressed", "true");
  const set = (value: unknown) =>
    page.evaluate((given) => window.page!.invoke("colour", "set", given), value);
  expect(await set("url(//example.com)")).toEqual({
    ok: false,
    reason: "Give a colour as #rrggbb.",
  });
  expect(await set("#6A3FC4")).toEqual({ ok: true });
  await expect(page.getByRole("button", { name: "Violet" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await page.evaluate(() => window.page!.find("colour")?.value)).toBe("#6a3fc4");
});

for (const scheme of ["light", "dark"] as const)
  for (const width of [1280, 320])
    test(`axe finds nothing, ${scheme}, ${width} px, in red`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 800 });
      await design(page, { scheme, colours: "#ff0000" });
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      const wide = () =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth;
      expect(await page.evaluate(wide)).toBe(0);
    });
