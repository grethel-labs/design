// Pages a service describes in data, under `default-src 'self'`: what they show, what a press does, and
// that nothing in them runs or is fetched.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Panel } from "@grethel-labs/design/panel";
import { openApp } from "../app.ts";

interface World {
  answers: Record<string, unknown>;
  held: Set<string>;
  waiting: { source: string; go: () => void }[];
  asked: string[];
  ran: [string, Record<string, unknown>][];
  removed: string[][];
  set: Record<string, unknown>;
  mode: "job" | "told" | "throws";
  changed: Set<() => void>;
  denied: Set<string>;
}
// In the browser.
declare const world: World;
declare const PANEL: Panel;
declare const setPanel: (panel: Panel) => void;
declare const setPage: (page: string) => void;
declare const setService: (service: string) => void;
declare const setJob: (job: string) => void;
declare const setWords: (words: object) => void;
declare const page: NonNullable<Window["page"]>;

const problems: string[] = [];
test.beforeEach(async ({ page: tab }) => {
  problems.length = 0;
  tab.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  tab.on("pageerror", (error) => problems.push(error.message));
  await openApp(tab, "fixtures/panel.tsx");
  await expect(row(tab, "garden")).toBeVisible();
});
test.afterEach(() => expect(problems).toEqual([]));

const row = (tab: Page, name: string) => tab.getByRole("row", { name: new RegExp(name) });
const button = (tab: Page, name: string) => tab.getByRole("button", { name, exact: true });
const ran = (tab: Page) => tab.evaluate(() => world.ran);
const settings = async (tab: Page) => {
  await tab.evaluate(() => setPage("settings"));
  await expect(tab.getByLabel("Largest file (MB)")).toBeVisible();
};
async function index(tab: Page) {
  await tab.evaluate(() => page.ready());
  return tab.evaluate(() => page.index());
}

test("values read in the language of the reader, and nothing is made up", async ({ page: tab }) => {
  const facts = tab.locator('[data-el="panel/topics/1"]');
  await expect(facts.locator('[data-el$="/today"]')).toContainText("1.248");
  await expect(facts.locator('[data-el$="/size"]')).toContainText("50,0 MiB");
  await expect(facts.locator('[data-el$="/ok"]')).toContainText("Ja");
  await expect(facts.locator('[data-el$="/since"]')).toContainText("31.12.2026");
  await expect(facts.locator('[data-el$="/hosts"]')).toContainText("one, two");
  // Every object has a "constructor"; the service sent none.
  await expect(facts.locator('[data-el$="/constructor"] dd')).toHaveText("–");
});

test("a value keeps its order on a page from right to left", async ({ page: tab }) => {
  await tab.evaluate(() => (document.documentElement.dir = "rtl"));
  const [number, unit] = await tab.locator('[data-el$="/size"] dd').evaluate((dd) => {
    const text = document.createTreeWalker(dd, NodeFilter.SHOW_TEXT).nextNode()!;
    const left = (from: number, to: number) => {
      const range = document.createRange();
      range.setStart(text, from);
      range.setEnd(text, to);
      return range.getBoundingClientRect().left;
    };
    return [left(0, 4), left(5, 8)];
  });
  expect(number).toBeLessThan(unit!);
});

test("a button runs at once when its row gives all it needs, and asks for the rest otherwise", async ({
  page: tab,
}) => {
  await row(tab, "garden").getByRole("button", { name: "Close" }).click();
  await expect.poll(() => ran(tab)).toEqual([["close", { topic: "garden" }]]);
  await row(tab, "garden").getByRole("button", { name: "Rename" }).click();
  const dialog = tab.getByRole("dialog", { name: "Rename a topic" });
  await expect(dialog.getByLabel("Topic *")).toHaveValue("garden");
  await dialog.getByLabel("New name *").fill("yard");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog).toHaveCount(0);
  expect((await ran(tab))[1]).toEqual(["rename", { topic: "garden", to: "yard" }]);
});

test("what a person may not do, what only reads and what nobody knows is no button", async ({
  page: tab,
}) => {
  await expect(button(tab, "Add a topic")).toBeVisible();
  for (const name of ["Forbidden", "Only reads", "Nobody knows it"])
    await expect(button(tab, name)).toHaveCount(0);
});

