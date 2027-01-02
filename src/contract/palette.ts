// The colours of a theme with some of them chosen by somebody else: one is enough, the rest follows. What a
// person picks is moved to the nearest tone that can be read; `checkColours` tells an author instead.
import { weaknesses, type Problem } from "./check.ts";
import { contrast, distance, fromLch, isColour, mix, toLch } from "./colour.ts";
import { HEX_ALPHA } from "./patterns.ts";
import type { ThemeFile } from "./theme.ts";
import { ALIKE, COLOURS, PAIRS, STATES, type Colour } from "./tokens.ts";

export type Colours = ThemeFile["colours"];
type Side = "light" | "dark";
type One = Record<Colour, string>;
const SIDES = ["light", "dark"] as const;

/** One colour for the whole, or colours by their names, each for light, dark or both. Only `accent` can be
 * one value for both: a page that is white in the dark is no use to anyone. */
export type Chosen =
  | string
  | ({ accent?: string | Partial<Record<Side, string>> } & {
      [name in Exclude<Colour, "accent">]?: Partial<Record<Side, string>>;
    });

/** A chosen colour that is shown as another one. */
export interface Moved {
  name: Colour;
  scheme: Side;
  from: string;
  to: string;
  /** `darker` and `lighter`: it could not be read. `less`: as a ground it left no readable text. `alike`:
   * it looked like another state. `format`: it is no colour, so the one of the theme stays. */
  why: "darker" | "lighter" | "less" | "alike" | "format";
}

export interface Palette {
  colours: Colours;
  moved: Moved[];
}

/** They take the hue of the accent and keep their lightness. States, the note and the focus stay. */
const TINTED = ["bg", "card", "soft", "fg", "muted", "line", "line2", "on-accent"] as const;
/** What other colours stand on, apart from the accent. */
const GROUNDS = [...new Set(PAIRS.map(({ back }) => back))].filter((name) => name !== "accent");
/** What stands on a ground. `on-accent` follows the accent and comes last. */
const FRONTS = [...new Set(PAIRS.map(({ front }) => front))].filter((name) => name !== "on-accent");

const IS_SHADE = new RegExp(HEX_ALPHA);
const fits = (name: Colour, value: unknown): value is string =>
  name === "shade" ? typeof value === "string" && IS_SHADE.test(value) : isColour(value);

/** What was chosen for light or dark. It may come from a database: nothing about it is certain. */
function chosenFor(chosen: unknown, side: Side): { name: Colour; value: unknown }[] {
  const all = typeof chosen === "string" ? { accent: chosen } : chosen;
  if (typeof all !== "object" || all === null) return [];
  return COLOURS.flatMap((name) => {
    const given: unknown = Object.hasOwn(all, name) ? (all as Record<string, unknown>)[name] : null;
    const value =
      typeof given === "object" && given !== null
        ? (given as Partial<Record<Side, unknown>>)[side]
        : name === "accent"
          ? given
          : given && "one value for both";
    return value === undefined || value === null ? [] : [{ name, value }];
  });
}

/** The theme in the hue of another accent. Its greys become no more colourful than they were. */
function tinted(base: One, accent: string): One {
  if (base.accent.toLowerCase() === accent.toLowerCase()) return base;
  const [, ownChroma] = toLch(base.accent);
  const [, chroma, hue] = toLch(accent);
  const paler = Math.min(1, chroma / Math.max(ownChroma, 0.01));
  const turned = TINTED.map((name) => {
    const [light, c] = toLch(base[name]);
    return [name, fromLch([light, c * paler, hue])];
  });
  return { ...base, ...Object.fromEntries(turned), accent };
}

interface Against {
  back: string;
  least: number;
}
const holds = (colour: string, against: readonly Against[]) =>
  against.every(({ back, least }) => contrast(colour, back) >= least);

/** The nearest tone of the same hue that can be read on all of these, or null when there is none. */
function readable(want: string, against: readonly Against[]): string | null {
  if (holds(want, against)) return want;
  const [light, chroma, hue] = toLch(want);
  for (let step = 1; step <= 100; step++)
    for (const next of [light - step / 100, light + step / 100]) {
      if (next < 0 || next > 1) continue;
      const tone = fromLch([next, chroma, hue]);
      if (holds(tone, against)) return tone;
    }
  return null;
}

const grounds = (colours: One, front: Colour): Against[] =>
  PAIRS.filter((pair) => pair.front === front).map(({ back, least }) => ({
    back: colours[back],
    least,
  }));

/** Everything that stands on something moved until it can be read, or null where that cannot be. */
function settled(want: One, strokes?: string): One | null {
  const now = { ...want };
  for (const name of FRONTS) {
    const on = grounds(now, name);
    // What stands on the page also stands on the strokes of its pattern.
    const back = strokes && PAIRS.find((pair) => pair.front === name && pair.back === "bg");
    if (back) on.push({ back: strokes, least: back.least });
    const tone = readable(want[name], on);
    if (tone === null) return null;
    now[name] = tone;
  }
  const on = grounds(now, "on-accent");
  const [, chroma, hue] = toLch(now.accent);
  const dark = fromLch([0.2, Math.min(chroma, 0.04), hue]);
  // Black or white always does: the contrast of one of them is 4.58 at least.
  now["on-accent"] = [want["on-accent"], "#ffffff", dark, "#000000"].find((one) => holds(one, on))!;
  return now;
}

/** Whether a state looks like another one. */
const alike = (colours: One, name: Colour) =>
  STATES.some((other) => other !== name && distance(colours[name], colours[other]) < ALIKE);

