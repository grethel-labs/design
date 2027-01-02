// A number between two others, where about right is good enough.
import type { ActionResult, ControlSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { useSay, type Named } from "../parts/named.tsx";
import { Asked, type AskedProps } from "./asked.tsx";
import { useFormMarks } from "./formMarks.ts";

export type SliderProps = Named &
  AskedProps & {
    name: string;
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    /** The value in words, for a number that says nothing by itself: "loud". */
    says?: string;
    /** The `name` of the native field in its form. */
    field?: string;
  };

export function Slider(props: SliderProps) {
  const { id, name, value, onChange, min = 0, max = 100, step = 1, says, field, ...asked } = props;
  const { edited, missing, problem, disabled } = asked;
  const say = useSay();
  const set = async (input?: unknown): Promise<ActionResult> => {
    if (typeof input !== "number" || input < min || input > max)
      return {
        ok: false,
        reason: say("Give a number from {min} to {max}.")
          .replace("{min}", String(min))
          .replace("{max}", String(max)),
      };
    onChange(input);
    return { ok: true };
  };
  const spec: ControlSpec | null = id
    ? {
        id,
        name,
        kind: "field",
        state: disabled ? "off" : undefined,
        disabled: disabled || undefined,
        value: says ?? String(value),
        share: "value",
        actions: [{ name: "set", effect: "draft", input: { type: "number" }, run: set }],
      }
    : null;
  const el = useElement(spec);
  useFormMarks(id, { edited, missing, problem });
  return (
    <Asked {...asked} name={name}>
      {({ id: own, describedBy }) => (
        <span {...el} className="gl-slider">
          <input
            id={own}
            type="range"
            name={field}
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={Boolean(disabled)}
            aria-valuetext={says}
            aria-invalid={problem ? true : undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange(event.target.valueAsNumber)}
          />
          <output htmlFor={own}>{says ?? value}</output>
        </span>
      )}
    </Asked>
  );
}
