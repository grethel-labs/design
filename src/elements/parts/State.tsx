// The state of something in one word, with a sign: the colour only repeats it.
import type { ReactNode } from "react";

/** `idle`: neither good nor bad. `plain`: without a sign. */
export type Tone = "ok" | "warn" | "bad" | "info" | "idle" | "plain";

/** What is a sign already ("✓") gets no second one. */
const isSign = (children: ReactNode) => typeof children === "string" && children.length === 1;

export function State({ tone = "idle", children }: { tone?: Tone; children: ReactNode }) {
  const look = isSign(children) ? `${tone} gl-state-signed` : tone;
  return (
    <span className={look === "idle" ? "gl-state" : `gl-state gl-state-${look}`}>{children}</span>
  );
}
