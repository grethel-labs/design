// The input of an action: what its JSON Schema asks for, what was given and what was typed.
import { useState } from "react";
import { announce } from "../elements/contract/words.ts";
import { useSay } from "../elements/parts/named.tsx";
import { isObject, own } from "./names.ts";
import type { InputSchema } from "./types.ts";

export type Values = Record<string, unknown>;

/** Kept apart, so that nothing that was given is taken for something that was typed. */
export interface Draft {
  /** From the service: its settings, a row, a default. Never a secret: what it sent of one is dropped. */
  given: Values;
  /** By the person. `undefined`: taken away. */
  typed: Values;
  /** Secrets to be removed. */
  remove: readonly string[];
  /** Secrets that are set. */
  set: readonly string[];
  /** Whether the source says which are set. If not, nobody knows what an empty field does to one. */
  told: boolean | null;
}

/** `source`: what was read, for a form that is filled from one. */
export function draftOf(
  schema: InputSchema | null | undefined,
  values: Values,
  source?: { set: readonly string[] | null },
): Draft {
  const secret = (key: string) => isSecret(own(schema?.properties, key));
  const all = Object.entries(values);
  const sent = all.filter(([key, value]) => secret(key) && (value ?? null) !== null);
  return {
    given: Object.fromEntries(all.filter(([key]) => !secret(key))),
    typed: {},
    remove: [],
    set: source ? [...new Set([...(source.set ?? []), ...sent.map(([key]) => key)])] : [],
    told: source ? source.set !== null : null,
  };
}

export const valuesOf = ({ given, typed }: Draft): Values =>
  Object.fromEntries(
    Object.entries({ ...given, ...typed }).filter(([, value]) => value !== undefined),
  );

/** What it is besides `null`. */
export const kindOf = ({ type }: InputSchema) =>
  [type ?? ""].flat().find((kind) => kind !== "null") ?? "";

/** Whether it, or anything in it, is meant to be hidden. */
export const isSecret = (schema: unknown): boolean =>
  Array.isArray(schema)
    ? schema.some(isSecret)
    : isObject(schema) &&
      (schema.format === "password" ||
        schema.writeOnly === true ||
        Object.values(schema).some(isSecret));

/** Whether it can be filled in here. */
export function editable(schema: InputSchema) {
  const kind = kindOf(schema);
  if (schema.enum) return true;
  if (kind === "array") return kindOf(schema.items ?? {}) === "string" && !schema.items?.enum;
  return ["string", "number", "integer", "boolean"].includes(kind);
}

/** What a field is called. */
export const nameOf = (key: string, schema: InputSchema) => schema.title ?? key;

export const isNumber = (schema: InputSchema) =>
  !schema.enum && ["number", "integer"].includes(kindOf(schema));

export function numberIn(text: string, schema: InputSchema) {
  const number = Number(text);
  if (text.trim() === "" || !Number.isFinite(number)) return undefined;
  return kindOf(schema) === "integer" ? Math.trunc(number) : number;
}

/** The input as it is seen: a box that is not ticked says no, an empty list is one. And what is needed but
 * was not given, where it can be given here. */
function finished(schema: InputSchema, draft: Draft) {
  const input = valuesOf(draft);
  const open: string[] = [];
  for (const [key, one] of Object.entries(schema.properties ?? {})) {
    // A secret number is text while it is typed.
    const typed = own(draft.typed, key);
    if (isNumber(one) && isSecret(one) && typeof typed === "string") {
      input[key] = numberIn(typed, one);
      if (input[key] === undefined) open.push(key);
    } else if (schema.required?.includes(key) && own(input, key) === undefined && editable(one)) {
      const kind = one.enum ? "" : kindOf(one);
      // Of a secret nobody sees a "no".
      if (kind === "boolean" && !isSecret(one)) input[key] = false;
      else if (kind === "array") input[key] = [];
      else open.push(key);
    }
  }
  return { input, open };
}

/** Looks through the input before it is sent. What is missing is said at its field, and read out. */
export function useFinish() {
  const say = useSay();
  const [missing, setMissing] = useState<readonly string[]>([]);
  const finish = (schema: InputSchema, draft: Draft) => {
    const { input, open } = finished(schema, draft);
    setMissing(open);
    if (open.length === 0) return { ok: true as const, input, remove: draft.remove };
    const names = open.map((key) => nameOf(key, own(schema.properties, key)!));
    const reason = `${say("Still missing:")} ${names.join(", ")}`;
    announce(reason);
    return { ok: false as const, reason };
  };
  return { missing, finish, forget: () => setMissing([]) };
}
