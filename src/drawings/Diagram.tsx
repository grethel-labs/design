"use client";
// Any PlantUML source, drawn by excaliplant in the colours of the area. excaliplant is large and is
// loaded with the first diagram; an app that uses this entry installs it itself.
import type { DiagramHandle } from "@grethel-labs/excaliplant/live";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Area } from "../elements/area.ts";
import { useSay } from "../elements/parts/named.tsx";
import { Note } from "../elements/parts/Text.tsx";
import { tidyLinks } from "./links.ts";
import { drawnIn, useShades } from "./shades.ts";

export interface DiagramProps {
  /** PlantUML. It may come from a person: nothing in it is run or loaded. */
  source: string;
  /** What is to be seen, in a sentence. */
  label: string;
  /** Its width by its height. The room is kept while it loads. */
  ratio?: number;
}

const WIDE = 16 / 9;
/** No word gets smaller than this, in pixels. Where there is no room for that, the diagram scrolls. */
const READABLE = 12;
const load = () =>
  Promise.all([import("@grethel-labs/excaliplant"), import("@grethel-labs/excaliplant/live")]);

function keepReadable(svg: SVGSVGElement) {
  const sizes = [...svg.querySelectorAll("text")].map((text) =>
    Number.parseFloat(text.getAttribute("font-size") ?? ""),
  );
  const least = Math.min(...sizes.filter((size) => size > 0));
  const scale = Math.min(1, READABLE / least);
  const { width, height } = svg.viewBox.baseVal;
  svg.style.minWidth = `${Math.ceil(width * scale)}px`;
  svg.parentElement!.style.minHeight = `${Math.ceil(height * scale)}px`;
}

/** What scrolls has to be reached with the keyboard: the picture, which has a name, and not the place
 * around it, which some browsers would take. */
const reach = (svg: SVGSVGElement) => {
  const place = svg.parentElement!;
  const scrolls = place.scrollWidth > place.clientWidth;
  for (const [node, index] of [
    [svg, "0"],
    [place, "-1"],
  ] as const)
    if (scrolls) node.setAttribute("tabindex", index);
    else node.removeAttribute("tabindex");
};

export function Diagram({ source, label, ratio = WIDE }: DiagramProps) {
  const say = useSay();
  const place = useRef<HTMLDivElement>(null);
  const shown = useRef<DiagramHandle>(null);
  const [drawn, setDrawn] = useState(0);
  const [problem, setProblem] = useState("");
  const shades = useShades(place);
  // By hand only where the theme draws lines by hand.
  const sketch = Boolean(useContext(Area)?.theme.painters?.line);
  const aspectRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : WIDE;

  // By script: a strict Content-Security-Policy refuses a `style` attribute from a server.
  useLayoutEffect(() => {
    place.current!.style.aspectRatio = String(aspectRatio);
  }, [aspectRatio]);

  useEffect(
    () => () => {
      shown.current?.destroy();
      shown.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!shades) return undefined;
    let over = false;
    const draw = async () => {
      const [{ render }, { mountDiagram }] = await load();
      const result = await render(source, { ...drawnIn(shades), aspectRatio, sketch });
      if (over) return;
      // A source it does not understand gives no picture, or one without a word, and a warning nobody
      // would see. Goes once it is an error there:
      // https://github.com/grethel-labs/excaliplant/issues/201
      const [warning] = result.diagnostics;
      const { elements } = result.excalidraw;
      if (elements.length === 0 || (warning && !elements.some(({ type }) => type === "text")))
        throw new Error(warning?.message ?? "");
      if (shown.current) await shown.current.update(result);
      else {
        // It is made outside of the page, without its own style: the policy refuses that as well, and
        // diagram.css has the same.
        const apart = document.createElement("div");
        shown.current = mountDiagram(apart, result, { padding: 12, embedFont: false });
        const { svg } = shown.current;
        svg.querySelector("defs")?.remove();
        svg.removeAttribute("width");
        svg.removeAttribute("height");
        place.current!.append(svg);
      }
    };
    draw().then(
      () => {
        if (over) return;
        setProblem("");
        setDrawn((count) => count + 1);
      },
      (error: unknown) => {
        if (!over) setProblem(error instanceof Error ? error.message : String(error));
      },
    );
    return () => {
      over = true;
    };
  }, [source, aspectRatio, sketch, shades]);

  useLayoutEffect(() => {
    const svg = shown.current?.svg;
    if (!svg) return undefined;
    tidyLinks(svg);
    keepReadable(svg);
    // A picture hides what is in it from screen readers, so one with links is a group.
    svg.setAttribute("role", svg.querySelector("a[href], [tabindex]") ? "group" : "img");
    svg.setAttribute("aria-label", label);
    const sizes = new ResizeObserver(() => reach(svg));
    sizes.observe(svg.parentElement!);
    sizes.observe(svg);
    return () => sizes.disconnect();
  }, [drawn, label]);

  return (
    <div className="gl-diagram" aria-busy={drawn === 0 && !problem}>
      {problem && (
        <Note alert>
          {say("This diagram cannot be drawn.")} {problem}
        </Note>
      )}
      <div ref={place} className="gl-diagram-place" />
    </div>
  );
}
