// docs/html.md is the promise to pages without React: it must be what the React elements render.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { ReactElement } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Loading, Page } from "@grethel-labs/design/elements";
import { groups } from "../../gallery/examples.tsx";

/** Ids are made up by React and by the guide; what counts is what points at what. */
const numbered = (html: string) => {
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id!);
  return html.replace(
    / (id|for|name|aria-labelledby|aria-describedby)="([^"]*)"/g,
    (_, key, value) => {
      const names = (value as string).split(" ").map((id) => {
        const owner = ids.findIndex((one) => one === id || one === `${id}-label`);
        return owner < 0 ? id : `#${owner}`;
      });
      return ` ${key}="${names.join(" ")}"`;
    },
  );
};

const tidy = (html: string) =>
  numbered(html)
    // Where there is no script the browser shows the name of a sign; React shows it itself.
    .replace(/(gl-button-icon"\s+)title="[^"]*"/, "$1")
    // Only for the index of a page, which plain HTML has none of.
    .replace(/ data-(el|kind|shape)="[^"]*"/g, "")
    .replaceAll(' value=""', "")
    .replaceAll('=""', "")
    .replace("inputMode=", "inputmode=")
    .replace(/\s+/g, " ")
    // The order of attributes means nothing.
    .replace(/<([a-z]\w*)((?: [\w-]+(?:="[^"]*")?)+)/g, (_, tag: string, attributes: string) =>
      [`<${tag}`, ...attributes.match(/[\w-]+(?:="[^"]*")?/g)!.toSorted()].join(" "),
    )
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
      .filter(
        (name) =>
          // The search, colours, patterns and sliders need their script, drawings, forms for data and panels their data, so they
          // are not for plain HTML.
          !/^(choice\/search|colour\/|pattern\/|slider\/|drawing\/|data\/|panel\/)/.test(name) &&
          !["button/long", "table/six", "table/card", "table/empty", "tabs/choose"].includes(name),
      )
      .toSorted(),
  );
  for (const [, name, html] of shown) {
    const element = examples[name!];
    expect(element, name).toBeDefined();
    expect(tidy(html!), name).toBe(tidy(renderToStaticMarkup(createElement(Page, null, element))));
  }
});

test("the combobox comes from a server without a style or a script of its own", () => {
  const html = renderToStaticMarkup(createElement(Page, null, examples["choice/search"]!));
  expect(html).toContain('value="garden"');
  expect(html).not.toMatch(/ style=|<script|<style/);
});

test("a page from a server speaks the language of the app", () => {
  const texts = { say: (text: string) => (text === "Loading …" ? "Lädt …" : text) };
  const html = (props: object) =>
    renderToStaticMarkup(createElement(Page, props as never, createElement(Loading)));
  expect(html({ texts })).toContain("Lädt …");
  expect(html({})).toContain("Loading …");
});
