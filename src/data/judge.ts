// Whether a value is good. Only the app knows which way is bad: a full disk and a full battery look alike.
import type { ElementState } from "../elements/contract/types.ts";
import type { Tone } from "../elements/parts/State.tsx";
import { isNumber } from "./words.ts";

export interface Judged {
  /** Nothing while nobody knows it. */
  value?: number | null;
  /** The whole of it: the size of a disk, a full battery, the most that is allowed. */
  max: number;
  /** Which way is bad: `high` for what fills up, `low` for what runs out. */
  bad: "high" | "low";
  /** From here on it is worth a look; three quarters of the way to the bad end unless given. */
  warnAt?: number;
  /** From here on it is bad: beyond `max`, or at nothing left, unless given. */
  badAt?: number;
}

/** How many quarters of the way are fine. */
const NEAR = 0.75;

export function judge({ value, max, bad, warnAt, badAt }: Judged): Tone {
  if (!isNumber(value) || !isNumber(max) || max <= 0) return "idle";
  if (bad === "high") {
    if (badAt === undefined ? value > max : value >= badAt) return "bad";
    return value >= (warnAt ?? max * NEAR) ? "warn" : "ok";
  }
  if (value <= (badAt ?? 0)) return "bad";
  return value <= (warnAt ?? max * (1 - NEAR)) ? "warn" : "ok";
}

/** A word for it. It tells what is true of the value: an app may call something bad long before the limit,
 * and then nothing is over it yet. */
export function wordFor({ value, max, bad }: Judged, tone: Tone): string {
  if (tone === "idle" || !isNumber(value)) return "unknown";
  if (bad === "high") {
    if (value > max) return "over the limit";
    if (tone === "ok") return "fine";
    if (value === max) return "at the limit";
    if (tone === "bad") return "very high";
    return value >= max * NEAR ? "nearly at the limit" : "high";
  }
  if (value <= 0) return "used up";
  if (tone === "ok") return "fine";
  return tone === "bad" ? "very low" : "low";
}

export const STATES: Record<Tone, ElementState | undefined> = {
  ok: "ok",
  warn: "warning",
  bad: "problem",
  idle: "empty",
  info: undefined,
  plain: undefined,
};
