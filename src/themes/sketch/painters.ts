// What the pen draws in the places of the contract. Dashes, widths and colours are up to CSS.
import type { FrameShape, MarkKind, Painters, Stroke } from "../../contract/theme.ts";
import { draw, handOf, trace, type Fill } from "./pen.ts";

const FRAMES: Partial<Record<FrameShape, Fill>> = { marker: "hachure", chosen: "zigzag" };
const MARKS: Partial<Record<MarkKind, Fill>> = {
  important: "solid",
  problem: "hachure",
  done: "solid",
};

export const painters: Painters = {
  frame: (shape, { width, height }, seed) =>
    draw(shape === "chosen" ? "pill" : shape, width, height, {
      fill: FRAMES[shape],
      seed: handOf(seed),
    }),

  mark(kind, shape, { width, height }, seed) {
    const outline = shape === "row" ? "box" : shape;
    const hand = handOf(seed);
    // These two are dashed and dotted by CSS: a second stroke would fill their gaps.
    const single = kind === "missing" || kind === "new";
    const strokes = draw(outline, width, height, { fill: MARKS[kind], seed: hand, gap: 7, single });
    if (kind !== "problem") return strokes;
    // Double: the same shape once more, just inside.
    const inner = draw(outline, width - 7, height - 7, { seed: hand + 1 });
    return [...strokes, ...inner.map((stroke) => moved(stroke, 3.5))];
  },

  line: (path, seed) => trace(path, { seed: handOf(seed) }),
};

/** The pen only writes absolute points, so moving is adding to every number. */
const moved = ({ part, d }: Stroke, by: number): Stroke => ({
  part,
  d: d.replace(/-?[\d.]+(?:e-?\d+)?/g, (number) => (Number(number) + by).toFixed(1)),
});