function side(base: One, chosen: unknown, scheme: Side): { colours: One; moved: Moved[] } {
  const moved: Moved[] = [];
  const say = (name: Colour, from: unknown, to: string, why: Moved["why"]) =>
    void moved.push({ name, scheme, from: String(from).slice(0, 40), to, why });
  const given: { name: Colour; value: string }[] = [];
  const wrong: { name: Colour; value: unknown }[] = [];
  for (const { name, value } of chosenFor(chosen, scheme))
    if (fits(name, value)) given.push({ name, value: value.toLowerCase() });
    else wrong.push({ name, value });

  const accent = given.find(({ name }) => name === "accent")?.value;
  const start = accent ? tinted(base, accent) : base;
  const want = { ...start };
  let now = settled(want) ?? base;
  // A ground goes as far towards the chosen colour as everything on it can still be read
  // and the states still differ.
  for (const { name, value } of given) {
    if (!(GROUNDS as Colour[]).includes(name)) continue;
    for (let step = 0; step <= 20; step++) {
      const tone = mix(value, start[name], step / 20);
      const next = settled({ ...want, [name]: tone });
      if (!next || STATES.some((state) => alike(next, state))) continue;
      want[name] = tone;
      now = next;
      if (step > 0) say(name, value, tone, "less");
      break;
    }
  }
  for (const { name, value } of given) {
    if ((GROUNDS as Colour[]).includes(name)) continue;
    const before = want[name];
    want[name] = value;
    now = settled(want) ?? now;
    if ((STATES as readonly Colour[]).includes(name) && alike(now, name)) {
      want[name] = before;
      now = settled(want) ?? now;
      say(name, value, now[name], "alike");
    } else if (now[name] !== value)
      say(name, value, now[name], toLch(now[name])[0] < toLch(value)[0] ? "darker" : "lighter");
  }
  for (const { name, value } of wrong) say(name, value, now[name], "format");
  return { colours: now, moved };
}

const change = (from: string, { accent }: One) =>
  toLch(accent)[0] < toLch(from)[0] ? "darker" : "lighter";

const sideOf = (colours: Colours, scheme: Side): One =>
  Object.fromEntries(COLOURS.map((name) => [name, colours[name][scheme]])) as One;

const both = (light: One, dark: One): Colours =>
  Object.fromEntries(
    COLOURS.map((name) => [name, { light: light[name], dark: dark[name] }]),
  ) as Colours;

/** The colours of a theme with these chosen, all of them readable, and which had to move for that. What is
 * no colour is left out, so this can take what a person or a database gives. */
export function palette(base: Colours, chosen: Chosen): Palette {
  // Who picks the colour the theme has in the light means the theme, in the dark as well.
  if (typeof chosen === "string" && chosen.toLowerCase() === base.accent.light.toLowerCase())
    return { colours: base, moved: [] };
  const [light, dark] = SIDES.map((scheme) => side(sideOf(base, scheme), chosen, scheme));
  return {
    colours: both(light!.colours, dark!.colours),
    moved: [...light!.moved, ...dark!.moved],
  };
}

/** For one element: only the accent, what stands on it and its soft ground. All else belongs to the area
 * around it and stays. */
export function accentOn(area: Colours, accent: string): Palette {
  if (!isColour(accent)) return { colours: area, moved: [] };
  const moved: Moved[] = [];
  const [light, dark] = SIDES.map((scheme) => {
    const own = sideOf(area, scheme);
    const from = accent.toLowerCase();
    const turned = tinted(own, from);
    // The soft ground gives way to the card until the text of the area can be read on it.
    for (let step = 0; step <= 20; step++) {
      const want = {
        ...own,
        accent: from,
        "on-accent": turned["on-accent"],
        soft: mix(turned.soft, own.card, step / 20),
      };
      const next = settled(want);
      if (!next || next.fg !== own.fg || next.muted !== own.muted) continue;
      if (next.accent !== from)
        moved.push({ name: "accent", scheme, from, to: next.accent, why: change(from, next) });
      return next;
    }
    return own;
  });
  return { colours: both(light!, dark!), moved };
}

/** A pattern in the accent on the ground of the page, `part` of what its text can bear: text and quiet text
 * keep their colour, and what else stands there is moved where the strokes would hide it. */
export function accentGround(area: Colours, scheme: Side, part: number) {
  const own = sideOf(area, scheme);
  const seen = (strength: number) => mix(own.bg, own.accent, strength);
  let [most, over] = [0, 0.5];
  for (let step = 0; step < 16; step++) {
    const middle = (most + over) / 2;
    const fine = contrast(own.fg, seen(middle)) >= 7 && contrast(own.muted, seen(middle)) >= 4.5;
    if (fine) most = middle;
    else over = middle;
  }
  // Rounded down, as it goes into the style sheet.
  const strength = Math.floor(most * part * 1000) / 1000;
  const colours = strength > 0 ? settled(own, seen(strength)) : own;
  return colours ? { strength, colours } : { strength: 0, colours: own };
}

/** What is wrong with colours an author chose. Nothing is moved here. */
export function checkColours(base: Colours, chosen: Chosen): Problem[] {
  const problems: Problem[] = [];
  const [light, dark] = SIDES.map((scheme) => {
    const own = sideOf(base, scheme);
    const given = chosenFor(chosen, scheme);
    const accent = given.find(({ name }) => name === "accent")?.value;
    const want = isColour(accent) ? { ...(settled(tinted(own, accent)) ?? own), accent } : own;
    for (const { name, value } of given)
      if (fits(name, value)) want[name] = value;
      else
        problems.push({
          code: "value",
          at: `colours.${name}.${scheme}`,
          message: "Write the colour as #rrggbb, for light and for dark.",
        });
    return want;
  });
  return [...problems, ...weaknesses(both(light!, dark!))];
}