test("when it fails without a word of the app, the panel says why and keeps what was typed", async ({
  page: tab,
}) => {
  await tab.evaluate(() => (world.mode = "throws"));
  await button(tab, "Add a topic").click();
  const dialog = tab.getByRole("dialog", { name: "Add a topic" });
  await expect(dialog.getByLabel("Days")).toHaveValue("7");
  await dialog.getByLabel("Topic *").fill("doors");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByRole("alert")).toContainText("The service is not there.");
  await expect(dialog.getByLabel("Topic *")).toHaveValue("doors");
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await expect(dialog).toHaveCount(0);
  // Without a dialog it stands where it was pressed.
  await row(tab, "garden").getByRole("button", { name: "Close" }).click();
  const box = tab.locator('[data-el="panel-box/topics/2"]');
  await expect(box.getByRole("alert")).toContainText("The service is not there.");
  // What the app has told itself is not said twice.
  await tab.evaluate(() => (world.mode = "told"));
  await row(tab, "garden").getByRole("button", { name: "Close" }).click();
  await expect.poll(async () => (await ran(tab)).length).toBe(3);
  await expect(tab.getByRole("alert")).toHaveCount(0);
  await expect(tab.locator("body")).not.toContainText("Told by the app");
});

test("a form is filled from its source, asks for a choice, and can be taken back", async ({
  page: tab,
}) => {
  await settings(tab);
  const limit = tab.getByLabel("Largest file (MB)");
  await expect(limit).toHaveValue("15");
  await limit.fill("20.5");
  await tab.getByRole("checkbox", { name: "Open to all" }).check();
  await button(tab, "Save").click();
  await expect(tab.getByLabel("Level *")).toHaveAccessibleDescription("This is needed.");
  expect(await ran(tab)).toEqual([]);
  await tab.getByLabel("Level *").selectOption("high");
  await button(tab, "Save").click();
  await expect.poll(async () => (await ran(tab)).length).toBe(1);
  const [, input] = (await ran(tab))[0]!;
  expect(input).toMatchObject({ limit: 20.5, open: true, level: "high", rules: { a: 1 } });
  await button(tab, "Undo").click();
  await expect(limit).toHaveValue("15");
});

test("what is missing is said, and nothing that was typed is lost", async ({ page: tab }) => {
  await button(tab, "Add a topic").click();
  const dialog = tab.getByRole("dialog");
  await dialog.getByLabel("Days").fill("30");
  await dialog.getByRole("button", { name: "Continue" }).click();
  const topic = dialog.getByLabel("Topic *");
  await expect(topic).toHaveAccessibleDescription("Small letters. This is needed.");
  await expect(tab.getByText("Still missing: Topic")).toBeAttached(); // read out
  expect(await ran(tab)).toEqual([]);
  await topic.fill("doors");
  await expect(topic).toHaveAccessibleDescription("Small letters.");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect.poll(() => ran(tab)).toEqual([["add", { topic: "doors", keep: 30 }]]);
});

test("a secret is shown nowhere, whatever its type", async ({ page: tab }) => {
  await settings(tab);
  await expect(tab.locator('[data-el$="/fields/rules"]')).toContainText('"a": 1');
  await expect(tab.locator('[data-el$="/fields/key"]')).toContainText("hidden");
  await expect(tab.locator("body")).not.toContainText("not-to-be-seen");
  await tab.evaluate(() => setPage("topics"));
  await button(tab, "Add a topic").click();
  await tab.getByLabel("Password").fill("not-for-the-index");
  await tab.getByLabel("Hosts").pressSequentially("one\n two");
  await expect(tab.getByLabel("Hosts")).toHaveValue("one\n two");
  const all = await index(tab);
  expect(all.find(({ id }) => id === "panel-ask/topics/fields/password")!.kind).toBe("password");
  expect(JSON.stringify(all)).not.toMatch(/not-for-the-index|not-to-be-seen/);
});

/** Settings with a secret of every type, each of them set. The service says so, or not (`told`); and it
 * sends their values along, which it should not, or not (`sent`). */
const secrets = async (tab: Page, { told = true, sent = true } = {}) => {
  await tab.evaluate(
    ([told, sent]) => {
      const hide = { writeOnly: true };
      world.answers.settings = {
        text: "old-text",
        number: 4711,
        list: ["old-one", "old-two"],
        level: "old-level",
        open: true,
        deep: { user: "me", token: "old-deep" },
        maybe: "old-maybe",
        later: null,
      };
      if (!sent) world.answers.settings = {};
      if (told) world.set.settings = ["text", "number", "list", "level", "open", "deep"];
      PANEL.actions.set!.input = {
        properties: {
          text: { type: "string", title: "Text", ...hide },
          number: { type: "number", title: "Number", ...hide },
          list: { type: "array", items: { type: "string" }, title: "List", ...hide },
          level: { enum: ["low", "old-level", "high"], title: "Level", ...hide },
          open: { type: "boolean", title: "Open", ...hide },
          deep: { type: "object", title: "Deep", properties: { token: hide } },
          maybe: { title: "Maybe", anyOf: [{ type: "string", format: "password" }] } as object,
          later: { type: "string", title: "Later", ...hide },
        },
      };
      setPanel({ ...PANEL });
      setPage("settings");
    },
    [told, sent] as const,
  );
  await expect(tab.getByLabel("Text", { exact: true })).toBeVisible();
};
/** What the controls hold and the page says; a menu lists its options, so only the chosen one counts. */
const seen = (tab: Page) =>
  tab.evaluate(() => {
    const panel = document.querySelector<HTMLElement>("[data-gl-panel]")!;
    const held = [...panel.querySelectorAll<HTMLInputElement>("input, select, textarea")];
    const copy = panel.cloneNode(true) as HTMLElement;
    for (const select of copy.querySelectorAll("select")) select.remove();
    return {
      page: copy.outerHTML,
      held: held.map(({ value, type, checked }) => (type === "checkbox" && checked ? "on" : value)),
    };
  });

