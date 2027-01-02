"use client";
import type { Theme } from "../../contract/theme.ts";
import file from "./theme.json" with { type: "json" };

/** Knotwork and labyrinths. A preview: its look may still change. */
export const knot: Theme = { name: "knot", contract: 1, colours: file.colours };
