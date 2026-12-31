// A part of a page with a heading: the box things stand in.
import type { ReactNode } from "react";
import type { ElementState } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { classes, Within, type Data, type Named } from "./named.tsx";

export type SectionProps = Named &
  Data & {
    /** What stands in the heading; the name unless given. `false`: no heading. */
    title?: ReactNode;
    /** The level of the heading on its page. */
    level?: 2 | 3 | 4;
    sub?: ReactNode;
    /** What stands beside the heading. */
    action?: ReactNode;
    state?: ElementState;
    /** The content reaches the outline: a table, a list. */
    flush?: boolean;
    /** The most important one of a page, once. */
    main?: boolean;
    children: ReactNode;
  };

export function Section(props: SectionProps) {
  const {
    id,
    name,
    title = name,
    level = 2,
    sub,
    action,
    state,
    flush,
    main,
    children,
    ...data
  } = props;
  const el = useElement(id ? { id, kind: "section", name: name!, state } : null);
  const Heading = `h${level}` as const;
  return (
    <section {...data} {...el} className={classes("gl-card", main && "gl-card-main")}>
      <Frame shape="box" />
      <Within of={id}>
        {title && (
          <header className="gl-card-head">
            {sub ? (
              <div>
                <Heading>{title}</Heading>
                <div className="gl-sub">{sub}</div>
              </div>
            ) : (
              <Heading>{title}</Heading>
            )}
            {action}
          </header>
        )}
        <div className={classes("gl-card-body", flush && "gl-card-flush")}>{children}</div>
      </Within>
    </section>
  );
}
