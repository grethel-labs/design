// How full something is. The bar is a drawing and not a width in `style`, which a strict content security
// policy refuses in HTML that comes from a server.
import type { ElementState } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { useSay, type Named } from "./named.tsx";

/** From here on it is nearly full, and here full. */
const NEARLY = 0.75;
const FULL = 0.9;

export type MeterProps = Named & {
  name: string;
  /** Left out or null while nobody knows. */
  value?: number | null;
  max: number;
};

export function Meter({ id, name, value, max }: MeterProps) {
  const say = useSay();
  const known = typeof value === "number" && max > 0;
  const ratio = known ? Math.min(1, Math.max(0, value / max)) : 0;
  const text = known ? `${Math.round(ratio * 100)} %` : undefined;
  const state: ElementState = !known
    ? "empty"
    : ratio > FULL
      ? "problem"
      : ratio > NEARLY
        ? "warning"
        : "ok";
  const el = useElement(id ? { id, kind: "fact", name, value: text, state } : null, {
    shape: "pill",
  });
  if (!known)
    return (
      <div {...el} className="gl-meter" role="img" aria-label={`${name}: ${say("unknown")}`} />
    );
  const look = { problem: " gl-meter-bad", warning: " gl-meter-warn" }[state as string] ?? "";
  return (
    <div
      {...el}
      className={`gl-meter${look}`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
      aria-valuetext={text}
      aria-label={name}
    >
      <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
        <rect width={Math.round(ratio * 1000) / 10} height="1" />
      </svg>
    </div>
  );
}
