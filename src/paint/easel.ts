// Decides when something is drawn: at the real size of its place, near the screen, in a frame and in
// small batches. One observer knows all sizes and one what is near. Until something is drawn, or
// when too much is on the page, the CSS border stands. A place that is not shown has no size, so
// nothing is drawn on paper and with forced colours, where frame.css hides all places.
import type { Size, Stroke } from "../contract/theme.ts";
import { canvas, fill } from "./strokes.ts";

/** How much of one frame drawing may take, in milliseconds. */
const FRAME = 6;
const NEAR = "300px";
/** Told to a place when something has been drawn in it for the first time. */
export const DRAWN = "gl-drawn";

/** Places that share a limit: how many of them are drawn at once at most. */
export interface Budget {
  limit: number;
  used: number;
}

interface Job {
  place: HTMLElement;
  /** What to draw at a size. An empty list leaves the CSS border. */
  draw: (size: Size) => readonly Stroke[];
  budget: Budget;
  size: Size;
  /** Null until the browser has said whether it is near the screen. */
  near: boolean | null;
  /** What stands there is not what should stand there. */
  dirty: boolean;
  svg: SVGSVGElement | null;
}

const jobs = new Map<Element, Job>();
const wanted = new Set<Job>();
/** Near the screen, not drawn, and no room left. */
const waiting = new Set<Job>();
let frame = 0;
let sizes: ResizeObserver | undefined;
let nearby: IntersectionObserver | undefined;

export const places = () => jobs.keys();

/** Keeps a place drawn until it is dropped. */
export function hang(place: HTMLElement, budget: Budget, draw: Job["draw"]) {
  if (jobs.has(place)) return;
  sizes ??= new ResizeObserver(resized);
  nearby ??= new IntersectionObserver(moved, { rootMargin: NEAR });
  const size = { width: 0, height: 0 };
  jobs.set(place, { place, draw, budget, size, near: null, dirty: true, svg: null });
  sizes.observe(place);
  nearby.observe(place);
}

export function drop(place: Element) {
  const job = jobs.get(place);
  if (!job) return;
  jobs.delete(place);
  sizes!.unobserve(place);
  nearby!.unobserve(place);
  wanted.delete(job);
  erase(job);
}

/** Whether something near the screen may still be about to be drawn. What waits for room does not
 * count, nor does a place that is not shown: on paper, or with forced colours. */
export function inking(): boolean {
  if (wanted.size > 0) return true;
  for (const job of jobs.values()) if (job.near === null) return true;
  return false;
}

/** Its theme or its shape is another one now. */
export function redraw(place: Element) {
  const job = jobs.get(place);
  if (!job) return;
  job.dirty = true;
  if (job.near) want(job);
  else if (job.near === false) erase(job);
}

function resized(entries: ResizeObserverEntry[]) {
  for (const { target, borderBoxSize } of entries) {
    const job = jobs.get(target);
    const width = Math.round(borderBoxSize[0]!.inlineSize);
    const height = Math.round(borderBoxSize[0]!.blockSize);
    if (!job || (width === job.size.width && height === job.size.height)) continue;
    job.size = { width, height };
    redraw(target);
  }
}

function moved(entries: IntersectionObserverEntry[]) {
  for (const { target, isIntersecting } of entries) {
    const job = jobs.get(target);
    if (!job) continue;
    job.near = isIntersecting;
    if (isIntersecting) want(job);
    else {
      waiting.delete(job);
      // Far away while room is short: its room goes to something a person sees.
      if (job.budget.used > job.budget.limit / 2) erase(job);
    }
  }
}

function want(job: Job) {
  wanted.add(job);
  frame ||= requestAnimationFrame(work);
}

function work() {
  frame = 0;
  const end = performance.now() + FRAME;
  for (const job of wanted) {
    if (performance.now() > end) {
      frame = requestAnimationFrame(work);
      return;
    }
    wanted.delete(job);
    put(job);
  }
}

function put(job: Job) {
  const { width, height } = job.size;
  if (!job.near || !job.dirty || width === 0 || height === 0) return;
  const strokes = job.draw(job.size);
  if (strokes.length === 0) {
    erase(job);
    job.dirty = false;
    return;
  }
  const first = !job.svg;
  if (!job.svg) {
    if (job.budget.used >= job.budget.limit) {
      waiting.add(job);
      return;
    }
    job.budget.used++;
    job.svg = canvas();
    job.place.append(job.svg);
  }
  // Until it is drawn anew it is stretched with its place, so an old size never stands beyond it.
  job.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  fill(job.svg, strokes, job.place.dataset.glMark);
  job.dirty = false;
  if (first) job.place.dispatchEvent(new Event(DRAWN));
}

function erase(job: Job) {
  job.dirty = true;
  waiting.delete(job);
  if (!job.svg) return;
  job.svg.remove();
  job.svg = null;
  job.budget.used--;
  for (const next of waiting)
    if (next.budget === job.budget) {
      waiting.delete(next);
      want(next);
      return;
    }
}
