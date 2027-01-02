"use client";
import type { Theme } from "../../contract/theme.ts";
import file from "./theme.json" with { type: "json" };
import { painters } from "./painters.ts";

/** Drawn by hand: every outline by rough.js, headings and buttons in Excalifont. */
export const sketch: Theme = { name: "sketch", contract: 1, colours: file.colours, painters };
