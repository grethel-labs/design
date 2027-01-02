// The fields of an action, from its JSON Schema: text, numbers, yes or no, choices and lists of text.
import { useState } from "react";
import { announce } from "../elements/contract/words.ts";
import { Choice } from "../elements/controls/Choice.tsx";
import { Field, type FieldProps } from "../elements/controls/Field.tsx";
import { Switch } from "../elements/controls/Switch.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Text } from "../elements/parts/Text.tsx";
import { own } from "./names.ts";
import { NOTHING } from "./show.ts";
import type { InputSchema } from "./types.ts";

type Values = Record<string, unknown>;

/** What it is besides `null`. */
const kindOf = ({ type }: InputSchema) => [type ?? ""].flat().find((kind) => kind !== "null") ?? "";

/** What is meant to be hidden is never shown, whatever its type. */
const isSecret = ({ format, writeOnly }: InputSchema) =>
  format === "password" || writeOnly === true;

/** Whether it can be filled in here. */
function editable(schema: InputSchema) {
  const kind = kindOf(schema);
  if (schema.enum) return true;
  if (kind === "array") return kindOf(schema.items ?? {}) === "string" && !schema.items?.enum;
  return ["string", "number", "integer", "boolean"].includes(kind);
}

/** What a field is called. */
const nameOf = (key: string, schema: InputSchema) => schema.title ?? key;

/** The input as it is seen: a box that is not ticked says no, an empty list is one. And what is needed but
 * was not given, where it can be given here. */
function finished(schema: InputSchema, values: Values) {
  const input = { ...values };
  const open: string[] = [];
  for (const key of schema.required ?? []) {
    const one = own(schema.properties, key);
    if (!one || own(values, key) !== undefined || !editable(one)) continue;
    const kind = one.enum ? "" : kindOf(one);
    if (kind === "boolean") input[key] = false;
    else if (kind === "array") input[key] = [];
    else open.push(key);
  }
  return { input, open };
}

/** Looks through the input before it is sent. What is missing is said at its field, and read out. */
export function useFinish() {
  const say = useSay();
  const [missing, setMissing] = useState<readonly string[]>([]);
  const finish = (schema: InputSchema, values: Values) => {
    const { input, open } = finished(schema, values);
    setMissing(open);
    if (open.length === 0) return { ok: true as const, input };
    const names = open.map((key) => nameOf(key, own(schema.properties, key)!));
    const reason = `${say("Still missing:")} ${names.join(", ")}`;
    announce(reason);
    return { ok: false as const, reason };
  };
  return { missing, finish, forget: () => setMissing([]) };
}

export interface FieldsProps {
  id: string;
  schema: InputSchema;
  values: Values;
  onChange: (values: Values) => void;
  /** What is needed and was not given. */
  missing?: readonly string[];
}

export function Fields({ id, schema, values, onChange, missing = [] }: FieldsProps) {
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
  const set = (key: string, value: unknown) => {
    const { [key]: _, ...others } = values;
    onChange(value === undefined ? others : { ...others, [key]: value });
  };
  return (
    <div className="gl-panel-fields">
      {fields.map(([key, one]) => (
        <One
          key={key}
          id={`${id}/${key}`}
          field={key}
          schema={one}
          required={schema.required?.includes(key) ?? false}
          missing={missing.includes(key) && own(values, key) === undefined}
          value={own(values, key)}
          onChange={(value) => set(key, value)}
        />
      ))}
    </div>
  );
}

function One(props: {
  id: string;
  field: string;
  schema: InputSchema;
  required: boolean;
  missing: boolean;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const { id, field, schema, required, missing, value, onChange } = props;
  const say = useSay();
  const name = `${nameOf(field, schema)}${required ? " *" : ""}`;
  const help = schema.description;
  const kind = kindOf(schema);
  const secret = isSecret(schema);
  if (!editable(schema))
    return <Shown {...{ id, name, help }} value={secret ? undefined : value} hidden={secret} />;
  const all = { id, name, help, field, missing: missing && say("This is needed.") };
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
  if (kind === "number" || kind === "integer")
    return (
      <Field
        {...all}
        type={secret ? "password" : "number"}
        min={schema.minimum}
        max={schema.maximum}
        step={kind === "integer" ? 1 : "any"}
        required={required}
        value={typeof value === "number" ? String(value) : ""}
        onChange={(next) => onChange(numberIn(next, kind === "integer"))}
      />
    );
  if (kind === "array")
    return (
      <Lines
        {...all}
        secret={secret}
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
      type={secret ? "password" : "text"}
      autoComplete={secret ? "new-password" : "off"}
      maxLength={schema.maxLength}
      required={required}
      value={typeof value === "string" ? value : ""}
      onChange={(next) => onChange(next === "" ? undefined : next)}
    />
  );
}

function numberIn(text: string, whole: boolean) {
  const number = Number(text);
  if (text.trim() === "" || !Number.isFinite(number)) return undefined;
  return whole ? Math.trunc(number) : number;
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
          {hidden ? say("hidden") : value === undefined ? NOTHING : JSON.stringify(value, null, 2)}
        </pre>
        <span className="gl-help">{say("This cannot be changed here.")}</span>
      </div>
    </Text>
  );
}

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

type LinesProps = Omit<FieldProps, "value" | "onChange" | "id" | "name"> & {
  id: string;
  name: string;
  value: string[];
  onChange: (value: string[]) => void;
};

/** A list of texts, one a line. What is typed stays as it was typed; the list is taken from it. */
function Lines({ value, onChange, ...field }: LinesProps) {
  const [typed, setTyped] = useState(value.join("\n"));
  const same = linesOf(typed).join("\n") === value.join("\n");
  return (
    <Field
      {...field}
      lines={4}
      value={same ? typed : value.join("\n")}
      onChange={(next) => {
        setTyped(next);
        onChange(linesOf(next));
      }}
    />
  );
}
