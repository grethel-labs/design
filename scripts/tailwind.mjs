// The CSS for the classes of src/shadcn. Tailwind runs only here: no rules for the whole page, no
// variables of its own on it, and every class has the prefix `gl:`.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "tailwindcss";

/** What shadcn calls its colours, in our tokens. */
const THEME = `@theme prefix(gl) reference inline {
  --spacing: 0.25rem;
  --color-popover: var(--gl-card);
  --color-popover-foreground: var(--gl-fg);
  --color-accent: var(--gl-soft);
  --color-muted-foreground: var(--gl-muted);
}
@tailwind utilities;`;

/** @param {string} folder */
export async function utilities(folder) {
  const code = readdirSync(folder)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => readFileSync(join(folder, name), "utf8").replace(/^\s*\/\/.*$/gm, ""))
    .join("\n");
  const classes = [...new Set(code.match(/gl:[^\s"`]+/g))].sort();
  const { build } = await compile(THEME);
  const css = build(classes).replace(/^\/\*!.*?\*\/\s*/s, "");
  // Shadows, rings and transforms of Tailwind register variables for the whole page.
  if (/@property|@layer|:root|--tw-/.test(css))
    throw new Error(
      "A class in src/shadcn needs rules for the whole page. Write it in combobox.css.",
    );
  for (const name of classes)
    if (!name.startsWith("gl:group/") && !css.includes(`.${escaped(name)}`))
      throw new Error(`Tailwind does not know ${name}.`);
  return css.trim();
}

const escaped = (/** @type {string} */ name) => name.replace(/[^\w-]/g, (sign) => `\\${sign}`);
