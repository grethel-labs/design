// What lists, tables and groups have in common: a list knows its rows from its data, so the index can name
// them all, also those that are not drawn.
import { useMemo } from "react";
import type { ElementSpec, ElementState, ListSpec, Rows } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";

export interface Listed<T> {
  id: string;
  name: string;
  items: readonly T[];
  /** The short name of an item inside the list ("101"): from the data, never its place. */
  idOf: (item: T) => string;
  nameOf: (item: T) => string;
  stateOf?: (item: T) => ElementState | undefined;
}

type Way<T> = Omit<Listed<T>, "name" | "items">;

/** What a list says about one of its rows, whether that is drawn or not. */
export const rowSpec = <T>({ id, idOf, nameOf, stateOf }: Way<T>, item: T): ElementSpec => ({
  id: `${id}/${idOf(item)}`,
  kind: "row",
  name: nameOf(item),
  state: stateOf?.(item),
});

export function useList<T>({ id, name, items, idOf, nameOf, stateOf }: Listed<T>) {
  const rows = useMemo<Rows>(
    () => ({
      count: items.length,
      at: (place) => rowSpec({ id, idOf, nameOf, stateOf }, items[place]!),
    }),
    // The three functions are written in place, so they are new each time; their answers follow the data.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [id, items],
  );
  const state = items.length ? undefined : "empty";
  return useElement({ id, kind: "list", name, state, rows } satisfies ListSpec);
}
