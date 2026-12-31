// A way to another page of the app: a real link, that the routes of the app follow.
import { useContext, type MouseEvent } from "react";
import { hashRoutes } from "../../ports/routes.ts";
import { Place } from "../contract/Page.tsx";

/** Gives the props of a link to a path, and what code does instead of pressing it. `before` runs first:
 * it closes a menu. */
export function useWay() {
  const routes = useContext(Place)?.page.routes ?? hashRoutes;
  return (to: string, before?: () => void) => {
    const go = () => {
      before?.();
      routes.go(to);
    };
    return {
      open: async () => (go(), { ok: true as const }),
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
