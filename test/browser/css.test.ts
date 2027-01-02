// The style sheet on its own, on plain HTML: areas, layers and old browsers.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { colourProperties, palette, themeCss } from "@grethel-labs/design/contract";
import { plain } from "@grethel-labs/design/themes/plain";

const at = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const elements = at("dist/elements.css");
// A theme that is not part of the package.
const ember = themeCss(
  JSON.parse(at("test/fixtures/themes/ember/theme.json")),
  at("test/fixtures/themes/ember/theme.css"),
);

const button = (id: string) =>
  `<button id="${id}" type="button" class="gl-button gl-button-primary">Go</button>`;
const show = (page: Page, css: string, body: string) =>
  page.setContent(
    `<!doctype html><html lang="en"><style>${css}</style><body>${body}</body></html>`,
  );
const look = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((node) => {
    const { backgroundColor, borderTopLeftRadius, letterSpacing } = getComputedStyle(node);
    return {
      fill: backgroundColor,
      radius: borderTopLeftRadius,
      spaced: letterSpacing !== "normal",
    };
  });

const PLAIN = { light: "rgb(36, 86, 166)", dark: "rgb(138, 180, 248)" };
const EMBER = { light: "rgb(154, 52, 18)", dark: "rgb(253, 186, 116)" };
const plainLook = (fill: string) => ({ fill, radius: "6px", spaced: false });
const emberLook = (fill: string) => ({ fill, radius: "22px", spaced: true });

test("themes and schemes nest without touching each other", async ({ page }) => {
  await show(
    page,
    elements + ember,
    `<div data-gl-theme="ember" data-gl-scheme="light">${button("a")}
      <div data-gl-scheme="dark">${button("b")}</div>
      <div data-gl-theme="plain">${button("c")}
        <div data-gl-theme="ember" data-gl-scheme="dark">${button("d")}</div>
      </div>
      <div data-gl-theme="nobody">${button("e")}</div>
    </div>`,
  );
  expect(await look(page, "a")).toEqual(emberLook(EMBER.light));
  expect(await look(page, "b")).toEqual(emberLook(EMBER.dark));
  expect(await look(page, "c")).toEqual(plainLook(PLAIN.light));
  expect(await look(page, "d")).toEqual(emberLook(EMBER.dark));
  expect(await look(page, "e")).toEqual(plainLook(PLAIN.light));
});

test("the order of the two style sheets does not matter", async ({ page }) => {
  await show(
    page,
    ember + elements,
    `<div data-gl-theme="ember" data-gl-scheme="light">${button("a")}</div>`,
  );
  expect(await look(page, "a")).toEqual(emberLook(EMBER.light));
});

test("theme and scheme change at once, without a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await show(page, elements + ember, `<div id="area" data-gl-theme="plain">${button("a")}</div>`);
  expect(await look(page, "a")).toEqual(plainLook(PLAIN.dark));
  await page.locator("#area").evaluate((node) => (node.dataset.glTheme = "ember"));
  expect(await look(page, "a")).toEqual(emberLook(EMBER.dark));
  await page.locator("#area").evaluate((node) => (node.dataset.glScheme = "light"));
  expect(await look(page, "a")).toEqual(emberLook(EMBER.light));
  await page.locator("#area").evaluate((node) => (node.dataset.glScheme = "auto"));
  expect(await look(page, "a")).toEqual(emberLook(EMBER.dark));
  await page.emulateMedia({ colorScheme: "light" });
  expect(await look(page, "a")).toEqual(emberLook(EMBER.light));
});

test("text in an inner area takes the colour of its scheme", async ({ page }) => {
  await show(
    page,
    elements,
    `<div data-gl-theme="plain" data-gl-scheme="light"><p id="a">x</p><div data-gl-scheme="dark"><p id="b">x</p></div></div>`,
  );
  await expect(page.locator("#a")).toHaveCSS("color", "rgb(20, 24, 29)");
  await expect(page.locator("#b")).toHaveCSS("color", "rgb(234, 237, 240)");
});

test("unlayered rules of the consumer win", async ({ page }) => {
  await show(
    page,
    `${elements} .mine { border-radius: 1px }`,
    `<div data-gl-theme="plain"><button class="gl-button mine" id="a">x</button></div>`,
  );
  await expect(page.locator("#a")).toHaveCSS("border-top-left-radius", "1px");
});

