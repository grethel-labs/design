// Reads a description nobody vouches for. What is wrong is told for the part it stands in, and the other
// parts still work. Only what is known is taken over, each in the type it has to have.
import { isObject, own } from "./names.ts";
import type {
  InputSchema,
  PanelAction,
  PanelButton,
  PanelField,
  PanelPart,
  RowButton,
} from "./types.ts";

/** More than this is not a page for a person, and would keep the browser busy. */
export const LIMITS = {
  pages: 20,
  parts: 50,
  items: 200,
  columns: 30,
  buttons: 30,
  rowButtons: 10,
  fields: 100,
  choices: 1000,
  /** How deep the input of an action may be nested, and how many things may be in it. */
  depth: 20,
  nodes: 5000,
  /** Characters of an id or a key, a name, a sentence of help. */
  key: 1000,
  name: 300,
  help: 2000,
} as const;

export interface PanelProblem {
  /** Where it is: "pages[0].sections[2].columns". */
  at: string;
  message: string;
}
/** What was left out because it is too much. */
export interface Cut {
  what: "parts" | "values" | "columns" | "buttons";
  shown: number;
  of: number;
}
/** A part as it can be shown. Without `part` and `problem` it is of a type from a newer version. */
export interface Checked {
  id: string | null;
  part: PanelPart | null;
  problems: PanelProblem[];
  cuts: Cut[];
}

class Wrong extends Error {
  constructor(
    readonly at: string,
    message: string,
  ) {
    super(message);
  }
}
const problemOf = (error: unknown): PanelProblem => {
  if (!(error instanceof Wrong)) throw error;
  return { at: error.at, message: error.message };
};

const shorter = (text: string, most: number) =>
  text.length > most ? `${text.slice(0, most)}…` : text;

/** A text that is shown. */
function words(value: unknown, at: string, most: number = LIMITS.name): string {
  if (typeof value !== "string") throw new Wrong(at, "A text is missing here.");
  return shorter(value, most);
}
const wordsIf = (value: unknown, at: string, most?: number) =>
  value === undefined || value === null ? undefined : words(value, at, most);

/** A text that names something. Half of it would name something else. */
function key(value: unknown, at: string): string {
  if (typeof value !== "string" || value === "") throw new Wrong(at, "A name is missing here.");
  if (value.length > LIMITS.key) throw new Wrong(at, "This name is too long.");
  return value;
}
const keyIf = (value: unknown, at: string) =>
  value === undefined || value === null || value === "" ? undefined : key(value, at);

const record = (value: unknown, at: string) => {
  if (!isObject(value)) throw new Wrong(at, "This has to be an object.");
  return value;
};
const list = (value: unknown, at: string): unknown[] => {
  if (!Array.isArray(value)) throw new Wrong(at, "This has to be a list.");
  return value;
};

/** The first ones of a list; how many there are goes into `cuts`. */
function some<T>(
  value: unknown,
  at: string,
  [what, most]: [Cut["what"], number],
  cuts: Cut[],
  read: (one: Record<string, unknown>, at: string) => T,
): T[] {
  const all = list(value, at);
  if (all.length > most) cuts.push({ what, shown: most, of: all.length });
  return all.slice(0, most).map((one, i) => read(record(one, `${at}[${i}]`), `${at}[${i}]`));
}

const field = (one: Record<string, unknown>, at: string): PanelField => ({
  key: key(one.key, `${at}.key`),
  label: words(one.label, `${at}.label`),
  format: wordsIf(one.format, `${at}.format`) as PanelField["format"],
});
const button = (one: Record<string, unknown>, at: string): PanelButton => ({
  action: key(one.action, `${at}.action`),
  label: words(one.label, `${at}.label`),
});
const rowButton = (one: Record<string, unknown>, at: string): RowButton => ({
  ...button(one, at),
  args: Object.fromEntries(
    Object.entries(record(one.args ?? {}, `${at}.args`)).map(([name, column]) => [
      name,
      key(column, `${at}.args`),
    ]),
  ),
});

