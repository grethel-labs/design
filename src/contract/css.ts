// Turns a theme file into CSS. Themes write plain rules; the layer and the scope are added here.
import { checkTheme } from "./check.ts";
import type { ThemeFile } from "./theme.ts";
import { COLOURS, VALUES } from "./tokens.ts";

const COMMENT = /\/\*[\s\S]*?\*\//g;
const ONLY_FONTS = /^\s*(?:@font-face\s*\{[^{}]*\}\s*)*$/;

/** The order of all our layers. Every style sheet of this package starts with it. */
export const LAYERS = "@layer gl.elements, gl.plain, gl.theme;";

/**
 * The custom properties of the colours. A colour holds both values: in a light area `--gl-light` makes
 * its fallback count and `--gl-dark` is empty, in a dark one it is the other way round (area.css).
 *
 * `light-dark()` would say the same in fewer words, but WebKit (seen in 27.2) keeps the old colour
 * when an area switches between light and dark.
 */
export const colourProperties = (colours: ThemeFile["colours"]): [name: string, value: string][] =>
  COLOURS.map((name) => {
    const { light, dark } = colours[name];
    return [`--gl-${name}`, `var(--gl-light, ${light}) var(--gl-dark, ${dark})`];
  });

/** All custom properties of a theme, as they stand in its style sheet. */
export const declarations = ({ colours, values }: ThemeFile): string =>
  [
    ...colourProperties(colours).map(([name, value]) => `${name}: ${value};`),
    ...VALUES.map((name) => `--gl-${name}: ${values[name]};`),
  ].join("\n");

/**
 * The style sheet of a theme. Its rules reach from an area with this theme down to the next area
 * with any theme, so two themes on one page leave each other alone. The tokens are set again on
 * areas that only choose light or dark, because a colour is settled where its token stands.
 *
 * `fonts` holds `@font-face` rules and nothing else: they are the one thing a theme cannot say
 * inside a scope, and any other rule there would reach the whole page.
 */
export function themeCss(file: ThemeFile, rules = "", fonts = ""): string {
  const problems = checkTheme(file);
  if (problems.length > 0)
    throw new Error(problems.map(({ at, message }) => `${at}: ${message}`).join("\n"));
  if (!ONLY_FONTS.test(fonts.replace(COMMENT, "")))
    throw new Error("fonts: Only @font-face rules can stand here.");
  return `${LAYERS}
${fonts.trim()}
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
