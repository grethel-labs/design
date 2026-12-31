// One thing the page knows: a name and a value. `Facts` holds a list of them.
import type { KeyboardEvent, ReactNode } from "react";
import type { AnySpec, ElementState } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import type { Data, Named } from "./named.tsx";

export const Facts = ({ children }: { children: ReactNode }) => (
  <dl className="gl-facts">{children}</dl>
);

export type FactProps = Named &
  Data & {
    /** The value as text, for the index. */
    value?: string;
    state?: ElementState;
    /** How the value is shown; as its text unless given. */
    children?: ReactNode;
  };

export function Fact({ id, name, value, state, children = value, ...data }: FactProps) {
  const spec: AnySpec | null = id ? { id, kind: "fact", name: name!, value, state } : null;
  return (
    <div {...data} {...useElement(spec, { shape: "row" })} className="gl-fact">
      <Frame shape="row" />
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export type BigFactProps = FactProps & {
  hint?: ReactNode;
  /** It leads to more. */
  onOpen?: () => void;
};

/** One number that says it all, in a box of its own. */
export function BigFact(props: BigFactProps) {
  const { id, name, value, state, hint, onOpen, children = value, ...data } = props;
  const said = { id: id!, name: name!, value, state };
  const open = async () => (onOpen?.(), { ok: true as const });
  const spec: AnySpec = onOpen
    ? {
        ...said,
        kind: "link",
        share: "value",
        actions: [{ name: "open", effect: "look", run: open }],
      }
    : { ...said, kind: "fact" };
  const link = onOpen && {
    role: "link",
    tabIndex: 0,
    onClick: onOpen,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter") onOpen();
    },
  };
  return (
    <div {...data} {...useElement(id ? spec : null)} {...link} className="gl-card gl-big">
      <Frame shape="box" />
      <span className="gl-sub">{name}</span>
      <span className="gl-big-value">{children}</span>
      {hint && <span className="gl-sub">{hint}</span>}
    </div>
  );
}
