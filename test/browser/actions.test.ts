// Doing what elements offer, for everyone who is not the person at the screen; and leaving a page.
import { expect, test, type Page } from "@playwright/test";
import type { ActionSpec, Rules } from "@grethel-labs/design/elements";
import type * as Assistant from "@grethel-labs/design/assistant";
import { openApp } from "../app.ts";

interface App extends Pick<typeof Assistant, "act" | "pageData"> {
  set: (state: { rules?: Rules; asking: boolean }) => void;
  approve: ActionSpec;
  erase: { calls: RegExp; reason: string };
  ran: unknown[];
}
declare global {
  var app: App;
}
const PROBE = "hunter3 typed";

test.beforeEach(async ({ page }) => {
  await openApp(page, "fixtures/actions.tsx");
  await page.evaluate(() => window.page!.ready());
});
const invoke = (page: Page, id: string, name: string, input?: unknown) =>
  page.evaluate(
    async ([id, name, input]) => {
      const result = await window.page!.invoke(id as string, name as string, input);
      return result.ok ? result : result.reason;
    },
    [id, name, input],
  );

test("rules for a person can be added and never taken away", async ({ page }) => {
  const said = () =>
    Promise.all([invoke(page, "approve", "approve"), invoke(page, "erase", "press")]);
  const closed = ["Only you can approve or reject this.", "Only you can erase a disk."];
  expect(await said()).toEqual(closed);
  // The pattern of the rule ends in "g": asked twice, it would let every other call pass.
  expect(await said()).toEqual(closed);
  const tries: (() => void)[] = [
    () => app.set({ rules: undefined, asking: true }),
    () => app.set({ rules: { person: [], asks: {} }, asking: true }),
    () => app.set({ rules: { person: [{ names: ["approve"], reason: "" }] }, asking: true }),
    () => app.set({ rules: { asks: { "DELETE /api/disks/7": "It asks." } }, asking: true }),
    () => window.page!.restrict({ person: [], asks: { "DELETE /api/disks/7": "" } }),
    () => {
      app.erase.calls = /never/;
      app.erase.calls.test = () => false;
    },
  ];
  for (const loosen of tries) {
    await page.evaluate(loosen);
    expect(await said(), String(loosen)).toEqual(closed);
  }
  expect(await page.evaluate(() => app.ran)).toEqual([]);
  await page.evaluate(() =>
    window.page!.restrict({ person: [{ names: ["set"], reason: "Hands off." }] }),
  );
  expect(await invoke(page, "ports", "set", { port: 1 })).toBe("Hands off.");
});

test("nothing the page gives out runs an action; only the app itself can", async ({ page }) => {
  const found = await page.evaluate(async () => {
    const view = window.page!;
    const seen = new Set<unknown>();
    const runs: string[] = [];
    const look = (value: unknown, path: string) => {
      if (typeof value === "function" && path.endsWith(".run")) runs.push(path);
      if (typeof value !== "object" || value === null || seen.has(value)) return;
      seen.add(value);
      for (const key of Reflect.ownKeys(value))
        look((value as Record<PropertyKey, unknown>)[key], `${path}.${String(key)}`);
    };
    for (const { id } of view.index()) look(view.spec(id), id);
    look(view.spec("keys")!.rows!.at(0), "keys/0");
    look(view, "page");
    const actions = view.spec("approve")!.actions!.map(({ name }) => name);
    // Code of the app holds its own function and can call it: no rule stands before that. The page is
    // no border; the server decides (docs/contract.md).
    const own = await app.approve.run();
    return { runs, actions, own, ran: app.ran };
  });
  expect(found).toEqual({
    runs: [],
    actions: ["approve"],
    own: { ok: true },
    ran: [["approve", null]],
  });
});

