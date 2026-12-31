// The JSON Schema of a theme.json, for editors. `checkTheme` also looks at contrast.
import { CONTRACT } from "./theme.ts";
import { COLOURS, VALUES } from "./tokens.ts";

const object = (properties: Record<string, unknown>, optional: string[] = []) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties).filter((key) => !optional.includes(key)),
  properties,
});
const colour = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };
const shade = { type: "string", pattern: "^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$" };
const text = { type: "string", minLength: 1, maxLength: 300 };

export const themeSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Theme for @grethel-labs/design",
  ...object(
    {
      $schema: { type: "string" },
      name: { type: "string", pattern: "^[a-z][a-z0-9-]{0,39}$" },
      contract: { const: CONTRACT },
      origin: { ...text, description: "Where the look comes from." },
      license: { ...text, description: "SPDX identifier." },
      preview: { type: "boolean", description: "Still being decided." },
      colours: object(
        Object.fromEntries(
          COLOURS.map((name) => {
            const value = name === "shade" ? shade : colour;
            return [name, object({ light: value, dark: value })];
          }),
        ),
      ),
      values: object(Object.fromEntries(VALUES.map((name) => [name, text]))),
    },
    ["$schema", "preview"],
  ),
};
