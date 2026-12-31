/** Decides whether a person is asked before the address changes. */
export interface Guard {
  /** Whether going there has to be asked first. */
  holds: (to: string) => boolean;
  /** Ask. `leave` goes there; not calling it stays. */
  ask: (to: string, leave: () => void) => void;
}

/** How the app knows which page is shown. */
export interface Routes {
  /** The address of the page now, with everything that belongs to it: "#/apps?tab=log". While a
   * person is held on a page it is the address of that page. */
  current: () => string;
  /** Tells when the address has changed. Returns how to stop. */
  watch: (tell: () => void) => () => void;
  /** What a link to a path of the app has as its address: "/apps" is "#/apps" here. */
  href: (path: string) => string;
  /** Go to a path of the app: a link, a tab, or code did so. */
  go: (path: string) => void;
  /** Holds a person on the page while the guard says so. Returns how to stop. Left out, only
   * reloading and closing are asked about, by the browser. */
  hold?: (guard: Guard) => () => void;
}

/** The page of an address, without the part that chooses something on it. */
export const pathOf = (address: string) => address.replace(/^#/, "").split("?")[0]!;

/** The page and tab of an address: what decides which form is on the screen. */
export const viewOf = (address: string) =>
  `${pathOf(address) || "/"}?${queryOf(address).get("tab") ?? ""}`;

/** What the address chooses on its page. */
export const queryOf = (address: string) =>
  new URLSearchParams(address.replace(/^#/, "").split("?")[1]?.split("#")[0] ?? "");

/** The address a person is held on, while they are. */
let held: (() => string | null) | null = null;

/** Pages behind the `#` of the address. A router of your own asks `hashRoutes.current()`, so that
 * it does not draw a page a person has not left for yet. */
export const hashRoutes: Routes = {
  current: () => (typeof location === "undefined" ? "" : (held?.() ?? location.hash)),
  watch(tell) {
    addEventListener("hashchange", tell);
    return () => removeEventListener("hashchange", tell);
  },
  href: (path) => `#${path}`,
  go: (path) => {
    location.hash = path;
  },
  hold: holdHash,
};

/** Every way inside such an app ends in a change of the hash: a link, a tab, back and forward, a move
 * made by code. So it is caught there, once, before every other listener: the address is put back,
 * and then the person is asked. */
function holdHash(guard: Guard): () => void {
  let at = location.hash;
  /** Where in the history `at` stands: each entry is numbered, so that back and forward can be told
   * apart and undone. */
  let place: number = history.state?.glPlace ?? 0;
  /** The browser's own number, where it has one. It tells where an entry stands that has none of ours:
   * after this one, in its place, or before it, from when the page was still loading. */
  const index = () => globalThis.navigation?.currentEntry?.index;
  let last = index();
  let returning: (() => void) | null = null;
  let passing = false;
  const number = (now: number) => history.replaceState({ ...history.state, glPlace: now }, "");
  number(place);

  const changed = (event: Event) => {
    const known: number | undefined = history.state?.glPlace;
    const now = known ?? place + (last === undefined ? 1 : index()! - last);
    if (known === undefined) number(now);
    if (returning && location.hash === at) {
      const ask = returning;
      returning = null;
      event.stopImmediatePropagation(); // for everyone else the page never moved
      ask();
      return;
    }
    if (passing || !guard.holds(location.hash)) {
      passing = false;
      at = location.hash;
      place = now;
      last = index();
      return;
    }
    event.stopImmediatePropagation();
    const steps = now - place;
    const to = location.hash;
    const question = () =>
      guard.ask(to, () => {
        passing = true;
        if (steps) history.go(steps);
        else location.hash = to;
      });
    if (steps) {
      returning = question;
      history.go(-steps);
    } else {
      history.replaceState(history.state, "", at || "#/"); // the entry was replaced, not added
      question();
    }
  };
  const shown = () => (!passing && guard.holds(location.hash) ? at : null);
  held = shown;
  addEventListener("hashchange", changed, { capture: true });
  return () => {
    if (held === shown) held = null;
    removeEventListener("hashchange", changed, { capture: true });
  };
}
