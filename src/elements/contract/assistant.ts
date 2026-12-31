// For an app with an assistant, a language model for example: what it gets of a page and what it can do
// on it. Its own entry of the package, so an app without one has none of this. What reaches a model is
// decided here only for what the page says about itself; the app's server decides again.
import { queryOf } from "../../ports/routes.ts";
import { reduced } from "../motion.ts";
import { MISSING } from "./actions.ts";
import type { IndexEntry, MarkKind, Schema, ToldSpec } from "./types.ts";
import { ROOT, type PageView } from "./view.ts";

type Clean = (text: string, found?: boolean) => string;
type Told = NonNullable<ToldSpec["actions"]>[number];

/** Something an assistant wants on a page. */
export interface Wanted {
  /** `highlight` and `fill` are the shorter ways to mark as important and to set a field; they wait a
   * little for their element. */
  kind: "mark" | "invoke" | "highlight" | "fill";
  /** The id of the element. */
  target: string;
  /** What to fill in; for `invoke` the input as JSON. */
  value?: string;
  /** For a mark: why. */
  label?: string;
  /** `invoke`: the action; `mark`: the kind of mark. */
  action?: string;
  /** Changes may be prepared: they end at their preview or their open confirmation. */
  changes?: boolean;
}

export type Did =
  | { did: "showed" | "used" | "filled"; thing: string }
  /** `later`: what became of the open question, when nothing was sent. */
  | { did: "waits"; thing: string; later?: Promise<Did | null> }
  | { did: "prepared"; thing: string; job: string }
  | { did: "refused"; thing: string; reason: string };

export interface PageData {
  route: string;
  params: Record<string, string>;
  title: string;
  index: object[];
}

export interface Helper {
  /** What the assistant is called: "Zorec". */
  name: string;
  /** The id of its own window, which is no part of the page. */
  own?: string;
  /** While it points at something. */
  onPoint?: (points: boolean) => void;
}

/** How long it points at something. */
const SHOWN_MS = 5000;
const wait = (ms: number) => new Promise((next) => setTimeout(next, ms));
const isOwn = (id: string, own = "assistant") => id === own || id.startsWith(`${own}/`);

// --- what it reads ---------------------------------------------------------------------

/** The page as data for a question. What was typed is only told as "filled" and its length unless its
 * author allows the value or the person shares it, also where the page repeats it. */
export function pageData(
  page: PageView,
  { shareTyped = false, own }: { shareTyped?: boolean } & Pick<Helper, "own"> = {},
): PageData {
  const clean = page.typed.without(shareTyped, (id) => page.spec(id)?.share === "value");
  const address = page.routes.current();
  const entries = page.index().filter(({ id }) => id !== ROOT && !isOwn(id, own));
  return {
    route: address.split("?")[0]!,
    params: Object.fromEntries([...queryOf(address)].map(([name, text]) => [name, clean(text)])),
    title: clean(
      (document.querySelector("main h1") ?? document.querySelector("h1"))?.textContent ?? "",
    ),
    index: entries.map((entry) => told(page, entry, shareTyped, clean)),
  };
}

function told(page: PageView, entry: IndexEntry, shareTyped: boolean, clean: Clean) {
  const { value, actions, name, ...rest } = entry;
  const spec = page.spec(entry.id);
  const share = spec?.share;
  const found = entry.kind === "row" || entry.kind === "node";
  // An id must stay whole to be of use; without one the element is only counted.
  if (clean(entry.id, found) !== entry.id) return { id: "", kind: entry.kind, more: entry.more };
  const typed =
    entry.kind === "field" || entry.kind === "setting" ? share !== "value" : share === "filled";
  const shown = () =>
    typed && !shareTyped ? { filled: value!.length } : { value: clean(value!, found) };
  return {
    ...rest,
    share,
    name: clean(name, found),
    ...(share !== "none" && value && shown()),
    ...(actions.length && { actions: spec?.actions?.map((action) => offer(page, action, clean)) }),
    ...(spec?.disabled && { disabled: clean(spec.disabled) }),
  };
}

const offer = (page: PageView, action: Told, clean: Clean) => ({
  name: action.name,
  effect: action.effect,
  ...(page.personOnly(action) && { by: "person" }),
  ...choices(action.input, clean),
});

/** What can be chosen: the value an action takes, and what the page calls it. The page shows "Daily"
 * where the action takes "daily". */
function choices(input: Schema | undefined, clean: Clean) {
  const from = input?.enum ? input : input?.items;
  if (!from?.enum) return {};
  const names = from.enumNames;
  return {
    choices: from.enum.map((value, i) => ({
      value: clean(String(value)),
      ...(names?.[i] !== undefined && { name: clean(names[i]) }),
    })),
    // A list of them, not only one.
    ...(from !== input && { several: true }),
  };
}

