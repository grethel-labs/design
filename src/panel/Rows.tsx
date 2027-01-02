// A table of a panel, and the same rows as a drawing above it.
import { useContext, useMemo, useState } from "react";
import { Flow } from "../drawings/Flow.tsx";
import { Timeline } from "../drawings/Timeline.tsx";
import { Button } from "../elements/controls/Button.tsx";
import { Loading } from "../elements/parts/Loading.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Table, type Column } from "../elements/parts/Table.tsx";
import { Desk, useBroken, useSource } from "./desk.ts";
import { Count } from "./Count.tsx";
import { Long } from "./Long.tsx";
import { distinct, isObject, own } from "./names.ts";
import { Problem } from "./Problem.tsx";
import { IN_CELL, short, useShow } from "./show.ts";
import type { TablePart } from "./types.ts";

type Row = Record<string, unknown>;

/** How many stations a drawing has; the table below it has all of them. */
const STATIONS = 30;
/** How many rows there are at first, and with every "Show more". */
const ROWS = 200;

/** Said only as far as the service says it. */
const whoOf = (by: unknown) => (by === "person" || by === "system" ? by : undefined);

const keyOf = (row: Row, key: string) => {
  const value = own(row, key) ?? null;
  return value === null ? null : String(value);
};

/** `id`: of the part, in which the table stands. */
export function Rows({ id, name, part }: { id: string; name: string; part: TablePart }) {
  const say = useSay();
  const show = useShow();
  const desk = useContext(Desk)!;
  const broken = useBroken();
  const { got, data, error } = useSource(part.source);
  const [most, setMost] = useState(ROWS);
  const rows = useMemo(() => (Array.isArray(data) ? data.filter(isObject) : null), [data]);
  const keys = useMemo(() => distinct(rows ?? [], (row) => keyOf(row, part.key)), [rows, part.key]);
  const problem = error ?? (got && !rows ? broken : null);
  if (problem) return <Problem id={id}>{problem}</Problem>;
  if (!rows) return <Loading />;

  const columns: Column<Row>[] = part.columns.map(({ key, label, format }) => ({
    key,
    name: label,
    head: key === part.key,
    numbers: format === "number" || format === "bytes",
    cell: (row) => <Long text={show(own(row, key), format)} most={IN_CELL} />,
  }));
  const buttons = (part.row_actions ?? []).filter(({ action }) => desk.may(action));
  const named = distinct(buttons, ({ action }) => action);
  if (buttons.length > 0)
    columns.push({
      // No column of the service can be called that.
      key: " actions",
      name: say("Actions"),
      cell: (row) => (
        <span className="gl-panel-row">
          {buttons.map((button) => {
            const by = `${id}/${keys.get(row)}/${named.get(button)}`;
            const given = Object.entries(button.args)
              .map(([field, column]) => [field, own(row, column)])
              .filter(([, value]) => value !== undefined);
            return (
              <Button
                key={by}
                id={by}
                name={button.label}
                small
                busy={desk.busy === by}
                {...desk.press(button.action, Object.fromEntries(given), { by, part: id })}
              />
            );
          })}
        </span>
      ),
    });
  return (
    <>
      {part.draw && <Drawn id={id} name={name} part={part} rows={rows} />}
      <Table
        id={id}
        name={name}
        items={rows.length > most ? rows.slice(0, most) : rows}
        idOf={(row) => keys.get(row)!}
        nameOf={(row) => keys.get(row)!}
        columns={columns}
        empty={say("Nothing here yet.")}
        data-gl-row-buttons={buttons.length > 0 || undefined}
      />
      {rows.length > most && (
        <div className="gl-panel-row gl-panel-more">
          <Count
            id={id.replace("panel/", "panel-cut/")}
            what="rows"
            shown={most}
            of={rows.length}
          />
          <Button
            id={id.replace("panel/", "panel-more/")}
            name={say("Show more")}
            small
            effect="look"
            onPress={() => setMost(most + ROWS)}
          />
        </div>
      )}
    </>
  );
}

function Drawn({
  id,
  name,
  part,
  rows,
}: {
  id: string;
  name: string;
  part: TablePart;
  rows: Row[];
}) {
  const show = useShow();
  const drawn = rows.slice(0, STATIONS);
  if (drawn.length === 0) return null;
  const read = (row: Row, key: string | null | undefined) => {
    const value = key ? own(row, key) : undefined;
    const format = part.columns.find((column) => column.key === key)?.format;
    return value === undefined || value === null || value === ""
      ? undefined
      : short(show(value, format));
  };
  const keys = distinct(drawn, (row) => keyOf(row, part.key));
  const things = drawn.map((row) => ({
    key: keys.get(row)!,
    name: read(row, part.name) ?? show(undefined),
    note: read(row, part.note),
  }));
  const label = `${name}: ${things.map((thing) => thing.name).join(", ")}`;
  return (
    <div className="gl-panel-drawn">
      {part.draw === "flow" ? (
        <Flow
          label={label}
          stages={things.map((thing, i) => ({ things: [thing], by: read(drawn[i]!, part.by) }))}
        />
      ) : (
        <Timeline
          label={label}
          events={things.map((thing, i) => ({
            ...thing,
            when: short(show(part.when ? own(drawn[i]!, part.when) : undefined, "datetime")),
            by: whoOf(part.by ? own(drawn[i]!, part.by) : undefined),
          }))}
        />
      )}
      {rows.length > STATIONS && (
        <Count
          id={id.replace("panel/", "panel-drawn/")}
          what="stations"
          shown={STATIONS}
          of={rows.length}
        />
      )}
    </div>
  );
}