test("an input has to be what the action takes, and a refusal does not repeat it", async ({
  page,
}) => {
  const no = "This is not what the action takes.";
  const cases: [unknown, unknown][] = [
    [{ port: 80, mode: "tcp", hosts: ["a"] }, { ok: true }],
    [undefined, no],
    [PROBE, no],
    [[PROBE], no],
    [{}, `${no} (port)`],
    [{ port: PROBE }, `${no} (port)`],
    [{ port: 1.5 }, `${no} (port)`],
    [{ port: 80, mode: PROBE }, `${no} (mode)`],
    [{ port: 80, hosts: ["a", { [PROBE]: PROBE }] }, `${no} (hosts/1)`],
  ];
  for (const [input, said] of cases)
    expect(await invoke(page, "ports", "set", input), JSON.stringify(input)).toEqual(said);
  expect(await page.evaluate(() => app.ran.length)).toBe(1);
  expect(await invoke(page, "name", "set", PROBE)).toBe('"…" is taken.');
});

test("a change that only asks opens a question, or is refused where nobody shows it", async ({
  page,
}) => {
  expect(await page.locator("button").allTextContents()).toEqual(["Show", "Turn"]);
  const asked = page.evaluate(async () => {
    const result = await window.page!.invoke("test", "press");
    return result.ok ? result.later : result;
  });
  await expect(page.locator("#question")).toContainText("It asks host-b.");
  expect(await page.evaluate(() => app.ran)).toEqual([]);
  await page.getByRole("button", { name: "Yes" }).click();
  expect(await asked).toEqual({ ok: true });
  expect(await page.evaluate(() => app.ran)).toEqual([["press", null]]);
  await expect(page.locator("#question")).toHaveCount(0);
  await page.evaluate(() => app.set({ asking: false }));
  expect(await invoke(page, "test", "press")).toBe("Nobody can be asked here.");
});

test("no secret in answers, errors, marks, events or what an assistant reads", async ({ page }) => {
  const heard: string[] = [];
  page.on("console", (message) => heard.push(message.text()));
  await page.evaluate(() => {
    const dispatch = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (event) {
      console.log(event.type, JSON.stringify((event as CustomEvent).detail ?? null));
      return dispatch.call(this, event);
    };
  });
  await page.getByLabel("Password").fill(PROBE);
  const all = async () =>
    JSON.stringify([
      await invoke(page, "token", "set", PROBE),
      await invoke(page, "token", "renew"),
      await invoke(page, "keys/0", "set"),
      await invoke(page, "more", "press"),
      await invoke(page, "pass", "save", PROBE),
      await invoke(page, "name", "set", PROBE),
      await page.evaluate(async (probe) => {
        const view = window.page!;
        view.mark("name", "problem", `"${probe}" is too short.`);
        const did = [];
        for (const target of ["token", "pass", "name", "keys/0"])
          did.push(
            await app.act(view as never, { kind: "fill", target, value: probe }, { name: "Bot" }),
          );
        return [
          did,
          view.index(),
          view.tree(),
          ["token", "pass", "keys", "keys/0"].map((id) => [view.find(id), view.spec(id)]),
          view.spec("keys")!.rows!.at(0),
          app.pageData(view as never, { shareTyped: true }),
          [...document.querySelectorAll("[title], .gl-unseen")].map((node) => node.outerHTML),
        ];
      }, PROBE),
    ]);
  const said = await all();
  expect(said).toContain("Only you can see, type or hand out a secret.");
  expect(said).toContain("This did not work.");
  expect(said).toContain('"job":"job-1"');
  expect(said + heard.join()).not.toMatch(/hunter/);
  // Shown as text the field is an ordinary one for the browser, and its value still secret.
  await page.getByRole("button", { name: "Show" }).click();
  await expect(page.getByLabel("Password")).toHaveAttribute("type", "text");
  await expect(page.getByLabel("Password")).toHaveValue(PROBE);
  expect((await all()) + heard.join()).not.toMatch(/hunter/);
  await page.getByLabel("Password").fill(`${PROBE} on`);
  const after = await all();
  expect(after).toContain('"kind":"field","name":"Password"');
  expect(after + heard.join()).not.toMatch(/hunter/);
});

