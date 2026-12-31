// One value a person can set: what it is, what it does, the value, and where it comes from.
import { useId, useState, type ReactNode } from "react";
import { Inside } from "../contract/Page.tsx";
import type { ActionSpec, ControlSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { classes, useSay, type Data } from "../parts/named.tsx";
import { Chips, Radios } from "./Choice.tsx";
import { useFormMarks, type FormState } from "./formMarks.ts";
import { SelectBox, TextBox, TickBox } from "./native.tsx";
import { entries, inOrder, run, taken, type Value } from "./setting.ts";

interface Around {
  id: string;
  name: string;
  help?: ReactNode;
  /** Where the value comes from and where it goes. */
  origin?: ReactNode;
  /** Why it cannot be changed here, as a sentence. */
  disabled?: string | false;
  /** Shown in place of the plain sentence of `disabled`. */
  lockNote?: ReactNode;
  /** The `name` of the native field in its form. */
  field?: string;
  /** Attributes for the native field, not for the whole setting. */
  fieldData?: Data;
  /** What else stands with the value: "Change" for a secret, "Back to the default". */
  children?: ReactNode;
}

export type SettingProps = Data & FormState & Around & Value;

export function Setting(props: SettingProps) {
  const { id, name, help, origin, disabled = false, lockNote, children } = props;
  const { edited, missing, problem, field, fieldData } = props;
  const own = useId();
  const secret = props.type === "secret";
  const { value, share, input, set } = taken(props);
  const actions: ActionSpec[] = secret
    ? [
        {
          name: "type-secret",
          effect: "draft",
          by: "person",
          run: () => run(() => undefined),
        },
      ]
    : set
      ? [{ name: "set", effect: "draft", input, run: (given) => run(() => set(given as never)) }]
      : [];
  const empty = secret ? props.set === false : value === "";
  const spec: ControlSpec = {
    id,
    name,
    kind: secret ? "secret" : "setting",
    value,
    share,
    state: disabled || !actions.length ? "off" : empty ? "empty" : undefined,
    disabled: disabled || undefined,
    actions,
  };
  const el = useElement(spec, { shape: "row" });
  useFormMarks(id, { edited, missing, problem });
  const why = problem || missing;
  const told = [help && `${own}-help`, disabled && `${own}-off`, why && `${own}-why`];
  const data = Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith("data-")));
  const common: Common = {
    ...fieldData,
    id: own,
    name: field,
    "aria-invalid": problem ? true : undefined,
    "aria-describedby": told.filter(Boolean).join(" ") || undefined,
  };
  const Name = oneBox(props) ? "label" : "span";
  return (
    <div {...data} {...el} className="gl-setting">
      <div className="gl-setting-name">
        <Name className="gl-label" id={`${own}-label`} {...(Name === "label" && { htmlFor: own })}>
          {name}
        </Name>
        {help && (
          <span className="gl-help" id={`${own}-help`}>
            {help}
          </span>
        )}
        {disabled && (
          <span className="gl-why gl-why-off" id={`${own}-off`}>
            {lockNote ?? disabled}
          </span>
        )}
      </div>
      <div className="gl-setting-value">
        <Inside of={id}>
          <Control p={props} common={common} />
          {why && (
            <span className={classes("gl-why", !problem && "gl-why-missing")} id={`${own}-why`}>
              {why}
            </span>
          )}
          {children && <div className="gl-setting-more">{children}</div>}
          {origin && <div className="gl-help">{origin}</div>}
        </Inside>
      </div>
    </div>
  );
}

type Common = Data & {
  id: string;
  name?: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

/** Whether one native field holds the value; its name is a label then. Otherwise it names a group. */
function oneBox(p: Value): boolean {
  if (p.type === "read") return false;
  if (p.type === "choice") return (p.look ?? "menu") === "menu";
  if (p.type === "list") return !p.options;
  if (p.type === "secret") return p.typed !== undefined && Boolean(p.onTyped);
  return true;
}

function Control({ p, common }: { p: SettingProps; common: Common }) {
  const say = useSay();
  const off = Boolean(p.disabled);
  const group = {
    "aria-labelledby": `${common.id}-label`,
    "aria-describedby": common["aria-describedby"],
  };
  switch (p.type) {
    case "read":
      return p.value === "" ? null : <span className="gl-setting-read">{p.value}</span>;
    case "yes-no":
      return (
        <TickBox {...common} checked={p.value} onTick={p.onChange} disabled={p.disabled}>
          {say(p.value ? "on" : "off")}
        </TickBox>
      );
    case "choice": {
      const several = { options: p.options, value: p.value, onChange: p.onChange, off };
      if (p.look === "chips")
        return (
          <div {...group} className="gl-chips" role="group">
            <Chips {...several} />
          </div>
        );
      if (p.look === "list")
        return (
          <div {...group} className="gl-choices" role="radiogroup">
            <Radios {...several} name={common.name ?? common.id} />
          </div>
        );
      return (
        <SelectBox
          {...common}
          value={p.value}
          options={p.options}
          onText={p.onChange}
          disabled={off}
        />
      );
    }
    case "list": {
      const { options, value, onChange } = p;
      if (!options) return <Lines {...common} value={value} onChange={onChange} disabled={off} />;
      return (
        <div {...group} className="gl-ticks" role="group">
          {options.map((one) => (
            <TickBox
              key={one.value}
              name={common.name}
              checked={value.includes(one.value)}
              onTick={(on) => {
                const rest = value.filter((other) => other !== one.value);
                onChange(inOrder(options, on ? [...rest, one.value] : rest));
              }}
              disabled={p.disabled || one.disabled}
            >
              {one.name}
            </TickBox>
          ))}
        </div>
      );
    }
    case "secret":
      return p.typed !== undefined && p.onTyped ? (
        <TextBox
          {...common}
          type="password"
          autoComplete="new-password"
          hidden
          value={p.typed}
          onText={p.onTyped}
          disabled={off}
        />
      ) : (
        <Secret id={p.id} set={p.set} changed={p.changed} />
      );
    default:
      return (
        <TextBox {...common} type={p.type} value={p.value} onText={p.onChange} disabled={off} />
      );
  }
}

/** One entry a line. The box keeps the text as it is typed, or the new empty line would be gone at once. */
function Lines(props: {
  value: readonly string[];
  onChange: (value: string[]) => void;
  disabled: boolean;
}) {
  const { value, onChange, ...native } = props;
  const [typed, type] = useState("");
  const saved = value.join("\n");
  const text = entries(typed).join("\n") === saved ? typed : saved;
  return (
    <TextBox
      {...native}
      lines={Math.max(3, value.length + 1)}
      value={text}
      onText={(now) => {
        type(now);
        onChange(entries(now));
      }}
    />
  );
}

/** Dots for the value, and when it was changed as a fact of its own. */
function Secret({ id, set, changed }: { id: string; set?: boolean; changed?: string }) {
  const say = useSay();
  const el = useElement(
    set && changed
      ? { id: `${id}/changed`, kind: "fact", name: say("Changed"), value: changed, share: "value" }
      : null,
  );
  if (set === undefined) return null;
  if (!set) return <span className="gl-sub">{say("not set")}</span>;
  return (
    <span>
      <span className="gl-dots" role="img" aria-label={say("hidden")}>
        ••••••••
      </span>
      {changed && (
        <span {...el} className="gl-sub">
          {" · "}
          {say("changed {when}").replace("{when}", changed)}
        </span>
      )}
    </span>
  );
}
