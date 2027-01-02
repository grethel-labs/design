// How a value of a service reads, in the language of the reader. What is not as agreed is shown as it is.
import { useContext } from "react";
import { useSay } from "../elements/parts/named.tsx";
import { Desk } from "./desk.ts";
import type { Format } from "./types.ts";

const UNITS = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"];

function bytes(value: number, lang: string | undefined) {
  let [n, unit] = [value, 0];
  while (Math.abs(n) >= 1024 && unit < UNITS.length - 1) {
    n /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || n >= 100 ? 0 : 1;
  const text = n.toLocaleString(lang, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  });
  return `${text} ${UNITS[unit]}`;
}

export const NOTHING = "–";

/** Characters of one value at first. In a cell, 200 long ones would be higher than Firefox can draw. */
export const LONGEST = 5000;
export const IN_CELL = 1000;
/** For the index and for drawings. */
export const short = (text: string) =>
  text.length > LONGEST ? `${text.slice(0, LONGEST)}… (${text.length})` : text;

export function useShow() {
  const say = useSay();
  const { lang } = useContext(Desk)!;
  return (value: unknown, format: Format = "text"): string => {
    if (value === null || value === undefined || value === "") return NOTHING;
    if (format === "bool" && typeof value === "boolean") return say(value ? "Yes" : "No");
    if (format === "number" && typeof value === "number") return value.toLocaleString(lang);
    if (format === "bytes" && typeof value === "number") return bytes(value, lang);
    if (format === "datetime" && typeof value === "string") {
      const at = new Date(value);
      if (!Number.isNaN(at.getTime()))
        return at.toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" });
    }
    if (format === "list" && Array.isArray(value))
      return value.map((one) => asText(one)).join(", ") || NOTHING;
    return asText(value);
  };
}

/** What is nested without end cannot be written down. */
export function asText(value: unknown, space?: number): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, space) ?? NOTHING;
  } catch {
    return "…";
  }
}