// --- what it does ----------------------------------------------------------------------

/** Do one thing on the page and say what became of it. */
export async function act(page: PageView, wanted: Wanted, helper: Helper): Promise<Did> {
  const { target, label = "", value = "" } = wanted;
  try {
    await page.ready();
  } catch (error) {
    // The shorter ways wait for their element by themselves.
    if (wanted.kind === "mark" || wanted.kind === "invoke")
      return refused(target, page.say((error as Error).message));
  }
  if (isOwn(target, helper.own)) return refused(target, page.say(MISSING));
  switch (wanted.kind) {
    case "mark":
      return mark(page, target, wanted.action as MarkKind, label, helper);
    case "invoke":
      return invoke(page, target, wanted.action ?? "", value, wanted.changes === true, helper);
    case "highlight":
      if (!(await appears(page, target))) return refused(label || target, page.say(MISSING));
      return mark(page, target, "important", label, helper);
    case "fill": {
      if (!(await appears(page, target))) return refused(target, page.say(MISSING));
      const actions = page.spec(target)?.actions ?? [];
      const set =
        actions.find((action) => action.effect === "draft" && action.input) ??
        actions.find((action) => page.personOnly(action));
      return invoke(page, target, set?.name ?? "set", value, false, helper);
    }
  }
}

const refused = (thing: string, reason: string): Did => ({ did: "refused", thing, reason });

function mark(page: PageView, id: string, kind: MarkKind, why: string, { onPoint }: Helper): Did {
  const thing = page.find(id)?.name ?? id;
  if (!page.mark(id, kind, why || undefined)) return refused(thing, page.say(MISSING));
  show(id);
  onPoint?.(true);
  setTimeout(() => onPoint?.(false), SHOWN_MS);
  return { did: "showed", thing };
}

async function invoke(
  page: PageView,
  id: string,
  name: string,
  value: string,
  mayChange: boolean,
  helper: Helper,
): Promise<Did> {
  const thing = page.find(id)?.name ?? id;
  const action = page.spec(id)?.actions?.find((one) => one.name === name);
  if (action?.effect === "change" && !page.personOnly(action) && !mayChange)
    return refused(
      thing,
      page.say("{name} prepares changes only when you allow it.").replace("{name}", helper.name),
    );
  const result = await page.invoke(id, name, shaped(value, action?.input));
  if (!result.ok) return refused(thing, result.reason);
  if (result.job) return { did: "prepared", thing, job: result.job };
  if (action?.effect === "change") {
    const later = result.later?.then((end) => (end.ok ? null : refused(thing, end.reason)));
    return { did: "waits", thing, later };
  }
  if (action?.effect !== "draft" || !action.input) return { did: "used", thing };
  show(id);
  // Most forms mark what differs from the saved value themselves.
  if (page.find(id) && !page.find(id)!.marks.includes("edited")) {
    const why = page.say("{name} filled this in. Check it before you send it.");
    page.mark(id, "edited", why.replace("{name}", helper.name));
  }
  return { did: "filled", thing };
}

/** The value in the form the action takes. A model writes everything as text: "7" for a number, a list
 * line by line, a text as JSON or as it is. What cannot be meant is left as it came, and refused. */
function shaped(value: string, schema?: Schema): unknown {
  let read: unknown = value;
  try {
    read = value === "" ? undefined : JSON.parse(value);
  } catch {
    // It is a plain text.
  }
  if (schema?.type === "string") return typeof read === "string" ? read : value;
  if (schema?.type === "array") {
    const list: unknown[] = Array.isArray(read) ? read : value.split("\n");
    return list.map((item) => meant(item, schema.items));
  }
  return meant(read, schema);
}

/** A number or a yes that was written as text. */
function meant(read: unknown, schema?: Schema): unknown {
  if (typeof read !== "string") return read;
  const text = read.trim();
  if ((schema?.type === "number" || schema?.type === "integer") && /^[+-]?\d+(\.\d+)?$/.test(text))
    return Number(text);
  if (schema?.type === "boolean" && /^(true|false)$/.test(text)) return text === "true";
  return read;
}

const show = (id: string) =>
  document
    .querySelector(`[data-el="${CSS.escape(id)}"]`)
    ?.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" });

/** A part may appear a little after its page stands still: its data comes later. */
async function appears(page: PageView, id: string, ms = 2500): Promise<boolean> {
  for (const end = Date.now() + ms; !page.find(id); await wait(100))
    if (Date.now() > end) return false;
  return true;
}
