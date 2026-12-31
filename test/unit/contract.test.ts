import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { Ajv2020 } from "ajv/dist/2020.js";
import {
  checkTheme,
  contrast,
  themeCss,
  themeSchema,
  type ThemeFile,
} from "@grethel-labs/design/contract";

const load = (path: string): ThemeFile =>
  JSON.parse(readFileSync(new URL(`../../${path}/theme.json`, import.meta.url), "utf8"));
const plain = () => load("src/themes/plain");
const codes = (file: unknown) => checkTheme(file).map(({ code, at }) => `${code} ${at}`);

test("plain and a theme from outside fulfil the contract", () => {
  expect(checkTheme(plain())).toEqual([]);
  expect(checkTheme(load("test/fixtures/themes/ember"))).toEqual([]);
});

test("contrast follows WCAG", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
});

test("a gap, an unknown token and weak contrast are named", () => {
  const file = plain() as unknown as Record<string, Record<string, unknown>>;
  delete file.colours!.focus;
  delete file.values!.typing;
  file.colours!.pink = { light: "#ff00ff", dark: "#ff00ff" };
  file.colours!.muted = { light: "#cccccc", dark: "#a7b0ba" };
  expect(codes(file)).toEqual([
    "unknown colours.pink",
    "missing colours.focus.light",
    "missing colours.focus.dark",
    "missing values.typing",
    // on bg, card, note and soft
    ...Array(4).fill("contrast colours.muted.light"),
  ]);
});

test("a value cannot leave its declaration or load a file", () => {
  for (const value of [
    "1px; } body { display: none",
    "url(https://example.com/a)",
    "\\75rl(//example.com)",
    "1px /* open",
    'image-set("//example.com/a" 1x)',
    "",
    7,
  ])
    expect(
      codes({ ...plain(), values: { ...plain().values, border: value } }),
      String(value),
    ).toEqual(["value values.border"]);
  for (const name of ['x"] body', "", "Plain", "a".repeat(41)])
    expect(codes({ ...plain(), name }), name).toEqual(["shape name"]);
  expect(codes({ ...plain(), contract: 2 })).toEqual(["shape contract"]);
  for (const junk of [null, [], "x", 1]) expect(codes(junk)).toEqual(["shape "]);
  expect(codes({ colours: [], values: null }).length).toBeGreaterThan(40);
  expect(() => themeCss({ ...plain(), name: 'x"]' })).toThrow(/name/);
});

// The schema helps in an editor, the check decides. Apart from contrast they have to agree.
const wellFormed = new Ajv2020({ strict: false }).compile(themeSchema);
const change = (path: string, value: unknown) => {
  const file = plain();
  const keys = path.split(".");
  const last = keys.pop()!;
  const parent = keys.reduce<Record<string, unknown>>(
    (node, key) => node[key] as Record<string, unknown>,
    file as unknown as Record<string, unknown>,
  );
  if (value === undefined) delete parent[last];
  else parent[last] = value;
  return file;
};

const GOOD: [string, unknown][] = [
  ["preview", true],
  ["$schema", "./theme.schema.json"],
  ["colours.shade.light", "#00000080"],
  ["colours.fg.light", "#0A0B0C"],
  ["values.border", " 2px "],
  ["values.ease-out", "steps(3, end)"],
];
const BAD: [string, unknown][] = [
  ["name", "Plain"],
  ["name", 'x"] body'],
  ["name", undefined],
  ["contract", 2],
  ["contract", "1"],
  ["origin", " "],
  ["license", undefined],
  ["license", "x".repeat(301)],
  ["preview", "yes"],
  ["$schema", 1],
  ["extra", 1],
  ["colours", []],
  ["colours", undefined],
  ["values", null],
  ["colours.fg", "#000000"],
  ["colours.fg.dark", undefined],
  ["colours.fg.dim", "#000000"],
  ["colours.fg.light", "#000"],
  ["colours.fg.light", "#00000080"],
  ["colours.fg.light", "#000000\n"],
  ["colours.shade.light", "black"],
  ["colours.pink", { light: "#ff00ff", dark: "#ff00ff" }],
  ["values.pink", "1px"],
  ["values.border", undefined],
  ["values.border", 1],
  ["values.border", " "],
  ["values.border", "1px;"],
  ["values.border", "x".repeat(301)],
  ["values.font-read", "URL (x)"],
  ["values.font-read", "Image-Set(x)"],
  ["values.font-read", "a /* b"],
  ["values.font-read", "\\75rl(x)"],
];

test("fonts stand outside the scope, and nothing else can", () => {
  const face = '@font-face { font-family: "X"; src: url("./x.woff2"); }';
  const css = themeCss(plain(), "", `/* why */ ${face} ${face}`);
  expect(css.indexOf("@font-face")).toBeLessThan(css.indexOf("@layer gl.theme {"));
  for (const wrong of [
    "p { color: red }",
    `${face} body { margin: 0 }`,
    `${face} }`,
    "@import 'x';",
  ])
    expect(() => themeCss(plain(), "", wrong), wrong).toThrow(/fonts/);
});

test("schema and check agree", () => {
  for (const [path, value] of GOOD) {
    const file = change(path, value);
    expect([wellFormed(file), checkTheme(file)], `${path} = ${value}`).toEqual([true, []]);
  }
  for (const [path, value] of BAD) {
    const file = change(path, value);
    const found = checkTheme(file).filter(({ code }) => code !== "contrast").length > 0;
    expect([wellFormed(file), found], `${path} = ${JSON.stringify(value)}`).toEqual([false, true]);
  }
  for (const junk of [null, [], "x", 1, {}])
    expect([wellFormed(junk), checkTheme(junk).length > 0]).toEqual([false, true]);
  expect(wellFormed(load("test/fixtures/themes/ember"))).toBe(true);
});
