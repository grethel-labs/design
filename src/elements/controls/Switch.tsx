// Yes or no: a box to tick.
import type { ReactNode } from "react";
import type { ActionResult, ControlSpec, Effect } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { useSay, type Data, type Named } from "../parts/named.tsx";
import { useFormMarks, type FormState } from "./formMarks.ts";
import { offBecause } from "./why.ts";

export type SwitchProps = Named &
  Data &
  FormState & {
    name: string;
    on: boolean;
    onChange: (on: boolean) => void;
    /** `draft` on a form, `look` when it only changes what is shown. */
    effect?: Exclude<Effect, "change">;
    /** Only a person ticks it: a confirmation of their own. */
    by?: "person";
    /** Why it cannot be changed, as a sentence. It can still be reached, and says so when pressed. */
    disabled?: string | false;
    /** The `name` of the native field in its form. */
    field?: string;
    /** What stands beside the box; the name unless given. */
    children?: ReactNode;
  };

export function Switch(props: SwitchProps) {
  const { id, name, on, onChange, effect = "draft", by, field, children = name, ...rest } = props;
  const { disabled, edited, missing, problem, ...data } = rest;
  const say = useSay();
  const set = async (input?: unknown): Promise<ActionResult> => {
    if (typeof input !== "boolean") return { ok: false, reason: say("Give yes or no.") };
    onChange(input);
    return { ok: true };
  };
  const spec: ControlSpec | null = id
    ? {
        id,
        name,
        kind: "switch",
        value: String(on),
        share: "value",
        state: disabled ? "off" : undefined,
        disabled: disabled || undefined,
        actions: [{ name: "set", effect, by, input: { type: "boolean" }, run: set }],
      }
    : null;
  const el = useElement(spec, { shape: "box" });
  useFormMarks(id, { edited, missing, problem });
  return (
    <label {...data} {...el} className="gl-tick">
      <input
        type="checkbox"
        name={field}
        checked={on}
        aria-label={children === name ? undefined : name}
        // Refused with the click already; asked once more, should a browser tell of a change all the same.
        onChange={(event) => {
          if (!disabled) onChange(event.target.checked);
        }}
        {...(disabled && offBecause(disabled))}
      />
      <span className="gl-tick-box">
        <Frame shape="box" />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 13l5 5L20 6" />
        </svg>
      </span>
      <span className="gl-tick-words">{children}</span>
    </label>
  );
}
