// Whether an input is what an action takes: the subset of JSON Schema in types.ts.
import type { Schema } from "./types.ts";

/** Where the input does not fit: "" for all of it, "ports/0" for a part; null when it fits. Only names
 * from the schema and places in lists, never something from the input. */
export function misfit(schema: Schema, input: unknown): string | null {
  if (!ofType(schema.type, input)) return "";
  if (schema.enum && !schema.enum.some((one) => JSON.stringify(one) === JSON.stringify(input)))
    return "";
  if (Array.isArray(input))
    return schema.items ? first(input.map((item, i) => [String(i), schema.items!, item])) : null;
  if (schema.type !== "object") return null;
  const given = input as Record<string, unknown>;
  const has = (name: string) => Object.hasOwn(given, name) && given[name] !== undefined;
  const gone = schema.required?.find((name) => !has(name));
  if (gone !== undefined) return gone;
  const known = Object.entries(schema.properties ?? {}).filter(([name]) => has(name));
  return first(known.map(([name, part]) => [name, part, given[name]]));
}

function first(parts: [name: string, schema: Schema, value: unknown][]): string | null {
  for (const [name, schema, value] of parts) {
    const at = misfit(schema, value);
    if (at !== null) return at ? `${name}/${at}` : name;
  }
  return null;
}

function ofType(type: Schema["type"], input: unknown): boolean {
  if (type === "array") return Array.isArray(input);
  if (type === "integer") return Number.isInteger(input);
  if (type === "number") return Number.isFinite(input);
  if (type === "object")
    return typeof input === "object" && input !== null && !Array.isArray(input);
  return typeof input === type;
}

/** Every text and number in an input that was made up by whoever gave it, not chosen from a list. */
export function madeUp(input: unknown, schema?: Schema): string[] {
  if (schema?.enum) return [];
  if (typeof input === "string" || typeof input === "number") return [String(input)];
  if (Array.isArray(input)) return input.flatMap((item) => madeUp(item, schema?.items));
  if (typeof input !== "object" || input === null) return [];
  return Object.entries(input).flatMap(([name, value]) =>
    madeUp(value, schema?.properties?.[name]),
  );
}