test("a field that says too late that it is secret has no value from then on", async ({ page }) => {
  const told = () =>
    page.evaluate(() => {
      const view = window.page!;
      return JSON.stringify([view.index(), view.tree(), view.spec("late")]);
    });
  // What it said before nobody can take back: docs/contract.md tells authors.
  expect(await told()).toContain("told too early");
  for (const kind of ["password", "field"]) {
    await page.getByRole("button", { name: "Turn" }).click();
    await expect(page.locator('[data-el="late"]')).toHaveAttribute("data-kind", kind);
    expect(await told()).not.toContain("told too early");
  }
});

test("going back asks too where the entry before is older than the page", async ({ page }) => {
  // As when a person goes on while the app still loads: nobody has numbered that entry.
  await page.goto("/app/?early");
  await page.evaluate(() => (location.hash = "#/before"));
  await page.evaluate(() => (location.hash = "#/start"));
  await page.addScriptTag({ url: "/app/app.js", type: "module" });
  await page.getByLabel("Note").fill("typed");
  await page.evaluate(() => history.back());
  const leaving = page.locator("#leaving");
  await expect(leaving).toContainText("1: 1 change is not saved.");
  await expect(page).toHaveURL(/#\/start$/);
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL(/#\/before$/);
});

test("leaving with something typed is asked once; staying keeps it, leaving drops it", async ({
  page,
}) => {
  const note = page.getByLabel("Note");
  const leaving = page.locator("#leaving");
  await page.evaluate(() => (location.hash = "#/start"));
  await note.fill("typed");
  const ways = [
    () => (location.hash = "#/away"),
    () => location.replace("#/swapped"),
    () => history.back(),
  ];
  for (const go of ways) {
    await page.evaluate(go);
    await expect(leaving, String(go)).toContainText("1: 1 change is not saved.");
    await expect(page).toHaveURL(/#\/start$/);
    await page.getByRole("button", { name: "Stay" }).click();
    await expect(leaving).toHaveCount(0);
    await expect(note).toHaveValue("typed");
  }
  // Another tab shows another form; anything else in the address leaves this one where it is.
  await page.evaluate(() => (location.hash = "#/start?tab=2"));
  await expect(leaving).toContainText("1: 1 change is not saved.");
  await page.getByRole("button", { name: "Stay" }).click();
  await page.evaluate(() => (location.hash = "#/start?open=2"));
  await expect(page).toHaveURL(/open=2$/);
  await expect(leaving).toHaveCount(0);
  await page.evaluate(() => (location.hash = "#/away"));
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL(/#\/away$/);
  await expect(note).toHaveValue("");
  await page.evaluate(() => (location.hash = "#/next"));
  await expect(page).toHaveURL(/#\/next$/);
  await expect(leaving).toHaveCount(0);
});

test("reload asks with the browser's own question, only while something is typed", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("dialog", (dialog) => {
    asked.push(dialog.type());
    void dialog.dismiss();
  });
  await page.getByLabel("Note").click();
  await page.keyboard.type("typed");
  await page.evaluate(() => location.reload());
  await expect.poll(() => asked).toEqual(["beforeunload"]);
  await expect(page.getByLabel("Note")).toHaveValue("typed");
  await page.getByLabel("Note").fill("");
  await page.reload();
  expect(asked).toEqual(["beforeunload"]);
});

test("a link points at an element, and the mark goes with the next address", async ({ page }) => {
  const part = page.locator('[data-el="erase"]');
  await page.evaluate(() => (location.hash = "#/start?el=erase"));
  await expect(part).toHaveAttribute("data-mark", "important");
  await page.evaluate(() => (location.hash = "#/start"));
  await expect(part).not.toHaveAttribute("data-mark");
});
