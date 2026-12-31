import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import type { FrameShape, MarkKind, MarkShape } from "@grethel-labs/design/contract";
import { sketch } from "@grethel-labs/design/themes/sketch";
import {
  draw,
  markup,
  seedOf,
  type Fill,
  type ShapeName,
} from "@grethel-labs/design/themes/sketch/pen";
import { checked } from "../../dist/paint/strokes.js";

const FRAMES: FrameShape[] = [
  "box",
  "pill",
  "circle",
  "row",
  "underline",
  "marker",
  "top",
  "side",
  "right",
  "down",
  "bubble",
  "chosen",
];
const KINDS: MarkKind[] = ["important", "edited", "missing", "problem", "new", "done"];
const MARKS: MarkShape[] = ["box", "pill", "circle", "row"];
const SIZES = [
  [44, 44],
  [180, 44],
  [900, 420],
] as const;

test("the pen draws exactly what it drew in OpsTend", () => {
  // Made with web/src/look/pen.ts of OpsTend at 47facd7d. A change here is a change of the look.
  const shapes: ShapeName[] = [
    "box",
    "pill",
    "circle",
    "inner-circle",
    "row",
    "top",
    "side",
    "underline",
    "marker",
    "right",
    "down",
    "bubble",
  ];
  const hash = createHash("sha256");
  for (const shape of shapes)
    for (const [width, height] of SIZES)
      for (const seed of [1, 7]) {
        const fills: (Fill | undefined)[] =
          shape === "marker" ? ["hachure"] : [undefined, "solid", "zigzag"];
        for (const fill of fills)
          hash.update(
            draw(shape, width, height, { seed, fill })
              .map(({ part, d }) => part + d)
              .join("\n"),
          );
      }
  expect(hash.digest("hex")).toBe(
    "9145da73fcf96e687333be2a62c81b319b61de2dd721e8993d014d3e8ab1267f",
  );
});

test("every place and every mark is path data, and the same every time", () => {
  const { frame, mark, line } = sketch.painters!;
  for (const [width, height] of [...SIZES, [20, 8], [1400, 3000]] as const) {
    const size = { width, height };
    for (const shape of FRAMES) {
      const strokes = frame!(shape, size, 4_000_000_000);
      expect(checked(strokes).length, shape).toBeGreaterThan(0);
      expect(frame!(shape, size, 4_000_000_000)).toEqual(strokes);
    }
    for (const kind of KINDS)
      for (const shape of MARKS)
        expect(checked(mark!(kind, shape, size, 3)).length, kind).toBeGreaterThan(0);
  }
  expect(checked(line!("M0 0h100v40", 5))).toHaveLength(1);
});

test("drawing leaves Math.random alone, and SVG text has no inline style", () => {
  const random = Math.random;
  const text = markup(draw("box", 300, 80, { fill: "dots", seed: seedOf("save") }));
  expect(Math.random).toBe(random);
  expect(text).toMatch(/^(<path class="gl-ink-(line|hatch|fill)" d="[^"<>]+"\/>)+$/);
});
