"use client";
import type { Theme } from "../../contract/theme.ts";
import file from "./theme.json" with { type: "json" };

/** Simple and quiet. It is part of `elements.css`: what another theme leaves out looks like this. */
export const plain: Theme = { name: "plain", contract: 1, colours: file.colours };