test("a secret that is set is not told, whatever its type, only that it is there", async ({
  page: tab,
}) => {
  await secrets(tab);
  const { page: html, held } = await seen(tab);
  expect.soft(held.join("")).toBe("");
  expect.soft(html).not.toMatch(/old-|4711/);
  const all = (await index(tab)).filter(({ id }) => id.startsWith("panel/settings/1/fields/"));
  const entry = (name: string) => all.find(({ id }) => id.endsWith(`/fields/${name}`))!;
  for (const name of ["text", "number", "list", "level", "open"]) {
    expect.soft(["secret", "password"], name).toContain(entry(name).kind);
    expect.soft(entry(name).value, name).toBeUndefined();
    expect
      .soft(all.find(({ id }) => id.endsWith(`/${name}/state`))?.value)
      .toContain("One is set.");
  }
  expect(all.find(({ id }) => id.endsWith("/later/state"))).toBeUndefined();
  const values = JSON.stringify(all.map((entry) => ({ ...entry, actions: [] })));
  expect(values).not.toMatch(/old-|4711|true/);
  await expect(tab.getByLabel("Level", { exact: true })).toHaveAccessibleDescription(
    "One is set. It stays if this is empty.",
  );
  // An assistant neither chooses nor removes one.
  const told = (id: string, action: string, input?: unknown) =>
    tab.evaluate(
      ([id, action, input]) => page.invoke(id as string, action as string, input),
      [`panel/settings/1/fields/${id}`, action, input],
    );
  for (const answer of [
    await told("level", "type-secret", "low"),
    await told("open", "type-secret", "false"),
    await told("level/remove", "press"),
  ])
    expect(answer).toMatchObject({ ok: false, reason: expect.stringMatching(/^Only you can/) });
});

for (const sent of [true, false])
  test(`an untouched secret is never sent back, ${sent ? "also when the service sent it" : "and stays"}`, async ({
    page: tab,
  }) => {
    await secrets(tab, { sent });
    const level = tab.getByLabel("Level", { exact: true });
    await expect(level).toHaveAccessibleDescription("One is set. It stays if this is empty.");
    await button(tab, "Save").click();
    await expect.poll(() => ran(tab)).toEqual([["set", {}]]);
    await button(tab, "Remove what is set: Level").click();
    await button(tab, "Save").click();
    await expect.poll(async () => (await ran(tab)).length).toBe(2);
    // Taken away is not the same as not there.
    expect((await ran(tab))[1]).toEqual(["set", {}]);
    expect(await tab.evaluate(() => world.removed)).toEqual([[], ["level"]]);
  });

test("a service that does not say what is set: nobody claims to know, and nothing is removed", async ({
  page: tab,
}) => {
  await secrets(tab, { told: false, sent: false });
  await expect(tab.getByLabel("Text", { exact: true })).toHaveAccessibleDescription(
    "If one is set, it is not shown. If this stays empty, none is sent.",
  );
  await expect(tab.getByRole("button", { name: /^Remove/ })).toHaveCount(0);
  // As version 1.1 has it: what was typed is sent, and nothing else.
  await tab.getByLabel("Text", { exact: true }).fill("new-text");
  await button(tab, "Save").click();
  await expect.poll(() => ran(tab)).toEqual([["set", { text: "new-text" }]]);
  expect(await tab.evaluate(() => world.removed)).toEqual([[]]);
  // One that has nothing set says that as well.
  await tab.evaluate(() => {
    world.set.settings = [];
    setService("mail");
  });
  await expect(tab.getByLabel("Text", { exact: true })).toHaveAccessibleDescription("");
  await tab.evaluate(() => {
    world.set.settings = "text";
    for (const tell of world.changed) tell();
  });
  await expect(tab.getByText("The service did not answer as agreed.")).toBeVisible();
});

