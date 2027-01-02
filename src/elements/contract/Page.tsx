// The root of all elements: owns the register and gives it to the hook.
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { hashRoutes, type Routes } from "../../ports/routes.ts";
import { english, type Texts } from "../../ports/texts.ts";
import { pauseWhileHidden } from "../motion.ts";
import { followLinks } from "./links.ts";
import type { Rules } from "./rules.ts";
import { PageView, ROOT } from "./view.ts";

declare global {
  interface Window {
    /** Only where the app exposes it, and under test. */
    page?: PageView;
  }
}

interface Standing {
  page: PageView;
  parent: string | null;
}

/** Where an element stands: on which page, in which element. */
export const Place = createContext<Standing | null>(null);

/** The language of the app, known from the first render on, on a server too. Not part of `Place`: where it
 * changes, only what shows a text is rendered again. */
export const Say = createContext(english.say);

export function usePage(): PageView {
  return known(useContext(Place)).page;
}

/** A mistake is said where it is made: what has an id needs a page to belong to. */
export function known(place: Standing | null): Standing {
  if (!place) throw new Error("an element outside of <Page>");
  return place;
}

/** What is in here belongs to the element with this id. */
export function Inside({ of, children }: { of: string; children: ReactNode }) {
  const page = usePage();
  const place = useMemo(() => ({ page, parent: of }), [page, of]);
  return <Place.Provider value={place}>{children}</Place.Provider>;
}

/** While `waiting`, `page.ready()` does not answer: the first data of the page has not come. */
export function useHold(waiting: boolean) {
  const page = usePage();
  useLayoutEffect(() => (waiting ? page.hold() : undefined), [page, waiting]);
}

/** Let code outside reach the page as `window.page`. */
function expose(page: PageView) {
  window.page = page;
  return () => {
    if (window.page === page) delete window.page;
  };
}

export interface PageProps {
  children: ReactNode;
  /** What the app is called, when the document has no title. */
  name?: string;
  texts?: Texts;
  /** How the app knows which page is shown. It is read once. */
  routes?: Routes;
  /** What only a person may do here, and what is asked first. They add to the rules that always hold;
   * leaving one out later does not take it away. */
  rules?: Rules;
  /** Whether code outside finds the page as `window.page`; left out, only under test. */
  exposed?: boolean;
}

export function Page({
  children,
  name = "Page",
  texts = english,
  routes = hashRoutes,
  rules,
  exposed,
}: PageProps) {
  const [page] = useState(() => new PageView(routes));
  useState(() => rules && page.restrict(rules)); // before anything can be invoked
  useLayoutEffect(() => rules && page.restrict(rules), [page, rules]);
  useLayoutEffect(() => page.speak(texts.say), [page, texts]);
  useLayoutEffect(
    () =>
      page.enter(
        { id: ROOT, kind: "page", name: document.title || name },
        null,
        document.documentElement,
      ),
    [page, name],
  );
  useEffect(() => {
    const stops = [
      page.forms.start(page.routes),
      page.typed.start(),
      page.routes.watch(() => page.moved()),
      // After the one above, which takes away the marks of the page a person left.
      followLinks(page),
      pauseWhileHidden(),
    ];
    return () => stops.forEach((stop) => stop());
  }, [page]);
  useLayoutEffect(
    () => ((exposed ?? navigator.webdriver) ? expose(page) : undefined),
    [page, exposed],
  );
  const place = useMemo(() => ({ page, parent: ROOT }), [page]);
  return (
    <Say.Provider value={texts.say}>
      <Place.Provider value={place}>{children}</Place.Provider>
    </Say.Provider>
  );
}
