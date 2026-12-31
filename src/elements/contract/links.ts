// A link to one element: `…?el=config/access/username` opens the page, scrolls to the element and marks
// it.
import { queryOf } from "../../ports/routes.ts";
import type { PageView } from "./view.ts";

/** How long the element may take to appear after the address: its data may still be loading. */
const PATIENCE = 8000;

/** Follow the links of the addresses this page is shown under. Returns how to stop. */
export function followLinks(page: PageView): () => void {
  let turn = 0;
  let marked: string | null = null;
  const follow = async () => {
    const mine = ++turn;
    if (marked) page.clear("guide", marked, "important");
    marked = null;
    const id = queryOf(page.routes.current()).get("el");
    if (!id) return;
    for (const end = performance.now() + PATIENCE; mine === turn && performance.now() < end;) {
      // Scroll once the page stands still, so that nothing moves the element away again.
      if (page.find(id)) {
        await page.ready().catch(() => {});
        if (mine === turn && page.reveal(id)) marked = id;
        if (marked) return;
      }
      await new Promise((next) => setTimeout(next, 100));
    }
  };
  const stop = page.routes.watch(() => void follow());
  void follow();
  return () => {
    turn++;
    stop();
  };
}