test("a secret that is needed is typed each time, and one a row or a default has is asked for", async ({
  page: tab,
}) => {
  await tab.evaluate(() => {
    const hide = { type: "string", title: "Key", writeOnly: true };
    PANEL.actions.set!.input = { properties: { key: hide }, required: ["key"] };
    PANEL.actions.close!.input = { properties: { topic: hide } };
    PANEL.actions.add!.input = { properties: { key: { ...hide, default: "old-default" } } };
    world.answers.settings = {};
    world.set.settings = ["key"];
    setPanel({ ...PANEL });
  });
  await row(tab, "garden").getByRole("button", { name: "Close" }).click();
  const dialog = tab.getByRole("dialog");
  await expect(dialog.getByLabel("Key")).toHaveValue("");
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await button(tab, "Add a topic").click();
  await expect(dialog.getByLabel("Key")).toHaveValue("");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect.poll(() => ran(tab)).toEqual([["add", {}]]);
  await tab.evaluate(() => setPage("settings"));
  const key = tab.getByLabel("Key *");
  await expect(key).toHaveAccessibleDescription("One is set. It is needed again here.");
  await expect(tab.getByRole("button", { name: /^Remove/ })).toHaveCount(0);
  await button(tab, "Save").click();
  // The browser says so itself, at the field.
  expect(await key.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true);
  await expect(key).toBeFocused();
  expect(await ran(tab)).toHaveLength(1);
});

test("a secret of every type can be replaced, taken away and kept", async ({ page: tab }) => {
  await secrets(tab);
  await tab.getByLabel("Text", { exact: true }).fill("new-text");
  // The one that is set looks like any other.
  const level = tab.getByLabel("Level", { exact: true });
  await level.selectOption("old-level");
  await expect(level).toHaveValue("old-level");
  await level.selectOption("high");
  await tab.getByLabel("Open", { exact: true }).selectOption("false");
  await tab.getByLabel("Number", { exact: true }).pressSequentially("-1.5");
  await tab.getByLabel("List", { exact: true }).pressSequentially("new-one\nnew-two");
  const all = JSON.stringify((await index(tab)).map((entry) => ({ ...entry, actions: [] })));
  expect(all).not.toMatch(/old-|new-|high|1\.5/);
  await button(tab, "Save").click();
  await expect.poll(async () => (await ran(tab)).length).toBe(1);
  expect((await ran(tab))[0]![1]).toEqual({
    text: "new-text",
    number: -1.5,
    list: ["new-one", "new-two"],
    level: "high",
    open: false,
  });
  await button(tab, "Undo").click();
  await expect(level).toHaveValue("");
  await expect(tab.getByLabel("Text", { exact: true })).toHaveValue("");

  for (const name of ["Number", "List", "Level"])
    await button(tab, `Remove what is set: ${name}`).click();
  await expect(level).toHaveAccessibleDescription("What was set will be removed.");
  await button(tab, "Keep what is set: Number").click();
  await button(tab, "Save").click();
  await expect.poll(async () => (await ran(tab)).length).toBe(2);
  expect((await ran(tab))[1]![1]).toEqual({});
  expect(await tab.evaluate(() => world.removed[1])).toEqual(["list", "level"]);
  // A new one in its place is not taken away.
  await level.selectOption("low");
  await button(tab, "Save").click();
  await expect.poll(async () => (await ran(tab)).length).toBe(3);
  expect((await ran(tab))[2]![1]).toEqual({ level: "low" });
  expect(await tab.evaluate(() => world.removed[2])).toEqual(["list"]);

  await tab.getByLabel("Number", { exact: true }).fill("many");
  await expect(tab.getByText("Give a number.", { exact: true })).toBeVisible();
  await button(tab, "Save").click();
  await expect(tab.getByText("Still missing: Number")).toBeAttached();
  expect(await ran(tab)).toHaveLength(3);
});

