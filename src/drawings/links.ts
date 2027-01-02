// The links of a diagram. In excaliplant 1.16 every line of a box with a link is a link of its own, and
// its words are none. Here one of them gets the words as its name, for the keyboard and for screen
// readers. The others are for the mouse, and a press on the words goes to the box below them. Where the
// words are in a link, that is the one with the name and nothing is made up.
// Goes once excaliplant does it: https://github.com/grethel-labs/excaliplant/issues/200
const PART = "[data-excaliplant-key]";

const keyOf = (part: Element) =>
  `${part.getAttribute("data-excaliplant-kind")} ${part.getAttribute("data-excaliplant-key")}`;
const wordsOf = (node: Element) => node.textContent!.trim();

/** Called after every drawing; what it did before may still be there. */
export function tidyLinks(svg: SVGSVGElement) {
  const links = [...svg.querySelectorAll("a[href]")];
  for (const link of links) {
    // Outside of the app.
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
  }
  const boxes = new Map<string, Element[]>();
  for (const link of links) {
    const part = link.querySelector(PART) ?? link.closest(PART);
    // Those with states are looked after by excaliplant.
    if (!part || link.closest("[data-excaliplant-hook]")) continue;
    boxes.set(keyOf(part), [...(boxes.get(keyOf(part)) ?? []), link]);
  }
  for (const [key, all] of boxes) {
    const worded = all.filter(wordsOf);
    const first = worded.length > 0 ? null : all[0]!;
    for (const link of all) {
      const reached = first ? link === first : worded.includes(link);
      if (reached) {
        link.removeAttribute("tabindex");
        link.removeAttribute("aria-hidden");
      } else {
        link.setAttribute("tabindex", "-1");
        link.setAttribute("aria-hidden", "true");
      }
      if (link !== first) link.removeAttribute("aria-label");
    }
    if (!first) continue;
    const words = [...svg.querySelectorAll(`${PART} text`)].filter(
      (text) => !text.closest("a") && keyOf(text.closest(PART)!) === key,
    );
    for (const text of words) text.setAttribute("pointer-events", "none");
    first.setAttribute("aria-label", words.map(wordsOf).join(" ") || first.getAttribute("href")!);
  }
}
