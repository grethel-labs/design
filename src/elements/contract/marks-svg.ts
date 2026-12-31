// A mark on a node of a drawing: a second copy of its outline behind it, wider, and the badge as two
// shapes of its own.
import type { MarkKind } from "../../contract/theme.ts";

const SVG = "http://www.w3.org/2000/svg";
const BADGES: Record<MarkKind, string> = {
  important: "→",
  edited: "•",
  missing: "?",
  problem: "!",
  new: "+",
  done: "✓",
};
const OWN = "[data-mark-part]";
/** What the outline is copied without: words, and HTML inside a drawing. */
const WORDS = "text, title, desc, script, foreignObject";
const DOES = /^(id|role|tabindex|focusable|autofocus|contenteditable|data-.*|aria-.*|on.*)$/i;

export const drawnBySvg = (node: Element): node is SVGGraphicsElement =>
  node instanceof SVGElement && node.ownerSVGElement !== null;

/** Whether the node can hold its copy and badge; a single shape has them beside it. */
const holds = (node: Element) => /^(g|a|switch)$/.test(node.localName);
export const behind = (node: Element, part: Element) =>
  holds(node) ? node.prepend(part) : node.before(part);
export const above = (node: Element, part: Element) =>
  holds(node) ? node.append(part) : node.after(part);

function make(name: string, attributes: Record<string, string> = {}, ...children: Element[]) {
  const made = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, value);
  made.append(...children);
  return made;
}

/** A part of a mark. A drawing may name itself in `data-drawing`; its own name for the part is then added
 * (`map-mark`), so that its style sheet reaches it. */
function part(node: Element, name: "mark" | "badge", kind: MarkKind, own: string) {
  const drawing = node.getAttribute("data-drawing");
  return make("g", {
    class: `${own} gl-mark-${kind}${drawing ? ` ${drawing}-${name}` : ""}`,
    ...(name === "mark" && { "data-kind": kind }),
    "data-mark-part": "",
    "aria-hidden": "true",
  });
}

/** The outline of a node once more, without its words. A node made of several parts of the drawing names
 * them with a selector in `data-outline`. */
function outline(node: SVGGraphicsElement): SVGElement {
  const named = node.getAttribute("data-outline");
  const parts = named
    ? [...node.ownerSVGElement!.querySelectorAll(named)]
    : holds(node)
      ? [...node.children].filter((child) => !child.matches(OWN))
      : [node];
  const copy = make("g");
  for (const each of parts) {
    const clone = each.cloneNode(true) as Element;
    clone.querySelectorAll(`${WORDS}, ${OWN}`).forEach((words) => words.remove());
    if (!clone.matches(WORDS)) copy.append(clone);
  }
  // Nothing that names the original: it would be found, styled or counted twice. And nothing that does
  // something: the copy is hidden from screen readers, so nobody may get to it with the keyboard.
  for (const each of copy.querySelectorAll("*"))
    for (const name of each.getAttributeNames())
      if (DOES.test(name) || (name.endsWith("href") && each.localName === "a"))
        each.removeAttribute(name);
  return copy;
}

export function copied(node: SVGGraphicsElement, kind: MarkKind): SVGElement {
  const under = part(node, "mark", kind, "gl-mark-svg");
  under.append(outline(node));
  if (kind === "problem") {
    // Double: a gap in the colour of the paper, and a thin line in it again.
    const gap = outline(node);
    const drawing = node.getAttribute("data-drawing");
    gap.setAttribute("class", `gl-mark-gap${drawing ? ` ${drawing}-gap` : ""}`);
    under.append(gap, outline(node));
  }
  behind(node, under);
  return under;
}

export function badge(node: SVGGraphicsElement, kind: MarkKind): SVGElement {
  const { x, y, width } = node.getBBox();
  const sign = part(node, "badge", kind, "gl-mark-badge");
  const own = holds(node) ? "" : `${node.getAttribute("transform") ?? ""} `;
  sign.setAttribute("transform", `${own}translate(${x + width}, ${y})`);
  const word = make("text", { "text-anchor": "middle", "dominant-baseline": "central" });
  word.textContent = BADGES[kind];
  sign.append(make("circle", { r: "12" }), word);
  above(node, sign);
  return sign;
}