test("whatever a service calls its rows, parts and fields, each has an id of its own", async ({
  page: tab,
}) => {
  const twice = () => tab.evaluate(() => page.twice());
  const close = async (row: string) => {
    await tab.evaluate((id) => page.invoke(id, "press"), `panel/topics/2/${row}/close`);
    return (await ran(tab)).at(-1)![1];
  };
  for (const names of [
    ["a", "a", "a#2", "b"],
    ["a#2", "a", "a", "b"],
    ["a", "a#2", "a", "a#3", "a", "b"],
  ]) {
    await tab.evaluate((names) => {
      world.answers.topics = names.map((topic) => ({ topic }));
      for (const tell of world.changed) tell();
    }, names);
    await expect(tab.getByRole("table").getByRole("row")).toHaveCount(names.length + 1);
    await tab.evaluate(() => page.ready());
    expect(await twice(), String(names)).toEqual([]);
    expect(await close("a#2"), String(names)).toEqual({ topic: "a#2" });
  }
  // A row without a name is called by its place, unless another one is called that.
  await tab.evaluate(() => {
    world.answers.topics = [{ readers: 5 }, { topic: "0" }, { topic: "" }];
    for (const tell of world.changed) tell();
  });
  await expect(tab.getByRole("table").getByRole("row")).toHaveCount(4);
  expect(await close("0")).toEqual({ topic: "0" });
  expect(await twice()).toEqual([]);

  await tab.evaluate(() => {
    const fact = (key: string) => ({ key, label: key });
    world.answers.state = {};
    const part = (id: string | undefined, ...keys: string[]) => ({
      id,
      type: "facts" as const,
      title: `${id}`,
      source: "state",
      items: keys.map(fact),
    });
    const sections: Panel["pages"][0]["sections"] = [
      part("3", "problem", "problem"),
      part("1/problem"),
      part(undefined, "x"),
      part("3"),
      { id: "form", type: "form", submit: "add" },
      { id: "form/save", type: "form", submit: "add" },
      { id: "form/fields", type: "facts", source: "state", items: [fact("a"), fact("none")] },
    ];
    PANEL.actions.add!.input = {
      properties: Object.fromEntries(
        ["a", "a/remove", "a/state", "a%2Fstate", "none", "save"].map((key) => [
          key,
          { type: "string", writeOnly: true, default: "x" },
        ]),
      ),
    };
    setPanel({ ...PANEL, pages: [{ id: "topics", title: "Topics", sections }] });
  });
  await expect(tab.locator('[data-el="panel/topics/form%2Fsave"]')).toBeVisible();
  await expect(tab.locator('[data-el="panel/topics/3#2"]')).toBeVisible();
  await tab.evaluate(() => page.ready());
  expect(await twice()).toEqual([]);
});

test("what may no longer be done is not sent, and the dialog says why", async ({ page: tab }) => {
  await button(tab, "Add a topic").click();
  const dialog = tab.getByRole("dialog", { name: "Add a topic" });
  await dialog.getByLabel("Topic *").fill("doors");
  await tab.evaluate(() => world.denied.add("add"));
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByRole("alert")).toContainText("You may not do this any more.");
  await expect(dialog.getByLabel("Topic *")).toHaveValue("doors");
  await tab.evaluate(() => {
    world.denied.delete("add");
    const { add: _, ...actions } = PANEL.actions;
    setPanel({ ...PANEL, actions });
  });
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByRole("alert")).toContainText("does not offer this any more.");
  expect(await ran(tab)).toEqual([]);
  // The service has it again: what was typed is still there.
  await tab.evaluate(() => setPanel({ ...PANEL }));
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect.poll(() => ran(tab)).toEqual([["add", { topic: "doors", keep: 7 }]]);
  // Without a dialog it is the same.
  await tab.evaluate(() => world.denied.add("close"));
  await row(tab, "garden").getByRole("button", { name: "Close" }).click();
  await expect(tab.locator('[data-el="panel-box/topics/2"]').getByRole("alert")).toContainText(
    "You may not do this any more.",
  );
  expect(await ran(tab)).toHaveLength(1);
});

test("every part is in the index once, and an assistant only gets as far as a preview", async ({
  page: tab,
}) => {
  const all = await index(tab);
  for (const id of ["1/today", "2", "2/garden", "2/garden/close", "3/add"])
    expect(
      all.find((entry) => entry.id === `panel/topics/${id}`),
      id,
    ).toBeTruthy();
  expect(all.filter(({ actions, name }) => actions.length > 0 && !name)).toEqual([]);
  expect(await tab.evaluate(() => page.twice())).toEqual([]);
  expect(
    await tab.evaluate(() => page.invoke("panel/topics/2/garden/close", "press")),
  ).toMatchObject({ ok: true, job: "7" });
  const secret = await tab.evaluate(() => page.invoke("panel-result/7/show", "reveal"));
  expect(secret.ok).toBe(false);
});

test("rows of one name and names with a slash are told apart", async ({ page: tab }) => {
  await tab.evaluate(() => {
    world.answers.topics = ["a", "a", "a/close", null, "text"].map((topic) =>
      topic === "text" ? topic : { topic },
    );
    for (const tell of world.changed) tell();
  });
  for (const id of ["a", "a#2", "a%2Fclose", "a/close", "3"])
    await expect(tab.locator(`[data-el="panel/topics/2/${id}"]`), id).toBeAttached();
  await expect(tab.locator('[data-el="panel/topics/2/a/close"]')).toHaveRole("button");
  expect(await tab.evaluate(() => page.twice())).toEqual([]);
});

test("a part that did not answer as agreed says so, and the others still work", async ({
  page: tab,
}) => {
  await tab.evaluate(() => {
    world.answers.state = ["not", "an", "object"];
    world.answers.topics = new Error("No access to the topics.");
    for (const tell of world.changed) tell();
  });
  const said = (part: string) => tab.locator(`[data-el="panel-problem/topics/${part}"]`);
  await expect(said("1")).toContainText("The service did not answer as agreed.");
  await expect(said("2")).toContainText("No access to the topics.");
  await button(tab, "Add a topic").click();
  await expect(tab.getByRole("dialog")).toBeVisible();
});

