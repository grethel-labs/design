// What the forms for data make of odd data, without a browser.
import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Change, Effects, Excerpt, Measure, Trend } from "@grethel-labs/design/data";
import { axis, course, usual } from "../../src/data/course.ts";
import { judge } from "../../src/data/judge.ts";
import { clean } from "../../src/data/pieces.tsx";
import { split } from "../../src/data/split.ts";

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(element).replace(/<!-- -->/g, "");

test("only the app says which way is bad", () => {
  const high = (value: number | null | undefined) => judge({ value, max: 100, bad: "high" });
  const low = (value: number) => judge({ value, max: 100, bad: "low" });
  expect([0, 74, 75, 100, 101].map(high)).toEqual(["ok", "ok", "warn", "warn", "bad"]);
  expect([100, 26, 25, 1, 0].map(low)).toEqual(["ok", "ok", "warn", "warn", "bad"]);
  expect([null, undefined, Number.NaN].map(high)).toEqual(["idle", "idle", "idle"]);
  expect(judge({ value: 1, max: 0, bad: "high" })).toBe("idle");
  expect(judge({ value: 90, max: 100, bad: "high", warnAt: 50, badAt: 90 })).toBe("bad");
  expect(judge({ value: 10, max: 100, bad: "low", warnAt: 30, badAt: 10 })).toBe("bad");
});

test("the word is true of the value, whatever the app calls bad", () => {
  const told = (
    bad: "high" | "low",
    value: number,
    at: { warnAt?: number; badAt?: number } = {},
  ) => {
    const max = bad === "high" ? 500 : 100;
    const text = html(createElement(Measure, { name: "It", value, max, bad, ...at, lang: "en" }));
    return /class="gl-state[^>]*>([^<]*)</.exec(text)![1];
  };
  expect(told("high", 460, { badAt: 450 })).toBe("very high");
  expect(told("high", 500, { badAt: 450 })).toBe("at the limit");
  expect(told("high", 500)).toBe("at the limit");
  expect(told("high", 501)).toBe("over the limit");
  expect(told("high", 550, { warnAt: 580, badAt: 600 })).toBe("over the limit");
  expect(told("high", 400)).toBe("nearly at the limit");
  expect(told("high", 200, { warnAt: 150 })).toBe("high");
  expect(told("high", 200)).toBe("fine");
  expect(told("low", 8, { badAt: 10 })).toBe("very low");
  expect(told("low", 20)).toBe("low");
  expect(told("low", 0)).toBe("used up");
  expect(told("low", 90)).toBe("fine");
});

test("a value that is not there is a gap and never a nought", () => {
  const values = [null, 1, 2, null, Number.NaN, 3, null];
  const { gaps, runs, known } = course(values.map((value, i) => ({ at: String(i), value })));
  expect(gaps).toEqual([
    [0, 0],
    [3, 4],
    [6, 6],
  ]);
  expect(runs.map((run) => run.map(({ value }) => value))).toEqual([[1, 2], [3]]);
  expect(known).toHaveLength(3);
});

test("an axis has round steps and nought on it, also below nought", () => {
  expect(axis([92])).toEqual([0, 25, 50, 75, 100]);
  expect(axis([0.3])).toEqual([0, 0.1, 0.2, 0.3]);
  expect(axis([-4, 7])).toEqual([-5, 0, 5, 10]);
  expect(axis([-12, -3])).toEqual([-15, -10, -5, 0]);
  expect(axis([0, 0])).toEqual([0, 1]);
  for (const top of [1, 7, 480, 4180, 1e9, 1e-4]) {
    const marks = axis([top]);
    expect(marks.at(-1)).toBeGreaterThanOrEqual(top);
    expect(marks.length).toBeLessThanOrEqual(6);
  }
});

test("one value far above the others: a sentence says what is usual", () => {
  const known = (values: number[]) => values.map((value, i) => ({ i, value }));
  const flat = Array.from({ length: 40 }, (_, i) => 8 + (i % 13));
  expect(usual(known([...flat, 4180]))).toEqual([8, 20]);
  expect(usual(known(flat))).toBeNull();
  expect(usual(known([1, 2, 4180]))).toBeNull();
  const points = [...flat, 4180].map((value, i) => ({ at: `${i}:00`, value }));
  const told = html(createElement(Trend, { name: "Answer", unit: "ms", points, lang: "en" }));
  expect(told).toContain("mostly 8 ms to 20 ms");
  expect(told).toContain("highest 4,180 ms (40:00)");
});

