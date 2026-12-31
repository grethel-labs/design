// What a switched-off control answers: nothing happens, and the reason stands beside it. A control that
// says why stays within reach of keyboard, finger and screen reader (`aria-disabled`); this is the one
// place that keeps it from doing anything.
import type { FocusEvent, MouseEvent } from "react";

/** The gap to the control and to the edge of the screen, in px. */
const GAP = 8;
/** How long it stands: a moment, and time to read each letter. */
const stands = (words: string) => 4000 + 60 * words.length;

let hide: (() => void) | null = null;

/** The props of a control that is off. A finger, Enter in a form, the space bar and a script all come
 * through the click, and no form is sent, no box ticked, nothing around it pressed. */
export const offBecause = (why: string) => ({
  title: why,
  "aria-disabled": true,
  onClick: (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    tell(event.currentTarget, why, true);
  },
  // Reached with the keyboard. A screen reader has it from the title already.
  onFocus: ({ currentTarget }: FocusEvent<HTMLElement>) => {
    if (currentTarget.matches(":focus-visible")) tell(currentTarget, why, false);
  },
});

/** Show why beside the control, over everything else and without moving anything. */
function tell(control: HTMLElement, why: string, aloud: boolean) {
  hide?.();
  // In an open dialog, because all outside of it is inert; else in the area, for its theme.
  const dialog = control.closest("dialog");
  const tip = document.createElement("div");
  tip.className = "gl-tip";
  tip.setAttribute(aloud ? "role" : "aria-hidden", aloud ? "status" : "true");
  (dialog ?? control.closest("[data-gl-theme]") ?? document.body).append(tip);
  // Safari before 17 has no popover: there it lies over the page by its place alone.
  if ("showPopover" in tip) {
    tip.popover = "manual";
    tip.showPopover();
  }
  // Written a frame later: what stands in a new place already is not read out.
  const written = requestAnimationFrame(() => {
    tip.textContent = why;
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
  };
  const timer = setTimeout(mine, stands(why));
  const gone = new MutationObserver(() => {
    const holds = control.isConnected && control.ariaDisabled === "true" && control.title === why;
    if (!holds || (dialog && !dialog.open)) mine();
  });
  hide = mine;
  const attributeFilter = ["aria-disabled", "title", "open"];
  gone.observe(document.body, { subtree: true, childList: true, attributeFilter });
  addEventListener("pointerdown", mine, listen);
  // Reaching a control with the keyboard scrolls to it: the reason goes along.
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
