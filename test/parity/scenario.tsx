/** @jsxImportSource react */
// One page and what happens on it, played with the elements of OpsTend and with ours. What the page
// says after every step has to be the same; see parity.test.ts.
import { useState, type ReactElement, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type {
  AnySpec,
  Branch,
  ControlSpec,
  ElementProps,
  IndexEntry,
  ListSpec,
  MarkKind,
  PageView,
  Shape,
  TreeEntry,
} from "@grethel-labs/design/elements";

/** What the scenario needs of an element system. */
export interface Kit {
  Page: (props: { children: ReactNode }) => ReactElement;
  Inside: (props: { of: string; children: ReactNode }) => ReactElement;
  useElement: (spec: AnySpec, look?: { shape?: Shape }) => ElementProps;
  usePage: () => unknown;
  useHold: (waiting: boolean) => void;
  /** Who marks when nobody else is named. */
  assistant: string;
  /** The start of the names of its classes. */
  classes: { mark: string; voice: string };
}

type AnyPage = Omit<PageView, "clear" | "mark"> & {
  clear: (owner: string, id?: string, kind?: MarkKind) => void;
  mark: (id: string, kind: string, why?: string, owner?: string) => boolean;
};

const wait = (frames: number): Promise<unknown> =>
  frames === 0
    ? Promise.resolve()
    : new Promise(requestAnimationFrame).then(() => wait(frames - 1));
const nothing = async () => ({ ok: true }) as const;
/** Must never be seen anywhere. */
const SECRET = "never-to-be-seen";

export async function play({ Page, Inside, useElement, usePage, useHold, ...kit }: Kit) {
  let page!: AnyPage;
  let set!: (change: Partial<State>) => void;
  interface State {
    label: string;
    extra: boolean;
    twin: boolean;
    first: boolean;
    waits: boolean;
    renders: number;
  }

  const Part = (props: { spec: AnySpec; shape?: Shape; children?: ReactNode }) => (
    <div {...useElement(props.spec, { shape: props.shape })}>
      <Inside of={props.spec.id}>{props.children}</Inside>
    </div>
  );
  const Guest = ({ i }: { i: number }) => (
    <tr {...useElement({ id: `guests/${i}`, kind: "row", name: `Guest ${i}`, value: "drawn" })}>
      <td>{i}</td>
      <td>host-b</td>
    </tr>
  );
  const Bare = () => (
    <input
      aria-label="Bare"
      {...useElement({ id: "form/bare", kind: "field", name: "Bare", value: "x" })}
    />
  );
  const Around = () => (
    <span {...useElement({ id: "form/around", kind: "field", name: "Around" })} data-around="">
      <input aria-label="Around" aria-describedby="help" />
    </span>
  );
  const Titled = ({ label }: { label: string }) => (
    <p
      {...useElement({ id: "form/titled", kind: "text", name: "Titled", value: label })}
      title="Its own"
    >
      {label}
    </p>
  );

  const rows: ListSpec["rows"] = {
    count: 120,
    at: (i) => ({ id: `guests/${i}`, kind: "row", name: `Guest ${i}` }),
  };
  function App() {
    const [state, change] = useState<State>({
      label: "one",
      extra: false,
      twin: false,
      first: true,
      waits: false,
      renders: 0,
    });
    page = usePage() as AnyPage;
    set = (part) => flushSync(() => change((old) => ({ ...old, ...part })));
    useHold(state.waits);
    const save: ControlSpec = {
      id: "form/save",
      kind: "button",
      name: "Save",
      state: state.extra ? "busy" : undefined,
      disabled: "Nothing is changed.",
      actions: [
        { name: "press", effect: "change", run: nothing },
        { name: "look", effect: "look", run: nothing },
      ],
    };
    return (
      <>
        <Part spec={{ id: "form", kind: "section", name: "Form", state: "ok" }}>
          {state.first && (
            <Part spec={{ id: "form/label", kind: "text", name: "Label", value: state.label }} />
          )}
          {state.extra && (
            <Part spec={{ id: "form/extra", kind: "fact", name: "Extra" }} shape="pill" />
          )}
          {state.twin && (
            <Part spec={{ id: "form/label", kind: "text", name: "Twin", value: "second" }} />
          )}
          <Bare />
          <Around />
          <Titled label={state.label} />
          <Part spec={save} />
          <Part spec={{ id: "form/on", kind: "switch", name: "On", value: "on", actions: [] }} />
          <Part
            spec={{ id: "form/token", kind: "secret", name: "Token", value: SECRET, actions: [] }}
          />
          <Part
            spec={{ id: "form/pass", kind: "password", name: "Pass", value: SECRET, actions: [] }}
          />
        </Part>
        <Part spec={{ id: "guests", kind: "list", name: "Guests", rows } as ListSpec}>
          <table>
            <tbody>
              <Guest i={1} />
              <Guest i={70} />
            </tbody>
          </table>
        </Part>
        <details>
          <summary>More</summary>
          <Part spec={{ id: "more/deep", kind: "node", name: "Deep" }} shape="circle" />
        </details>
      </>
    );
  }

  document.title = "Parity";
  history.replaceState(null, "", "#/");
  const box = document.createElement("div");
  box.dataset.glTheme = "plain";
  document.body.append(box);
  createRoot(box).render(
    <Page>
      <App />
    </Page>,
  );
  await wait(5);

  const lean = ({ children, ...entry }: TreeEntry): object => ({
    id: entry.id,
    children: children.map(lean),
  });
  const log: Record<string, unknown> = {};
  const facts = () => ({
    index: page.index().map((entry: IndexEntry) => ({ ...entry })),
    twice: page.twice(),
    voice: document.querySelector(`.${kit.classes.voice}[role=status]`)?.textContent ?? "",
    nodes: [...document.querySelectorAll<HTMLElement>("body [data-el]")].map((node) => {
      const inner = node.hasAttribute("data-around") ? node.querySelector("input")! : node;
      const told = inner.getAttribute("aria-describedby")?.split(" ") ?? [];
      const under = node.querySelector<HTMLElement>(
        `:scope > .${kit.classes.mark}, :scope > td > .${kit.classes.mark}`,
      );
      return [
        node.dataset.el,
        node.dataset.kind,
        node.dataset.shape,
        node.dataset.mark ?? "",
        node.title,
        told.map((id) => document.getElementById(id)?.textContent ?? id).join("|"),
        under
          ? `${under.parentElement!.tagName} first:${under === under.parentElement!.firstElementChild}`
          : "",
      ].join(" · ");
    }),
  });
  /** Only what is new since the step before, or the record would be mostly repetition. */
  let before: string[] = [];
  const news = (now: string[]) => {
    const change = {
      gone: before.filter((line) => !now.includes(line)),
      come: now.filter((line) => !before.includes(line)),
    };
    before = now;
    return change;
  };
  const step = async (name: string, act: () => unknown) => {
    const result = await act();
    await wait(4);
    const { index, nodes, ...rest } = facts();
    log[name] = {
      result: result ?? null,
      ...rest,
      order: index
        .map(({ id }) => id)
        .filter((id) => !id.startsWith("guests/"))
        .join(" "),
      ...news([...index.map((entry) => JSON.stringify(entry)), ...nodes]),
    };
  };

  await step("start", () => page.ready());
  await step("under a list, from row 100", () =>
    page.index({ under: "guests", from: 100 } as Branch),
  );
  await step("tree", () => [
    lean(page.tree()!),
    lean(page.tree({ under: "form", depth: 1 })!),
    page.tree({ under: "no" }),
  ]);
  await step("find", () =>
    ["form/label", "guests/99", "guests/200", "form/token", "no"].map(
      (id) => page.find(id) ?? null,
    ),
  );
  await step("something enters between and the text changes", () =>
    set({ extra: true, label: "two" }),
  );
  await step("marks of every kind", () => [
    page.mark("form/label", "important", "Look here."),
    page.mark("form/bare", "missing"),
    page.mark("form/around", "problem", "Too long.", "form"),
    page.mark("form/titled", "edited", undefined, "form"),
    page.mark("form/on", "new"),
    page.mark("guests/1", "done", "Backed up."),
    page.mark("guests/99", "important"),
    page.mark("form/token", "missing", "Type it.", "form"),
    page.mark("no", "important"),
    page.mark("page", "important"),
    page.mark("form/label", "nonsense"),
  ]);
  await step("a stronger mark covers a weaker one", () =>
    page.mark("form/label", "problem", "Wrong.", "form"),
  );
  await step("React writes over them", () => set({ label: "three", renders: 1 }));
  await step("a mark opens a closed group", () => {
    page.mark("more/deep", "important", "In here.", "guide");
    return document.querySelector("details")!.open;
  });
  await step("a twin enters", () => set({ twin: true }));
  await step("the first leaves, its twin takes its place", () => set({ first: false }));
  await step("one owner clears", () => page.clear("form"));
  await step("one mark is cleared", () => page.clear(kit.assistant, "form/on", "new"));
  await step("another part of the same page", () => {
    location.hash = "#/?tab=2";
  });
  await step("another page", () => {
    location.hash = "#/other";
  });
  await step("a link points at an element", () => page.reveal("form/on"));
  await step("while the page waits", async () => {
    set({ waits: true });
    const settled = page.settled();
    const message = await page.ready().then(
      () => "ready",
      (error: Error) => error.message,
    );
    set({ waits: false });
    return [settled, message.replace(/\d+ frame/, "N frame")];
  });
  await step("ready again", () => page.ready().then(() => page.settled()));
  if (JSON.stringify([log, document.body.outerHTML]).includes(SECRET)) log.secret = "was told";
  return log;
}
