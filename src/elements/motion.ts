// When something moves. How it moves is in CSS, with the times and curves of the theme.

/** The longest movement with its delay, in milliseconds. */
const IN = 600;
/** `--gl-t-fast`: how long something is seen going out. */
const OUT = 120;

const still =
  typeof matchMedia === "undefined" ? null : matchMedia("(prefers-reduced-motion: reduce)");
// Asked once and then told: reading `matches` can make the browser work out the styles first.
let less = still?.matches ?? true;
still?.addEventListener("change", () => {
  less = still.matches;
});
const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();

/** Whether the person asked the system for less movement. */
export const reduced = () => less;

/** Let something come in. Returns whether it moves. */
export function enter(node: HTMLElement): boolean {
  if (reduced() || document.hidden) return false;
  clearTimeout(timers.get(node));
  node.dataset.glEnter = "";
  timers.set(
    node,
    setTimeout(() => delete node.dataset.glEnter, IN),
  );
  return true;
}

/** Let something go out. When the promise is there it is no longer seen. */
export function leave(node: HTMLElement): Promise<void> {
  if (reduced() || document.hidden) return Promise.resolve();
  node.dataset.glLeave = "";
  return new Promise((done) => setTimeout(done, OUT));
}

/** Loops stand still while nobody can see the page. */
export function pauseWhileHidden(): () => void {
  const apply = () => document.documentElement.toggleAttribute("data-gl-paused", document.hidden);
  apply();
  document.addEventListener("visibilitychange", apply);
  return () => document.removeEventListener("visibilitychange", apply);
}
