// Asks a theme for strokes and turns them into SVG. What a theme returns is checked first: it may
// hold path data and nothing else.
import type { Stroke } from "../contract/theme.ts";

const SVG = "http://www.w3.org/2000/svg";
const PARTS: readonly string[] = ["line", "hatch", "fill"];
const PATH = /^\s*[Mm][MmLlHhVvCcSsQqTtAaZzEe\d\s,.+-]*$/;
/** Of all strokes of one drawing together. The longest of our own have about 60,000. */
const LONGEST = 200_000;

/** The strokes, when all of them are path data. */
export function checked(strokes: unknown): readonly Stroke[] {
  if (!Array.isArray(strokes)) throw new TypeError("A painter returns a list of strokes.");
  let length = 0;
  return strokes.map((stroke: Partial<Stroke> | null) => {
    const { part, d } = stroke ?? {};
    if (!PARTS.includes(part!)) throw new TypeError(`A stroke has no part "${String(part)}".`);
    if (typeof d !== "string") throw new TypeError("A stroke needs path data.");
    length += d.length + 1;
    if (length > LONGEST) throw new RangeError(`A drawing has more than ${LONGEST} characters.`);
    if (!PATH.test(d)) throw new TypeError(`This is no path data: ${d.slice(0, 60)}`);
    return { part: part!, d };
  });
}

/** An empty picture for the strokes. */
export function canvas(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "gl-ink");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("preserveAspectRatio", "none");
  return svg;
}

/** Marks whose outline is dashed or dotted by CSS. */
const BROKEN = ["missing", "new"];

/** `mark`: the kind of mark, when it is one. */
export function fill(svg: SVGSVGElement, strokes: readonly Stroke[], mark?: string) {
  const whole = mark === undefined || BROKEN.includes(mark);
  svg.replaceChildren(...(whole ? strokes.map(pathOf) : pieces(strokes)));
}

function pathOf({ part, d }: Stroke): SVGPathElement {
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("class", `gl-ink-${part}`);
  path.setAttribute("d", d);
  return path;
}

/** The outline cut into its pieces, so that CSS can draw one after the other: `--gl-i` of `--gl-n`,
 * each as long as 1. A piece that starts with a relative move depends on the one before it. */
function pieces(strokes: readonly Stroke[]): SVGPathElement[] {
  const outline = strokes.filter(({ part }) => part === "line");
  const lines = outline.flatMap(({ d }) => (d.includes("m") ? [d] : d.trim().split(/(?=M)/)));
  return [
    ...strokes.filter(({ part }) => part !== "line").map(pathOf),
    ...lines.map((d, i) => {
      const path = pathOf({ part: "line", d });
      path.setAttribute("pathLength", "1");
      path.style.setProperty("--gl-i", String(i));
      path.style.setProperty("--gl-n", String(lines.length));
      return path;
    }),
  ];
}