test("what changed is read again, once for many changes, and nothing blinks", async ({
  page: tab,
}) => {
  await tab.evaluate(() => {
    world.asked.length = 0;
    world.held.add("topics");
    for (let i = 0; i < 20; i++) for (const tell of world.changed) tell();
    world.answers.topics = [...(world.answers.topics as object[]), { topic: "doors" }];
  });
  await expect(row(tab, "garden")).toBeVisible();
  await expect(tab.locator(".gl-loading")).toHaveCount(0);
  await tab.evaluate(() => {
    world.held.clear();
    for (const { go } of world.waiting.splice(0)) go();
  });
  await expect(row(tab, "doors")).toBeVisible();
  const asked = await tab.evaluate(() => world.asked.filter((one) => one === "push/topics"));
  expect(asked).toHaveLength(2);
});

test("a slow part holds back what is below it, and another service starts with nothing", async ({
  page: tab,
}) => {
  await tab.evaluate(() => {
    world.held.add("state");
    setService("mail");
  });
  await expect(tab.locator(".gl-loading").filter({ visible: true })).toHaveCount(1);
  await expect(button(tab, "Add a topic")).toHaveCount(0);
  await expect(tab.getByText("1.248")).toHaveCount(0); // of the other service
  await tab.evaluate(() => world.waiting.splice(0).forEach(({ go }) => go()));
  await expect(button(tab, "Add a topic")).toBeVisible();
  expect(await tab.evaluate(() => world.asked)).toContain("mail/topics");
});

test("a value for one look: only a person gets it, and it does not stay", async ({ page: tab }) => {
  await expect(tab.getByText("The app keeps no copy.")).toBeVisible();
  await tab.evaluate(() => (world.mode = "throws"));
  await button(tab, "Show once").click();
  await expect(tab.getByRole("alert")).toContainText("It was shown already.");
  await tab.evaluate(() => (world.mode = "job"));
  await button(tab, "Show once").click();
  await expect(tab.getByText("tk_7")).toBeVisible();
  expect(JSON.stringify(await index(tab))).not.toContain("tk_7");
  await tab.evaluate(() => setJob("8"));
  await expect(tab.getByText("tk_7")).toHaveCount(0);
  await expect(button(tab, "Show once")).toBeVisible();
});

test("a table can be drawn, and keeps its rows", async ({ page: tab }) => {
  await tab.evaluate(() => {
    const [facts, table] = PANEL.pages[0]!.sections as [object, object];
    const drawn = (more: object) => ({ ...table, row_actions: [], name: "topic", ...more });
    setPanel({
      ...PANEL,
      pages: [
        {
          id: "topics",
          title: "Topics",
          sections: [
            facts,
            drawn({ id: "way", title: "Way", draw: "flow", by: "readers" }),
            drawn({ id: "past", title: "Past", draw: "timeline", when: "last", by: "who" }),
            { type: "from-later", id: "new" },
          ] as Panel["pages"][0]["sections"],
        },
      ],
    });
  });
  await expect(tab.getByRole("img", { name: "Way: alerts, garden" })).toBeVisible();
  await expect(tab.getByRole("img", { name: "Past: alerts, garden" })).toContainText("31.12.2026");
  await expect(tab.getByRole("row", { name: /garden/ })).toHaveCount(2);
  expect(await tab.evaluate(() => page.twice())).toEqual([]);
});

test("the app says what its own words are", async ({ page: tab }) => {
  await settings(tab);
  await expect(tab.getByText("Its own interface cannot be opened yet.")).toBeVisible();
  await tab.evaluate(() =>
    setWords({ save: "Vorbereiten", run: "Vorschau", closed: "Noch nicht freigegeben." }),
  );
  await expect(button(tab, "Vorbereiten")).toBeVisible();
  await expect(tab.getByText("Noch nicht freigegeben.")).toBeVisible();
});

test("a timeline says who did it only when the service says so", async ({ page: tab }) => {
  await tab.evaluate(() => {
    world.answers.topics = ["person", "system", "anna", null].map((who, i) => ({
      topic: `event ${i}`,
      who,
      readers: i,
    }));
    const [, table] = PANEL.pages[0]!.sections as [object, object];
    const past = { ...table, row_actions: [], draw: "timeline", name: "topic", by: "who" };
    setPanel({
      ...PANEL,
      pages: [
        {
          id: "topics",
          title: "Topics",
          sections: [past as unknown as Panel["pages"][0]["sections"][0]],
        },
      ],
    });
    for (const tell of world.changed) tell();
  });
  const events = tab.locator(".gl-event");
  await expect(events).toHaveText([
    /By a person: event 0/,
    /By itself: event 1/,
    /event 2/,
    /event 3/,
  ]);
  for (const i of [2, 3]) await expect(events.nth(i)).not.toContainText("By");
});

