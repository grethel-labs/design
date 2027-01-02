// Colours somebody chose: whatever it is, everything can still be read and told apart.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ColourPick,
  Design,
  Tint,
  type DesignProps,
  type TintProps,
} from "@grethel-labs/design/elements";
import {
  accentOn,
  checkColours,
  checkTheme,
  colourProperties,
  COLOURS,
  contrast,
  palette,
  type Chosen,
  type ThemeFile,
} from "@grethel-labs/design/contract";

const load = (path: string): ThemeFile =>
  JSON.parse(readFileSync(new URL(`../../${path}/theme.json`, import.meta.url), "utf8"));
const files = [
  ...["plain", "sketch", "knot"].map((name) => load(`src/themes/${name}`)),
  load("test/fixtures/themes/ember"),
];
const [plain, sketch] = files as [ThemeFile, ThemeFile];

/** The same "random" colours in every run. */
function dice(seed: number) {
  let now = seed;
  const next = () => (now = (Math.imul(now, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const colour = () =>
    `#${Math.floor(next() * 0x1000000)
      .toString(16)
      .padStart(6, "0")}`;
  return { next, colour };
}
const EDGES = ["#000000", "#ffffff", "#808080", "#ffff00", "#0000ff", "#ff0000", "#00ff00"];

test("any one colour gives a theme that fulfils the contract", () => {
  const { colour } = dice(7);
  for (const file of files)
    for (const accent of [...EDGES, ...Array.from({ length: 300 }, colour)]) {
      const { colours } = palette(file.colours, accent);
      expect(checkTheme({ ...file, colours }), `${file.name} ${accent}`).toEqual([]);
      for (const name of ["note", "shade"] as const)
        expect(colours[name]).toEqual(file.colours[name]);
    }
});

test("any colours by their names do as well", () => {
  const { colour, next } = dice(11);
  for (const file of files)
    for (let round = 0; round < 25; round++) {
      const names = COLOURS.filter(() => next() < 0.5);
      const chosen: Chosen = Object.fromEntries(
        names.map((name) => [name, { light: colour(), dark: colour() }]),
      );
      const { colours } = palette(file.colours, chosen);
      expect(checkTheme({ ...file, colours }), JSON.stringify(chosen)).toEqual([]);
    }
});

test("the colour of the theme itself changes nothing", () => {
  const { accent } = plain.colours;
  const same = palette(plain.colours, { accent });
  expect(same).toEqual({ colours: plain.colours, moved: [] });
  expect(palette(plain.colours, {})).toEqual(same);
  expect(palette(plain.colours, accent.light.toUpperCase())).toEqual(same);
});

test("a colour that can be read stays; another one goes to the nearest tone, and that is told", () => {
  const { colours, moved } = palette(plain.colours, "#C62828");
  expect(colours.accent.light).toBe("#c62828");
  expect(moved).toEqual([
    { name: "accent", scheme: "dark", from: "#c62828", to: colours.accent.dark, why: "lighter" },
  ]);
  expect(contrast(colours.accent.dark, colours.card.dark)).toBeLessThan(5); // no further than needed
  const pale = palette(plain.colours, "#ffe08a").moved;
  expect(pale).toMatchObject([{ scheme: "light", why: "darker" }]);
});

test("red as the accent leaves the states as they are", () => {
  const { colours } = palette(sketch.colours, "#b42318");
  for (const name of ["ok", "warn", "bad", "ok-soft", "warn-soft", "bad-soft"] as const)
    expect(colours[name], name).toEqual(sketch.colours[name]);
});

test("a state never looks like another one", () => {
  const ok = { light: plain.colours.bad.light, dark: "#2dd4bf" };
  const { colours, moved } = palette(plain.colours, { ok });
  expect(colours.ok).toEqual({ light: plain.colours.ok.light, dark: "#2dd4bf" });
  expect(moved).toMatchObject([{ name: "ok", scheme: "light", why: "alike" }]);
  const wrong = { ...plain, colours: { ...plain.colours, ok: plain.colours.bad } };
  expect(checkTheme(wrong).filter(({ code }) => code === "alike")).toHaveLength(2);
});

test("a ground gives way as far as its text needs it", () => {
  const { colours, moved } = palette(plain.colours, { bg: { light: "#777777" } });
  expect(moved).toMatchObject([{ name: "bg", scheme: "light", from: "#777777", why: "less" }]);
  expect(colours.bg.light).not.toBe(plain.colours.bg.light);
  expect(colours.bg.dark).toBe(plain.colours.bg.dark);
});

test("only colours get into a style sheet, whatever a database holds", () => {
  const junk = [
    "red",
    "#abc",
    "#12345678",
    "#123456\n",
    "url(//example.com)",
    "#123456;} body{display:none",
  ];
  for (const value of junk) {
    const { colours, moved } = palette(plain.colours, {
      accent: value,
      fg: { light: value },
      shade: { dark: `${value};` },
    });
    expect(colours, value).toEqual(plain.colours);
    expect(moved.every(({ why }) => why === "format")).toBe(true);
    expect(accentOn(plain.colours, value).colours).toEqual(plain.colours);
  }
  for (const odd of [
    null,
    7,
    [],
    { accent: 7 },
    { accent: {} },
    { bg: "#000000" },
    { __proto__: 1 },
  ])
    expect(palette(plain.colours, odd as Chosen).colours).toEqual(plain.colours);
  for (const [name, value] of colourProperties(palette(plain.colours, "#c62828").colours)) {
    expect(name).toMatch(/^--gl-[a-z0-9-]+$/);
    expect(value).toMatch(/^var\(--gl-light, #[0-9a-f]{6,8}\) var\(--gl-dark, #[0-9a-f]{6,8}\)$/);
  }
});

test("for one element only what belongs to the accent changes", () => {
  const { colour } = dice(3);
  const own = ["accent", "on-accent", "soft"];
  for (const file of files)
    for (const accent of [...EDGES, ...Array.from({ length: 200 }, colour)]) {
      const { colours } = accentOn(file.colours, accent);
      expect(checkTheme({ ...file, colours }), `${file.name} ${accent}`).toEqual([]);
      for (const name of COLOURS)
        if (!own.includes(name)) expect(colours[name], name).toEqual(file.colours[name]);
    }
});

test("an author is told instead: nothing is moved", () => {
  expect(checkColours(plain.colours, { accent: { light: "#0b7168", dark: "#2db8a8" } })).toEqual(
    [],
  );
  const weak = checkColours(plain.colours, "#ffe08a");
  expect(weak.map(({ code, at }) => `${code} ${at}`)).toContain("contrast colours.accent.light");
  expect(checkColours(plain.colours, { accent: "red" })).toMatchObject([
    { code: "value", at: "colours.accent.light" },
    { code: "value", at: "colours.accent.dark" },
  ]);
});

test("a page from a server carries no style attribute, which a strict policy refuses", () => {
  const { colours, name } = plain;
  const theme = { name, contract: 1 as const, colours };
  const pick = createElement(ColourPick, { name: "Colour", value: "#ffe08a", onChange: () => {} });
  const tint = createElement(Tint, { colour: "#6a3fc4" } as TintProps, pick);
  const html = renderToStaticMarkup(
    createElement(Design, { theme, colours: "#c62828" } as DesignProps, tint),
  );
  expect(html).toContain("gl-swatch");
  expect(html).not.toMatch(/ style=/);
});