test("many gaps are counted, and a long course is no problem", () => {
  const points = (count: number, every: number) =>
    Array.from({ length: count }, (_, i) => ({ at: `${i}`, value: i % every ? i : null }));
  const told = (count: number, every: number) =>
    html(createElement(Trend, { name: "Load", points: points(count, every), lang: "en" }));
  expect(told(40, 20).match(/No data: /g)).toHaveLength(2);
  expect(told(40, 2)).toContain("No data in 20 places");
  expect(axis(Array.from({ length: 300_000 }, (_, i) => i)).at(-1)).toBe(300_000);
});

test("what two values share is cut in whole words, and only where it helps", () => {
  const cut = (a: string, b: string) => {
    const at = split(a, b);
    return at && [a.slice(at[0], a.length - at[1]), b.slice(at[0], b.length - at[1])];
  };
  expect(cut("registry/wiki:2.4.1-alpine", "registry/wiki:2.5.0-alpine")).toEqual(["4.1", "5.0"]);
  expect(cut("4 GB", "8 GB")).toBeNull();
  expect(cut("one two three four", "one two three four")).toBeNull();
  expect(cut("the garden in the winter", "the garden in the summer")).toEqual(["winter", "summer"]);
  // Nothing that belongs together is torn: a sign of two halves, a letter with its accent.
  expect(cut("the flag of today is \u{1f1e9}", "the flag of today is \u{1f1eb}")).toEqual([
    "\u{1f1e9}",
    "\u{1f1eb}",
  ]);
  expect(cut("the word of today is ré", "the word of today is rè")).toEqual(["ré", "rè"]);
  // The same letters again and again must not be counted from both sides.
  expect(cut("aa aa aa aa aa aa aa", "aa aa aa aa aa aa aa aa")).toEqual(["aa", "aa aa"]);
});

test("a log cannot colour, hide or turn around what it says", () => {
  expect(clean("\u001b[31mERROR\u001b[0m done")).toBe("ERROR done");
  expect(clean("a‮b⁦c\u0007d\te\nf")).toBe("a�b�c�d\te\nf");
});

test("words from elsewhere stay words", () => {
  const evil = '<img src=x onerror="alert(1)">';
  const shown = [
    html(createElement(Excerpt, { name: "Log", lines: [{ text: evil, note: evil }] })),
    html(createElement(Change, { name: "Change", rows: [{ name: evil, from: evil, to: "" }] })),
    html(createElement(Effects, { name: "Effects", items: [{ kind: "gone", name: evil }] })),
  ];
  for (const one of shown) {
    expect(one).not.toContain("<img");
    expect(one).toContain("&lt;img");
  }
});

test("a way back is always told", () => {
  const items = [{ kind: "gone", name: "Drafts" }] as const;
  const told = (back?: string | false) => html(createElement(Effects, { name: "E", items, back }));
  expect(told("With the backup.")).toContain("With the backup.");
  expect(told(false)).toContain("It cannot be undone.");
  for (const nothing of [undefined, ""])
    expect(told(nothing)).toContain("Nobody knows whether it can be undone.");
});

test("the worst comes first, and a kind nobody knows is not left out", () => {
  const items = [
    { kind: "stays", name: "Photos" },
    { kind: "burns", name: "Shed" },
    { kind: "constructor", name: "Barn" },
    { kind: "gone", name: "Drafts" },
  ] as never;
  const told = html(createElement(Effects, { name: "E", items }));
  const places = ["Drafts", "Shed", "Barn", "Photos"].map((name) => told.indexOf(name));
  expect(places).toEqual(places.toSorted((a, b) => a - b));
  expect(places[0]).toBeGreaterThan(0);
  expect(told).toContain("1 gets lost, 2 with unknown effect, 1 stays as it is.");
});

test("from a server they come without a style, and say all that matters", () => {
  const points = [
    { at: "Monday", value: 1 },
    { at: "Tuesday", value: 3 },
  ];
  const measure = {
    name: "Disk",
    value: 61,
    max: 50,
    unit: "GB",
    bad: "high",
    lang: "en",
  } as const;
  const shown =
    html(createElement(Measure, measure)) +
    html(createElement(Trend, { name: "Load", points, lang: "en" }));
  expect(shown).not.toContain(" style=");
  for (const words of ["61 GB", "Limit 50 GB", "over the limit", "lowest 1 (Monday), highest 3"])
    expect(shown).toContain(words);
});

test("an unknown language or a broken number does not stop the page", () => {
  const measure = {
    name: "Disk",
    value: Number.NaN,
    max: 50,
    bad: "high",
    lang: "no such",
  } as const;
  expect(html(createElement(Measure, measure))).toContain("unknown");
});