test("what a service describes wrongly is said in its place, and the rest works", async ({
  page: tab,
}) => {
  const show = (panel: unknown) => tab.evaluate((panel) => setPanel(panel as Panel), panel);
  const deep = (levels: number) => {
    let one: object = { writeOnly: true };
    for (let i = 0; i < levels; i += 1) one = { items: one };
    return one;
  };
  const good = { type: "actions", actions: [{ action: "add", label: "Add a topic" }] };
  await show({
    pages: [
      {
        id: "topics",
        title: "Topics",
        sections: [
          null,
          { type: "facts", source: "state", items: "none" },
          { type: "table", source: "topics", key: 7, columns: [] },
          { type: "facts", title: { no: "text" }, source: "state", items: [] },
          { type: "form", submit: "nobody" },
          { type: "form", submit: "deep" },
          { type: "form", submit: "wide" },
          good,
        ],
      },
    ],
    actions: {
      add: { label: "Add a topic", input: { properties: { topic: { type: "string" } } } },
      deep: { label: "Deep", input: { properties: { one: deep(300) } } },
      wide: {
        label: "Wide",
        input: { properties: { one: { enum: Array.from({ length: 6000 }, (_, i) => i) } } },
      },
    },
  });
  const wrong = tab.getByText(/^(Warning: )?A part cannot be shown as it should/);
  await expect(wrong).toHaveCount(7);
  await expect(wrong.nth(1)).toContainText("This has to be a list. (page.sections[1].items)");
  await expect(wrong.nth(5)).toContainText("This is nested too deep. (actions.deep.input)");
  await button(tab, "Add a topic").click();
  await expect(tab.getByRole("dialog").getByLabel("topic")).toBeVisible();
  await tab.getByRole("button", { name: "Abbrechen" }).click();
  expect(await tab.evaluate(() => page.twice())).toEqual([]);
  // Not one part is right, or there is none.
  await show({ pages: [{ id: "topics", title: "Topics" }], actions: {} });
  await expect(tab.getByText(/This page cannot be shown/)).toContainText("(page.sections)");
  for (const sections of [[], [{ type: "from-later" }]]) {
    await show({ pages: [{ id: "topics", title: "Topics", sections }], actions: {} });
    await expect(tab.getByText("There is nothing here to show.")).toBeVisible();
  }
});

test("too much is cut, and the page says so", async ({ page: tab }) => {
  await tab.evaluate(() => {
    const many = <T>(length: number, of: (i: number) => T) =>
      Array.from({ length }, (_, i) => of(i));
    let nested: unknown = [];
    for (let i = 0; i < 100_000; i += 1) nested = [nested];
    world.answers.topics = many(1000, (i) => ({ topic: `t${i}`, last: "x".repeat(6000) }));
    world.answers.state = { long: "y".repeat(1_000_000), nested };
    setPanel({
      pages: [
        {
          id: "topics",
          title: "Topics",
          sections: [
            {
              type: "facts",
              source: "state",
              items: [
                { key: "long", label: "z".repeat(5000) },
                { key: "nested", label: "Nested" },
              ],
            },
            {
              type: "table",
              source: "topics",
              key: "topic",
              columns: many(40, (i) => ({ key: i === 1 ? "last" : "topic", label: `c${i}` })),
              draw: "timeline",
              name: "topic",
            },
            ...many(60, (i) => ({ type: "link" as const, label: `l${i}`, url: null })),
          ],
        },
      ],
      actions: {},
    });
    for (const tell of world.changed) tell();
  });
  const rows = tab.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(201);
  for (const said of [
    "Rows shown: 200 of 1000",
    "Rows in the drawing: 30 of 1000",
    "Columns shown: 30 of 40",
    "Parts shown: 50 of 62",
  ])
    await expect(tab.getByText(said)).toBeVisible();
  const long = tab.locator('[data-el="panel/topics/1/long"]');
  await expect(long.locator("dd bdi")).toHaveText(/^y{5000}…$/);
  await expect(rows.nth(1).locator("bdi").nth(1)).toHaveText(/^x{1000}…$/);
  await expect(long.locator("dt")).toHaveText(/^z{300}…$/);
  await expect(tab.locator('[data-el="panel/topics/1/nested"] dd')).toHaveText("…");
  // Nothing is out of reach.
  await button(tab, "Show more").click();
  await expect(rows).toHaveCount(401);
  await rows.nth(1).getByRole("button", { name: "Show all characters: 6000" }).click();
  await expect(rows.nth(1).locator("bdi").nth(1)).toHaveText(/^x{6000}$/);
  expect(await tab.evaluate(() => page.twice())).toEqual([]);
});

