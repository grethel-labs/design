// Patterns for a ground: made from a number by a few rules, the same on every device. What they return is
// checked, because anyone may write one.
import { accentGround, type Colours } from "./palette.ts";

/** What a pattern is made for. */
export interface PatternPlace {
  /** A whole number from 0 on. */
  seed: number;
  /** From 1, few and large, to 5, many and small. */
  density: number;
  /** The room there is; the strokes are written for it. `<Ground>` always asks for a square of 1000. */
  width: number;
  height: number;
}

/** One path. `line` is drawn in the colour of the area, `cut` takes away again what lies
 * below it: where one strand goes over another. Later ones lie over earlier ones. */
export interface PatternStroke {
  part: "line" | "cut";
  d: string;
  width: number;
  /** Ends where the path ends, not half its width later. */
  blunt?: boolean;
}

export interface Pattern {
  /** To store it by: "mandala". */
  name: string;
  /** What a person calls it, in English: the texts of the app translate it. */
  title: string;
  /** The same place has to give the same strokes. */
  draw(place: PatternPlace): readonly PatternStroke[];
}

const PATH = /^\s*M[MLHVCSQTAZmlhvcsqtazEe\d\s,.+-]*$/;
/** Of all strokes of one pattern together. The longest of our own have about 60,000. */
const LONGEST = 120_000;

export const SQUARE = { width: 1000, height: 1000 };

/** The strokes, when they are path data and not too much of it. */
export function checkedPattern(strokes: unknown): readonly PatternStroke[] {
  if (!Array.isArray(strokes)) throw new TypeError("A pattern returns a list of strokes.");
  let length = 0;
  return strokes.map((stroke: Partial<PatternStroke> | null) => {
    const { part, d, width, blunt } = stroke ?? {};
    if (part !== "line" && part !== "cut")
      throw new TypeError(`A stroke has no part "${String(part)}".`);
    if (typeof d !== "string") throw new TypeError("A stroke needs path data.");
    if (typeof width !== "number" || !(width > 0 && width <= 100))
      throw new TypeError("A stroke is more than 0 and at most 100 wide.");
    length += d.length;
    if (length > LONGEST) throw new RangeError(`A pattern has more than ${LONGEST} characters.`);
    if (!PATH.test(d)) throw new TypeError(`This is no path data: ${d.slice(0, 60)}`);
    return { part, d, width, blunt: blunt === true };
  });
}

/** What is wrong with a pattern: it cannot be drawn, or the same seed gives another picture. */
export function checkPattern(pattern: Pattern): string[] {
  const problems: string[] = [];
  for (const density of [1, 2, 3, 4, 5])
    for (const seed of [0, 1, 4711, 2 ** 32 - 1])
      try {
        const [one, two] = [0, 1].map(() =>
          JSON.stringify(checkedPattern(pattern.draw({ seed, density, ...SQUARE }))),
        );
        if (one !== two)
          problems.push(`Seed ${seed}, density ${density}: it is not the same twice.`);
      } catch (error) {
        problems.push(`Seed ${seed}, density ${density}: ${(error as Error).message}`);
      }
  return problems;
}

/** A whole number for a text, always the same for the same text (FNV-1a). */
export function seedOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

export interface Patterned {
  /** How much of the accent shows, 0 to 1, for light and dark. */
  strength: { light: number; dark: number };
  /** The colours of what stands on it: readable on the strokes as well as between them. */
  colours: Colours;
}

/** A pattern on the ground `bg`. `strength` is from 0 to 100; 100 is as strong as text on it allows. */
export function patterned(area: Colours, strength: number): Patterned {
  const part = Math.min(100, Math.max(0, Number.isFinite(strength) ? strength : 0)) / 100;
  const [light, dark] = (["light", "dark"] as const).map((scheme) =>
    accentGround(area, scheme, part),
  );
  return {
    strength: { light: light!.strength, dark: dark!.strength },
    colours: Object.fromEntries(
      Object.entries(light!.colours).map(([name, value]) => [
        name,
        { light: value, dark: dark!.colours[name as keyof Colours] },
      ]),
    ) as Colours,
  };
}
