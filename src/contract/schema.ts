// The JSON Schema of a theme.json, for editors. `checkTheme` also looks at contrast.
import { HEX, HEX_ALPHA, LONGEST, NAME, TEXT, VALUE } from "./patterns.ts";
import { CONTRACT } from "./theme.ts";
import { COLOURS, VALUES } from "./tokens.ts";

const object = (properties: Record<string, unknown>, optional: string[] = []) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties).filter((key) => !optional.includes(key)),
  properties,
});
const colour = { type: "string", pattern: HEX };
const shade = { type: "string", pattern: HEX_ALPHA };
const text = { type: "string", pattern: TEXT, maxLength: LONGEST };
const value = { type: "string", pattern: VALUE, maxLength: LONGEST };

export const themeSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Theme for @grethel-labs/design",
  ...object(
    {
      $schema: { type: "string" },
      name: { type: "string", pattern: NAME },
      contract: { const: CONTRACT },
      origin: { ...text, description: "Where the look comes from." },
      license: { ...text, description: "SPDX identifier." },
      preview: { type: "boolean", description: "Still being decided." },
      colours: object(
        Object.fromEntries(
          COLOURS.map((name) => {
            const one = name === "shade" ? shade : colour;
            return [name, object({ light: one, dark: one })];
          }),
        ),
      ),
      values: object(Object.fromEntries(VALUES.map((name) => [name, value]))),
    },
    ["$schema", "preview"],
  ),
};
