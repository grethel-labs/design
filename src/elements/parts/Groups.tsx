// A list in groups that open and close. It is one list: its rows keep the ids they would have without
// groups, and the index names them all, also in a closed group.
import { useState, type ReactNode } from "react";
import { Inside } from "../contract/Page.tsx";
import { rowSpec, useList, type Listed } from "./listed.ts";
import { Empty } from "./Loading.tsx";
import { classes, type Data } from "./named.tsx";
import { Row } from "./Row.tsx";

export type GroupsProps<T> = Listed<T> &
  Data & {
    /** Which group an item is in. Groups stand in the order of their first item. */
    groupOf: (item: T) => string;
    /** What a screen reader calls the rows of a group. */
    groupName: (group: string) => string;
    /** What stands in the heading of a group, open or closed. */
    heading: (group: string, items: T[]) => ReactNode;
    /** Whether a group is open until a person opens or closes it. */
    openAtFirst: (items: T[]) => boolean;
    /** An open group scrolls inside itself instead of making the page longer. */
    bounded?: boolean;
    empty?: ReactNode;
    children: (item: T) => ReactNode;
  };

export function Groups<T>(props: GroupsProps<T>) {
  const { id, name, items, idOf, nameOf, stateOf, ...rest } = props;
  const { groupOf, groupName, heading, openAtFirst, bounded, empty, children, ...data } = rest;
  const el = useList({ id, name, items, idOf, nameOf, stateOf });
  const [chosen, setChosen] = useState<ReadonlyMap<string, boolean>>(new Map());
  const by = new Map<string, T[]>();
  for (const item of items) {
    const group = by.get(groupOf(item));
    if (group) group.push(item);
    else by.set(groupOf(item), [item]);
  }
  const row = (item: T) => {
    const { id: key, name: called, state } = rowSpec({ id, idOf, nameOf, stateOf }, item);
    return (
      <Row key={key} id={key} name={called} state={state}>
        {children(item)}
      </Row>
    );
  };
  const one = ([group, within]: [string, T[]]) => {
    const open = chosen.get(group) ?? openAtFirst(within);
    return (
      <details
        key={group}
        className="gl-group"
        data-group={group}
        open={open}
        onToggle={({ currentTarget: { open: now } }) => {
          if (now !== open) setChosen((old) => new Map(old).set(group, now));
        }}
      >
        <summary>{heading(group, within)}</summary>
        <ul
          className={classes("gl-list", bounded && "gl-list-bounded")}
          role="list"
          aria-label={groupName(group)}
          // What scrolls has to be reached with the keyboard.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={bounded ? 0 : undefined}
        >
          {within.map(row)}
        </ul>
      </details>
    );
  };
  return (
    <div {...data} {...el}>
      {items.length === 0 ? (
        empty && <Empty>{empty}</Empty>
      ) : (
        <Inside of={id}>{[...by].map(one)}</Inside>
      )}
    </div>
  );
}
