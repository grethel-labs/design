// Two questions only a person answers. The app shows them where and how it likes; it shows nothing while
// there is none.
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { viewOf } from "../../ports/routes.ts";
import type { Question } from "./actions.ts";
import type { Unsaved } from "./leave.ts";
import { usePage } from "./Page.tsx";
import type { ActionResult } from "./types.ts";

const none = () => null;

/** What an assistant wants to ask or test, until a person has answered. Without this hook somewhere in
 * the app such an action is refused. */
export function useQuestion():
  (Question & { answer: (yes: boolean) => Promise<ActionResult> }) | null {
  const page = usePage();
  // At once: the store below only listens a moment later, and `ready` may have answered by then.
  useLayoutEffect(() => page.watch(() => undefined), [page]);
  const question = useSyncExternalStore(page.watch, () => page.question, none);
  return question && { ...question, answer: page.answer };
}

/** Tells the page that something typed here is not sent yet. `stays` says at which addresses it is still
 * there; left out, those of the same page and `tab`. `values` is what is typed, where the count alone does not tell
 * that something new was. */
type Form = Omit<Unsaved, "stays"> & { stays?: Unsaved["stays"]; values?: string };

export function useUnsaved(form: Form) {
  const { forms, routes } = usePage();
  const signed = useRef<Unsaved>(null);
  const { count, summary, stays, drop, values } = form;
  const typed = useRef(values);
  const some = count > 0;
  useLayoutEffect(() => {
    if (!some) return undefined;
    const home = viewOf(routes.current());
    const mine: Unsaved = {
      count: 0,
      summary: "",
      stays: (address) => viewOf(address) === home,
      drop: () => undefined,
    };
    signed.current = mine;
    const leave = forms.add(mine);
    return () => {
      signed.current = null;
      leave();
    };
  }, [forms, routes, some]);
  useLayoutEffect(() => {
    const mine = signed.current;
    if (!mine) return;
    const news = mine.count !== count || mine.summary !== summary || typed.current !== values;
    typed.current = values;
    Object.assign(mine, { count, summary, drop, ...(stays && { stays }) });
    // Leaving has signed it out; what is typed after that counts again.
    if (news) forms.add(mine);
  });
}

export interface Leaving {
  /** How many values would be lost, and what each form says about its own. */
  count: number;
  summaries: string[];
  stay: () => void;
  leave: () => void;
}

/** A person is leaving while something is typed. Without this hook somewhere in the app nobody is asked,
 * except by the browser on reload and close. */
export function useLeaving(): Leaving | null {
  const { forms } = usePage();
  const [asked, setAsked] = useState<{ to: string; leave: () => void } | null>(null);
  useLayoutEffect(() => forms.asks((to, leave) => setAsked({ to, leave })), [forms]);
  // Looked at again when a form changes: it may be sent, or a value be set back, while it asks.
  const lost = useSyncExternalStore(
    forms.watch,
    () => (asked ? JSON.stringify(forms.lostAt(asked.to).map((f) => [f.count, f.summary])) : "[]"),
    () => "[]",
  );
  const left = JSON.parse(lost) as [number, string][];
  if (!asked || left.length === 0) return null;
  return {
    count: left.reduce((sum, [count]) => sum + count, 0),
    summaries: left.map(([, summary]) => summary),
    stay: () => setAsked(null),
    leave: () => {
      setAsked(null);
      asked.leave();
    },
  };
}
