// How the parts and the rows of a panel are told apart.
import type { PanelPart } from "./types.ts";

/** The short name of each thing from the data; a second one of the same name gets a number, so that no
 * two elements have one id. A "/" in it would read as the next step of the id. */
export function distinct<T>(items: readonly T[], nameOf: (item: T, place: number) => string) {
  const seen = new Map<string, number>();
  return new Map(
    items.map((item, place) => {
      const name = nameOf(item, place).replaceAll("/", "%2F");
      const times = (seen.get(name) ?? 0) + 1;
      seen.set(name, times);
      return [item, times === 1 ? name : `${name}#${times}`] as const;
    }),
  );
}

/** What tells a part apart whatever stands before it: its own id, else what it shows. */
export function marksOf(parts: readonly PanelPart[]): string[] {
  const named = distinct(
    parts,
    (part) =>
      part.id ??
      JSON.stringify([
        part.type,
        "source" in part ? part.source : null,
        "submit" in part ? part.submit : null,
        "actions" in part ? part.actions.map(({ action }) => action) : null,
        part.type === "link" ? [part.service, part.port, part.label] : null,
      ]),
  );
  return parts.map((part) => named.get(part)!);
}

/** What the service gave under this name. Every object has a "constructor", and nobody sent that. */
export const own = <T>(of: Record<string, T> | null | undefined, name: string): T | undefined =>
  of && Object.hasOwn(of, name) ? of[name] : undefined;

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
