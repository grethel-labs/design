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
  /** One is set. Not which: nobody here knows. */
  set: boolean;
  /** Whether the service says which are set; `null` where nothing is asked about that. */
  told: boolean | null;
  /** The new one. */
  value: unknown;
  /** The one that is set is to be removed. */
  removed: boolean;
  /** `undefined`: no new one. */
  onType: (value: unknown) => void;
  onRemove: (removed: boolean) => void;
}

const isNone = (value: unknown) =>
  value === undefined || (Array.isArray(value) && value.length === 0);

/** What an empty field does to the one that is set. */
function stateOf({ set, told, removed, required, value }: HiddenProps) {
  if (removed) return REMOVED;
  if (told === null || !isNone(value)) return null;
  if (required) return set ? "One is set. It is needed again here." : null;
  if (told) return set ? STAYS : null;
  // It may keep it or not: this service does not say.
  return set
    ? "One is set. If this stays empty, none is sent."
    : "If one is set, it is not shown. If this stays empty, none is sent.";
}
const REMOVED = "What was set will be removed.";
const STAYS = "One is set. It stays if this is empty.";

export function Hidden(props: HiddenProps) {
  const { id, name, field, schema, required, missing, set, told, value, removed } = props;
  const { onType, onRemove } = props;
  const say = useSay();
  const kind = schema.enum ? "" : kindOf(schema);
  const state = stateOf(props);
  const all = {
    id,
    name,
    field,
    missing,
    help: (schema.description || kind === "array" || state) && (
      <>
        {schema.description} {kind === "array" && say("One per line.")}{" "}
        {state && <Said id={`${id}/state`}>{say(state)}</Said>}
      </>
    ),
  };
  const type = (next: unknown) => onType(isNone(next) ? undefined : next);
  const remove = () => {
    onRemove(!removed);
    announce(say(removed ? STAYS : REMOVED));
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
          required={required}
          problem={
            isNumber(schema) &&
            typeof value === "string" &&
            numberIn(value, schema) === undefined &&
            say("Give a number.")
          }
          value={typeof value === "string" ? value : ""}
          onChange={(next) => type(next === "" ? undefined : next)}
        />
      )}
      {set && told && !required && (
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
