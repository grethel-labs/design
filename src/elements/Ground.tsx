// A pattern behind what stands in it: the whole page or a part of it. It only decorates.
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { checkedPattern, patterned, seedOf, SQUARE, type Pattern } from "../contract/pattern.ts";
import { Area, useWear } from "./area.ts";
import { classes } from "./parts/named.tsx";

export interface GroundProps {
  /** One from `@grethel-labs/design/patterns` or your own. Without one the ground stays empty. */
  pattern?: Pattern | null;
  /** The same seed gives the same picture everywhere. A text does as well: the id of the app. */
  seed?: number | string;
  /** From 1, few and large, to 5, many and small. */
  density?: number;
  /** From 0 to 100. At 100 it is as strong as the text on it can bear. */
  strength?: number;
  /** It lies behind the whole page and stays where it is while the page scrolls. */
  page?: boolean;
  children?: ReactNode;
}

const SVG = "http://www.w3.org/2000/svg";
type Picture = ReturnType<typeof checkedPattern>;
/** What has been drawn lately, so the same ground on another page costs nothing. */
const kept = new WeakMap<Pattern, Map<string, Picture>>();
const KEPT = 24;

function picture(pattern: Pattern, seed: number, density: number): Picture {
  const mine = kept.get(pattern) ?? new Map<string, Picture>();
  kept.set(pattern, mine);
  const key = `${seed}/${density}`;
  let found = mine.get(key);
  if (!found) {
    try {
      found = checkedPattern(pattern.draw({ seed, density, ...SQUARE }));
    } catch (error) {
      console.error(`The pattern "${pattern.name}" could not draw.`, error);
      found = [];
    }
  }
  // The one asked for last is the last to go.
  mine.delete(key);
  mine.set(key, found);
  if (mine.size > KEPT) mine.delete(mine.keys().next().value!);
  return found;
}

function put(place: Element, strokes: Picture) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${SQUARE.width} ${SQUARE.height}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("focusable", "false");
  for (const { part, d, width, blunt } of strokes) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("class", `gl-ground-${part}`);
    path.setAttribute("d", d);
    path.setAttribute("stroke-width", String(Math.round(width * 10) / 10));
    if (blunt) path.setAttribute("stroke-linecap", "butt");
    svg.append(path);
  }
  place.replaceChildren(svg);
}

const whole = (value: number, least: number, most: number, other: number) =>
  Number.isFinite(value) ? Math.min(most, Math.max(least, Math.round(value))) : other;

export function Ground(props: GroundProps) {
  const { pattern, seed = 0, density = 3, strength = 60, page, children } = props;
  const box = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLSpanElement>(null);
  const area = useContext(Area);
  if (pattern && !area)
    throw new Error("<Ground> needs a <Design> around it, with a theme that says its colours.");
  const given = typeof seed === "string" ? seedOf(seed) : whole(seed, 0, 2 ** 32 - 1, 0);
  const dense = whole(density, 1, 5, 3);
  const shown = useMemo(
    () => (area && pattern ? patterned(area.colours, strength) : null),
    [area, pattern, strength],
  );
  const inside = useMemo(
    () => (area && shown ? { ...area, colours: shown.colours } : area),
    [area, shown],
  );
  useWear(() => box.current, shown?.colours ?? null);
  const ink = area?.colours.accent;
  useLayoutEffect(() => {
    const { style } = place.current!;
    if (!shown || !ink) return;
    const { light, dark } = shown.strength;
    style.setProperty("--gl-ground-strength", `var(--gl-light, ${light}) var(--gl-dark, ${dark})`);
    // The strokes keep the colour of the area, also where the text on them had to be moved.
    style.setProperty(
      "--gl-ground-ink",
      `var(--gl-light, ${ink.light}) var(--gl-dark, ${ink.dark})`,
    );
  }, [shown, ink]);

  // Drawn when it comes near the screen, and not at all where it is not shown.
  useEffect(() => {
    const at = place.current!;
    if (!pattern) {
      at.replaceChildren();
      return undefined;
    }
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        near.disconnect();
        put(at, picture(pattern, given, dense));
      },
      { rootMargin: "300px" },
    );
    near.observe(at);
    return () => near.disconnect();
  }, [pattern, given, dense]);

  return (
    <div ref={box} className={classes("gl-ground", page && "gl-ground-page")} data-gl-tint="">
      <span ref={place} className="gl-ground-place" aria-hidden="true" />
      <Area value={inside}>{children}</Area>
    </div>
  );
}
