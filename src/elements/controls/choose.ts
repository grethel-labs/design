// One of several, whatever it looks like: what it says about itself, and what code may choose.
import type { ActionResult, ControlSpec, Effect, Schema } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { useSay, type Named } from "../parts/named.tsx";
import type { AskedProps } from "./asked.tsx";
import { useFormMarks } from "./formMarks.ts";
import type { Option } from "./native.tsx";

export type OneOfProps = Named &
  AskedProps & {
    name: string;
    options: readonly Option[];
    value: string;
    onChange: (value: string) => void;
    /** `draft` on a form, `look` for a filter or a view. */
    effect?: Exclude<Effect, "change">;
    /** For a choice that holds as soon as a person makes it: what `select` does instead of making it, for
     * whoever is not that person. It opens a confirmation. */
    ask?: (value: string) => Promise<ActionResult>;
    /** The `name` of the native field in its form. */
    field?: string;
  };

/** What an action takes that chooses one of these: the value of an option. The names go along for whoever
 * only knows what a person sees. */
export const oneOf = (options: readonly Option[]): Schema => {
  const free = options.filter((option) => !option.disabled);
  return {
    type: "string",
    enum: free.map(({ value }) => value),
    enumNames: free.map(({ name }) => name),
  };
};

/** Enters the choice into the page. Returns the props of the node that stands for it. */
export function useOneOf(props: OneOfProps & { secret?: boolean }) {
  const { id, name, options, value, onChange, effect = "draft", ask, secret } = props;
  const { edited, missing, problem, disabled } = props;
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
        kind: secret ? "secret" : "choice",
        value: secret ? undefined : (chosen?.name ?? value),
        share: secret ? "none" : "value",
        state: disabled ? "off" : chosen ? undefined : "empty",
        disabled: disabled || undefined,
        actions: [
          {
            name: secret ? "type-secret" : "select",
            by: secret ? "person" : undefined,
            effect: ask ? "change" : effect,
            input: oneOf(options),
            run: select,
          },
        ],
      }
    : null;
  const el = useElement(spec);
  useFormMarks(id, { edited, missing, problem });
  return el;
}
