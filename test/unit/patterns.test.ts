// Patterns: the same everywhere, never too much, and text on them can be read.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  checkPattern,
  checkTheme,
  contrast,
  PAIRS,
  palette,
  patterned,
  type Pattern,
  type ThemeFile,
} from "@grethel-labs/design/contract";
import { labyrinth, mandala, plait } from "@grethel-labs/design/patterns";

const PATTERNS = [mandala, labyrinth, plait];
const SQUARE = { width: 1000, height: 1000 };
const load = (name: string): ThemeFile =>
  JSON.parse(readFileSync(new URL(`../../src/themes/${name}/theme.json`, import.meta.url), "utf8"));

test("our patterns hold what they promise", () => {
  for (const pattern of PATTERNS) expect(checkPattern(pattern), pattern.name).toEqual([]);
});

test("a seed gives the picture it always gave", () => {
  const print = ({ draw }: Pattern) =>
    createHash("sha256")
      .update(JSON.stringify(draw({ seed: 29920, density: 3, ...SQUARE })))
      .digest("hex")
      .slice(0, 16);
  // Another value here changes the ground of everybody who has stored a seed.
  expect(PATTERNS.map(print)).toEqual(["d6c522a40682d091", "68b283f9cdc988c5", "630919eb493ff162"]);
});

test("a browser that is off in the last digit of a cosine gives the same picture", () => {
  const all = () =>
    PATTERNS.map(({ draw }) =>
      Array.from({ length: 200 }, (_, i) =>
        JSON.stringify(draw({ seed: i * 7919, density: (i % 5) + 1, ...SQUARE })),
      ),
    );
  const right = all();
  const { cos, sin } = Math;
  try {
    for (const off of [1 - 4e-16, 1 + 4e-16]) {
      Math.cos = (x) => cos(x) * off;
      Math.sin = (x) => sin(x) * off;
      // Not `toEqual`: the difference would be megabytes long.
      expect(
        all().map((list, i) => list.filter((text, j) => text !== right[i]![j]).length),
      ).toEqual([0, 0, 0]);
    }
  } finally {
    Object.assign(Math, { cos, sin });
  }
});

test("they stay short for every seed", () => {
  for (const { name, draw } of PATTERNS)
    for (let seed = 0; seed < 200; seed++) {
      const strokes = draw({ seed: seed * 7919, density: 5, ...SQUARE });
      const length = strokes.reduce((all, { d }) => all + d.length, 0);
      expect(length, `${name} ${seed}`).toBeLessThan(80_000);
    }
});

test("what is wrong with a pattern is told", () => {
  const draw =
    (d: string, width = 2) =>
    () => [{ part: "line" as const, d, width }];
  const wrong = (one: Pattern["draw"]) => checkPattern({ name: "x", title: "X", draw: one })[0];
  expect(wrong(draw("M0 0L9 9"))).toBeUndefined();
  expect(wrong(draw('M0 0"/><script>'))).toContain("no path data");
  expect(wrong(draw("M0 0 url(#x)"))).toContain("no path data");
  expect(wrong(draw("M0 0", 0))).toContain("wide");
  expect(wrong(draw("M0 0", Number.NaN))).toContain("wide");
  expect(wrong(draw(`M0 0${"h1".repeat(70_000)}`))).toContain("more than");
  expect(wrong(() => null as never)).toContain("list of strokes");
  let count = 0;
  expect(wrong(() => draw(`M0 ${count++}`)())).toContain("not the same twice");
});

test("text on a pattern can be read, on the strokes and between them", () => {
  const accents = ["#0b7168", "#c62828", "#ffe08a", "#000000", "#ffffff", "#6a3fc4", "#00ff00"];
  for (const name of ["plain", "sketch", "knot"])
    for (const accent of accents)
      for (const strength of [0, 60, 100, 900, Number.NaN]) {
        const file = load(name);
        const area = palette(file.colours, accent).colours;
        const ground = patterned(area, strength);
        expect(checkTheme({ ...file, colours: ground.colours })).toEqual([]);
        for (const scheme of ["light", "dark"] as const) {
          // What the browser shows: the accent of the area, see-through, on the ground.
          const seen = blend(area.bg[scheme], area.accent[scheme], ground.strength[scheme]);
          for (const { front, back, least } of PAIRS)
            if (back === "bg")
              expect(
                contrast(ground.colours[front][scheme], seen),
                `${name} ${accent} ${strength} ${front} ${scheme}`,
              ).toBeGreaterThanOrEqual(least);
        }
      }
});

function blend(ground: string, ink: string, part: number): string {
  const at = (hex: string, i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  const mixed = [1, 3, 5].map((i) => Math.round(at(ground, i) * (1 - part) + at(ink, i) * part));
  return `#${mixed.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}
