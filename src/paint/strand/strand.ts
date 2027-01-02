// The Knotenstrang in a page: measures the area and its taps, asks `plan` and draws what is near
// the screen. Everything it adds it takes away again. Colours and sizes are custom properties
// (strand.css), so a theme and an app set them without script.
import {
  column,
  NARROW,
  plan,
  WIDE,
  type Box,
  type Measures,
  type Plan,
  type Point,
  type Tap,
  type TapKind,
  type Thread,
} from "./plan.ts";

export interface StrandOptions {
  side?: "left" | "right";
  /** Strands in the bundle at most, 3 to 6. */
  strands?: number;
  /** Grows while the person scrolls, or is there at once. */
  grow?: "scroll" | "full";
  /** The kinds of taps that get a thread. */
  taps?: readonly TapKind[];
  loops?: number;
  crossings?: number;
  /** What stands at the top and the bottom. An element is copied. */
  start?: "points" | "knot" | Element;
  end?: "points" | "knot" | Element;
  seed?: number;
  /** Buttons on the bundle that lead to the headings, under this name. Left out, it only decorates. */
  navigate?: string;
  /** What counts where the area is narrower than 600px. */
  narrow?: Omit<StrandOptions, "narrow" | "navigate">;
}

/** A tap element may carry a thread of its own here. */
export type TapElement = HTMLElement & { glTapPath?: Tap["path"] };

const SVG = "http://www.w3.org/2000/svg";
const NARROWEST = 600;
const BUCKET = 600;
const KINDS: readonly TapKind[] = ["heading", "row", "frame", "divider"];
const SOLID = "a[href], button, input, select, textarea, img, video, canvas, svg, iframe";

type Attributes = Record<string, string | number>;

function svg(tag: string, attributes: Attributes, parent: Element) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  parent.append(node);
  return node as SVGElement;
}

