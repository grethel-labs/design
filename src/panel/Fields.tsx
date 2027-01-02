// The fields of an action, from its JSON Schema: text, numbers, yes or no, choices and lists of text.
import { Choice } from "../elements/controls/Choice.tsx";
import { Field } from "../elements/controls/Field.tsx";
import { Switch } from "../elements/controls/Switch.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Text } from "../elements/parts/Text.tsx";
import { Hidden } from "./Hidden.tsx";
import {
  editable,
  isNumber,
  isSecret,
  kindOf,
  nameOf,
  numberIn,
  valuesOf,
  type Draft,
} from "./input.ts";
import { Lines } from "./Lines.tsx";
import { distinct, own } from "./names.ts";
import { Long } from "./Long.tsx";
import { asText, NOTHING } from "./show.ts";
import type { InputSchema } from "./types.ts";

export interface FieldsProps {
  id: string;
  schema: InputSchema;
  draft: Draft;
  onChange: (draft: Draft) => void;
  /** What is needed and was not given. */
  missing?: readonly string[];
}

export function Fields({ id, schema, draft, onChange, missing = [] }: FieldsProps) {
  const say = useSay();
  const fields = Object.entries(schema.properties ?? {});
  if (fields.length === 0) {
    const none = say("This needs no input.");
    return (
      <Text id={`${id}/none`} name={none} quiet>
        {none}
      </Text>
    );
  }
  const { typed, remove } = draft;
  const values = valuesOf(draft);
  const ids = distinct(fields, ([key]) => key);
  return (
    <div className="gl-panel-fields">
      {fields.map((entry) => {
        const [key, one] = entry;
        const required = schema.required?.includes(key) ?? false;
        const set = (value: unknown) => onChange({ ...draft, typed: { ...typed, [key]: value } });
        const all = {
          id: `${id}/${ids.get(entry)}`,
          field: key,
          name: `${nameOf(key, one)}${required ? " *" : ""}`,
          schema: one,
          required,
          missing:
            missing.includes(key) && own(values, key) === undefined && say("This is needed."),
        };
        if (!isSecret(one) || !editable(one))
          return <One key={key} {...all} value={own(values, key)} onChange={set} />;
        const { [key]: _, ...others } = typed;
        const without = remove.filter((name) => name !== key);
        return (
          <Hidden
            key={key}
            {...all}
            set={draft.set.includes(key)}
            told={draft.told}
            value={own(typed, key)}
            removed={remove.includes(key)}
            onType={(value) =>
              onChange({
                ...draft,
                typed: value === undefined ? others : { ...others, [key]: value },
                remove: without,
              })
            }
            onRemove={(now) =>
              onChange({ ...draft, typed: others, remove: now ? [...without, key] : without })
            }
          />
        );
      })}
    </div>
  );
}

function One(props: {
  id: string;
  name: string;
  field: string;
  schema: InputSchema;
  required: boolean;
  missing: string | false;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const { id, name, field, schema, required, missing, value, onChange } = props;
  const say = useSay();
  const help = schema.description;
  const kind = kindOf(schema);
  if (!editable(schema)) {
    const hidden = isSecret(schema);
    return <Shown {...{ id, name, help, hidden }} value={hidden ? undefined : value} />;
  }
  const all = { id, name, help, field, missing };
  if (schema.enum) {
    const options = schema.enum.map((one) => ({ value: String(one), name: String(one) }));
    return (
      <Choice
        {...all}
        options={[{ value: "", name: NOTHING }, ...options]}
        value={value === undefined ? "" : String(value)}
        onChange={(next) =>
          onChange(next === "" ? undefined : schema.enum!.find((one) => String(one) === next))
        }
      />
    );
  }
  if (kind === "boolean")
    return (
      <Switch id={id} name={name} field={field} on={value === true} onChange={onChange}>
        {name}
        {help && <span className="gl-help gl-panel-help">{help}</span>}
      </Switch>
    );
  if (isNumber(schema))
    return (
      <Field
        {...all}
        type="number"
        min={schema.minimum}
        max={schema.maximum}
        step={kind === "integer" ? 1 : "any"}
        required={required}
        value={typeof value === "number" ? String(value) : ""}
        onChange={(next) => onChange(numberIn(next, schema))}
      />
    );
  if (kind === "array")
    return (
      <Lines
        {...all}
        help={
          <>
            {help} {say("One per line.")}
          </>
        }
        value={Array.isArray(value) ? value.map(String) : []}
        onChange={onChange}
      />
    );
  return (
    <Field
      {...all}
      type="text"
      autoComplete="off"
      maxLength={schema.maxLength}
      required={required}
      value={typeof value === "string" ? value : ""}
      onChange={(next) => onChange(next === "" ? undefined : next)}
    />
  );
}

/** A part of the input that has no field here. */
function Shown(props: {
  id: string;
  name: string;
  help?: string;
  value: unknown;
  hidden: boolean;
}) {
  const { id, name, help, value, hidden } = props;
  const say = useSay();
  return (
    <Text id={id} name={name}>
      <div className="gl-field">
        <span className="gl-label">{name}</span>
        {help && <span className="gl-help">{help}</span>}
        {/* It scrolls when it is long, and the keyboard has to reach it for that. */}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <pre className="gl-code gl-code-block" tabIndex={0} aria-label={name}>
          <Long text={hidden ? say("hidden") : value === undefined ? NOTHING : asText(value, 2)} />
        </pre>
        <span className="gl-help">{say("This cannot be changed here.")}</span>
      </div>
    </Text>
  );
}
