// One value and how much room is left: a number, a word for it, and a bar. What is beyond the limit is
// hatched. The bar is a drawing without widths in `style`, which a strict content security policy refuses.
import { useElement } from "../elements/contract/useElement.ts";
import { Frame } from "../elements/Frame.tsx";
import { classes, type Data, type Named } from "../elements/parts/named.tsx";
import { State, type Tone } from "../elements/parts/State.tsx";
import { judge, STATES, type Judged } from "./judge.ts";
import { isNumber, useNumbers, useTell, type Numbers } from "./words.ts";

export type MeasureProps = Named &
  Data &
  Judged &
  Numbers & {
    name: string;
    /** What `max` is: "Limit" unless given. Only where `high` is bad. */
    limitName?: string;
    /** The state in your own words: "full in 3 days". */
    word?: string;
    note?: string;
  };

const WORDS: Record<Judged["bad"], Partial<Record<Tone, string>>> = {
  high: { ok: "fine", warn: "nearly at the limit", bad: "over the limit" },
  low: { ok: "fine", warn: "low", bad: "used up" },
};
/** A little of it is always to be seen, or 1 looks like 0. In percent. */
const LEAST = 1.5;
const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;

export function Measure(props: MeasureProps) {
  const { id, name, value, max, bad, warnAt, badAt, unit, lang, show } = props;
  const { limitName, word, note, ...data } = rest(props);
  const tell = useTell();
  const { full } = useNumbers({ unit, lang, show });
  const tone = judge({ value, max, bad, warnAt, badAt });
  const known = isNumber(value);
  const judged = tone !== "idle";
  const said = word ?? tell(WORDS[bad][tone] ?? "unknown");
  const number = known ? full(value) : "–";
  const whole = !isNumber(max)
    ? ""
    : bad === "high"
      ? `${limitName ?? tell("Limit")} ${full(max)}`
      : tell("of {max}", { max: full(max) });
  const el = useElement(
    id
      ? { id, kind: "fact", name, value: `${number}, ${whole}: ${said}`, state: STATES[tone] }
      : null,
  );
  const over = judged && value! > max;
  const limit = over ? max / value! : 1;
  const share = judged && value! > 0 ? Math.max(LEAST / 100, Math.min(limit, value! / max)) : 0;
  return (
    <div
      {...data}
      {...el}
      className={classes("gl-measure", `gl-measure-${tone}`)}
      role="group"
      aria-label={name}
    >
      <div className="gl-data-head">
        <b>{name}</b>
        <State tone={tone}>{said}</State>
      </div>
      <p>
        <bdi className="gl-measure-value">{number}</bdi>{" "}
        {whole && <span className="gl-data-quiet">{whole}</span>}
      </p>
      <div className={classes("gl-measure-bar", over && "gl-measure-over")} aria-hidden="true">
        {share > 0 && (
          <>
            <svg className="gl-measure-fill">
              <rect width={percent(share)} height="100%" />
            </svg>
            <Frame shape="marker" seed={name} />
          </>
        )}
        {/* What is not filled covers what the theme has drawn there. */}
        <svg className="gl-measure-rest">
          {over ? (
            <line x1={percent(limit)} x2={percent(limit)} y2="100%" />
          ) : (
            <rect x={percent(share)} width={percent(1 - share)} height="100%" />
          )}
        </svg>
        <span className="gl-measure-line">
          {/* Dashed while nobody knows the value, which a theme would draw over. */}
          {judged && <Frame shape="box" seed={name} />}
        </span>
      </div>
      {note && <p className="gl-data-quiet">{note}</p>}
    </div>
  );
}

/** What is not for the value itself. */
function rest({
  id: _id,
  name: _name,
  value: _value,
  max: _max,
  bad: _bad,
  warnAt: _warnAt,
  badAt: _badAt,
  unit: _unit,
  lang: _lang,
  show: _show,
  ...others
}: MeasureProps) {
  return others;
}
