// Finds what is wrong with a theme.json: gaps, unsafe values and weak contrast.
import { HEX, HEX_ALPHA, LONGEST, NAME, TEXT, VALUE } from "./patterns.ts";
import { CONTRACT } from "./theme.ts";
import { COLOURS, PAIRS, VALUES } from "./tokens.ts";

export interface Problem {
  code: "shape" | "missing" | "unknown" | "value" | "contrast";
  /** Where, such as `colours.fg.dark`. */
  at: string;
  message: string;
}

const KEYS = ["$schema", "name", "contract", "origin", "license", "preview", "colours", "values"];

const fits = (value: unknown, pattern: string): value is string =>
  typeof value === "string" && value.length <= LONGEST && new RegExp(pattern).test(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function luminance(hex: string): number {
  const channel = (at: number) => {
    const c = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** The WCAG contrast of two `#rrggbb` colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** All problems of a theme file. An empty list means it fulfils the contract. */
export function checkTheme(file: unknown): Problem[] {
  if (!isRecord(file))
    return [{ code: "shape", at: "", message: "A theme file is a JSON object." }];
  const problems: Problem[] = [];
  const say = (code: Problem["code"], at: string, message: string) =>
    void problems.push({ code, at, message });

  if (!fits(file.name, NAME))
    say("shape", "name", "Use lower-case letters, digits and hyphens, at most 40.");
  if (file.contract !== CONTRACT)
    say("shape", "contract", `This version reads contract ${CONTRACT}.`);
  for (const key of ["origin", "license"])
    if (!fits(file[key], TEXT))
      say("missing", key, `Say it in a few words, at most ${LONGEST} characters.`);
  if (file.preview !== undefined && typeof file.preview !== "boolean")
    say("shape", "preview", "Say true or false.");
  if (file.$schema !== undefined && typeof file.$schema !== "string")
    say("shape", "$schema", "Give the address of the schema.");

  const colours = isRecord(file.colours) ? file.colours : {};
  const values = isRecord(file.values) ? file.values : {};
  const unknown = (at: string, given: object, known: readonly string[]) => {
    for (const key of Object.keys(given))
      if (!known.includes(key))
        say("unknown", `${at}${key}`, "The contract does not know this name.");
  };
  unknown("", file, KEYS);
  unknown("colours.", colours, COLOURS);
  unknown("values.", values, VALUES);

  const good = new Map<string, string>();
  for (const name of COLOURS) {
    const pair = colours[name];
    if (isRecord(pair)) unknown(`colours.${name}.`, pair, ["light", "dark"]);
    for (const scheme of ["light", "dark"] as const) {
      const at = `colours.${name}.${scheme}`;
      const value = isRecord(pair) ? pair[scheme] : undefined;
      if (value === undefined) say("missing", at, "Every colour needs a light and a dark value.");
      else if (!fits(value, name === "shade" ? HEX_ALPHA : HEX))
        say("value", at, "Write the colour as #rrggbb.");
      else good.set(`${name}.${scheme}`, value);
    }
  }
  for (const name of VALUES) {
    const value = values[name];
    if (value === undefined) say("missing", `values.${name}`, "The contract needs this token.");
    else if (!fits(value, VALUE))
      say("value", `values.${name}`, `Use a plain CSS value, at most ${LONGEST} characters.`);
  }

  for (const { front, back, least } of PAIRS)
    for (const scheme of ["light", "dark"] as const) {
      const [a, b] = [good.get(`${front}.${scheme}`), good.get(`${back}.${scheme}`)];
      if (!a || !b) continue;
      const found = contrast(a, b);
      if (found < least)
        say(
          "contrast",
          `colours.${front}.${scheme}`,
          `Contrast on "${back}" is ${found.toFixed(2)}, it needs ${least}.`,
        );
    }
  return problems;
}
