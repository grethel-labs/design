// Turns a theme file into CSS. Themes write plain rules; the layer and the scope are added here.
import { checkTheme } from "./check.ts";
import type { ThemeFile } from "./theme.ts";
import { COLOURS, VALUES } from "./tokens.ts";

/** The order of all our layers. Every style sheet of this package starts with it. */
export const LAYERS = "@layer gl.elements, gl.plain, gl.theme, gl.fallback;";

/**
 * Tells the browser that our colours are colours. An area then hands down the colour itself instead
 * of the text `light-dark(…)`. WebKit needs this: when only light and dark change, that text stays
 * the same, and elements inside the area would keep their old colours.
 */
export const registrations = (file: ThemeFile): string =>
  COLOURS.map(
    (name) =>
      `@property --gl-${name} { syntax: "<color>"; inherits: true; initial-value: ${file.colours[name].light}; }`,
  ).join("\n");

/** The custom properties of a theme, light and dark in one value or one of the two. */
export function declarations(file: ThemeFile, scheme?: "light" | "dark"): string {
  const colour = (name: (typeof COLOURS)[number]) => {
    const { light, dark } = file.colours[name];
    return scheme ? file.colours[name][scheme] : `light-dark(${light}, ${dark})`;
  };
  return [
    ...COLOURS.map((name) => `--gl-${name}: ${colour(name)};`),
    ...VALUES.map((name) => `--gl-${name}: ${file.values[name]};`),
  ].join("\n");
}

/**
 * The style sheet of a theme. Its rules reach from an area with this theme down to the next area
 * with any theme, so two themes on one page leave each other alone. The colours are set again on
 * areas that only choose light or dark: bundlers rewrite light-dark(), and then it is resolved where
 * it is written, not where it is used.
 */
export function themeCss(file: ThemeFile, rules = ""): string {
  const problems = checkTheme(file);
  if (problems.length > 0)
    throw new Error(problems.map(({ at, message }) => `${at}: ${message}`).join("\n"));
  return `${LAYERS}
@layer gl.theme {
@scope ([data-gl-theme="${file.name}"]) to ([data-gl-theme]) {
:scope, [data-gl-scheme] {
${declarations(file)}
}
${rules.trim()}
}
}
`;
}
