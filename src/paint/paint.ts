// Finds the places elements leave for a theme, and lets the theme of their area fill them. React
// and plain HTML leave the same places: <span class="gl-frame" data-gl-frame="box">.
import {
  CONTRACT,
  type FrameShape,
  type Size,
  type Stroke,
  type Theme,
} from "../contract/theme.ts";
import { drop, hang, places, redraw } from "./easel.ts";
import { checked } from "./strokes.ts";

export type Root = Document | ShadowRoot;

const PLACE = "[data-gl-frame]";
const AREA = "data-gl-theme";
/** Themes that draw, by name, with how many asked for each. */
const themes = new Map<string, { theme: Theme; asked: number }>();
const roots = new Map<Root, { asked: number; watcher: MutationObserver }>();
/** Themes whose painter has failed: said once, not for every place. */
const failed = new WeakSet<Theme>();

/**
 * Draws the frames of these themes in a page, now and for everything that comes later, until the
 * returned function is called. Themes that draw nothing need no call. `<Design>` does it itself.
 */
export function paint(given: Theme | readonly Theme[], root: Root = document): () => void {
  // Without @scope the page shows `plain` (docs/browsers.md); strokes would not fit to it.
  if (typeof CSSScopeRule === "undefined") return () => undefined;
  const drawing = [given].flat().filter((theme) => theme.painters && theme.contract === CONTRACT);
  if (drawing.length === 0) return () => undefined;
  watch(root);
  for (const theme of drawing) add(theme);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    for (const { name } of drawing) remove(name);
    unwatch(root);
  };
}

function add(theme: Theme) {
  const known = themes.get(theme.name);
  themes.set(theme.name, { theme, asked: (known?.asked ?? 0) + 1 });
  if (known?.theme !== theme) themeChanged(theme.name);
}

function remove(name: string) {
  const known = themes.get(name)!;
  known.asked--;
  if (known.asked > 0) return;
  themes.delete(name);
  themeChanged(name);
}

function themeChanged(name: string) {
  for (const place of places()) if (themeOf(place) === name) redraw(place);
}

function watch(root: Root) {
  const known = roots.get(root);
  if (known) {
    known.asked++;
    return;
  }
  const watcher = new MutationObserver(changed);
  watcher.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [AREA, "data-gl-frame"],
  });
  roots.set(root, { asked: 1, watcher });
  for (const place of root.querySelectorAll<HTMLElement>(PLACE)) hang(place, strokesOf(place));
}

function unwatch(root: Root) {
  const known = roots.get(root)!;
  known.asked--;
  if (known.asked > 0) return;
  known.watcher.disconnect();
  roots.delete(root);
  for (const place of places()) if (!place.isConnected || place.getRootNode() === root) drop(place);
}

function changed(records: MutationRecord[]) {
  for (const { type, target, addedNodes, removedNodes } of records) {
    if (type === "attributes") {
      for (const place of within(target)) redraw(place);
      continue;
    }
    // Moved within the page it stays, but its area may be another one now.
    for (const node of removedNodes)
      for (const place of within(node)) if (!place.isConnected) drop(place);
    for (const node of addedNodes)
      for (const place of within(node)) {
        if (!place.isConnected) continue;
        hang(place, strokesOf(place));
        redraw(place);
      }
  }
}

function within(node: Node): HTMLElement[] {
  if (!(node instanceof HTMLElement)) return [];
  const inside = [...node.querySelectorAll<HTMLElement>(PLACE)];
  return node.matches(PLACE) ? [node, ...inside] : inside;
}

const themeOf = (place: Element) => place.closest(`[${AREA}]`)?.getAttribute(AREA) ?? "";

/** A number for a text, always the same for the same text (FNV-1a). */
function seedOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

const strokesOf =
  (place: HTMLElement) =>
  (size: Size): readonly Stroke[] => {
    const theme = themes.get(themeOf(place))?.theme;
    if (!theme?.painters?.frame) return [];
    const shape = place.dataset.glFrame as FrameShape;
    try {
      // The id decides the hand, so two neighbours do not look like copies.
      const seed = seedOf(place.parentElement?.id || shape);
      return checked(theme.painters.frame(shape, size, seed));
    } catch (error) {
      if (!failed.has(theme)) console.error(`The theme "${theme.name}" could not draw.`, error);
      failed.add(theme);
      return [];
    }
  };
