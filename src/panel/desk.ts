// What all parts of a panel share: the way to the service, and what a press does.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ActionResult } from "../elements/contract/types.ts";
import { useSay } from "../elements/parts/named.tsx";
import type { Connection, Panel, PanelWords } from "./types.ts";

export type Press =
  | { effect: "look"; onPress: () => unknown }
  | { effect: "change"; onPress: () => Promise<ActionResult> };

export interface DeskProps {
  panel: Panel;
  connection: Connection;
  /** For dates and numbers; the browser's unless given. */
  lang?: string;
  words: PanelWords;
  /** The element whose press is under way. */
  busy: string | null;
  /** What went wrong with the last press, and in which part. */
  failed: { part: string; reason: string } | null;
  /** Whether there is such an action, it changes something, and this person may. */
  may: (action: string) => boolean;
  /** Runs an action with this input. `by`: the element that was pressed, `part`: where it stands. */
  run: (
    action: string,
    input: Record<string, unknown>,
    from: { by: string; part: string },
  ) => Promise<ActionResult>;
  /** What a button does: asks for the input first, unless it has all of it. */
  press: (
    action: string,
    given: Record<string, unknown>,
    from: { by: string; part: string },
  ) => Press;
}

export const Desk = createContext<DeskProps | null>(null);

/** A service may fail without a word. */
export const reasonOf = (error: unknown) =>
  (error instanceof Error ? error.message : typeof error === "string" ? error : "").trim();

interface Read {
  of: object;
  got: boolean;
  data?: unknown;
  error: string | null;
}

/** What a source gives, read again when something changed. What was there stays until then. */
export function useSource(source: string | null | undefined) {
  const { connection } = useContext(Desk)!;
  const broken = useBroken();
  // Another source or another service starts with nothing.
  const of = useMemo(() => ({ connection, source }), [connection, source]);
  const [read, setRead] = useState<Read | null>(null);
  useEffect(() => {
    if (!source) return undefined;
    const stop = new AbortController();
    let [asking, again] = [false, false];
    // One at a time: however often something changes, a slow service is asked once more and not ten times.
    const ask = async () => {
      if (asking) {
        again = true;
        return;
      }
      asking = true;
      do {
        again = false;
        try {
          const data = await connection.read(source, stop.signal);
          if (!stop.signal.aborted) setRead({ of, got: true, data, error: null });
        } catch (error) {
          const reason = reasonOf(error) || broken;
          if (!stop.signal.aborted)
            setRead((last) => ({ of, got: false, ...(last?.of === of && last), error: reason }));
        }
      } while (again && !stop.signal.aborted);
      asking = false;
    };
    void ask();
    const unwatch = connection.watch?.(() => void ask());
    return () => {
      stop.abort();
      unwatch?.();
    };
  }, [connection, source, of, broken]);
  const now = read?.of === of ? read : null;
  return { got: now?.got ?? false, data: now?.data, error: now?.error ?? null };
}

export const useBroken = () => useSay()("The service did not answer as agreed.");