function partOf(from: Record<string, unknown>, at: string, cuts: Cut[]): PanelPart | null {
  const title = wordsIf(from.title, `${at}.title`);
  const id = keyIf(from.id, `${at}.id`);
  const source = () => key(from.source, `${at}.source`);
  const buttons: [Cut["what"], number] = ["buttons", LIMITS.buttons];
  switch (from.type) {
    case "facts":
      return {
        type: "facts",
        id,
        title,
        source: source(),
        items: some(from.items, `${at}.items`, ["values", LIMITS.items], cuts, field),
      };
    case "table": {
      const { draw } = from;
      const column = (name: string) => keyIf(from[name], `${at}.${name}`);
      return {
        type: "table",
        id,
        title,
        source: source(),
        key: key(from.key, `${at}.key`),
        columns: some(from.columns, `${at}.columns`, ["columns", LIMITS.columns], cuts, field),
        row_actions: some(
          from.row_actions ?? [],
          `${at}.row_actions`,
          ["buttons", LIMITS.rowButtons],
          cuts,
          rowButton,
        ),
        draw: draw === "flow" || draw === "timeline" ? draw : null,
        name: column("name"),
        note: column("note"),
        by: column("by"),
        when: column("when"),
      };
    }
    case "form":
      return {
        type: "form",
        id,
        title,
        source: keyIf(from.source, `${at}.source`),
        submit: key(from.submit, `${at}.submit`),
      };
    case "actions":
      return {
        type: "actions",
        id,
        title,
        actions: some(from.actions, `${at}.actions`, buttons, cuts, button),
      };
    case "link":
      return {
        type: "link",
        id,
        title,
        label: words(from.label, `${at}.label`),
        service: wordsIf(from.service, `${at}.service`),
        port: typeof from.port === "number" ? from.port : undefined,
        url: typeof from.url === "string" ? from.url : null,
      };
    default:
      key(from.type, `${at}.type`);
      return null;
  }
}

/** Counts without calling itself: what is nested too deep must not be what stops us from saying so. */
function measure(value: unknown, at: string) {
  let level = [value];
  let nodes = 0;
  for (let depth = 0; level.length > 0; depth += 1) {
    nodes += level.length;
    if (depth > LIMITS.depth) throw new Wrong(at, "This is nested too deep.");
    if (nodes > LIMITS.nodes) throw new Wrong(at, "This is too large.");
    level = level.flatMap((one) =>
      typeof one === "object" && one !== null ? Object.values(one) : [],
    );
  }
}

const isKind = (type: unknown) =>
  type === undefined || [type].flat().every((one) => typeof one === "string");

function schemaOf(value: unknown, at: string): InputSchema {
  const from = record(value, at);
  if (!isKind(from.type)) throw new Wrong(`${at}.type`, "A name is missing here.");
  const number = (name: string) => (typeof from[name] === "number" ? from[name] : undefined);
  const most = number("maxLength");
  return {
    // What is not known stays: a secret may be in it.
    ...from,
    title: wordsIf(from.title, `${at}.title`),
    description: wordsIf(from.description, `${at}.description`, LIMITS.help),
    enum: from.enum === undefined ? undefined : choices(from.enum, `${at}.enum`),
    items: from.items === undefined ? undefined : schemaOf(from.items, `${at}.items`),
    minimum: number("minimum"),
    maximum: number("maximum"),
    maxLength: most !== undefined && most >= 0 ? most : undefined,
  };
}
function choices(value: unknown, at: string) {
  const all = list(value, at);
  if (all.length > LIMITS.choices) throw new Wrong(at, "This is too large.");
  return all;
}

/** Without a whole input nobody can say what is sent, so nothing of it is left out. */
function inputOf(value: unknown, at: string): InputSchema | null {
  if (value === undefined || value === null) return null;
  measure(value, at);
  const from = record(value, at);
  const fields = Object.entries(record(from.properties ?? {}, `${at}.properties`));
  if (fields.length > LIMITS.fields) throw new Wrong(`${at}.properties`, "This is too large.");
  return {
    required: list(from.required ?? [], `${at}.required`).map((one) => key(one, `${at}.required`)),
    properties: Object.fromEntries(
      fields.map(([name, one]) => [
        key(name, `${at}.properties`),
        schemaOf(one, `${at}.properties.${shorter(name, 40)}`),
      ]),
    ),
  };
}

/** An action, or what is wrong with it. `null`: there is none of this name. */
function actionOf(actions: unknown, name: string): PanelAction | PanelProblem | null {
  const given = isObject(actions) ? own(actions, name) : undefined;
  if (given === undefined) return null;
  const at = `actions.${shorter(name, 40)}`;
  try {
    const from = record(given, at);
    return {
      label: words(from.label, `${at}.label`),
      read: from.read === true,
      input: inputOf(from.input, `${at}.input`),
    };
  } catch (error) {
    return problemOf(error);
  }
}

