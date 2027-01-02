// The colours of the area, handed to excaliplant as its theme. They are read from the page, so there is
// no second list of colours, and they are read again when the area gets others.
import { useEffect, useState, type RefObject } from "react";
import { toLch } from "../contract/colour.ts";

const NAMES = ["card", "fg", "muted", "line2", "note"] as const;
type Shades = Record<(typeof NAMES)[number], string>;
/** What decides the colours of an area: its theme, light or dark, and colours of its own. */
const DECIDES = ["data-gl-theme", "data-gl-scheme", "style"];

function read(node: Element): string {
  const style = getComputedStyle(node);
  return JSON.stringify(
    Object.fromEntries(
      NAMES.map((name) => [name, style.getPropertyValue(`--gl-${name}`).trim()] as const),
    ),
  );
}

/** The colours where the node stands, as a text that only changes with them; empty before it is there. */
export function useShades(place: RefObject<Element | null>): string {
  const [shades, setShades] = useState("");
  useEffect(() => {
    const node = place.current!;
    const look = () => setShades(read(node));
    look();
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", look);
    const watcher = new MutationObserver(look);
    // Only what stands around it, and not every change of the page.
    for (let at: Element | null = node.parentElement; at; at = at.parentElement)
      watcher.observe(at, { attributes: true, attributeFilter: DECIDES });
    return () => {
      dark.removeEventListener("change", look);
      watcher.disconnect();
    };
  }, [place]);
  return shades;
}

/** The colours as excaliplant takes them. */
export function drawnIn(shades: string) {
  const { card, fg, muted, line2, note } = JSON.parse(shades) as Shades;
  const role = (name: string, fill: string, stroke: string, text = fg) => ({
    [`roles.${name}.fill`]: fill,
    [`roles.${name}.stroke`]: stroke,
    [`roles.${name}.text`]: text,
  });
  return {
    // Its own colours show where a diagram has more of them than an area.
    theme: toLch(card)[0] < 0.5 ? "grethel-labs-dark" : "grethel-labs-light",
    themeColors: {
      "canvas.background": card,
      "canvas.surface": card,
      "colors.ink": fg,
      "colors.muted": muted,
      ...role("default", card, line2),
      ...role("node", card, fg),
      ...role("component", card, fg),
      ...role("cloud", card, fg),
      ...role("card", card, fg),
      ...role("package", card, line2, muted),
      ...role("note", note, line2),
      "roles.edge.stroke": line2,
      "roles.edge.text": fg,
      ...role("edge-label", card, card),
    },
  };
}
