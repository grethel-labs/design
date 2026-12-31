// docs/html.md is the promise to pages without React: it must be what the React elements render.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { groups } from "../../gallery/examples.tsx";

const tidy = (html: string) =>
  html
    .replaceAll('=""', "")
    .replace("inputMode=", "inputmode=")
    .replace(/\s+/g, " ")
    .replace(/\s*(\/?>|<)\s*/g, (_, sign: string) => sign.replace("/", ""))
    .trim();

const examples = Object.assign({}, ...Object.values(groups((name) => name))) as Record<
  string,
  ReactElement
>;

test("the documented HTML is what React renders", () => {
  const guide = readFileSync(new URL("../../docs/html.md", import.meta.url), "utf8");
  const shown = [...guide.matchAll(/<!-- example: (\S+) -->\s+```html\n([\s\S]*?)```/g)];
  const documented = shown.map(([, name]) => name);
  expect(documented.toSorted()).toEqual(
    Object.keys(examples)
      .filter((name) => name !== "button/long")
      .toSorted(),
  );
  for (const [, name, html] of shown) {
    const element = examples[name!];
    expect(element, name).toBeDefined();
    expect(tidy(html!), name).toBe(tidy(renderToStaticMarkup(element)));
  }
});
