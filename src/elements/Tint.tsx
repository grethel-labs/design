// A colour for one element, or a few: its buttons, links, bars and what is chosen in it. The ground, the
// text and the states stay those of the area, so the theme does not fall apart.
import { useContext, useMemo, useRef, type ReactNode } from "react";
import { accentOn } from "../contract/palette.ts";
import { Area, useWear } from "./area.ts";

export interface TintProps {
  /** `#rrggbb`. What cannot be read here is moved to the nearest tone that can. Anything else, or nothing:
   * the colour of the area. */
  colour: string | null | undefined;
  /** It stands in a line of text. */
  inline?: boolean;
  children: ReactNode;
}

export function Tint({ colour, inline, children }: TintProps) {
  const node = useRef<HTMLElement>(null);
  const area = useContext(Area);
  if (!area)
    throw new Error("<Tint> needs a <Design> around it, with a theme that says its colours.");
  const standing = useMemo(
    () => (colour ? { ...area, colours: accentOn(area.colours, colour).colours } : area),
    [area, colour],
  );
  useWear(() => node.current, standing.colours === area.colours ? null : standing.colours);
  const Node = inline ? "span" : "div";
  return (
    <Area value={standing}>
      <Node ref={node as never} className="gl-tint" data-gl-tint="">
        {children}
      </Node>
    </Area>
  );
}
