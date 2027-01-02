// A diagram under `default-src 'self'`: its colours, its links, and what happens when it cannot be drawn.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { openApp } from "../app.ts";

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openApp(page, "fixtures/diagram.tsx");
  await expect(picture(page)).toBeVisible();
});
test.afterEach(() => expect(problems).toEqual([]));

const picture = (page: Page) => page.getByRole("img", { name: "The sensor sends to the broker" });
const set = (page: Page, name: string, value: unknown) =>
  page.evaluate(
    ([name, value]) => (window as unknown as Record<string, (v: unknown) => void>)[name]!(value),
    [name, value] as const,
  );
const ground = (page: Page) => page.locator(".gl-diagram-place > svg > rect");
const token = (page: Page, name: string) =>
  page
    .locator(".gl-diagram")
    .evaluate((node, name) => getComputedStyle(node).getPropertyValue(name).trim(), name);

test("it is one picture that fills its room, in its own font", async ({ page }) => {
  await expect(page.locator(".gl-diagram svg")).toHaveCount(1);
  await expect(picture(page).getByText("Broker")).toBeVisible();
  const [place, svg] = [
    (await page.locator(".gl-diagram-place").boundingBox())!,
    (await picture(page).boundingBox())!,
  ];
  expect(place.width / place.height).toBeCloseTo(2, 1);
  expect(svg).toEqual(place);
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('16px "Excalifont"')))
    .toBe(true);
  await expect(picture(page).locator("text").first()).toHaveCSS("font-family", /^"?Excalifont/);
});

test("it follows the colours of its area and stays the same node", async ({ page }) => {
  const node = await picture(page).elementHandle();
  const light = await token(page, "--gl-card");
  await expect(ground(page)).toHaveAttribute("fill", light);
  await set(page, "setScheme", "dark");
  const dark = await token(page, "--gl-card");
  expect(dark).not.toBe(light);
  await expect(ground(page)).toHaveAttribute("fill", dark);
  await expect(picture(page).locator("text").first()).toHaveAttribute(
    "fill",
    await token(page, "--gl-fg"),
  );
  await set(page, "setColours", "#b3245f");
  const own = await token(page, "--gl-card");
  await expect(ground(page)).toHaveAttribute("fill", own);
  // Light or dark by the device.
  await set(page, "setScheme", "auto");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(ground(page)).toHaveAttribute("fill", await token(page, "--gl-card"));
  expect(await node!.evaluate((svg) => svg.isConnected)).toBe(true);
});

test("by hand only where the theme draws by hand", async ({ page }) => {
  // Every line of the pen is made of curves; a clean one is straight.
  const curves = () =>
    picture(page).evaluate(
      (svg) =>
        [...svg.querySelectorAll("path")].filter((p) => /C/.test(p.getAttribute("d")!)).length,
    );
  const clean = await curves();
  await set(page, "setTheme", "sketch");
  await expect.poll(curves).toBeGreaterThan(clean);
});

test("with a link it is a group, and the link opens outside", async ({ page }) => {
  await set(
    page,
    "setSource",
    "@startuml\ncomponent Broker [[https://example.org/broker]]\ncomponent Evil [[javascript:alert(1)]]\n@enduml",
  );
  const group = page.getByRole("group", { name: "The sensor sends to the broker" });
  await expect(group).toBeVisible();
  // For the mouse every line of the box, for the keyboard and a screen reader one link with its words.
  const link = group.getByRole("link");
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAccessibleName("Broker");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  const all = await group
    .locator("a")
    .evaluateAll((links) => links.map((a) => [a.getAttribute("href"), a.getAttribute("target")]));
  expect(all.length).toBeGreaterThan(1);
  for (const one of all) expect(one).toEqual(["https://example.org/broker", "_blank"]);
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  // The word lies over the box and is no link itself.
  const opened = page.context().waitForEvent("page");
  await page.context().route("https://example.org/**", (route) => route.fulfill({ body: "" }));
  const word = (await group.getByText("Broker").boundingBox())!;
  await page.mouse.click(word.x + word.width / 2, word.y + word.height / 2);
  expect((await opened).url()).toBe("https://example.org/broker");
});

