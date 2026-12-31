// Words that code can point at: a sentence, a note, an answer.
import type { ReactNode } from "react";
import { useElement } from "../contract/useElement.ts";
import { classes, useSay, Within, type Data, type Named } from "./named.tsx";

export type TextProps = Named &
  Data & {
    /** The text for the index; what stands inside when that is plain text. */
    value?: string;
    quiet?: boolean;
    children: ReactNode;
  };

export function Text({ id, name, value, quiet = false, children, ...data }: TextProps) {
  const text = value ?? (typeof children === "string" ? children : undefined);
  const el = useElement(id ? { id, kind: "text", name: name!, value: text } : null);
  return (
    <div {...data} {...el} className={classes("gl-text", quiet && "gl-text-quiet")}>
      <Within of={id}>{children}</Within>
    </div>
  );
}

export type NoteProps = Data & {
  id?: string | null;
  /** "Notice" unless given. */
  name?: string;
  /** `warn` unless given: whoever forgets it says too much, not too little. */
  tone?: "warn" | "bad" | "ok" | "info";
  /** Read out at once, also when a person is somewhere else. */
  alert?: boolean;
  children: ReactNode;
};

/** What screen readers get for the sign, where a person has to act. */
const WORDS = { warn: "Warning:", bad: "Error:" } as const;

/** A sentence in a coloured box. */
export function Note({ id, name, tone = "warn", alert = false, children, ...data }: NoteProps) {
  const say = useSay();
  const called = name ?? say("Notice");
  const value = typeof children === "string" ? children : undefined;
  const el = useElement(id ? { id, kind: "text", name: called, value } : null);
  return (
    <div {...data} {...el} className={`gl-note gl-note-${tone}`} role={alert ? "alert" : undefined}>
      {(tone === "warn" || tone === "bad") && (
        <span className="gl-unseen">{say(WORDS[tone])} </span>
      )}
      <Within of={id}>{children}</Within>
    </div>
  );
}
