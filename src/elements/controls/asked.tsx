// What stands around a control that is asked for: its label, what it is for, and what is wrong with it or
// why it is off, as a sentence everyone can see.
import { useId, type ReactNode } from "react";
import { classes, type Data } from "../parts/named.tsx";
import type { FormState } from "./formMarks.ts";

export type AskedProps = Data &
  FormState & {
    help?: ReactNode;
    /** The label is only read out: a search field that says itself what it is. */
    labelHidden?: boolean;
    /** Why it cannot be used, as a sentence. It stands below the control. */
    disabled?: string | false;
  };

interface Around {
  id: string;
  label: string;
  describedBy?: string;
}

/** `group`: several controls share the label. `children` gets the ids the control needs. */
export function Asked(
  props: AskedProps & { name?: string; group?: boolean; children: (around: Around) => ReactNode },
) {
  const { name, group, help, labelHidden, disabled, problem, missing, children, ...rest } = props;
  const { edited: _, ...data } = rest;
  const id = useId();
  const why = problem || missing || disabled;
  const kind = problem ? "" : missing ? "gl-why-missing" : "gl-why-off";
  const described = [help && `${id}-help`, why && `${id}-why`].filter(Boolean).join(" ");
  const label = classes("gl-label", labelHidden && "gl-unseen");
  return (
    <div {...data} className="gl-field">
      {group ? (
        <span id={`${id}-label`} className={label}>
          {name}
        </span>
      ) : (
        <label className={label} htmlFor={id}>
          {name}
        </label>
      )}
      {help && (
        <span className="gl-help" id={`${id}-help`}>
          {help}
        </span>
      )}
      {children({ id, label: `${id}-label`, describedBy: described || undefined })}
      {why && (
        <span className={classes("gl-why", kind)} id={`${id}-why`}>
          {why}
        </span>
      )}
    </div>
  );
}