// A service may be broken or taken over. What it sends is text, wherever it stands.
test("nothing a service sends runs or is fetched, and only links to the web are links", async ({
  page: tab,
}) => {
  const asked: string[] = [];
  tab.on("request", (request) => asked.push(request.url()));
  await tab.evaluate(() => {
    const away = "https://away.example";
    const bad = [
      `<img src="${away}/a.png" onerror="window.hit=1">`,
      `<script src="${away}/b.js"></script><script>window.hit=1</script>`,
      `<iframe src="${away}/c"></iframe><style>@import "${away}/d.css"</style>`,
      `<a href="javascript:window.hit=1">go</a> ![x](${away}/e.png) url(${away}/f.png)`,
      `"><svg onload="window.hit=1"><image href="${away}/g.png"/></svg>`,
    ].join("\n");
    const stopped: string[] = [];
    Object.assign(window, { stopped, bad });
    // What the policy stops is not always a request, but it was tried.
    document.addEventListener("securitypolicyviolation", (event) => stopped.push(event.blockedURI));
    const made = { [bad]: bad, __html: bad, dangerouslySetInnerHTML: { __html: bad } };
    Object.assign(world.answers, {
      state: made,
      topics: [{ ...made, topic: bad }],
      settings: made,
    });
    const columns = [
      { key: "topic", label: bad },
      { key: bad, label: bad, format: bad as "text" },
      { key: "dangerouslySetInnerHTML", label: bad },
    ];
    const addresses = [
      "javascript:window.hit=1",
      "data:text/html,hit",
      "//away.example/h",
      " blob:x",
    ];
    setPanel({
      pages: [
        {
          id: "topics",
          title: bad,
          sections: [
            { type: "facts", title: bad, source: "state", items: columns },
            {
              type: "table",
              title: bad,
              source: "topics",
              key: "topic",
              columns,
              row_actions: [{ action: "add", label: bad, args: {} }],
              draw: "flow",
              name: "topic",
              note: bad,
              by: bad,
            },
            { type: "form", title: bad, source: "settings", submit: "add" },
            { type: "actions", title: bad, actions: [{ action: "add", label: bad }] },
            ...addresses.map((url) => ({ type: "link" as const, label: bad, url })),
            { type: "link", label: "Safe", url: `${away}/safe` },
          ],
        },
      ],
      actions: {
        add: {
          label: bad,
          input: {
            properties: {
              [bad]: { type: "string", title: bad, description: bad, default: bad },
              one: { enum: [bad], title: bad },
              all: { type: "object", title: bad, default: made },
              __proto__: { type: "string" },
            },
          },
        },
      },
    });
    for (const tell of world.changed) tell();
  });
  await expect(tab.getByRole("link")).toHaveCount(1);
  await expect(tab.getByRole("link")).toHaveAttribute("href", "https://away.example/safe");
  await expect(tab.getByRole("table")).toContainText("<img src=");
  await tab.locator('[data-el="panel/topics/4/add"]').click();
  await expect(tab.getByRole("dialog")).toContainText("<img src=");
  await expect(
    tab.locator(":is(.gl-panel, dialog) :is(img, iframe, script, style, image, object, embed)"),
  ).toHaveCount(0);
  expect(
    await tab.evaluate(() =>
      [...document.querySelectorAll("*")].flatMap((node) =>
        [...node.attributes].filter(({ name }) => /^on/i.test(name)).map(({ name }) => name),
      ),
    ),
  ).toEqual([]);
  const own = new URL(tab.url()).origin;
  expect(asked.filter((url) => !url.startsWith(own))).toEqual([]);
  expect(await tab.evaluate(() => (window as unknown as { stopped: string[] }).stopped)).toEqual(
    [],
  );
  expect(await tab.evaluate(() => "hit" in window)).toBe(false);
});

for (const width of [1280, 320])
  test(`axe finds nothing and nothing is too wide, ${width} px`, async ({ page: tab }) => {
    await tab.setViewportSize({ width, height: 800 });
    for (const name of ["topics", "settings", "secrets"]) {
      if (name === "secrets") await secrets(tab);
      else await tab.evaluate((name) => setPage(name), name);
      await tab.evaluate(() => page.ready());
      const wide = () => tab.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(await wide()).toBeLessThanOrEqual(0);
      expect((await new AxeBuilder({ page: tab }).analyze()).violations).toEqual([]);
    }
    if (width > 1000) return;
    // On a phone a row is a card, and its buttons need no heading.
    await tab.evaluate(() => setPage("topics"));
    const last = row(tab, "garden").getByRole("cell").last();
    await expect(last.getByRole("button", { name: "Close" })).toBeVisible();
    expect(await last.evaluate((td) => getComputedStyle(td, "::before").content)).toMatch(
      /none|^$/,
    );
  });
