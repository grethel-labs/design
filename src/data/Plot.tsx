// The picture of a trend, in the pixels its place has. Time goes from left to right in every language.
import { useState, type PointerEvent } from "react";
import { Frame } from "../elements/Frame.tsx";
import { axis, type Course, type Known, type TrendPoint } from "./course.ts";
import { useWidth } from "./useWidth.ts";
import { useTell, type useNumbers } from "./words.ts";

interface PlotProps {
  name: string;
  points: readonly TrendPoint[];
  told: Course;
  limit?: { name: string; at: number };
  top?: number;
  numbers: ReturnType<typeof useNumbers>;
}

const HEIGHT = 190;
/** Room for the word above the highest value, for the times below, and beside the last one. */
const [ABOVE, BELOW, BESIDE] = [20, 26, 10];
const LETTER = 8;
/** Below this width there is room for fewer times. */
const NARROW = 440;
const short = (n: number) => Math.round(n * 10) / 10;

export function Plot({ name, points, told, limit, top, numbers }: PlotProps) {
  const tell = useTell();
  const [place, width] = useWidth();
  const [chosen, setOn] = useState<number | null>(null);
  const { known, gaps, runs, values } = told;
  const end = points.length - 1;
  // The course may have become shorter while one was chosen.
  const on = chosen === null ? null : Math.min(chosen, end);
  const last = known.at(-1)!;
  const high = known.reduce((a, b) => (b.value > a.value ? b : a));
  const flat = known.every(({ value }) => value === high.value);
  const ticks = axis([...known.map(({ value }) => value), limit?.at ?? 0, top ?? 0]);
  const [low, most] = [ticks[0]!, ticks.at(-1)!];
  const marks = ticks.map(numbers.bare);
  const left = Math.min(width / 3, Math.max(...marks.map((mark) => mark.length)) * LETTER + 10);
  const plot = Math.max(10, width - left - BESIDE);
  const x = (i: number) => short(left + (end === 0 ? plot / 2 : (i / end) * plot));
  const y = (value: number) =>
    short(ABOVE + ((most - value) / (most - low)) * (HEIGHT - ABOVE - BELOW));
  const text = (i: number) =>
    values[i] === null ? tell("no data") : numbers.full(values[i] as number);
  const times = end === 0 ? [0] : spread(Math.min(end + 1, width < NARROW ? 3 : 5), end);
  // Its value is said above as well, so the limit has the room where both want it.
  const peak = !flat && high !== last && !(limit && Math.abs(y(high.value) - y(limit.at)) < 22);
  const point = ({ clientX }: PointerEvent) => {
    const from = place.current!.getBoundingClientRect().left + left;
    setOn(Math.min(end, Math.max(0, Math.round(((clientX - from) / plot) * end) || 0)));
  };
  const line = (run: readonly Known[]) =>
    run.map(({ i, value }) => `${x(i)} ${y(value)}`).join("L");
  return (
    <div
      ref={place}
      className="gl-trend-plot"
      dir="ltr"
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={({ pointerType }) => pointerType === "mouse" && setOn(null)}
    >
      {width > 0 && (
        <>
          {gaps.map(([from, to]) => {
            const [a, b] = [x(Math.max(0, from - 1)), x(Math.min(end, to + 1))];
            return (
              <div key={from} className="gl-trend-gap" style={{ left: a, width: b - a }}>
                <Frame shape="marker" seed={`${name}${from}`} />
                {b - a > 92 && <span>{tell("no data")}</span>}
              </div>
            );
          })}
          <div className="gl-trend-base" style={{ top: y(0) - 1, left, width: plot }}>
            <Frame shape="top" seed={name} />
          </div>
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {ticks.map((tick, i) => (
              <g key={tick}>
                {tick !== 0 && <path className="gl-trend-grid" d={`M${left} ${y(tick)}h${plot}`} />}
                <text x={left - 8} y={y(tick) + 4} textAnchor="end">
                  {marks[i]}
                </text>
              </g>
            ))}
            {runs.map((run) =>
              run.length > 1 ? (
                <g key={run[0]!.i}>
                  <path
                    className="gl-trend-wash"
                    d={`M${x(run[0]!.i)} ${y(0)}L${line(run)}L${x(run.at(-1)!.i)} ${y(0)}z`}
                  />
                  <path className="gl-trend-line" d={`M${line(run)}`} />
                </g>
              ) : (
                <Dot key={run[0]!.i} x={x(run[0]!.i)} y={y(run[0]!.value)} />
              ),
            )}
            {limit && (
              <>
                <path className="gl-trend-limit" d={`M${left} ${y(limit.at)}h${plot}`} />
                <text className="gl-trend-strong" x={left + 6} y={y(limit.at) - 6}>
                  {limit.name} {numbers.full(limit.at)}
                </text>
              </>
            )}
            <Dot x={x(last.i)} y={y(last.value)} />
            {peak && (
              <>
                <circle className="gl-trend-high" cx={x(high.i)} cy={y(high.value)} r="4" />
                <text
                  className="gl-trend-strong"
                  x={Math.min(width - 4, Math.max(left + 26, x(high.i)))}
                  y={Math.max(13, y(high.value) - 9)}
                  textAnchor={x(high.i) > width - 60 ? "end" : "middle"}
                >
                  {numbers.full(high.value)}
                </text>
              </>
            )}
            {times.map((i, k) => (
              <text
                key={i}
                x={x(i)}
                y={HEIGHT - 6}
                textAnchor={end === 0 ? "middle" : k === 0 ? "start" : i === end ? "end" : "middle"}
              >
                {points[i]!.short ?? points[i]!.at}
              </text>
            ))}
            {on !== null && (
              <>
                <path className="gl-trend-hair" d={`M${x(on)} ${ABOVE}V${HEIGHT - BELOW}`} />
                {values[on] !== null && <Dot x={x(on)} y={y(values[on]!)} />}
              </>
            )}
          </svg>
          {end > 0 && (
            // Seen is the line; this is for the keyboard and for screen readers.
            <input
              type="range"
              max={end}
              value={on ?? last.i}
              aria-label={tell("{name}: read the values", { name })}
              aria-valuetext={`${points[on ?? last.i]!.at}: ${text(on ?? last.i)}`}
              onChange={({ target }) => setOn(Number(target.value))}
              onFocus={({ target }) => target.matches(":focus-visible") && setOn(on ?? last.i)}
              onBlur={() => setOn(null)}
            />
          )}
          {on !== null && (
            <div
              className="gl-trend-tip"
              aria-hidden="true"
              style={x(on) > width / 2 ? { right: width - x(on) + 10 } : { left: x(on) + 10 }}
            >
              <b>{text(on)}</b>
              <span className="gl-data-quiet">{points[on]!.at}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const Dot = ({ x, y }: { x: number; y: number }) => (
  <circle className="gl-trend-dot" cx={x} cy={y} r="4.5" />
);

/** So many places from 0 to `end`, as far from each other as they can be. */
const spread = (count: number, end: number) =>
  Array.from({ length: count }, (_, k) => Math.round((k / (count - 1)) * end));
