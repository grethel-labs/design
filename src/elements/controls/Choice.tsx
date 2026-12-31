// One of several: a menu, chips beside each other, or a list with a sentence for each.
import type { ReactNode } from "react";
import type { ActionResult, ControlSpec, Effect } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { useSay, type Named } from "../parts/named.tsx";
import { Asked, type AskedProps } from "./asked.tsx";
import { useFormMarks } from "./formMarks.ts";
import { offBecause } from "./why.ts";

export interface Option {
  value: string;
  name: string;
  /** One sentence on what choosing it means; seen in a list. */
  help?: ReactNode;
  /** Why it cannot be chosen, as a sentence. */
  disabled?: string | false;
}

export type ChoiceProps = Named &
  AskedProps & {
    name: string;
    options: readonly Option[];
    value: string;
    onChange: (value: string) => void;
    look?: "menu" | "chips" | "list";
    /** `draft` on a form, `look` for a filter or a view. */
    effect?: Exclude<Effect, "change">;
    /** For a choice that holds as soon as a person makes it: what `select` does instead of making it, for
     * whoever is not that person. It opens a confirmation. */
    ask?: (value: string) => Promise<ActionResult>;
    /** The `name` of the native field in its form. */
    field?: string;
  };

export function Choice(props: ChoiceProps) {
  const {
    id,
    name,
    options,
    value,
    onChange,
    look = "menu",
    effect = "draft",
    ask,
    ...rest
  } = props;
  const { field, ...asked } = rest;
  const { edited, missing, problem, disabled } = asked;
  const say = useSay();
  const free = options.filter((option) => !option.disabled);
  const select = async (input?: unknown): Promise<ActionResult> => {
    const option = free.find((one) => one.value === input);
    if (!option) return { ok: false, reason: say("That is not one of the choices.") };
    if (ask) return ask(option.value);
    onChange(option.value);
    return { ok: true };
  };
  const chosen = options.find((option) => option.value === value);
  const spec: ControlSpec | null = id
    ? {
        id,
        name,
        kind: "choice",
        value: chosen?.name ?? value,
        share: "value",
        state: disabled ? "off" : chosen ? undefined : "empty",
        disabled: disabled || undefined,
        actions: [
          {
            name: "select",
            effect: ask ? "change" : effect,
            input: { type: "string", enum: free.map((option) => option.value) },
            run: select,
          },
        ],
      }
    : null;
  const el = useElement(spec);
  useFormMarks(id, { edited, missing, problem });
  const off = Boolean(disabled);
  return (
    <Asked {...asked} name={name} group={look !== "menu"}>
      {({ id: own, label, describedBy }) => {
        const group = { ...el, "aria-labelledby": label, "aria-describedby": describedBy };
        const several = { options, value, onChange, off };
        if (look === "chips")
          return (
            <div {...group} className="gl-chips" role="group">
              <Chips {...several} />
            </div>
          );
        if (look === "list")
          return (
            <div {...group} className="gl-choices" role="radiogroup">
              <Radios {...several} name={field ?? own} />
            </div>
          );
        return (
          <span {...el} className="gl-box">
            <Frame shape="box" />
            <select
              className="gl-input"
              id={own}
              name={field}
              value={value}
              disabled={off}
              aria-invalid={problem ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => onChange(event.target.value)}
            >
              {options.map(({ value, name, disabled }) => (
                <option key={value} value={value} disabled={Boolean(disabled)}>
                  {disabled ? `${name} (${disabled})` : name}
                </option>
              ))}
            </select>
          </span>
        );
      }}
    </Asked>
  );
}

interface Several {
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  off: boolean;
}

const Chips = ({ options, value: now, onChange, off }: Several) =>
  options.map(({ value, name, disabled }) => (
    <button
      key={value}
      type="button"
      className="gl-chip"
      aria-pressed={value === now}
      disabled={off}
      onClick={() => onChange(value)}
      {...(disabled && !off && offBecause(disabled))}
    >
      <Frame shape={value === now ? "chosen" : "pill"} seed={value} />
      {name}
    </button>
  ));

const Radios = ({ options, value: now, onChange, off, name: field }: Several & { name: string }) =>
  options.map(({ value, name, help, disabled }) => (
    <label key={value} className="gl-choice">
      <Frame shape="box" seed={value} />
      <input
        type="radio"
        name={field}
        value={value}
        checked={value === now}
        disabled={off || Boolean(disabled)}
        onChange={() => onChange(value)}
      />
      <span className="gl-choice-words">
        <span className="gl-choice-name">{name}</span>
        {help && <span className="gl-sub">{help}</span>}
        {disabled && <span className="gl-sub">{disabled}</span>}
      </span>
    </label>
  ));
