// The planning of the Knotenstrang: what it may never do, whatever it is set to.
import { expect, test } from "@playwright/test";
import {
  column,
  crosses,
  NARROW,
  plan,
  WIDE,
  type Box,
  type Input,
  type Point,
  type Tap,
} from "../../src/paint/strand/plan.ts";

const KINDS = ["heading", "row", "frame", "divider"] as const;

/** A long page with one thing every 180 pixels. */
function page(seed: number, strands = 5, narrow = false): Input {
  const measures = narrow ? NARROW : WIDE;
  const left = column(measures, strands).room + 30;
  const taps: Tap[] = Array.from({ length: 24 }, (_, i) => {
    const kind = KINDS[i % 4]!;
    const height = { heading: 60, row: 44, frame: 100, divider: 30 }[kind];
    return {
      kind,
      box: { x: left, y: 100 + i * 180, width: kind === "frame" ? 160 : 500, height },
    };
  });
  const settings = { strands, seed, loops: 0.5, crossings: 0.6 };
  return { height: 4600, measures, settings, taps };
}

const touches = (points: readonly (readonly number[])[], box: Box, margin: number) =>
  points.some(
    (point, i) =>
      i > 0 && crosses(points[i - 1] as unknown as Point, point as unknown as Point, box, margin),
  );

test("the same input gives the same braid, another seed another one", () => {
  expect(plan(page(7))).toEqual(plan(page(7)));
  expect(plan(page(8))).not.toEqual(plan(page(7)));
});

test("every number is a number, for many seeds and widths", () => {
  for (let seed = 0; seed < 60; seed++)
    for (const strands of [3, 4, 5, 6]) {
      const made = plan(page(seed, strands, seed % 2 === 0));
      const numbers = [...made.pieces, ...made.threads].flatMap(({ points }) => points.flat());
      expect(numbers.every(Number.isFinite), `seed ${seed}, ${strands} strands`).toBe(true);
      expect(made.strands.every(({ from, to }) => from < to)).toBe(true);
    }
});

test("each tap has a thread or a reason why not", () => {
  for (let seed = 0; seed < 40; seed++) {
    const made = plan(page(seed));
    const served = made.threads.flatMap(({ tap, also }) => [tap, ...also]);
    const told = [...served, ...made.dropped.map(({ tap }) => tap)].sort((a, b) => a - b);
    expect(told).toEqual(Array.from({ length: 24 }, (_, i) => i));
    expect(made.threads.length).toBeGreaterThan(18);
  }
});

test("no thread touches text", () => {
  // A column of text between the strand and pictures at the right.
  const text: Box = { x: 200, y: 0, width: 300, height: 4600 };
  for (let seed = 0; seed < 30; seed++) {
    const input = page(seed);
    const right: Tap = { kind: "frame", box: { x: 600, y: 400, width: 200, height: 120 } };
    const made = plan({ ...input, taps: [right, ...input.taps], obstacles: [text] });
    expect(made.dropped).toContainEqual({ tap: 0, reason: "text" });
    for (const { points } of made.threads) expect(touches(points, text, 0)).toBe(false);
  }
});

test("a thread of your own is held to the same rule", () => {
  const text: Box = { x: 300, y: 300, width: 100, height: 100 };
  const own: Tap = {
    kind: "row",
    box: { x: 120, y: 340, width: 500, height: 40 },
    path: ([x, y]) => [
      [x, y],
      [450, y],
    ],
  };
  const made = plan({ ...page(1), taps: [own], obstacles: [text] });
  expect(made.dropped).toEqual([{ tap: 0, reason: "text" }]);
});

test("the bundle stays in its column", () => {
  for (let seed = 0; seed < 40; seed++) {
    const input = page(seed, 6);
    const { room } = column(input.measures, 6);
    const widest = Math.max(...plan(input).pieces.flatMap(({ points }) => points.map(([x]) => x)));
    expect(widest).toBeLessThanOrEqual(room);
  }
});

test("without loops no strand goes around the bundle", () => {
  const input = page(3);
  const made = plan({ ...input, settings: { ...input.settings, loops: 0 } });
  expect(made.pieces.every(({ z }) => z > 0 && z < 4)).toBe(true);
});

test("settings out of range become the limit", () => {
  const input = page(3);
  const odd = { strands: 99, seed: -5, loops: Number.NaN, crossings: 7 };
  expect(() => plan({ ...input, settings: odd })).not.toThrow();
});

test("an empty and a tiny area are fine", () => {
  const input = page(3);
  expect(plan({ ...input, taps: [] }).threads).toEqual([]);
  expect(plan({ ...input, height: 10 }).threads).toEqual([]);
});

test("frames side by side share one thread", () => {
  const frame = (x: number): Tap => ({ kind: "frame", box: { x, y: 300, width: 100, height: 80 } });
  const made = plan({ ...page(1), taps: [frame(300), frame(150)] });
  expect(made.threads.map(({ tap, also }) => [tap, also])).toEqual([[1, [0]]]);
});

test("between end pieces the strands run into their middles", () => {
  const made = plan({ ...page(2), head: 40, foot: 40 });
  const ys = made.pieces.flatMap(({ points }) => points.map(([, y]) => y));
  expect(Math.min(...ys)).toBe(20);
  expect(Math.max(...ys)).toBe(4600 - 20);
});
