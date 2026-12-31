/** @jsxImportSource react */
// What an assistant can do and learn on a page, marks on a drawing, and leaving a page with something
// typed: played with the elements of OpsTend and with ours. See parity.test.ts.
import { useState, type ReactElement, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type {
  ActionResult,
  ActionSpec,
  AnySpec,
  ElementProps,
} from "@grethel-labs/design/elements";
import type { Did, PageData, Wanted } from "@grethel-labs/design/assistant";

interface Form {
  count: number;
  summary: string;
  stays: (to: string) => boolean;
  drop: () => void;
}
interface AnyPage {
  index: () => { id: string; value?: string; marks: string[] }[];
  ready: () => Promise<void>;
  mark: (id: string, kind: string, why?: string) => boolean;
  invoke: (id: string, action: string, input?: unknown) => Promise<ActionResult>;
  answer: (yes: boolean) => Promise<ActionResult>;
  question: { id: string; name: string; action: string; sentence: string } | null;
  watch: (tell: () => void) => () => void;
}
export interface ActionKit {
  /** Its rules say that unsealing is for a person, and that UPDATES and TEST only ask. */
  Page: (props: { children: ReactNode }) => ReactElement;
  useElement: (spec: AnySpec) => ElementProps;
  usePage: () => unknown;
  act: (page: never, wanted: Wanted) => Promise<Did>;
  data: (page: never, shareTyped: boolean) => PageData;
  forms: (page: never) => {
    add: (form: Form) => () => void;
    asks: (asker: (to: string, leave: () => void) => void) => () => void;
  };
  /** What it says when changes are not allowed; the words differ. */
  notAllowed: string;
}

export const UPDATES = "POST /api/updates/check";
export const UPDATES_SAYS = "OpsTend asks for new versions of OpsTend.";
export const UNSEAL = "POST /api/secrets/unseal";
export const UNSEAL_SAYS =
  "Only you can unseal the secret store, replace its key or switch the emergency mode.";

const later = (ms: number) => new Promise((next) => setTimeout(next, ms));
const DRAWING = `<svg viewBox="0 0 300 100" width="300" height="100">
  <g data-el="draw/group" data-drawing="map"><rect x="20" y="30" width="80" height="40"/><text x="30" y="55">one</text></g>
  <rect data-el="draw/shape" x="130" y="30" width="40" height="40" transform="translate(5 0)"/>
  <g id="a" class="base"><circle cx="220" cy="50" r="20"/></g>
  <g id="b" class="base"><rect x="250" y="40" width="20" height="20"/></g>
  <g data-el="draw/parts" data-outline=".base"></g>
</svg>`;

export async function playActions({ Page, useElement, usePage, ...kit }: ActionKit) {
  let page!: AnyPage;
  interface State {
    text: string;
    asks: string | undefined;
    there: boolean;
  }
  let set!: (change: Partial<State>) => void;
  const ran: unknown[] = [];
  const action = (
    name: string,
    effect: ActionSpec["effect"],
    more: Partial<ActionSpec> = {},
  ): ActionSpec => ({
    name,
    effect,
    run: async (input) => (ran.push([name, input ?? null]), { ok: true }),
    ...more,
  });
  const fails = async () => ({ ok: false, reason: "It is too late." }) as const;
  const breaks = async () => {
    throw new Error("The line is dead.");
  };

  const Part = ({ spec, children }: { spec: AnySpec; children?: ReactNode }) => (
    <div {...useElement(spec)}>{children}</div>
  );
  function App() {
    const [state, change] = useState<State>({ text: "old", asks: undefined, there: true });
    page = usePage() as AnyPage;
    set = (part) => flushSync(() => change((old) => ({ ...old, ...part })));
    const fill = action("set", "draft", {
      input: { type: "string" },
      run: async (input) => (change((old) => ({ ...old, text: String(input) })), { ok: true }),
    });
    const button = (id: string, name: string, actions: ActionSpec[], disabled?: string) => (
      <Part spec={{ id, kind: "button", name, actions, disabled }} />
    );
    return (
      <main id="main">
        <h1>Settings of my-secret-app</h1>
        <Part
          spec={{
            id: "form/text",
            kind: "field",
            name: "Text",
            value: state.text,
            actions: [fill],
          }}
        >
          <input aria-label="Text" />
        </Part>
        <Part
          spec={{
            id: "form/open",
            kind: "field",
            name: "Open",
            value: "shown",
            share: "value",
            actions: [],
          }}
        />
        <Part
          spec={{
            id: "form/size",
            kind: "choice",
            name: "Size",
            value: "small",
            actions: [
              action("set", "draft", { input: { type: "string", enum: ["small", "large"] } }),
            ],
          }}
        />
        <Part
          spec={{
            id: "form/ports",
            kind: "field",
            name: "Ports",
            actions: [
              action("set", "draft", { input: { type: "array", items: { type: "string" } } }),
            ],
          }}
        />
        <Part
          spec={{
            id: "form/token",
            kind: "secret",
            name: "Token",
            actions: [action("type-secret", "draft")],
          }}
        />
        <Part
          spec={{
            id: "note",
            kind: "text",
            name: "May read my secret app",
            value: "none",
            share: "none",
          }}
        />
        <Part spec={{ id: "zorec/say", kind: "text", name: "Its own window" }} />
        {button("do/look", "Look", [action("press", "look")])}
        {button("do/off", "Off", [action("press", "look")], "Choose something first.")}
        {button("do/fail", "Fail", [action("press", "look", { run: fails })])}
        {button("do/break", "Break", [action("press", "look", { run: breaks })])}
        {button("do/job", "Restart", [
          action("press", "change", { run: async () => ({ ok: true, job: "job-7" }) }),
        ])}
        {button("do/confirm", "Remove", [
          action("press", "change", { run: async () => ({ ok: true, waits: "confirmation" }) }),
        ])}
        {button("do/silent", "Silent", [action("press", "change")])}
        {button("job/approve", "Approve", [action("approve", "change")])}
        {button("job/yes", "Yes", [
          action("press", "change", { call: "POST /api/jobs/7/approve" }),
        ])}
        {button("job/mine", "Mine", [action("press", "look", { by: "person" })])}
        {button("store/unseal", "Unseal", [action("press", "change", { call: UNSEAL })])}
        {state.there &&
          button("ask/updates", "Look for updates", [
            action("press", "change", { call: UPDATES, asks: state.asks }),
          ])}
      </main>
    );
  }

  document.title = "Parity";
  history.replaceState(history.state, "", "#/here?tab=1");
  const box = document.createElement("div");
  box.dataset.glTheme = "plain";
  document.body.append(box);
  createRoot(box).render(
    <Page>
      <App />
    </Page>,
  );
  await later(100);
  page.watch(() => undefined); // somebody would show the question
  const log: Record<string, unknown> = {};
  const step = async (name: string, act: () => unknown) => {
    const result = await act();
    await later(50);
    log[name] = { result: result ?? null, ran: ran.splice(0), question: asked() };
  };
  const asked = () => {
    if (!page.question) return null;
    const { id, name, action: which, sentence } = page.question;
    return { id, name, action: which, sentence };
  };
  /** An answer with what became of it, in place of a promise. */
  const plain = ({ later: _later, ...result }: ActionResult & { later?: unknown }) => result;
  const invoke = async (id: string, name = "press", input?: unknown) =>
    plain(await page.invoke(id, name, input));

  await step("look", () => invoke("do/look"));
  await step("no such element, no such action", async () => [
    await invoke("no"),
    await invoke("do/look", "open"),
  ]);
  await step("a draft", async () => [
    await invoke("form/text", "set", "new"),
    page.index().find(({ id }) => id === "form/text")!.value,
  ]);
  await step("switched off, failed, broken", async () => [
    await invoke("do/off"),
    await invoke("do/fail"),
    await invoke("do/break"),
  ]);
  await step("a change ends in a preview or a confirmation", async () => [
    await invoke("do/job"),
    await invoke("do/confirm"),
    await invoke("do/silent"),
  ]);
  await step("for a person only", async () => [
    await invoke("job/approve", "approve"),
    await invoke("job/yes"),
    await invoke("job/mine"),
    await invoke("store/unseal"),
    await invoke("form/token", "type-secret", "x"),
  ]);
  let end: Promise<ActionResult> | undefined;
  const ask = async () => {
    const result = await page.invoke("ask/updates", "press");
    end = result.ok ? result.later : undefined;
    return plain(result);
  };
  await step("a question opens, and nothing else changes meanwhile", async () => [
    await ask(),
    await invoke("form/text", "set", "other"),
    await invoke("do/look"),
    await ask(),
  ]);
  await step("no", async () => [await page.answer(false), await page.answer(true)]);
  await step("yes", async () => {
    await ask();
    return [await page.answer(true), await end];
  });
  await step("yes, but it asks for something else now", async () => {
    await ask();
    set({ asks: "It asks host-b." });
    return [await page.answer(true), await end];
  });
  await step("its own sentence", ask);
  await step("the element leaves", async () => {
    const before = end;
    set({ there: false });
    return before;
  });
  set({ there: true });
  await step("the page is left", async () => {
    await ask();
    const before = end;
    location.hash = "#/there";
    const ended = await before;
    location.hash = "#/here?tab=1";
    return ended;
  });

  const act = async (wanted: Wanted) => {
    const result = await kit.act(page as never, { label: "", value: "", ...wanted });
    if (result.did === "refused" && result.reason === kit.notAllowed)
      result.reason = "Not allowed.";
    return "later" in result ? { ...result, later: result.later ? "later" : null } : result;
  };
  await step("an assistant points", async () => [
    await act({ kind: "mark", target: "do/look", action: "problem", label: "Here." }),
    await act({ kind: "mark", target: "no", action: "problem" }),
    await act({ kind: "mark", target: "zorec/say", action: "problem" }),
    await act({ kind: "highlight", target: "do/job", label: "Press this." }),
    document.querySelector('[data-el="do/job"]')!.getAttribute("title"),
  ]);
  await step("an assistant fills in", async () => [
    await act({ kind: "fill", target: "form/text", value: "typed by it" }),
    await act({ kind: "fill", target: "form/ports", value: "80\n443" }),
    await act({ kind: "fill", target: "form/token", value: "x" }),
    await act({ kind: "invoke", target: "form/size", action: "set", value: '"large"' }),
    document.querySelector('[data-el="form/text"]')!.getAttribute("title"),
  ]);
  await step("an assistant changes something", async () => [
    await act({ kind: "invoke", target: "do/job", action: "press" }),
    await act({ kind: "invoke", target: "do/job", action: "press", changes: true }),
    await act({ kind: "invoke", target: "job/approve", action: "approve", changes: true }),
    await act({ kind: "invoke", target: "ask/updates", action: "press", changes: true }),
  ]);
  await step("what it reads", async () => {
    await page.answer(false);
    return kit.data(page as never, false);
  });
  await step("what it reads after something was typed", () => {
    const field = document.querySelector("input")!;
    field.value = "my secret app";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    return [kit.data(page as never, false), kit.data(page as never, true).title];
  });

  box.querySelector("main")!.insertAdjacentHTML("beforeend", DRAWING);
  const svg = document.querySelector("svg")!;
  const enter = (page as unknown as { enter: (spec: AnySpec, up: null, node: Element) => void })
    .enter;
  for (const node of svg.querySelectorAll("[data-el]")) {
    const id = node.getAttribute("data-el")!;
    enter.call(page, { id, kind: "node", name: id }, null, node);
  }
  const drawn = () =>
    [...svg.querySelectorAll("[data-mark-part]")].map((part) =>
      [
        part.parentElement!.getAttribute("data-el") ?? "beside",
        part.previousElementSibling?.localName ?? "first",
        part.outerHTML.replaceAll("gl-mark", "mark").replace(/\s*\n\s*/g, ""),
      ].join(" · "),
    );
  const draw = (kind: string) => async () => {
    for (const id of ["draw/group", "draw/shape", "draw/parts"]) page.mark(id, kind, "Why.");
    // Badges come a few in each frame; how many frames that takes is up to the machine.
    const badges = `[class*="mark-badge"][class*="mark-${kind}"]`;
    for (let i = 0; i < 100 && svg.querySelectorAll(badges).length < 3; i++) await later(20);
    return drawn();
  };
  await step("marks on a drawing", draw("important"));
  await step("another kind takes their place", draw("problem"));

  const forms = kit.forms(page as never);
  let leave: (() => void) | null = null;
  let to = "";
  let dropped = 0;
  const stop = forms.asks((where, go) => {
    to = where;
    leave = go;
  });
  const form: Form = {
    count: 1,
    summary: "1 change",
    stays: (address) => address.startsWith("#/here"),
    drop: () => void dropped++,
  };
  forms.add(form);
  const go = async (move: () => void) => {
    leave = null;
    to = "";
    move();
    await later(200);
    return { at: location.hash, asks: leave !== null, to, dropped };
  };
  await step("another tab of the same page", () => go(() => (location.hash = "#/here?tab=2")));
  await step("a link away", () => go(() => (location.hash = "#/away")));
  await step("back", () => go(() => history.back()));
  await step("back further", () => go(() => history.go(-2)));
  await step("an address that is replaced", () =>
    go(() => {
      history.replaceState(history.state, "", "#/swapped");
      dispatchEvent(new HashChangeEvent("hashchange"));
    }),
  );
  await step("away once more, and leave", async () => [
    await go(() => (location.hash = "#/away")),
    await go(leave!),
  ]);
  await step("nothing is typed any more", () => go(() => (location.hash = "#/third")));
  await step("nobody can ask", () => {
    form.stays = (address) => address.startsWith("#/third");
    forms.add(form);
    stop();
    return go(() => (location.hash = "#/fourth"));
  });
  return log;
}
