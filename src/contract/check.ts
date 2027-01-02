// Finds what is wrong with a theme.json: gaps, unsafe values and weak contrast.
import { contrast, distance } from "./colour.ts";
import { HEX, HEX_ALPHA, LONGEST, NAME, TEXT, VALUE } from "./patterns.ts";
import { CONTRACT, type ThemeFile } from "./theme.ts";
import { ALIKE, COLOURS, PAIRS, STATES, VALUES, type Colour } from "./tokens.ts";

export interface Problem {
  code: "shape" | "missing" | "unknown" | "value" | "contrast" | "alike";
  /** Where, such as `colours.fg.dark`. */
  at: string;
  message: string;
}

const KEYS = ["$schema", "name", "contract", "origin", "license", "preview", "colours", "values"];

const fits = (value: unknown, pattern: string): value is string =>
  typeof value === "string" && value.length <= LONGEST && new RegExp(pattern).test(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Where colours cannot be told apart: text and lines on their grounds, and one state from another. */
export function weaknesses(colours: ThemeFile["colours"]): Problem[] {
  const given = (name: Colour, scheme: "light" | "dark") => {
    const value: unknown = colours[name]?.[scheme];
    return fits(value, HEX) ? value : null;
  };
  const problems: Problem[] = [];
  const say = (code: Problem["code"], at: string, message: string) =>
    void problems.push({ code, at, message });
  for (const { front, back, least } of PAIRS)
    for (const scheme of ["light", "dark"] as const) {
      const [a, b] = [given(front, scheme), given(back, scheme)];
      if (!a || !b) continue;
      const found = contrast(a, b);
      if (found < least)
        say(
          "contrast",
          `colours.${front}.${scheme}`,
          `Contrast on "${back}" is ${found.toFixed(2)}, it needs ${least}.`,
        );
    }
  for (const [i, one] of STATES.entries())
    for (const other of STATES.slice(i + 1))
      for (const scheme of ["light", "dark"] as const) {
        const [a, b] = [given(one, scheme), given(other, scheme)];
        if (a && b && distance(a, b) < ALIKE)
          say("alike", `colours.${one}.${scheme}`, `It looks like "${other}".`);
      }
  return problems;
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

  for (const name of COLOURS) {
    const pair = colours[name];
    if (isRecord(pair)) unknown(`colours.${name}.`, pair, ["light", "dark"]);
    for (const scheme of ["light", "dark"] as const) {
      const at = `colours.${name}.${scheme}`;
      const value = isRecord(pair) ? pair[scheme] : undefined;
      if (value === undefined) say("missing", at, "Every colour needs a light and a dark value.");
      else if (!fits(value, name === "shade" ? HEX_ALPHA : HEX))
        say("value", at, "Write the colour as #rrggbb.");
    }
  }
  for (const name of VALUES) {
    const value = values[name];
    if (value === undefined) say("missing", `values.${name}`, "The contract needs this token.");
    else if (!fits(value, VALUE))
      say("value", `values.${name}`, `Use a plain CSS value, at most ${LONGEST} characters.`);
  }

  return [...problems, ...weaknesses(colours as ThemeFile["colours"])];
}