const number = (x: number) => x.toFixed(1);
const line = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${number(x)} ${number(y)}`).join("");

function measuresOf(area: HTMLElement, narrow: boolean): Measures {
  const style = getComputedStyle(area);
  const base = narrow ? NARROW : WIDE;
  const read = (name: string, other: number, low: number, high: number) => {
    const value = Number.parseFloat(style.getPropertyValue(name));
    return Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : other;
  };
  // In a narrow place an app's own sizes are scaled down as the defaults are.
  const size = (name: string, key: keyof Measures, low: number, high: number) => {
    const value = read(`--gl-strand-${name}`, WIDE[key], low, high);
    return (value * base[key]) / WIDE[key];
  };
  return {
    row: size("row", "row", 6, 60),
    gap: size("gap", "gap", 2, 30),
    width: size("width", "width", 1, 24),
    wave: size("wave", "wave", 10, 120),
    swing: size("swing", "swing", 0, 20),
    tip: size("tip", "tip", 0, 120),
  };
}

/** The boxes of all that no thread may touch, from the side of the strand. */
function obstaclesIn(area: HTMLElement, box: (rect: DOMRect) => Box): Box[] {
  const found: Box[] = [];
  const own = (node: Element | null) => !!node?.closest(".gl-strand-layer");
  const texts = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    if (!node.textContent?.trim() || own(node.parentElement)) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) if (rect.width > 0) found.push(box(rect));
  }
  for (const node of area.querySelectorAll(SOLID)) {
    if (own(node)) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) found.push(box(rect));
  }
  return found;
}

function scrollerOf(area: HTMLElement): HTMLElement | null {
  for (let node = area.parentElement; node && node !== document.body; node = node.parentElement)
    if (/auto|scroll/.test(getComputedStyle(node).overflowY) && node !== document.documentElement)
      return node;
  return null;
}

/** A trefoil, for an end that is a knot. */
function knot(x: number, y: number, size: number): string {
  const points = Array.from({ length: 73 }, (_, i): Point => {
    const t = (i / 72) * 2 * Math.PI;
    const s = size / 6;
    return [
      x + s * (Math.sin(t) + 2 * Math.sin(2 * t)),
      y + s * (Math.cos(t) - 2 * Math.cos(2 * t)),
    ];
  });
  return line(points);
}

export function strand(area: HTMLElement, options: StrandOptions = {}) {
  let given = options;
  let made: Plan | null = null;
  let drawn: HTMLElement[] = [];
  let braid: SVGElement | null = null;
  let buckets = new Map<number, SVGElement[]>();
  let threads: { thread: Thread; node: SVGElement; element: Element }[] = [];
  let grown = 0;
  let frame = 0;
  let pending = 0;
  let height = 0;
  let width = 0;
  let measured = "";
  const shown = new WeakSet<Element>();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const scroller = scrollerOf(area);
  area.setAttribute("data-gl-strand", "");

  function current(): StrandOptions {
    return area.clientWidth < NARROWEST ? { strands: 4, ...given, ...given.narrow } : given;
  }

  function clear() {
    for (const node of drawn) node.remove();
    drawn = [];
    buckets = new Map();
    threads = [];
    braid = null;
  }

  function layer(tag: "svg" | "div" | "nav", name: string) {
    const node =
      tag === "svg"
        ? (document.createElementNS(SVG, "svg") as unknown as HTMLElement)
        : document.createElement(tag);
    node.setAttribute("class", `gl-strand-layer gl-strand-${name}`);
    if (tag !== "nav") node.setAttribute("aria-hidden", "true");
    area.append(node);
    drawn.push(node);
    return node;
  }

  function build() {
    pending = 0;
    observer.disconnect();
    clear();
    const o = current();
    const narrow = area.clientWidth < NARROWEST;
    const m = measuresOf(area, narrow);
    const count = Math.max(3, Math.min(6, o.strands ?? 5));
    const place = column(m, count);
    const side = o.side ?? "left";
    // The column and the space around the taps first, then measure what is there now.
    area.dataset.glStrand = side;
    area.style.setProperty("--gl-strand-room", `${place.room}px`);
    area.style.setProperty("--gl-strand-pad", `${2 * (m.swing + m.width) + 4}px`);
    area.style.setProperty("--gl-strand-around", `${m.width + 12}px`);
    const frameRect = area.getBoundingClientRect();
    height = area.scrollHeight;
    width = area.clientWidth;
    const box = (rect: DOMRect): Box => ({
      x: side === "left" ? rect.left - frameRect.left : frameRect.right - rect.right,
      y: rect.top - frameRect.top + area.scrollTop,
      width: rect.width,
      height: rect.height,
    });
    const kinds = o.taps ?? KINDS;
    const elements = [...area.querySelectorAll<TapElement>("[data-gl-tap]")].filter((element) => {
      const kind = element.dataset.glTap as TapKind;
      return (
        element.closest("[data-gl-strand]") === area &&
        kinds.includes(kind) &&
        element.getClientRects().length > 0
      );
    });
    const taps = elements.map((element): Tap => {
      const { glTap, glColour, glWrap, glRound } = element.dataset;
      return {
        kind: glTap as TapKind,
        box: box(element.getBoundingClientRect()),
        colour: glColour ? Number(glColour) : undefined,
        wrap: glWrap === undefined ? undefined : glWrap !== "false",
        round: glRound !== undefined && glRound !== "false",
        path: element.glTapPath,
      };
    });
    const startsAs = o.start ?? "points";
    const endsAs = o.end ?? "points";
    const room = m.width * 7;
    made = plan({
      height,
      measures: m,
      settings: {
        strands: count,
        seed: o.seed ?? 4711,
        loops: o.loops ?? 0.5,
        crossings: o.crossings ?? 0.6,
      },
      taps,
      obstacles: obstaclesIn(area, box),
      head: startsAs === "points" ? 0 : room,
      foot: endsAs === "points" ? 0 : room,
    });
    const mirror = side === "left" ? "" : `translate(${width} 0) scale(-1 1)`;
    const size = { width, height, viewBox: `0 0 ${width} ${height}` };
    const put = (node: Element) => {
      for (const [name, value] of Object.entries(size)) node.setAttribute(name, String(value));
      return svg("g", mirror ? { transform: mirror } : {}, node);
    };

    braid = layer("svg", "braid") as unknown as SVGElement;
    const root = put(braid);
    for (const name of ["--gl-strand-drawn-width"]) braid.style.setProperty(name, `${m.width}px`);
    const levels = Array.from({ length: 5 }, () => svg("g", {}, root));
    const lowest = Math.ceil(height / BUCKET);
    for (let i = 0; i <= lowest; i++)
      buckets.set(
        i,
        levels.map((level) => svg("g", {}, level)),
      );
    for (const [end, y, flip] of [
      [startsAs, room / 2, 1],
      [endsAs, height - room / 2, -1],
    ] as const) {
      const x = side === "left" ? made.centre : width - made.centre;
      if (end === "knot") {
        const group = svg("g", {}, braid);
        const d = knot(x, y, room * 0.8 * flip);
        svg("path", { d, class: "gl-strand-edge" }, group);
        svg("path", { d, class: "gl-strand-line gl-strand-c0" }, group);
      } else if (end instanceof Element) {
        const own = layer("div", "end");
        own.append(end.cloneNode(true));
        own.style.left = `${x}px`;
        own.style.top = `${y}px`;
      }
    }

    const front = layer("svg", "threads") as unknown as SVGElement;
    front.style.setProperty("--gl-strand-drawn-width", `${m.width}px`);
    const group = put(front);
    for (const thread of made.threads) {
      const element = elements[thread.tap]!;
      const node = svg("g", { class: "gl-strand-thread" }, group);
      // Its own colour, for the light around it while its section is read.
      node.style.setProperty(
        "--gl-strand-own",
        `var(--gl-strand-${thread.colour + 1}, var(--gl-line2))`,
      );
      const points = thread.points;
      const runs: { z: number; points: Point[] }[] = [];
      for (let i = 1; i < points.length; i++) {
        const [x, y, z] = points[i]!;
        let run = runs.at(-1);
        if (!run || run.z !== z) {
          runs.push((run = { z, points: [[points[i - 1]![0], points[i - 1]![1]]] }));
        }
        run.points.push([x, y]);
      }
      for (const run of [...runs].sort((a, b) => a.z - b.z)) {
        const d = line(run.points);
        const part = runs.indexOf(run);
        for (const name of ["edge", `line gl-strand-c${thread.colour}`, "glow"])
          svg("path", { d, class: `gl-strand-${name}`, pathLength: 1, "data-part": part }, node);
      }
      threads.push({ thread, node, element });
    }

    if (o.navigate) {
      const nav = layer("nav", "nav");
      nav.setAttribute("aria-label", o.navigate);
      let below = -Infinity;
      for (const { thread, element } of threads) {
        if ((element as HTMLElement).dataset.glTap !== "heading" || thread.y < below + 44) continue;
        below = thread.y;
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", element.textContent?.trim() ?? "");
        button.style.left = `${side === "left" ? made.centre : width - made.centre}px`;
        button.style.top = `${thread.y}px`;
        button.onclick = () =>
          element.scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" });
        nav.append(button);
      }
    }
    measured = sizeNow();
    watch();
    tick();
  }

  /** The strands of one stretch of the area. */
  function drawBucket(index: number) {
    const groups = buckets.get(index)!;
    if (!made || groups.some((g) => g.childNodes.length)) return;
    const m = measuresOf(area, area.clientWidth < NARROWEST);
    const paths = Array.from({ length: 5 }, () => ["", "", "", "", ""]);
    for (const { strand: id, z, points } of made.pieces) {
      if (Math.floor(points[0]![1] / BUCKET) !== index) continue;
      const { colour, from, to } = made.strands[id]!;
      const top = Math.min(points[0]![1], points.at(-1)![1]);
      const bottom = Math.max(points[0]![1], points.at(-1)![1]);
      if (bottom <= from || top >= to) continue;
      if (top >= from + m.tip && bottom <= to - m.tip) {
        paths[z]![colour] += line(points);
        continue;
      }
      // Near its end a strand is a filled shape that runs out to a point.
      const left: Point[] = [];
      const right: Point[] = [];
      points.forEach(([x, y], i) => {
        const a = points[Math.max(0, i - 1)]!;
        const b = points[Math.min(points.length - 1, i + 1)]!;
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const share = Math.min(1, Math.max(0, Math.min(y - from, to - y) / (m.tip || 1)));
        const half = (m.width / 2) * share ** 0.7;
        const dx = (-(b[1] - a[1]) / length) * half;
        const dy = ((b[0] - a[0]) / length) * half;
        left.push([x + dx, y + dy]);
        right.unshift([x - dx, y - dy]);
      });
      svg(
        "path",
        { d: `${line([...left, ...right])}Z`, class: `gl-strand-tip gl-strand-c${colour}` },
        groups[z]!,
      );
    }
    paths.forEach((colours, z) => {
      const all = colours.join("");
      if (!all) return;
      svg("path", { d: all, class: "gl-strand-edge" }, groups[z]!);
      colours.forEach(
        (d, c) => d && svg("path", { d, class: `gl-strand-line gl-strand-c${c}` }, groups[z]!),
      );
      svg("path", { d: all, class: "gl-strand-glow" }, groups[z]!);
    });
  }

  function show(entry: (typeof threads)[number], instant: boolean) {
    const { node, element, thread } = entry;
    if (node.classList.contains("gl-strand-on")) return;
    node.classList.add("gl-strand-on");
    if (instant || shown.has(element)) return;
    shown.add(element);
    const speed =
      Number.parseFloat(getComputedStyle(area).getPropertyValue("--gl-strand-speed")) || 500;
    const lengths: number[] = [];
    for (const path of node.querySelectorAll<SVGPathElement>(".gl-strand-edge"))
      lengths[Number(path.dataset.part)] = path.getTotalLength();
    const before = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
    // A woven thread grows from its target towards the bundle.
    const total = lengths.reduce((a, b) => a + b, 0);
    for (const path of node.querySelectorAll<SVGPathElement>("path")) {
      const i = Number(path.dataset.part);
      const woven = thread.direction === 1;
      const delay = woven ? total - before[i]! - lengths[i]! : before[i]!;
      path.animate(
        [
          { strokeDasharray: "1 1.1", strokeDashoffset: woven ? -1.05 : 1.05 },
          { strokeDasharray: "1 1.1", strokeDashoffset: 0 },
        ],
        {
          duration: (lengths[i]! / speed) * 1000,
          delay: (delay / speed) * 1000,
          fill: "backwards",
        },
      );
    }
  }

  function tick() {
    frame = 0;
    if (!made || !braid) return;
    const rect = area.getBoundingClientRect();
    const view = scroller?.getBoundingClientRect();
    const viewTop = view?.top ?? 0;
    const viewHeight = view?.height ?? innerHeight;
    const port = scroller ?? document.documentElement;
    const atEnd = port.scrollTop + port.clientHeight >= port.scrollHeight - 4;
    const instant = still.matches || current().grow === "full";
    const goal =
      instant || atEnd
        ? height
        : Math.max(grown, Math.min(height, viewTop + viewHeight * 0.85 - rect.top));
    grown = instant ? goal : grown + (goal - grown) * 0.12;
    if (Math.abs(goal - grown) < 1) grown = goal;
    braid.style.clipPath = grown >= height ? "" : `inset(0 0 ${height - grown}px 0)`;
    // Draw what is near the screen, and let go of what is far from it.
    const first = Math.floor((viewTop - rect.top - viewHeight) / BUCKET);
    const last = Math.floor((viewTop - rect.top + 2 * viewHeight) / BUCKET);
    for (const [index, groups] of buckets)
      if (index >= first && index <= last) drawBucket(index);
      else for (const group of groups) group.replaceChildren();
    let here: SVGElement | null = null;
    for (const entry of threads) {
      if (entry.thread.y < grown - 40) show(entry, instant);
      const element = entry.element as HTMLElement;
      if (
        element.dataset.glTap === "heading" &&
        element.getBoundingClientRect().top < viewTop + viewHeight / 2
      )
        here = entry.node;
    }
    // Changed only where it differs, so that the light fades over and does not flicker.
    const lit = current().navigate ? here : null;
    for (const { node } of threads) node.classList.toggle("gl-strand-here", node === lit);
    if (grown !== goal) frame = requestAnimationFrame(tick);
  }

  const onScroll = () => {
    frame ||= requestAnimationFrame(tick);
  };
  const rebuild = () => {
    pending ||= requestAnimationFrame(build);
  };
  const ours = (node: Node) =>
    (node instanceof Element ? node : node.parentElement)?.closest(".gl-strand-layer");
  const observer = new MutationObserver((records) => {
    const foreign = records.some(
      (record) =>
        !ours(record.target) &&
        (record.type !== "childList" ||
          [...record.addedNodes, ...record.removedNodes].some((node) => !ours(node))),
    );
    if (foreign) rebuild();
  });
  function watch() {
    observer.observe(area, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        "data-gl-tap",
        "data-gl-colour",
        "data-gl-wrap",
        "data-gl-round",
        "hidden",
        "open",
      ],
    });
  }
  // The box, not what scrolls: our own drawing would hold a shrunken area open.
  const sizeNow = () => `${area.clientWidth}x${area.clientHeight}`;
  const resized = new ResizeObserver(() => {
    if (sizeNow() !== measured) rebuild();
  });
  resized.observe(area);
  (scroller ?? window).addEventListener("scroll", onScroll, { passive: true });
  still.addEventListener("change", rebuild);
  build();

  return {
    /** What it was last planned as: for tests and for the curious. */
    get plan() {
      return made;
    },
    update(next: StrandOptions) {
      given = next;
      rebuild();
    },
    destroy() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      observer.disconnect();
      resized.disconnect();
      (scroller ?? window).removeEventListener("scroll", onScroll);
      still.removeEventListener("change", rebuild);
      clear();
      area.removeAttribute("data-gl-strand");
      for (const name of ["room", "pad", "around"])
        area.style.removeProperty(`--gl-strand-${name}`);
    },
  };
}
