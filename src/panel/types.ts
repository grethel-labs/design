// What a service says about its pages (docs/panel.md). Types only. Everything in it is shown as text.
import type { ActionResult } from "../elements/contract/types.ts";

/** How a value reads. Anything else a value may be is shown as it is. */
export type Format = "text" | "bool" | "number" | "datetime" | "bytes" | "list";

export interface PanelField {
  key: string;
  label: string;
  format?: Format;
}

export interface PanelButton {
  action: string;
  label: string;
}

export interface RowButton extends PanelButton {
  /** A field of the action's input, and the column of the row it is taken from. */
  args: Record<string, string>;
}

/** Without an `id` its place on the page is in the ids of its elements. */
interface Part {
  id?: string | null;
  title?: string;
}

export interface FactsPart extends Part {
  type: "facts";
  /** What it reads: an object. */
  source: string;
  items: PanelField[];
}

export interface TablePart extends Part {
  type: "table";
  /** What it reads: a list of objects. */
  source: string;
  /** The column that tells the rows apart. */
  key: string;
  columns: PanelField[];
  row_actions?: RowButton[];
  /** Draws the rows above the table. The four below name columns. */
  draw?: "flow" | "timeline" | null;
  name?: string | null;
  note?: string | null;
  by?: string | null;
  when?: string | null;
}

export interface FormPart extends Part {
  type: "form";
  /** What fills the fields, if anything does. */
  source?: string | null;
  /** The action that takes the values; its input says which fields there are. */
  submit: string;
}

export interface ActionsPart extends Part {
  type: "actions";
  actions: PanelButton[];
}

export interface LinkPart extends Part {
  type: "link";
  label: string;
  service?: string;
  port?: number;
  /** Where it leads, from the app and never from the service. Without one the part says so. */
  url?: string | null;
}

export type PanelPart = FactsPart | TablePart | FormPart | ActionsPart | LinkPart;

/** The JSON Schema a service gives for the input of an action. What is not known here is not asked for. */
export interface InputSchema {
  type?: string | string[];
  title?: string;
  description?: string;
  enum?: unknown[];
  default?: unknown;
  properties?: Record<string, InputSchema>;
  required?: string[];
  items?: InputSchema;
  format?: string;
  minimum?: number;
  maximum?: number;
  maxLength?: number;
  writeOnly?: boolean;
}

export interface PanelAction {
  label: string;
  /** It only reads: a source, and never a button. */
  read?: boolean;
  input?: InputSchema | null;
}

export interface PanelPage {
  id: string;
  title: string;
  sections: PanelPart[];
}

export interface Panel {
  pages: PanelPage[];
  actions: Record<string, PanelAction>;
}

/** What a source gives. */
export interface Answer {
  data: unknown;
  /** The names of the secrets that are set, without their values: fields of the form that is filled from
   * this source. With this, also when it is empty, the service says that it keeps a secret it is not sent
   * and removes one it is told to. */
  set?: readonly string[] | null;
}

/** How a panel reaches its service: always through the app, which knows addresses and rights. Keep it the
 * same object as long as it leads to the same service; with another one everything is read again. */
export interface Connection {
  /** What a source gives. When it fails, the message of the error is shown to the person. */
  read: (source: string, signal: AbortSignal) => Promise<Answer>;
  /** Prepares an action: it ends as a job in preview or at an open confirmation of the app, as every change
   * does (docs/contract.md). Answer `{ ok: false }` when the app has told the person why not; when this
   * throws, the panel shows the message and keeps what was typed.
   *
   * A secret that is not in the input is unchanged. Those a person took away are named in `remove`, and
   * only where the service gave `set`. */
  run: (
    action: string,
    input: Record<string, unknown>,
    remove: readonly string[],
  ) => Promise<ActionResult>;
  /** Whether this person may press it; if not, it is not shown. The server has to check it all the same. */
  may: (action: string) => boolean;
  /** Tells when what was read may have changed, and gives back how to stop that. */
  watch?: (changed: () => void) => () => void;
}

/** What only the app can say in its own words, in the language of the reader. */
export interface PanelWords {
  /** On the button below a form: "Save". */
  save?: string;
  /** On the button that goes on with what was asked: "Continue". */
  run?: string;
  /** Instead of a link that leads nowhere yet. */
  closed?: string;
}
