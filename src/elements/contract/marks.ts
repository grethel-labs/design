// Shows marks on the nodes of the document: one attribute and one underlay for each element, as its
// first child. React does not own that node and is not told.
import type { MarkKind } from "../../contract/theme.ts";
import { DRAWN } from "../../paint/easel.ts";
import { enter } from "../motion.ts";
import { above, badge, behind, copied, drawnBySvg } from "./marks-svg.ts";
import type { Mark, Shape } from "./types.ts";
import { sentence } from "./words.ts";

/** So many marks set at once come in with a movement; more than that are simply there. */
const MOVING = 12;
/** The word for each kind, in English; the page translates it. */
export const WORDS: Record<MarkKind, string> = {
  important: "Important",
  edited: "Edited",
  missing: "Missing",
  problem: "Problem",
  new: "New",
  done: "Done",
};
/** Elements that cannot hold a node. */
const HOLLOW = /^(INPUT|SELECT|TEXTAREA|IMG|VIDEO|CANVAS|IFRAME)$/;

interface Shown {
  marks: Mark[];
  text: string;
  under: Element | null;
  /** Only on a node of a drawing; elsewhere CSS shows it. */
  badge: Element | null;
  words: HTMLElement | null;
  title: boolean;
}

const shown = new Map<Element, Shown>();
/** Marked just now; the words and the edge of the screen follow in the next frame. */
const fresh = new Set<Element>();
/** How much of a frame that may take, in milliseconds. */
const FRAME = 6;

/** Show these marks on the node (the first is the one that is drawn), or none. */
export function show(node: Element, id: string, marks: Mark[], say: (text: string) => string) {
  const before = shown.get(node);
  const [first] = marks;
  if (!first) {
    if (before) take(node, before);
    return;
  }
  const { kind } = first;
  const text = marks
    .map((m) => (m.why ? `${say(WORDS[m.kind])}: ${m.why}` : say(WORDS[m.kind])))
    .join(" ");
  if (before && before.marks[0]!.kind === kind) Object.assign(before, { marks, text });
  else {
    if (before) forget(before);
    const { words = null, title = false } = before ?? {};
    const under = drawnBySvg(node) ? copied(node, kind) : underlay(node, id, kind);
    shown.set(node, { marks, text, words, title, under, badge: null });
  }
  node.setAttribute("data-mark", kind);
  if (fresh.add(node).size === 1) requestAnimationFrame(settle);
}

/** What a mark needs besides being seen, a few at a time. */
function settle() {
  const end = performance.now() + FRAME;
  for (const node of fresh) {
    if (performance.now() > end) {
      requestAnimationFrame(settle);
      return;
    }
    fresh.delete(node);
    const mine = shown.get(node);
    if (!mine) continue;
    mine.words ??= sentence();
    mine.words.textContent = mine.text;
    if (drawnBySvg(node)) mine.badge ??= badge(node, mine.marks[0]!.kind);
    else if (mine.under) (edges ??= watchEdges()).observe(mine.under);
    keep(node);
  }
}

/** Put back what a render of React has taken away: it writes the text and the attributes of its own nodes. */
export function keep(node: Element) {
  const mine = shown.get(node);
  if (!mine) return;
  const { words, under, badge: sign } = mine;
  const { kind } = mine.marks[0]!;
  if (node.getAttribute("data-mark") !== kind) node.setAttribute("data-mark", kind);
  if (words) {
    const told = toldOn(node);
    const described = told.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
    if (!described.includes(words.id))
      told.setAttribute("aria-describedby", [...described, words.id].join(" ").trim());
    if (mine.title || !node.hasAttribute("title")) {
      mine.title = true;
      if (node.getAttribute("title") !== mine.text) node.setAttribute("title", mine.text);
    }
  }
  const holder = holderOf(node);
  if (under && holder && under.parentNode !== holder) holder.prepend(under);
  if (under && drawnBySvg(node) && !under.isConnected) behind(node, under);
  if (sign && !sign.isConnected) above(node, sign);
}

function take(node: Element, mine: Shown) {
  const { words, title } = mine;
  forget(mine);
  words?.remove();
  shown.delete(node);
  fresh.delete(node);
  node.removeAttribute("data-mark");
  node.removeAttribute("data-mark-edge");
  if (title) node.removeAttribute("title");
  const told = toldOn(node);
  const left = told
    .getAttribute("aria-describedby")
    ?.split(/\s+/)
    .filter((id) => id !== words?.id)
    .join(" ");
  if (left) told.setAttribute("aria-describedby", left);
  else told.removeAttribute("aria-describedby");
}

/** Where a screen reader hears the sentence: on the element, or on the native control inside
 * one that is drawn around it (`data-around`). */
const toldOn = (node: Element) =>
  (node.hasAttribute("data-around") && node.querySelector("input, select, textarea, a, button")) ||
  node;

/** Where the underlay goes: the element, the first cell of a table row, or nowhere (a bare
 * field is outlined by CSS, a node of a drawing by marks-svg.ts). */
function holderOf(node: Element): Element | null {
  if (!(node instanceof HTMLElement) || HOLLOW.test(node.tagName)) return null;
  return node instanceof HTMLTableRowElement ? (node.cells[0] ?? null) : node;
}

/** A place the theme may draw in (src/paint). Until it does, marks.css outlines it. */
function underlay(node: Element, id: string, kind: MarkKind): HTMLElement | null {
  const holder = holderOf(node);
  if (!holder) return null;
  const under = document.createElement("span");
  const shape = (node.getAttribute("data-shape") ?? "box") as Shape;
  under.className = `gl-mark gl-mark-${kind} gl-mark-as-${shape}`;
  under.setAttribute("aria-hidden", "true");
  Object.assign(under.dataset, { glMark: kind, glShape: shape, glSeed: id });
  // It comes in once more when it is drawn for the first time, perhaps only after scrolling there.
  if (fresh.size < MOVING && enter(under))
    under.addEventListener(DRAWN, () => enter(under), { once: true });
  holder.prepend(under);
  return under;
}

function forget({ under, badge: sign }: Shown) {
  if (under) edges?.unobserve(under);
  under?.remove();
  sign?.remove();
}

// --- the edge of the screen ----------------------------------------------------------

let edges: IntersectionObserver | null = null;

/** Tells marks at the right edge of the screen to stay inside, without asking for the layout. */
function watchEdges() {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, boundingClientRect } of entries) {
      const at = target.hasAttribute("data-edge");
      // Once it stays inside it ends 5 px earlier; the badge needs 9 px beside the element.
      const over =
        boundingClientRect.right + (at ? 5 : 0) + 9 > document.documentElement.clientWidth;
      if (over === at) continue;
      target.toggleAttribute("data-edge", over);
      (target.closest("[data-mark]") ?? target).toggleAttribute("data-mark-edge", over);
    }
  });
  addEventListener("resize", () => {
    for (const { under } of shown.values())
      if (under) {
        observer.unobserve(under);
        observer.observe(under);
      }
  });
  return observer;
}
