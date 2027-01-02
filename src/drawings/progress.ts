import { useSay } from "../elements/parts/named.tsx";

/** How far something is. */
export interface HowFar {
  done: number;
  total: number;
  /** What it is about: "Copies checked". */
  label: string;
}

/** `done` and `total` as whole numbers that fit together. */
export function counted({ done, total }: Pick<HowFar, "done" | "total">) {
  const whole = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);
  const all = whole(total);
  return { total: all, done: Math.min(all, whole(done)) };
}

/** The sentence of a drawing that says how far something is. */
export function useHowFar({ label, ...rest }: HowFar): string {
  const say = useSay();
  const words: Record<string, string | number> = { label, ...counted(rest) };
  return say("{label}: {done} of {total}").replace(/\{(label|done|total)\}/g, (_, name: string) =>
    String(words[name]),
  );
}
