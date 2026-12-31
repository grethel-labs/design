// Things of one kind under each other.
import type { ReactNode } from "react";
import { Inside } from "../contract/Page.tsx";
import { rowSpec, useList, type Listed } from "./listed.ts";
import { Empty } from "./Loading.tsx";
import type { Data } from "./named.tsx";
import { Row } from "./Row.tsx";

export type ListProps<T> = Listed<T> &
  Data & {
    /** What stands here when there is nothing. */
    empty?: ReactNode;
    children: (item: T) => ReactNode;
  };

export function List<T>(props: ListProps<T>) {
  const { id, name, items, idOf, nameOf, stateOf, empty, children, ...data } = props;
  const el = useList(props);
  const row = (item: T) => {
    const { id: key, name: called, state } = rowSpec({ id, idOf, nameOf, stateOf }, item);
    return (
      <Row key={key} id={key} name={called} state={state}>
        {children(item)}
      </Row>
    );
  };
  return (
    <div {...data} {...el}>
      {items.length === 0 ? (
        empty && <Empty>{empty}</Empty>
      ) : (
        // Without its bullets Safari no longer tells that it is a list, so the role is said.
        <ul className="gl-list" role="list" aria-label={name}>
          <Inside of={id}>{items.map(row)}</Inside>
        </ul>
      )}
    </div>
  );
}