test("a page without an area is not changed", async ({ page }) => {
  const body = `<h1>Title</h1><p>Text <a href="#x">link</a> <code>code</code></p><button>Go</button>
    <label>Name <input value="x"></label><select><option>1</option></select><textarea>t</textarea>
    <table><tr><th>A</th><td>1</td></tr></table><details open><summary>More</summary>x</details>
    <div data-gl-scheme="dark"><p>not ours</p></div><dialog open>Hi</dialog><hr>`;
  const styles = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("html, body, body *")].map((node) => {
        const style = getComputedStyle(node);
        return (
          node.tagName +
          [...style]
            .filter((name) => !name.startsWith("--"))
            .map((name) => `${name}:${style.getPropertyValue(name)}`)
            .join(";")
        );
      }),
    );
  await show(page, "", body);
  const before = await styles();
  await show(page, elements + ember, body);
  expect(before.length).toBeGreaterThan(20);
  expect(await styles()).toEqual(before);
});

test("areas and layers keep their promise when motion is reduced and on paper", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const loud = `${ember} @layer gl.theme { .gl-button { transition: all 9s } }`;
  await show(
    page,
    elements + loud,
    `<div data-gl-theme="ember" data-gl-scheme="dark" id="area">${button("a")}<span class="gl-spinner" id="s"></span></div>`,
  );
  expect(
    await page.locator("#a").evaluate((node) => getComputedStyle(node).transitionDuration),
  ).toBe("0s");
  await expect(page.locator("#s")).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#area")).toHaveCSS("color", "rgb(20, 24, 29)");
  await expect(page.locator("#area")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

// Current browsers cannot forget a feature, so its name is misspelt: to them it is unknown then,
// just as the real name is to an old browser.
test("a browser without @scope shows plain, light and dark", async ({ page }) => {
  await show(
    page,
    (elements + ember).replaceAll("@scope", "@scopex"),
    `<div id="area" data-gl-theme="ember" data-gl-scheme="dark"><p id="text">Text</p>${button("a")}
      <button id="b" type="button" class="gl-button">Open</button>
      <div data-gl-scheme="light">${button("c")}</div></div>`,
  );
  await expect(page.locator("#area")).toHaveCSS("background-color", "rgb(17, 20, 23)");
  await expect(page.locator("#text")).toHaveCSS("color", "rgb(234, 237, 240)");
  expect(await look(page, "a")).toEqual(plainLook(PLAIN.dark));
  expect(await look(page, "c")).toEqual(plainLook(PLAIN.light));
  await expect(page.locator("#b")).toHaveCSS("min-height", "44px");
  await page.locator("#a").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#b")).toBeFocused();
  await expect(page.locator("#b")).toHaveCSS("outline-color", "rgb(143, 193, 255)");
});

test("nothing depends on light-dark()", () => {
  expect(elements + ember).not.toContain("light-dark(");
});

test("an inner theme follows the light or dark around it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await show(
    page,
    elements + ember,
    `<div id="area" data-gl-theme="plain" data-gl-scheme="dark"><div data-gl-theme="ember">${button("a")}
      <div data-gl-scheme="auto">${button("b")}</div></div></div>`,
  );
  expect(await look(page, "a")).toEqual(emberLook(EMBER.dark));
  expect(await look(page, "b")).toEqual(emberLook(EMBER.light));
  await page.locator("#area").evaluate((node) => (node.dataset.glScheme = "light"));
  expect(await look(page, "a")).toEqual(emberLook(EMBER.light));
});

test("chosen colours as a style sheet of their own, for pages without a script", async ({
  page,
}) => {
  const { colours } = palette(plain.colours!, "#c62828");
  const lines = colourProperties(colours).map(([name, value]) => `${name}: ${value};`);
  await show(
    page,
    `${elements} [data-gl-theme], [data-gl-scheme] { ${lines.join(" ")} }`,
    `<div data-gl-theme="plain" data-gl-scheme="light">${button("a")}
      <div data-gl-scheme="dark">${button("b")}</div></div>`,
  );
  expect((await look(page, "a")).fill).toBe("rgb(198, 40, 40)");
  expect(colours.accent.dark).not.toBe(colours.accent.light);
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(colours.accent.dark.slice(i, i + 2), 16));
  expect((await look(page, "b")).fill).toBe(`rgb(${r}, ${g}, ${b})`);
});
