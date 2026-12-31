// How every part says who it is.
import { useContext, type ReactNode } from "react";
import { Inside, Place } from "../contract/Page.tsx";

/** With an id the part is in the index of the page and can be marked, and needs a `<Page>`. Without one
 * it only looks right. */
export type Named = { id: string; name: string } | { id?: null; name?: string };

/** Attributes for tests, passed on to the node of the part. */
export type Data = { [key: `data-${string}`]: string | boolean | undefined };

/** What is in here belongs to the part with this id. */
export const Within = ({ of, children }: { of?: string | null; children: ReactNode }) =>
  of ? <Inside of={of}>{children}</Inside> : children;

/** Translates a text of this package; English outside of a `<Page>`. */
export function useSay(): (text: string) => string {
  const place = useContext(Place);
  return (text) => place?.page.say(text) ?? text;
}

/** Class names, without those that do not hold. */
export const classes = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(" ");
