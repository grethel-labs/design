// What stands where a page has nothing to show yet, or nothing at all.
import type { ReactNode } from "react";
import { useSay } from "./named.tsx";

const words = (children: ReactNode) =>
  typeof children === "string" ? <p>{children}</p> : children;

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="gl-empty">{words(children)}</div>
);

/** While it stands there, `page.ready()` waits. */
export function Loading({ children }: { children?: ReactNode }) {
  const say = useSay();
  return (
    <div className="gl-loading" role="status">
      {words(children ?? say("Loading …"))}
    </div>
  );
}

/** Stands where something comes later: what follows is drawn once it is there (contract/turns.ts). */
export const Waits = ({ on }: { on: boolean }) => (on ? <Loading /> : null);
