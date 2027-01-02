// A few words beside a control, over everything else and without moving anything: why it is off, or what a
// button is called that only shows a sign.
import type { DOMAttributes, FocusEvent, PointerEvent } from "react";

/** The gap to the control and to the edge of the screen, in px. */
const GAP = 8;
/** How long a mouse rests on a sign before its name is shown, and how long it may be on its way to it. */
const REST = 400;
const WAY = 200;
/** How long a finger is held on a sign to read its name instead of pressing it. */
const HELD = 500;

interface Hint {
  /** Read out, for what a screen reader does not know from the control itself. */
  aloud?: boolean;
  /** How long it stands, in ms; else until the control is left. */
  stands?: number;
  /** Whether the control still is what the words are about. */
  holds: () => boolean;
}

/** Where something over the page belongs: in the area of its control, for its theme, and in an open dialog,
 * because all outside of it is inert. */
export const areaOf = (control: Element | null): HTMLElement =>
  control?.closest<HTMLElement>("dialog, [data-gl-theme], [data-gl-scheme], [data-gl-tint]") ??
  document.body;

let hide: (() => void) | null = null;
let shownFor: HTMLElement | null = null;

/** Show the words; there is one hint at a time. */
export function hint(control: HTMLElement, words: string, { aloud, stands, holds }: Hint) {
  hide?.();
  const dialog = control.closest("dialog");
  const tip = document.createElement("div");
  tip.className = "gl-tip";
  tip.setAttribute(aloud ? "role" : "aria-hidden", aloud ? "status" : "true");
  areaOf(control).append(tip);
  // Safari before 17 has no popover: there it lies over the page by its place alone.
  if ("showPopover" in tip) {
    tip.popover = "manual";
    tip.showPopover();
  }
  // Written a frame later: what stands in a new place already is not read out.
  const written = requestAnimationFrame(() => {
    tip.textContent = words;
    place(tip, control);
  });

  const off = new AbortController();
  const listen = { capture: true, signal: off.signal };
  const mine = () => {
    cancelAnimationFrame(written);
    clearTimeout(timer);
    off.abort();
    gone.disconnect();
    tip.remove();
    hide = null;
    shownFor = null;
  };
  const timer = stands === undefined ? undefined : setTimeout(mine, stands);
  const gone = new MutationObserver(() => {
    if (!control.isConnected || !holds() || (dialog && !dialog.open)) mine();
  });
  hide = mine;
  shownFor = control;
  const attributeFilter = ["aria-disabled", "aria-label", "title", "open"];
  gone.observe(document.body, { subtree: true, childList: true, attributeFilter });
  addEventListener("pointerdown", mine, listen);
  // Reaching a control with the keyboard scrolls to it: the words go along.
  for (const what of ["scroll", "resize"])
    addEventListener(what, () => place(tip, control), listen);
  control.addEventListener("blur", mine, { signal: off.signal });
  addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      // This Escape is for the hint, not for the dialog below it.
      event.preventDefault();
      event.stopPropagation();
      mine();
    },
    listen,
  );
}

const over = (node: Element, { clientX: x, clientY: y }: MouseEvent) => {
  const { left, right, top, bottom } = node.getBoundingClientRect();
  return x >= left && x <= right && y >= top && y <= bottom;
};

/** The props of a control that only shows a sign: its name is seen by mouse, by keyboard, and by a finger
 * that is held on it. Screen readers have it from `aria-label`. `own` are the handlers it has already. */
export function namedBy<T extends HTMLElement>(words: string, own: DOMAttributes<T> = {}) {
  const show = (control: HTMLElement) => {
    const called = control.ariaLabel;
    hint(control, words, { holds: () => control.ariaLabel === called });
  };
  return {
    onFocus: (event: FocusEvent<T>) => {
      own.onFocus?.(event);
      const { currentTarget } = event;
      if (currentTarget.matches(":focus-visible")) show(currentTarget);
    },
    onPointerEnter: (event: PointerEvent<T>) => {
      own.onPointerEnter?.(event);
      const { currentTarget: control, pointerType } = event;
      if (pointerType !== "mouse" || shownFor === control) return;
      const timer = setTimeout(() => control.isConnected && show(control), REST);
      const end = new AbortController();
      const stop = () => {
        clearTimeout(timer);
        end.abort();
      };
      control.addEventListener("pointerdown", stop, { signal: end.signal });
      control.addEventListener(
        "pointerleave",
        () => {
          stop();
          leaves(control);
        },
        { signal: end.signal },
      );
    },
    onPointerDown: (event: PointerEvent<T>) => {
      own.onPointerDown?.(event);
      const { currentTarget: control, pointerType } = event;
      if (pointerType !== "touch") return;
      const end = new AbortController();
      const { signal } = end;
      const timer = setTimeout(() => {
        show(control);
        // It was read, not pressed. The click of this finger comes right after it is lifted.
        const swallow = (event: Event) => {
          event.preventDefault();
          event.stopPropagation();
        };
        const once = new AbortController();
        control.addEventListener("click", swallow, { capture: true, signal: once.signal });
        control.addEventListener("contextmenu", swallow, { capture: true, signal: once.signal });
        const lifted = () => {
          setTimeout(() => once.abort(), 50);
          setTimeout(() => shownFor === control && hide?.(), 1500);
        };
        addEventListener("pointerup", lifted, { signal: once.signal });
        addEventListener("pointercancel", lifted, { signal: once.signal });
      }, HELD);
      const lift = () => {
        clearTimeout(timer);
        end.abort();
      };
      for (const what of ["pointerup", "pointercancel", "scroll"])
        addEventListener(what, lift, { capture: true, signal });
    },
  };
}

/** The mouse leaves: it may go on to the words, which then stay, so that a magnified screen can show all
 * of them. */
function leaves(control: HTMLElement) {
  if (shownFor !== control || control.matches(":focus-visible")) return;
  const mine = hide!;
  const tip = document.querySelector(".gl-tip")!;
  let timer = setTimeout(close, WAY);
  const end = new AbortController();
  function close() {
    end.abort();
    if (hide === mine) mine();
  }
  addEventListener(
    "pointermove",
    (event) => {
      clearTimeout(timer);
      if (hide !== mine) end.abort();
      else if (!over(tip, event) && !over(control, event)) timer = setTimeout(close, WAY);
    },
    { signal: end.signal },
  );
}

/** Above the control and flush with it, below it where there is no room, and always whole on what is
 * seen. */
function place(tip: HTMLElement, control: HTMLElement) {
  const at = control.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = tip;
  const seen = visualViewport ?? {
    offsetLeft: 0,
    offsetTop: 0,
    width: innerWidth,
    height: innerHeight,
  };
  const within = (want: number, from: number, size: number, own: number) =>
    Math.max(from + GAP, Math.min(want, from + size - own - GAP));
  const start = getComputedStyle(control).direction === "rtl" ? at.right - width : at.left;
  const above = at.top - height - GAP;
  const top = above >= seen.offsetTop + GAP ? above : at.bottom + GAP;
  tip.style.left = `${within(start, seen.offsetLeft, seen.width, width)}px`;
  tip.style.top = `${within(top, seen.offsetTop, seen.height, height)}px`;
}
