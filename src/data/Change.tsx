// What a change does to settings: before and after beside each other, one below the other where it is narrow.
import { useElement } from "../elements/contract/useElement.ts";
import type { Data, Named } from "../elements/parts/named.tsx";
import { State } from "../elements/parts/State.tsx";
import { clean, Hidden, isSecret, type Secret } from "./pieces.tsx";
import { split } from "./split.ts";
import { useNumbers, useTell } from "./words.ts";

/** An empty text or `null` is an empty value. */
export type ChangeValue = string | null | Secret;

export interface ChangeRow {
  name: string;
  /** Left out: it is new. */
  from?: ChangeValue;
  /** Left out: it goes away. */
  to?: ChangeValue;
  note?: string;
}

export type ChangeProps = Named &
  Data & {
    name: string;
    rows: readonly ChangeRow[];
    /** How many values stay as they are. */
    same?: number;
    /** The language of numbers, "de"; the browser's unless given. */
    lang?: string;
  };

type Kind = "new" | "changed" | "gone";
const kindOf = ({ from, to }: ChangeRow): Kind =>
  from === undefined ? "new" : to === undefined ? "gone" : "changed";
const COUNTS: Record<Kind, string> = {
  new: "{count} new",
  changed: "{count} changed",
  gone: "{count} removed",
};

export function Change({ id, name, rows, same = 0, lang, ...data }: ChangeProps) {
  const tell = useTell();
  const { bare } = useNumbers({ lang });
  const sum = (Object.keys(COUNTS) as Kind[])
    .map((kind) => [kind, rows.filter((row) => kindOf(row) === kind).length] as const)
    .filter(([, count]) => count > 0)
    .map(([kind, count]) => tell(COUNTS[kind], { count: bare(count) }))
    .join(" · ");
  const plain = (of: ChangeValue | undefined) =>
    isSecret(of) ? `[${tell("hidden")}]` : of ? clean(of) : `(${tell("empty")})`;
  const value = rows
    .map((row) => {
      const kind = kindOf(row);
      if (kind === "new") return `${row.name}: ${tell("new")}, ${plain(row.to)}`;
      if (kind === "gone") return `${row.name}: ${tell("removed")}, ${plain(row.from)}`;
      return `${row.name}: ${plain(row.from)} → ${plain(row.to)}`;
    })
    .join("\n");
  const el = useElement(
    id ? { id, kind: "text", name, value, state: rows.length ? undefined : "empty" } : null,
  );
  return (
    <div {...data} {...el} className="gl-change" role="group" aria-label={name}>
      <div className="gl-data-head">
        <b>{name}</b>
        {sum && <span className="gl-data-quiet">{sum}</span>}
      </div>
      {rows.length === 0 ? (
        <p className="gl-data-none">{tell("Nothing changes.")}</p>
      ) : (
        <ul>
          {rows.map((row, i) => (
            <Row key={i} row={row} />
          ))}
        </ul>
      )}
      {same > 0 && (
        <p className="gl-data-quiet">
          {same === 1
            ? tell("1 more value stays the same.")
            : tell("{count} more values stay the same.", { count: bare(same) })}
        </p>
      )}
    </div>
  );
}

function Row({ row }: { row: ChangeRow }) {
  const tell = useTell();
  const { name, from, to, note } = row;
  const kind = kindOf(row);
  const cut = typeof from === "string" && typeof to === "string" ? split(from, to) : null;
  return (
    <li className={`gl-change-${kind}`}>
      <span className="gl-change-name">
        <b>{name}</b>
        {kind === "new" && <State tone="info">{tell("new")}</State>}
        {kind === "gone" && <State tone="warn">{tell("removed")}</State>}
      </span>
      <span className="gl-change-both">
        {isSecret(from) && isSecret(to) ? (
          <span className="gl-change-hidden">
            <Hidden /> {tell("It changes, and is not shown.")}
          </span>
        ) : (
          <>
            {from !== undefined && (
              <span className="gl-change-before">
                <span className="gl-change-word">{tell("before")} </span>
                <del>
                  <Value of={from} cut={cut} />
                </del>
              </span>
            )}
            {kind === "changed" && (
              <span className="gl-change-way" aria-hidden="true">
                →
              </span>
            )}
            {to !== undefined && (
              <span className="gl-change-after">
                <span className="gl-change-word">{tell("after")} </span>
                <ins>
                  <Value of={to} cut={cut} />
                </ins>
              </span>
            )}
          </>
        )}
        {note && <span className="gl-data-quiet gl-change-note">{note}</span>}
      </span>
    </li>
  );
}

function Value({ of, cut }: { of: ChangeValue; cut: [number, number] | null }) {
  const tell = useTell();
  if (isSecret(of)) return <Hidden />;
  if (!of) return <i className="gl-data-quiet">{tell("empty")}</i>;
  if (!cut) return <bdi>{clean(of)}</bdi>;
  const [start, end] = [cut[0], of.length - cut[1]];
  const different = of.slice(start, end);
  return (
    <bdi>
      <span className="gl-change-same">{clean(of.slice(0, start))}</span>
      {different && <mark>{clean(different)}</mark>}
      <span className="gl-change-same">{clean(of.slice(end))}</span>
    </bdi>
  );
}
