// One value over time. The line is exact in every theme; only what stands around it is drawn by hand.
// Everything the line shows is said as well, and can be read off by mouse, finger, keyboard and as a table.
import { useElement } from "../elements/contract/useElement.ts";
import type { Data, Named } from "../elements/parts/named.tsx";
import { course, usual, type Course, type TrendPoint } from "./course.ts";
import { Plot } from "./Plot.tsx";
import { TrendTable } from "./TrendTable.tsx";
import { useNumbers, useTell, type Numbers } from "./words.ts";

export type TrendProps = Named &
  Data &
  Numbers & {
    name: string;
    /** The oldest first, each as far from the next as from the one before. */
    points: readonly TrendPoint[];
    /** A line that the value should not cross. */
    limit?: { name: string; at: number };
    /** The axis goes at least up to here. Give trends below each other the same, and they compare. */
    top?: number;
  };

export function Trend({ id, name, points, limit, top, unit, lang, show, ...data }: TrendProps) {
  const tell = useTell();
  const numbers = useNumbers({ unit, lang, show });
  const told = course(points);
  const last = told.known.at(-1);
  const lines = useLines(points, told, numbers, lang);
  const now = last ? numbers.full(last.value) : undefined;
  const value = last && [`${now} (${points[last.i]!.at})`, ...lines].join(". ");
  const el = useElement(
    id ? { id, kind: "fact", name, value, state: last ? undefined : "empty" } : null,
  );
  return (
    <div {...data} {...el} className="gl-trend" role="group" aria-label={name}>
      <div className="gl-data-head">
        <b>{name}</b>
        {last && (
          <span>
            <bdi className="gl-trend-now">{now}</bdi>{" "}
            <span className="gl-data-quiet">{points[last.i]!.at}</span>
          </span>
        )}
      </div>
      {last ? (
        <>
          {lines.map((line) => (
            <p key={line} className="gl-data-quiet">
              {line}
            </p>
          ))}
          <Plot {...{ name, points, told, limit, top, numbers }} />
          {told.known.length > 1 && <TrendTable {...{ name, points, told, full: numbers.full }} />}
        </>
      ) : (
        <p className="gl-data-none">
          {tell("No values yet. The trend begins with the first one.")}
        </p>
      )}
    </div>
  );
}

/** More gaps than this are counted and not listed; the table names them. */
const GAPS = 3;

/** What is to be seen, in sentences. */
function useLines(
  points: readonly TrendPoint[],
  { known, gaps }: Course,
  { full }: ReturnType<typeof useNumbers>,
  lang?: string,
) {
  const { bare } = useNumbers({ lang });
  const tell = useTell();
  if (known.length === 0) return [];
  const gapLines =
    gaps.length > GAPS
      ? [tell("No data in {count} places", { count: bare(gaps.length) })]
      : gaps.map(([from, to]) =>
          from === to
            ? tell("No data: {from}", { from: points[from]!.at })
            : tell("No data: {from} to {to}", { from: points[from]!.at, to: points[to]!.at }),
        );
  if (known.length === 1)
    return [tell("Only one value so far. There is a line from the second one on."), ...gapLines];
  const low = known.reduce((a, b) => (b.value < a.value ? b : a));
  const high = known.reduce((a, b) => (b.value > a.value ? b : a));
  if (low.value === high.value)
    return [tell("{value} all the time", { value: full(low.value) }), ...gapLines];
  const range = tell("lowest {low} ({lowAt}), highest {high} ({highAt})", {
    low: full(low.value),
    lowAt: points[low.i]!.at,
    high: full(high.value),
    highAt: points[high.i]!.at,
  });
  const most = usual(known);
  const mostly = most && tell("mostly {from} to {to}", { from: full(most[0]), to: full(most[1]) });
  return [range, ...(mostly ? [mostly] : []), ...gapLines];
}
