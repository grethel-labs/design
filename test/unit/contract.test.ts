import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  checkTheme,
  COLOURS,
  contrast,
  themeCss,
  themeSchema,
  VALUES,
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
    "contrast colours.muted.light",
    "contrast colours.muted.light",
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

test("the schema knows the same tokens", () => {
  const { properties } = themeSchema as unknown as {
    properties: Record<string, { required: string[] }>;
  };
  expect(properties.colours!.required).toEqual([...COLOURS]);
  expect(properties.values!.required).toEqual([...VALUES]);
});
