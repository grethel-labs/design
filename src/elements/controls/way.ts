// A way to another page of the app: a real link, that the routes of the app follow.
import { useContext, type MouseEvent } from "react";
import { hashRoutes } from "../../ports/routes.ts";
import { Place } from "../contract/Page.tsx";
import type { ActionResult } from "../contract/types.ts";
import { useSay } from "../parts/named.tsx";

/** A path starts with one `/`. With two, or with `/\`, a browser reads the name of another server, and it
 * leaves out tabs and line breaks before it looks. A path can come from data. */
const PATH = /^\/(?![/\\])[^\t\n\r]*$/;

/** A person or code follows something that leads nowhere. */
export const NOWHERE = "This is not an address to open.";

/** Gives the props of a link to a path, and what code does instead of pressing it. `before` runs first:
 * it closes a menu. */
export function useWay() {
  const routes = useContext(Place)?.page.routes ?? hashRoutes;
  const say = useSay();
  return (to: string, before?: () => void) => {
    if (!PATH.test(to))
      return {
        open: async (): Promise<ActionResult> => ({ ok: false, reason: say(NOWHERE) }),
        link: {},
      };
    const go = () => {
      before?.();
      routes.go(to);
    };
    return {
      open: async (): Promise<ActionResult> => (go(), { ok: true }),
      link: {
        href: routes.href(to),
        onClick: (event: MouseEvent) => {
          // A new tab, a new window or a download is up to the browser.
          const { metaKey, ctrlKey, shiftKey, altKey, button } = event;
          if (event.defaultPrevented || metaKey || ctrlKey || shiftKey || altKey || button) return;
          event.preventDefault();
          go();
        },
      },
    };
  };
}