/** The actions a part has buttons for. */
const named = (part: PanelPart) => {
  if (part.type === "form") return [part.submit];
  if (part.type === "actions") return part.actions.map(({ action }) => action);
  return part.type === "table" ? (part.row_actions ?? []).map(({ action }) => action) : [];
};

export interface CheckedPage {
  id: string;
  title: string;
  parts: Checked[];
  /** Those the parts name, without the ones that are wrong. */
  actions: Record<string, PanelAction>;
  cuts: Cut[];
}

/** A page as it can be shown, or what is wrong with all of it. */
export function checkPage(
  panel: unknown,
  page: unknown,
  at = "page",
): CheckedPage | { problem: PanelProblem } {
  try {
    const of = record(panel, "panel");
    const from = record(page, at);
    const id = key(from.id, `${at}.id`);
    const title = words(from.title, `${at}.title`);
    const sections = list(from.sections, `${at}.sections`);
    const actions = new Map<string, PanelAction>();
    const parts = sections.slice(0, LIMITS.parts).map((one, i): Checked => {
      const here = `${at}.sections[${i}]`;
      const cuts: Cut[] = [];
      const called = isObject(one) && typeof one.id === "string" ? one.id : "";
      const own = called.length > LIMITS.key ? null : called || null;
      try {
        const part = partOf(record(one, here), here, cuts);
        const problems: PanelProblem[] = [];
        for (const name of new Set(part ? named(part) : [])) {
          const action = actionOf(of.actions, name);
          if (action && "message" in action) problems.push(action);
          else if (action) actions.set(name, action);
          else if (part?.type === "form")
            problems.push({ at: `${here}.submit`, message: "There is no action of this name." });
        }
        // A form is nothing without its action.
        const whole = part?.type !== "form" || problems.length === 0;
        return { id: own, part: whole ? part : null, problems, cuts };
      } catch (error) {
        return { id: own, part: null, problems: [problemOf(error)], cuts: [] };
      }
    });
    const cuts: Cut[] =
      sections.length > LIMITS.parts
        ? [{ what: "parts", shown: LIMITS.parts, of: sections.length }]
        : [];
    return { id, title, parts, actions: Object.fromEntries(actions), cuts };
  } catch (error) {
    return { problem: problemOf(error) };
  }
}

/** What is wrong with a panel, for whoever writes one. Empty: it can be shown as it is. */
export function checkPanel(panel: unknown): PanelProblem[] {
  const problems: PanelProblem[] = [];
  const say = (at: string, message: string) => void problems.push({ at, message });
  if (!isObject(panel)) return [{ at: "", message: "This has to be an object." }];
  if (!isObject(panel.actions)) say("actions", "This has to be an object.");
  if (!Array.isArray(panel.pages)) {
    say("pages", "This has to be a list.");
    return problems;
  }
  if (panel.pages.length > LIMITS.pages) say("pages", "This is too large.");
  const ids = new Set<string>();
  panel.pages.slice(0, LIMITS.pages).forEach((page: unknown, i) => {
    const at = `pages[${i}]`;
    const checked = checkPage(panel, page, at);
    if ("problem" in checked) return void problems.push(checked.problem);
    if (ids.has(checked.id)) say(`${at}.id`, "This name is used twice.");
    ids.add(checked.id);
    if (checked.cuts.length > 0) say(`${at}.sections`, "This is too large.");
    const parts = new Set<string>();
    checked.parts.forEach(({ id, part, problems: wrong, cuts }, j) => {
      const here = `${at}.sections[${j}]`;
      problems.push(...wrong);
      if (cuts.length > 0) say(here, "This is too large.");
      if (id !== null && parts.has(id)) say(`${here}.id`, "This name is used twice.");
      if (id !== null) parts.add(id);
      if (!part) return;
      for (const name of named(part)) {
        const action = own(panel.actions as Record<string, unknown>, name);
        if (action === undefined && part.type !== "form")
          say(here, "There is no action of this name.");
        if (isObject(action) && action.read === true)
          say(here, "An action that only reads is not a button.");
      }
    });
  });
  // One action may be wrong in several places.
  return [...new Map(problems.map((one) => [`${one.at} ${one.message}`, one] as const)).values()];
}
