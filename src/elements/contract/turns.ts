// A page appears from the top down: while something on it still waits for its first data, what stands after
// it is there already (and asks for its own data) but is not drawn, so nothing that a person can press
// moves away. Nobody reaches what is not drawn: it is out of the keyboard's way, not read out, and not in
// the index of the page.
//
// What waits says so with `<Loading />`; a part that draws nothing until its data is there puts
// `<Waits on={…} />` in its place. What was drawn once stays, and after ten seconds nothing is held back.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { pathOf } from "../../ports/routes.ts";
import { usePage } from "./Page.tsx";
import { LATER, LOADING } from "./view.ts";

/** How long a page holds back what stands below, for all its parts together, in milliseconds. */
const PATIENCE = 10_000;
/** What this file holds back; a dialog that goes out says the same of itself. */
const HELD = `[${LATER}]:not(dialog)`;

/** Whether a person could see it: not in a closed group, and its box takes room. By hand:
 * `checkVisibility` is missing in Safari before 17.4. */
const seen = (node: Element) =>
  !node.closest("details:not([open]) > :not(summary)") &&
  node.parentElement!.getClientRects().length > 0;

/** Hold back one part, and say whether it was. An empty place where news is read out later
 * (`data-announces`) is never held: a screen reader only says what comes into a place it already knows.
 * What surrounds it is held part by part, each time: it is drawn itself while parts of it wait. */
function hold(node: Element, drawn: WeakSet<Element>): boolean {
  if (node.matches("dialog, [data-announces]")) return false;
  if (node.querySelector("[data-announces]"))
    return [...node.children].map((child) => hold(child, drawn)).includes(true);
  if (drawn.has(node) || node.contains(document.activeElement)) return false;
  node.setAttribute(LATER, "");
  return true;
}

/** Hide what has never been drawn and stands after the first thing that waits. `added`: what is new since
 * the last time, if that is known. */
function arrange(
  root: Element,
  drawn: WeakSet<Element>,
  open: boolean,
  added?: Element[],
): boolean {
  const before = root.querySelectorAll(HELD);
  for (const node of before) node.removeAttribute(LATER);
  // What waits in a dialog or in a closed group holds nothing back.
  const first = open
    ? undefined
    : [...root.querySelectorAll(LOADING)].find((node) => !node.closest("dialog") && seen(node));
  // Nothing waits and nothing was held back: only what is new has to be remembered. A page changes often
  // (words that are typed, live values), and must not be read through each time.
  if (!first && !before.length && added) {
    for (const node of added) {
      drawn.add(node);
      for (const inner of node.querySelectorAll("*")) drawn.add(inner);
    }
    return false;
  }
  let holding = false;
  // A row whose things move each other waits as a whole.
  const row = first?.parentElement!.closest("[data-together]");
  const together = row && !drawn.has(row) ? row : null;
  if (together) {
    together.setAttribute(LATER, "");
    holding = true;
  }
  for (let node = together ?? first; node && node !== root; node = node.parentElement!)
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling)
      holding = hold(next, drawn) || holding;
  for (const node of root.querySelectorAll("*")) if (!node.closest(HELD)) drawn.add(node);
  return holding;
}

/** For the one box the pages of an app stand in. The path of the address names the page, unless `page`
 * does: another page forgets what was drawn. Every new address starts the ten seconds anew. */
export function useTurns(box: RefObject<HTMLElement | null>, page?: string) {
  const view = usePage();
  const { routes } = view;
  const address = useSyncExternalStore(routes.watch, routes.current, () => "");
  const name = page ?? pathOf(address);
  const drawn = useRef({ name, nodes: new WeakSet<Element>() });
  const [holding, setHolding] = useState(false);

  useLayoutEffect(() => {
    const root = box.current!;
    if (drawn.current.name !== name) drawn.current = { name, nodes: new WeakSet() };
    let open = false;
    const run = (added?: Element[]) => setHolding(arrange(root, drawn.current.nodes, open, added));
    // Told before the browser draws what React has just put there.
    const watch = new MutationObserver((records) =>
      run(records.flatMap((one) => [...one.addedNodes].filter((node) => node instanceof Element))),
    );
    watch.observe(root, { childList: true, subtree: true });
    run();
    const patience = setTimeout(() => {
      open = true;
      run();
    }, PATIENCE);
    return () => {
      watch.disconnect();
      clearTimeout(patience);
    };
  }, [box, name, address]);

  // Nobody is told the page is ready while a part of it is still to come.
  useEffect(() => (holding ? view.hold() : undefined), [view, holding]);
}
