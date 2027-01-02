// How the parts and the rows of a panel are told apart.
import type { Checked } from "./check.ts";
import type { PanelPart } from "./types.ts";

/** Characters of a name in an id. Two that begin the same get a number. */
const LONGEST = 1000;

/** The short name of each thing from the data, so that no two elements have one id. The first one of a name
 * keeps it, wherever it stands; the others get a number that nobody has. What has no name is called by its
 * place. A "/" would read as the next step of the id. */
export function distinct<T>(
  items: readonly T[],
  nameOf: (item: T) => string | null | undefined,
  placed = (place: number) => String(place),
) {
  const named = items.map((item) => nameOf(item)?.slice(0, LONGEST).replaceAll("/", "%2F") || null);
  const real = new Set(named);
  const used = new Set<string>();
  const times = new Map<string, number>();
  const free = (name: string) => {
    let now = name;
    for (let n = times.get(name) ?? 2; real.has(now) || used.has(now); n += 1) {
      now = `${name}#${n}`;
      times.set(name, n + 1);
    }
    return now;
  };
  return new Map(
    items.map((item, place) => {
      const name = named[place];
      const now = name && !used.has(name) ? name : free(name ?? placed(place));
      used.add(now);
      return [item, now] as const;
    }),
  );
}

/** What tells a part apart whatever stands before it: its own id, else what it shows. */
export function marksOf(parts: readonly Checked[]): string[] {
  const named = distinct(parts, ({ id, part }) => id ?? (part && shownBy(part)));
  return parts.map((part) => named.get(part)!);
}
const shownBy = (part: PanelPart) =>
  JSON.stringify([
    part.type,
    "source" in part ? part.source : null,
    "submit" in part ? part.submit : null,
    "actions" in part ? part.actions.map(({ action }) => action) : null,
    part.type === "link" ? [part.service, part.port, part.label] : null,
  ]);

/** What the service gave under this name. Every object has a "constructor", and nobody sent that. */
export const own = <T>(of: Record<string, T> | null | undefined, name: string): T | undefined =>
  of && Object.hasOwn(of, name) ? of[name] : undefined;

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
