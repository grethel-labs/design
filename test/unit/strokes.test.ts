import { expect, test } from "@playwright/test";
import { checked } from "../../dist/paint/strokes.js";

test("path data passes", () => {
  const strokes = [
    { part: "line", d: "M1.5 2 C3,4 5e-1,6 -7 8Z" },
    { part: "fill", d: " m0 0a4 4 0 0 1 4 4" },
  ];
  expect(checked(strokes)).toEqual(strokes);
  expect(checked([])).toEqual([]);
});

test("anything else is refused", () => {
  for (const wrong of [
    undefined,
    null,
    "M0 0",
    [null],
    ["M0 0"],
    [{ part: "line" }],
    [{ part: "line", d: 5 }],
    [{ part: "line", d: "" }],
    [{ part: "line", d: "0 0" }],
    [{ part: "text", d: "M0 0" }],
    [{ part: "line", d: 'M0 0"/><script>' }],
    [{ part: "line", d: "M0 0 url(#x)" }],
    [{ part: "line", d: "M0 0\u0000" }],
    [{ part: "line", d: `M0 0${"h1".repeat(100_000)}` }],
    Array(3).fill({ part: "line", d: `M0 0${"h1".repeat(40_000)}` }),
  ])
    expect(() => checked(wrong), JSON.stringify(wrong)?.slice(0, 60)).toThrow();
});