/** A box with a link as excaliplant could draw it, without going through excaliplant. */
const LINE = '<path d="M0 0h80v40h-80z" fill="none" stroke="black"/>';
const part = (inside: string) =>
  `<g data-excaliplant-kind="node" data-excaliplant-key="Broker">${inside}</g>`;
const a = (inside: string) => `<a href="https://example.org/broker">${inside}</a>`;
const WORD = '<text x="5" y="20">Broker</text>';
for (const [how, body] of Object.entries({
  "as in 1.16: the words are in no link": a(part(LINE)) + a(part(LINE)) + part(WORD),
  "the words are a link too": a(part(LINE)) + a(part(LINE)) + a(part(WORD)),
  "one link around all of it": a(part(LINE + WORD)),
  "the link inside of the box": part(a(LINE + WORD)),
}))
  test(`one link for a box, ${how}`, async ({ page }) => {
    await page.route("**/drawings/links.js", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: readFileSync(new URL("../../dist/drawings/links.js", import.meta.url), "utf8"),
      }),
    );
    await page.evaluate(`import("/drawings/links.js").then(({ tidyLinks }) => {
      document.body.innerHTML = ${JSON.stringify(`<svg role="group">${body}</svg>`)};
      const svg = document.querySelector("svg");
      tidyLinks(svg);
      tidyLinks(svg); // after the next drawing once more
    })`);
    const link = page.getByRole("link");
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAccessibleName("Broker");
    // Its own words are its name.
    expect(await link.getAttribute("aria-label")).toBe(how.startsWith("as in") ? "Broker" : null);
    expect(await page.locator("a:not([tabindex='-1'])").count()).toBe(1);
  });

test("words in the source stay words", async ({ page }) => {
  await set(page, "setSource", '@startuml\n[<img src=x onerror="window.hit=1">] as a\n@enduml');
  await expect(picture(page)).not.toContainText("Broker");
  expect(await page.evaluate(() => "hit" in window)).toBe(false);
  await expect(page.locator(".gl-diagram img")).toHaveCount(0);
});

// excaliplant may change with every version, and the source may come from anybody.
test("nothing in the source is fetched, and only links to the web are links", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  // What the policy stops is not always a request, but it was tried.
  await page.evaluate(() => {
    const stopped: string[] = [];
    Object.assign(window, { stopped });
    document.addEventListener("securitypolicyviolation", (event) => stopped.push(event.blockedURI));
  });
  const away = "https://away.example";
  const tries = [
    `[<img:${away}/a.png>] as a`,
    `[<img src=x onerror="window.hit=1" onclick="window.hit=1">] as a`,
    `!include ${away}/b.puml`,
    `!includeurl ${away}/c.puml`,
    `!theme some from ${away}/themes`,
    `skinparam backgroundColor url(${away}/d.png)`,
    `skinparam defaultFontName "x; src: url(${away}/e.woff2)"`,
    `<style>\ncomponentDiagram { BackGroundColor: url(${away}/f.png) }\n</style>`,
    `sprite $s ${away}/g.svg\n[<$s>] as a`,
    `sprite $s <svg><image href="${away}/h.png"/></svg>\n[<$s>] as a`,
    `component a [[javascript:window.hit=1]]`,
    `component a [[data:text/html,hit]]`,
    `component a [[//away.example/i]]`,
  ];
  for (const [i, line] of tries.entries()) {
    await set(page, "setSource", `@startuml\n${line}\n[Try ${i}]\n@enduml`);
    await expect(picture(page), line).toContainText(`Try ${i}`);
    await expect(page.locator(".gl-diagram a"), line).toHaveCount(0);
  }
  await set(page, "setSource", `@startuml\ncomponent Safe [[${away}/safe]]\n@enduml`);
  const safe = page.getByRole("group").getByRole("link", { name: "Safe" });
  await expect(safe).toHaveAttribute("href", `${away}/safe`);
  const own = new URL(page.url()).origin;
  expect(asked.filter((url) => !url.startsWith(own) && !/^(data|blob):/.test(url))).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { stopped: string[] }).stopped)).toEqual(
    [],
  );
  expect(await page.evaluate(() => "hit" in window)).toBe(false);
});

