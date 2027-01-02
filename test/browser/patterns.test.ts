// A stored seed gives the same picture in every browser as in Node, whatever its `Math.cos` does.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import * as patterns from "@grethel-labs/design/patterns";

type Patterns = typeof patterns;

/** One number for each picture: 200 seeds of each pattern, through all densities. Runs in Node and in the page. */
function prints({ mandala, labyrinth, plait }: Patterns): Record<string, number[]> {
  const print = (text: string) => {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return hash >>> 0;
  };
  return Object.fromEntries(
    [mandala, labyrinth, plait].map(({ name, draw }) => [
      name,
      Array.from({ length: 200 }, (_, i) =>
        print(
          JSON.stringify(draw({ seed: i * 7919, density: (i % 5) + 1, width: 1000, height: 1000 })),
        ),
      ),
    ]),
  );
}

test("a seed gives the same picture here as in Node", async ({ page }) => {
  await page.route(/\/(patterns|contract)\/\w+\.js$/, (route) => {
    const { pathname } = new URL(route.request().url());
    const body = readFileSync(new URL(`../../dist${pathname}`, import.meta.url), "utf8");
    return route.fulfill({ contentType: "text/javascript", body });
  });
  await page.goto("/");
  const here = await page.evaluate(`import("/patterns/index.js").then(${prints.toString()})`);
  expect(here).toEqual(prints(patterns));
});
