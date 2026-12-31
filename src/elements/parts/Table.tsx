// A list whose rows have columns. Where it has little room each row becomes a card, so nothing has to be
// scrolled sideways to be read.
import type { ReactNode } from "react";
import { Inside } from "../contract/Page.tsx";
import type { ElementSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { rowSpec, useList, type Listed } from "./listed.ts";
import { Empty } from "./Loading.tsx";
import type { Data } from "./named.tsx";

export interface Column<T> {
  key: string;
  name: string;
  cell: (item: T) => ReactNode;
  /** It says which thing the row is about: the first one, usually. */
  head?: boolean;
  /** Numbers stand under each other digit by digit. */
  numbers?: boolean;
}

export type TableProps<T> = Listed<T> & Data & { columns: Column<T>[]; empty?: ReactNode };

export function Table<T>(props: TableProps<T>) {
  const { id, name, items, idOf, nameOf, stateOf, columns, empty, ...data } = props;
  const el = useList(props);
  const line = (item: T) => (
    <Line
      key={idOf(item)}
      spec={rowSpec({ id, idOf, nameOf, stateOf }, item)}
      item={item}
      columns={columns}
    />
  );
  return (
    <div {...data} {...el} className="gl-table-place">
      {items.length === 0 ? (
        empty && <Empty>{empty}</Empty>
      ) : (
        <table className="gl-table" role="table" aria-label={name}>
          <thead role="rowgroup">
            <tr role="row">
              {columns.map(({ key, name, numbers }) => (
                <th key={key} role="columnheader" scope="col" className={numberClass(numbers)}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            <Inside of={id}>{items.map(line)}</Inside>
          </tbody>
        </table>
      )}
    </div>
  );
}

const numberClass = (numbers?: boolean) => (numbers ? "gl-number" : undefined);

function Line<T>({ spec, item, columns }: { spec: ElementSpec; item: T; columns: Column<T>[] }) {
  return (
    <tr role="row" {...useElement(spec)}>
      <Inside of={spec.id}>
        {columns.map(({ key, name, cell, head, numbers }) =>
          head ? (
            <th key={key} role="rowheader" scope="row" className={numberClass(numbers)}>
              {cell(item)}
            </th>
          ) : (
            <td key={key} role="cell" data-label={name} className={numberClass(numbers)}>
              {cell(item)}
            </td>
          ),
        )}
      </Inside>
    </tr>
  );
}