test("what cannot be drawn is told, the last picture stays, and it recovers", async ({ page }) => {
  await set(page, "setSource", "no diagram at all {{{");
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("This diagram cannot be drawn.");
  await expect(alert).toContainText("no diagram at all");
  await expect(picture(page)).toContainText("Broker");
  await set(page, "setSource", "@startuml\n[Lamp] --> [Switch]\n@enduml");
  await expect(alert).toHaveCount(0);
  await expect(picture(page)).toContainText("Lamp");
  // Taken for a picture of times, with an axis and nothing on it.
  await set(page, "setSource", "@startuml\nthis is no diagram\n@enduml");
  await expect(alert).toContainText("this is no diagram");
  await expect(picture(page)).toContainText("Lamp");
  await set(page, "setSource", "@startnonsense\n@endnonsense");
  await expect(alert).toContainText("@startnonsense");
  await set(page, "setSource", "@startuml\n[Lamp] --> [Switch]\n@enduml");
  await expect(alert).toHaveCount(0);
  await expect(picture(page)).toContainText("Lamp");
  await set(page, "setThere", false);
  await expect(page.locator("svg")).toHaveCount(0);
});

test("quick changes end with the last one", async ({ page }) => {
  await page.evaluate(() => {
    const { setSource } = window as unknown as { setSource: (text: string) => void };
    for (let i = 0; i < 20; i++) setSource(`@startuml\n[Part ${i}] --> [End]\n@enduml`);
    setTimeout(() => setSource("@startuml\n[Last] --> [End]\n@enduml"), 5);
  });
  await expect(picture(page)).toContainText("Last");
  await page.waitForTimeout(200);
  await expect(picture(page)).toContainText("Last");
});

test("its words can be read on a phone: it scrolls in its place, by keyboard too", async ({
  page,
}) => {
  const least = () =>
    picture(page).evaluate((svg: SVGSVGElement) => {
      const scale = svg.getScreenCTM()!.a;
      const sizes = [...svg.querySelectorAll("text")].map((t) =>
        Number(t.getAttribute("font-size")),
      );
      return Math.min(...sizes) * scale;
    });
  await expect(picture(page)).not.toHaveAttribute("tabindex");
  const many = Array.from({ length: 7 }, (_, i) => `[Part number ${i}] -> [Part number ${i + 1}]`);
  await set(page, "setSource", `@startuml\n${many.join("\n")}\n@enduml`);
  await expect(picture(page)).toContainText("number 7");
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await least()).toBeGreaterThanOrEqual(11.9);
  const sideways = () =>
    page.evaluate(() => [
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
      document.querySelector(".gl-diagram-place")!.scrollLeft,
    ]);
  expect(await sideways()).toEqual([0, 0]);
  await expect(picture(page)).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(picture(page)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await sideways())[1]).toBeGreaterThan(0);
});

test("right to left, its words stay in their boxes: a picture is not mirrored", async ({
  page,
}) => {
  const source = "@startuml\nclass Broker {\n  +start()\n  -name: String\n}\n@enduml";
  await set(page, "setSource", source);
  await expect(picture(page)).toContainText("start()");
  // Where each letter of the words stands.
  const letters = () =>
    picture(page).evaluate((svg: SVGSVGElement) =>
      [...svg.querySelectorAll("text")].flatMap((text) =>
        Array.from({ length: text.getNumberOfChars() }, (_, i) =>
          Math.round(text.getStartPositionOfChar(i).x),
        ),
      ),
    );
  const before = await letters();
  expect(before.length).toBeGreaterThan(20);
  await page.evaluate(() => (document.documentElement.dir = "rtl"));
  expect(await letters()).toEqual(before);
});
