// What a course of values says before anything is drawn: its ends, its gaps, its axis.
import { isNumber } from "./words.ts";

export interface TrendPoint {
  /** When, as it is to be read: "today, 14:05". */
  at: string;
  /** The same for the axis, where there is little room: "14:05". */
  short?: string;
  /** Nothing where there is no value: that is a gap, never a zero. */
  value: number | null;
}

/** A value that is there, and its place in the course. */
export interface Known {
  i: number;
  value: number;
}

export interface Course {
  values: readonly (number | null)[];
  known: readonly Known[];
  /** From and to, the places without a value. */
  gaps: readonly [number, number][];
  /** Stretches with values, each to be drawn as one line. */
  runs: readonly (readonly Known[])[];
}

export function course(points: readonly TrendPoint[]): Course {
  const values = points.map(({ value }) => (isNumber(value) ? value : null));
  const known: Known[] = [];
  const gaps: [number, number][] = [];
  const runs: Known[][] = [];
  values.forEach((value, i) => {
    const before = i > 0 ? values[i - 1] : undefined;
    if (value === null) {
      if (before === null) gaps.at(-1)![1] = i;
      else gaps.push([i, i]);
      return;
    }
    const one = { i, value };
    known.push(one);
    if (isNumber(before)) runs.at(-1)!.push(one);
    else runs.push([one]);
  });
  return { values, known, gaps, runs };
}

/** From here on there are enough values to say what is usual. */
const ENOUGH = 20;
/** So many times above the usual, and the rest of the line is flat. */
const FAR = 4;

/** Where 90 of 100 values lie, when one far above them makes the line say nothing about them. */
export function usual(known: readonly Known[]): [number, number] | null {
  if (known.length < ENOUGH) return null;
  const sorted = known.map(({ value }) => value).sort((a, b) => a - b);
  const at = (share: number) => sorted[Math.round(share * (sorted.length - 1))]!;
  const [from, to] = [at(0.05), at(0.95)];
  return to > 0 && sorted.at(-1)! > to * FAR ? [from, to] : null;
}

/** The marks of an axis in round steps. Nought is always on it, or a small change looks like a large one. */
export function axis(values: readonly number[]): number[] {
  // Not `Math.max(...values)`: a browser takes only so many at once.
  const low = values.reduce((a, b) => Math.min(a, b), 0);
  const high = values.reduce((a, b) => Math.max(a, b), 0);
  const raw = (high - low) / 4 || 1;
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((by) => by * size >= raw * 0.999)! * size;
  const [from, to] = [Math.floor(low / step + 1e-9), Math.ceil(high / step - 1e-9) || 0];
  // Only noughts still need an axis to lie on.
  const marks = Math.max(1, to - from);
  return Array.from({ length: marks + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
}
