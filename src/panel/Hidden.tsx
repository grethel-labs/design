// A field for a secret of any type. One that is set already is never shown, only that it is there. It can
// be replaced or taken away.
import { useElement } from "../elements/contract/useElement.ts";
import { announce } from "../elements/contract/words.ts";
import { Button } from "../elements/controls/Button.tsx";
import { Choice } from "../elements/controls/Choice.tsx";
import { Field } from "../elements/controls/Field.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { isNumber, kindOf, numberIn } from "./input.ts";
import { Lines } from "./Lines.tsx";
import { NOTHING } from "./show.ts";
import type { InputSchema } from "./types.ts";

export interface HiddenProps {
  id: string;
  name: string;
  field: string;
  schema: InputSchema;
  required: boolean;
  missing: string | false;
  /** One was given. Not which: this field does not know it. */
  set: boolean;
  /** What the person did to it, if anything: a new value, or `undefined` for none. */
  typed: { value: unknown } | null;
  /** `null`: back to what was given. */
  onType: (typed: { value: unknown } | null) => void;
}

const isNone = (value: unknown) =>
  value === undefined || (Array.isArray(value) && value.length === 0);

export function Hidden(props: HiddenProps) {
  const { id, name, field, schema, required, missing, set, typed, onType } = props;
  const say = useSay();
  const kind = schema.enum ? "" : kindOf(schema);
  const removed = set && typed !== null && isNone(typed.value);
  const value = typed?.value;
  const state = removed
    ? say("What was set will be removed.")
    : set && !typed
      ? say("One is set. It is not shown.")
      : null;
  const all = {
    id,
    name,
    field,
    missing,
    help: (schema.description || kind === "array" || state) && (
      <>
        {schema.description} {kind === "array" && say("One per line.")}{" "}
        {state && <Said id={`${id}/state`}>{state}</Said>}
      </>
    ),
  };
  // An empty field keeps what is set; the button takes it away.
  const type = (next: unknown) => onType(isNone(next) && set ? null : { value: next });
  const text = (next: string) => type(next === "" ? undefined : next);
  const remove = () => {
    onType(removed ? null : { value: kind === "array" ? [] : undefined });
    announce(say(removed ? "One is set. It is not shown." : "What was set will be removed."));
  };
  const options = (schema.enum ?? [true, false]).map((one) => ({
    of: one,
    value: String(one),
    name: schema.enum ? String(one) : say(one ? "Yes" : "No"),
  }));
  return (
    <div className="gl-panel-hidden">
      {schema.enum || kind === "boolean" ? (
        <Choice
          {...all}
          secret
          options={[{ value: "", name: NOTHING }, ...options]}
          value={value === undefined ? "" : String(value)}
          onChange={(next) => type(options.find((one) => one.value === next)?.of)}
        />
      ) : kind === "array" ? (
        <Lines
          {...all}
          secret
          value={Array.isArray(value) ? value.map(String) : []}
          onChange={type}
        />
      ) : (
        <Field
          {...all}
          type="password"
          autoComplete="new-password"
          inputMode={isNumber(schema) ? "decimal" : undefined}
          maxLength={schema.maxLength}
          required={required && !set}
          problem={
            isNumber(schema) &&
            typeof value === "string" &&
            numberIn(value, schema) === undefined &&
            say("Give a number.")
          }
          value={typeof value === "string" ? value : ""}
          onChange={text}
        />
      )}
      {set && !required && (
        <Button
          id={`${id}/remove`}
          name={`${say(removed ? "Keep what is set" : "Remove what is set")}: ${name}`}
          small
          by="person"
          effect="draft"
          onPress={remove}
        />
      )}
    </div>
  );
}

/** Also for whoever reads only the index: an empty field would say that nothing is set. */
const Said = ({ id, children }: { id: string; children: string }) => (
  <span {...useElement({ id, kind: "text", name: children, value: children })}>{children}</span>
);
