// A table of a panel, and the same rows as a drawing above it.
import { useContext, useMemo } from "react";
import { Flow } from "../drawings/Flow.tsx";
import { Timeline } from "../drawings/Timeline.tsx";
import { Button } from "../elements/controls/Button.tsx";
import { Loading } from "../elements/parts/Loading.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Table, type Column } from "../elements/parts/Table.tsx";
import { Desk, useBroken, useSource } from "./desk.ts";
import { distinct, isObject, own } from "./names.ts";
import { Problem } from "./Problem.tsx";
import { useShow } from "./show.ts";
import type { TablePart } from "./types.ts";

type Row = Record<string, unknown>;

/** How many stations a drawing has; the table below it has all of them. */
const STATIONS = 30;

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
    cell: (row) => <bdi>{show(own(row, key), format)}</bdi>,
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
      {part.draw && <Drawn name={name} part={part} rows={rows} />}
      <Table
        id={id}
        name={name}
        items={rows}
        idOf={(row) => keys.get(row)!}
        nameOf={(row) => keys.get(row)!}
        columns={columns}
        empty={say("Nothing here yet.")}
        data-gl-row-buttons={buttons.length > 0 || undefined}
      />
    </>
  );
}

function Drawn({ name, part, rows }: { name: string; part: TablePart; rows: Row[] }) {
  const show = useShow();
  const drawn = rows.slice(0, STATIONS);
  if (drawn.length === 0) return null;
  const read = (row: Row, key: string | null | undefined) => {
    const value = key ? own(row, key) : undefined;
    const format = part.columns.find((column) => column.key === key)?.format;
    return value === undefined || value === null || value === "" ? undefined : show(value, format);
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
            when: show(part.when ? own(drawn[i]!, part.when) : undefined, "datetime"),
            by: part.by && own(drawn[i]!, part.by) === "person" ? "person" : "system",
          }))}
        />
      )}
    </div>
  );
}
