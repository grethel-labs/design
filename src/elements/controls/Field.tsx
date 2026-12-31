// Something to type into.
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { ActionResult, ControlSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { classes, useSay, type Named } from "../parts/named.tsx";
import { Asked, type AskedProps } from "./asked.tsx";
import { useFormMarks } from "./formMarks.ts";

type Native = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  | "autoComplete"
  | "autoFocus"
  | "inputMode"
  | "max"
  | "maxLength"
  | "min"
  | "onFocus"
  | "pattern"
  | "placeholder"
  | "readOnly"
  | "required"
  | "spellCheck"
  | "step"
>;

export type FieldProps = Named &
  AskedProps &
  Native & {
    name: string;
    value: string;
    onChange: (value: string) => void;
    type?:
      | "text"
      | "search"
      | "number"
      | "email"
      | "url"
      | "tel"
      | "date"
      | "time"
      | "datetime-local"
      | "password";
    /** A key or token that is not hidden while it is typed: treated like a password all the same. Say so
     * from the start. */
    secret?: boolean;
    /** Lets a language model read what is typed here (a host name); otherwise it learns only that
     * something is. A password or a secret is never told. */
    share?: "value";
    /** Several lines instead of one. */
    lines?: number;
    /** Letters of one width: code, keys, addresses. */
    mono?: boolean;
    /** The `name` of the native field in its form. */
    field?: string;
  };

/** Values that say nothing about a person. */
const OPEN = /^(number|date|time|datetime-local)$/;

export function Field(props: FieldProps) {
  const { id, name, value, onChange, type = "text", secret, share, lines, mono, field } = props;
  const { help, labelHidden, disabled, edited, missing, problem } = props;
  const { native, data } = split(props);
  const say = useSay();
  const hidden = secret || type === "password";
  const set = async (input?: unknown): Promise<ActionResult> => {
    if (typeof input !== "string" && typeof input !== "number")
      return { ok: false, reason: say("Give a text.") };
    onChange(String(input));
    return { ok: true };
  };
  const spec: ControlSpec | null = id
    ? {
        id,
        name,
        kind: type === "password" ? "password" : secret ? "secret" : "field",
        state: disabled ? "off" : value === "" ? "empty" : undefined,
        disabled: disabled || undefined,
        value: hidden ? undefined : value,
        share: hidden ? "none" : (share ?? (OPEN.test(type) ? "value" : "filled")),
        actions: native.readOnly
          ? []
          : [
              {
                name: hidden ? "type-secret" : "set",
                effect: "draft",
                by: hidden ? "person" : undefined,
                input: { type: type === "number" ? "number" : "string" },
                run: set,
              },
            ],
      }
    : null;
  const el = useElement(spec);
  useFormMarks(id, { edited, missing, problem });
  return (
    <Asked {...data} {...{ name, help, labelHidden, disabled, missing, problem }}>
      {({ id: own, describedBy }) => {
        const all = {
          ...native,
          id: own,
          name: field,
          value,
          className: classes("gl-input", mono && "gl-input-mono"),
          disabled: Boolean(disabled),
          "aria-invalid": problem ? (true as const) : undefined,
          "aria-describedby": describedBy,
          "data-gl-private": hidden ? "" : undefined,
          onChange: (event: { target: { value: string } }) => onChange(event.target.value),
        };
        return (
          <span {...el} className="gl-box">
            <Frame shape="box" />
            {lines ? (
              <textarea {...(all as TextareaHTMLAttributes<HTMLTextAreaElement>)} rows={lines} />
            ) : (
              <input {...all} type={type} />
            )}
          </span>
        );
      }}
    </Asked>
  );
}

const NATIVE = [
  "autoComplete",
  "autoFocus",
  "inputMode",
  "max",
  "maxLength",
  "min",
  "onFocus",
  "pattern",
  "placeholder",
  "readOnly",
  "required",
  "spellCheck",
  "step",
] as const satisfies readonly (keyof Native)[];

/** Attributes for tests go to the whole field, those of the browser to the native one. */
function split(props: FieldProps) {
  const native: Native = Object.fromEntries(
    NATIVE.filter((key) => props[key] !== undefined).map((key) => [key, props[key]]),
  );
  const data = Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith("data-")));
  return { native, data };
}
