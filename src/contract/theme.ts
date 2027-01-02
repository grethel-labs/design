// What a theme is. Elements know these names and nothing about any single theme.
import type { Colour, Value } from "./tokens.ts";

/** The version of this contract. It rises when a new token becomes mandatory. */
export const CONTRACT = 1;

/** The content of a `theme.json`. */
export interface ThemeFile {
  name: string;
  contract: typeof CONTRACT;
  /** Where the look comes from, in a sentence. */
  origin: string;
  /** SPDX identifier of the theme, its fonts and its ornament. */
  license: string;
  /** Still being decided: it may change in a minor version. */
  preview?: boolean;
  colours: Record<Colour, { light: string; dark: string }>;
  values: Record<Value, string>;
}

export interface Size {
  width: number;
  height: number;
}

export type FrameShape =
  | "box"
  | "pill"
  /** A pill that is the chosen one of several. */
  | "chosen"
  | "circle"
  | "row"
  | "underline"
  | "marker"
  | "top"
  | "side"
  | "right"
  | "down"
  | "bubble";
export type MarkKind = "important" | "edited" | "missing" | "problem" | "new" | "done";
export type MarkShape = "box" | "pill" | "circle" | "row";

/**
 * One path. A theme returns path data only, never markup. `line` is the outline, `hatch` the strokes
 * of a filling, `fill` a filled area.
 */
export interface Stroke {
  part: "line" | "hatch" | "fill";
  d: string;
}

/**
 * The places a theme may draw. All are optional; without one, and for an empty list, the plain CSS
 * look stays. The same `seed` has to give the same strokes; it is a whole number from 0 on.
 */
export interface Painters {
  frame?(shape: FrameShape, size: Size, seed: number): readonly Stroke[];
  mark?(kind: MarkKind, shape: MarkShape, size: Size, seed: number): readonly Stroke[];
  line?(path: string, seed: number): readonly Stroke[];
}

/** What a theme's entry exports. Its shapes are in its CSS file. */
export interface Theme {
  name: string;
  contract: typeof CONTRACT;
  painters?: Painters;
  /** The colours of its `theme.json`, for an app that lets somebody choose others. */
  colours?: ThemeFile["colours"];
}

export type Scheme = "auto" | "light" | "dark";
