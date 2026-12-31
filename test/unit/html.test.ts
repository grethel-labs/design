// docs/html.md is the promise to pages without React: it must be what the React elements render.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { renderToStaticMarkup } from "react-dom/server";
import { EXAMPLES } from "../../gallery/examples.tsx";

const tidy = (html: string) =>
  html
    .replace(/\s+/g, " ")
    .replace(/\s*([<>])\s*/g, "$1")
    .trim();

test("the documented HTML is what React renders", () => {
  const guide = readFileSync(new URL("../../docs/html.md", import.meta.url), "utf8");
  const shown = [...guide.matchAll(/<!-- example: (\S+) -->\s+```html\n([\s\S]*?)```/g)];
  expect(shown.length).toBeGreaterThanOrEqual(8);
  for (const [, name, html] of shown) {
    const element = EXAMPLES[name!];
    expect(element, name).toBeDefined();
    expect(tidy(html!), name).toBe(tidy(renderToStaticMarkup(element)));
  }
});
