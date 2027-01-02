// What an area knows about its colours, and how they get to its node.
import { createContext, useLayoutEffect } from "react";
import { colourProperties } from "../contract/css.ts";
import type { Chosen, Colours } from "../contract/palette.ts";
import type { Theme } from "../contract/theme.ts";

export interface Standing {
  theme: Theme;
  /** What was chosen for it, for the areas inside. */
  chosen: Chosen | null;
  /** All colours as they are shown. */
  colours: Colours;
}

/** The area around, where its theme says its colours. */
export const Area = createContext<Standing | null>(null);

/** Gives a node these colours, or none of its own. By script and not as a `style` attribute: a strict
 * Content-Security-Policy refuses that in a page from a server. */
export function useWear(node: () => HTMLElement | null, colours: Colours | null) {
  useLayoutEffect(() => {
    const at = node();
    if (!at || !colours) return undefined;
    const given = colourProperties(colours);
    for (const [name, value] of given) at.style.setProperty(name, value);
    return () => {
      for (const [name] of given) at.style.removeProperty(name);
    };
    // `node` only reads a ref or the document.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [colours]);
}
