import { expect, test } from "@playwright/test";
import { checkPanel } from "@grethel-labs/design/panel";

const good = {
  pages: [
    {
      id: "topics",
      title: "Topics",
      sections: [
        { type: "facts", source: "state", items: [{ key: "a", label: "A" }] },
        { type: "actions", id: "do", actions: [{ action: "add", label: "Add" }] },
        { type: "from-later" },
      ],
    },
  ],
  actions: { add: { label: "Add" }, state: { label: "State", read: true } },
};

test("a right panel has no problems, also with a part from a newer version", () => {
  expect(checkPanel(good)).toEqual([]);
});

test("an author learns what is wrong, and where", () => {
  const [page] = good.pages;
  const parts = (sections: unknown[], actions: unknown = good.actions) =>
    checkPanel({ pages: [{ ...page, sections }], actions }).map(
      ({ at, message }) => `${at}: ${message}`,
    );
  const button = (action: string) => ({ type: "actions", actions: [{ action, label: "x" }] });
  expect(parts([button("state")])).toEqual([
    "pages[0].sections[0]: An action that only reads is not a button.",
  ]);
  expect(parts([button("none"), button("constructor")])).toEqual([
    "pages[0].sections[0]: There is no action of this name.",
    "pages[0].sections[1]: There is no action of this name.",
  ]);
  expect(
    parts([
      { ...button("add"), id: "a" },
      { ...button("add"), id: "a" },
    ]),
  ).toEqual(["pages[0].sections[1].id: This name is used twice."]);
  // Wrong once, though two parts use it.
  expect(parts([button("add"), button("add")], { add: {} })).toEqual([
    "actions.add.label: A text is missing here.",
  ]);
  expect(checkPanel({ pages: [page, page], actions: good.actions })).toEqual([
    { at: "pages[1].id", message: "This name is used twice." },
  ]);
  for (const nothing of [null, [], "panel", 7])
    expect(checkPanel(nothing)).toEqual([{ at: "", message: "This has to be an object." }]);
  expect(checkPanel({})).toHaveLength(2);
});

test("a schema without end is refused, and does not stop the one who reads it", () => {
  let nested: object = { type: "string" };
  for (let i = 0; i < 100_000; i += 1) nested = { type: "array", items: nested };
  const actions = { add: { label: "Add", input: { properties: { a: nested } } } };
  expect(checkPanel({ ...good, actions })).toEqual([
    { at: "actions.add.input", message: "This is nested too deep." },
  ]);
});
