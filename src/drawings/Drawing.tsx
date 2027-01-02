// What every drawing is: one picture with a sentence that says the same. When something in it leads
// somewhere it is a group with that sentence, so its links stay reachable.
import type { ReactNode } from "react";
import { Link } from "../elements/controls/Link.tsx";
import { Frame } from "../elements/Frame.tsx";
import { classes } from "../elements/parts/named.tsx";
import { State, type Tone } from "../elements/parts/State.tsx";

/** One thing in a drawing: a machine, an app, a step on a way. */
export interface Thing {
  key: string;
  name: string;
  note?: string;
  /** The state as a word; the tone gives it its sign and colour. */
  state?: { tone: Tone; word: string };
  /** Where it leads. With an `id` that link is in the index of the page. */
  to?: { id?: string; path: string };
}

export interface DrawingProps {
  /** Its class names. */
  look: string;
  /** What is to be seen, in a sentence. */
  label: string;
  things?: readonly Thing[];
  children: ReactNode;
}

export function Drawing({ look, label, things = [], children }: DrawingProps) {
  const leads = things.some(({ to }) => to);
  return (
    <div className={classes("gl-drawing", look)} role={leads ? "group" : "img"} aria-label={label}>
      {children}
    </div>
  );
}

/** A thing in its box. */
export const Box = ({ thing }: { thing: Thing }) => (
  <div className="gl-drawn-box">
    <Frame shape="box" seed={thing.key} />
    <Words thing={thing} />
  </div>
);

export const Words = ({ thing: { name, note, state, to } }: { thing: Thing }) => (
  <>
    {to ? (
      <Link {...(to.id ? { id: to.id, name } : { name })} to={to.path} look="alone" />
    ) : (
      <b>{name}</b>
    )}
    {note && <span className="gl-drawn-note">{note}</span>}
    {state && <State tone={state.tone}>{state.word}</State>}
  </>
);
