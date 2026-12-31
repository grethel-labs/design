// Words that appear as if typed, only in themes that type (`--gl-typing: 1`).
import { reduced } from "./motion.ts";

/** In milliseconds: per letter, and within what times whatever the length. */
const LETTER = 9;
const LEAST = 400;
const MOST = 800;
/** A click or a key shows the rest; so does a page nobody sees. */
const SKIP = ["pointerdown", "keydown", "visibilitychange"] as const;
const NAME = "gl-untyped";
/** Things that show more than their letters (a dot, a frame): not seen until they are reached. */
const FRAMED = "li, code, pre, a, hr, svg";

const types = (node: Element) =>
  !reduced() &&
  !document.hidden &&
  getComputedStyle(node).getPropertyValue("--gl-typing").trim() === "1";

/** Calls `show` with how many letters are there, from `from` to `letters`; with all of them at once where
 * nothing is typed. `more`: they are added to words that are being typed, and keep nobody waiting longer.
 * Returns what shows the rest. */
export function count(
  node: Element,
  letters: number,
  show: (count: number) => void,
  { from = 0, more = false } = {},
): () => void {
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const what of SKIP) document.removeEventListener(what, all, true);
  };
  const all = () => {
    stop();
    show(letters);
  };
  if (from >= letters || !types(node)) {
    show(letters);
    return stop;
  }
  show(from);
  const start = performance.now();
  const time = Math.min(MOST, Math.max(more ? 0 : LEAST, (letters - from) * LETTER));
  const step = () => {
    const part = (performance.now() - start) / time;
    if (part >= 1) return all();
    show(from + Math.floor(part * (letters - from)));
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  for (const what of SKIP) document.addEventListener(what, all, true);
  return stop;
}

/** Types what an element already holds, also with bold words, lists and links in it. The text itself is
 * never touched: what is not typed yet is painted transparent with the highlights of CSS, so nothing moves
 * and a reader has all of it from the start. Returns what stops it and shows everything. Without support in
 * the browser everything is there at once. */
export function typeOut(root: HTMLElement): () => void {
  if (typeof Highlight === "undefined" || !CSS.highlights || !types(root)) return () => undefined;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const pieces: { node: Text; from: number }[] = [];
  let letters = 0;
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    pieces.push({ node, from: letters });
    letters += node.length;
  }
  if (!letters) return () => undefined;
  const { DOCUMENT_POSITION_FOLLOWING: AFTER } = Node;
  const reached = (node: Element) =>
    pieces.find(
      (piece) => node.contains(piece.node) || node.compareDocumentPosition(piece.node) & AFTER,
    )?.from ?? letters;
  const framed = [...root.querySelectorAll(FRAMED)].map((node) => ({ node, from: reached(node) }));
  const rest = document.createRange();
  let hidden = CSS.highlights.get(NAME);
  if (!hidden) CSS.highlights.set(NAME, (hidden = new Highlight()));
  const done = () => {
    hidden.delete(rest);
    for (const { node } of framed) node.removeAttribute("data-gl-untyped");
    delete root.dataset.glTyping;
  };
  hidden.add(rest);
  root.dataset.glTyping = "";
  const stop = count(root, letters, (now) => {
    if (now >= letters) return done();
    const piece = pieces.findLast(({ from }) => from <= now)!;
    rest.setStart(piece.node, Math.min(piece.node.length, now - piece.from));
    rest.setEnd(root, root.childNodes.length);
    for (const { node, from } of framed) node.toggleAttribute("data-gl-untyped", from >= now);
  });
  return () => {
    stop();
    done();
  };
}
