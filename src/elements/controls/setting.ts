// The types of value a setting can have, and how each is told and taken.
import type { ActionResult, ControlSpec, Schema } from "../contract/types.ts";
import { oneOf } from "./Choice.tsx";
import { OPEN, type TextType } from "./Field.tsx";
import type { Option } from "./native.tsx";

export type Value =
  | {
      type: TextType;
      value: string;
      onChange: (value: string) => void;
      /** Lets a language model read it; otherwise it learns only that something is there. */
      share?: "value";
    }
  /** One entry a line; with `options`, several of them ticked. */
  | {
      type: "list";
      value: readonly string[];
      onChange: (value: string[]) => void;
      share?: "value";
      options?: readonly Option[];
    }
  | { type: "yes-no"; value: boolean; onChange: (value: boolean) => void }
  /** `look` as of a `Choice`. */
  | {
      type: "choice";
      value: string;
      options: readonly Option[];
      onChange: (value: string) => void;
      look?: "menu" | "chips" | "list";
    }
  /** Code learns that it exists and when it was changed, never the value. Only a person sets it, through
   * the button given as `children`. While a new one is being typed (`typed`) its box stands here. */
  | {
      type: "secret";
      /** Whether there is one; left out when the page does not know. */
      set?: boolean;
      /** When it was changed, as a person reads it: "3 days ago". */
      changed?: string;
      typed?: string;
      onTyped?: (value: string) => void;
    }
  /** Only read here: nothing to set. */
  | { type: "read"; value: string };

/** What is ticked, in the order of the options and each once. */
export const inOrder = (options: readonly Option[], ticked: readonly string[]) =>
  options.map(({ value }) => value).filter((value) => ticked.includes(value));

/** The entries of a text, one a line, without empty ones. */
export const entries = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

type Taken = Pick<ControlSpec, "value" | "share"> & {
  input?: Schema;
  /** The input fits the schema already: `page.invoke` sees to that. */
  set?: (input: never) => void;
};

export function taken(p: Value): Taken {
  switch (p.type) {
    case "read":
      return { value: p.value, share: "value" };
    case "secret":
      return { share: "none" };
    case "yes-no":
      return {
        value: String(p.value),
        share: "value",
        input: { type: "boolean" },
        set: (yes: boolean) => p.onChange(yes),
      };
    case "choice":
      return {
        value: p.options.find(({ value }) => value === p.value)?.name ?? p.value,
        share: "value",
        input: oneOf(p.options),
        set: (value: string) => p.onChange(value),
      };
    case "list": {
      const { options, value } = p;
      const names = options?.filter((one) => value.includes(one.value)).map(({ name }) => name);
      return {
        value: (names ?? value).join(", "),
        share: p.share ?? (options ? "value" : "filled"),
        input: { type: "array", items: options ? oneOf(options) : { type: "string" } },
        set: (given: string[]) =>
          p.onChange(options ? inOrder(options, given) : entries(given.join("\n"))),
      };
    }
    default:
      return {
        value: p.value,
        share: p.share ?? (OPEN.test(p.type) ? "value" : "filled"),
        input: { type: p.type === "number" ? "number" : "string" },
        set: (given: string | number) => p.onChange(String(given)),
      };
  }
}

export const run = async (work: () => void): Promise<ActionResult> => (work(), { ok: true });
