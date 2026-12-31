# Themes

| Theme    | Look                                                      | State                                  |
| -------- | --------------------------------------------------------- | -------------------------------------- |
| `plain`  | simple, system font. The fallback, part of `elements.css` | available                              |
| `sketch` | drawn by hand                                             | planned                                |
| `knot`   | knotwork and labyrinths                                   | **preview**, the look may still change |

## `knot`

Knotwork frames dialogs and marks the corners of the main card, a triquetra stands before the title of a page, and a labyrinth fills empty and loading places. All of it is decoration: it carries no meaning, never lies under text, and is left out on paper and with forced colours.

Use `gl-title` and `gl-card-main` at most once on a page. Ornament that repeats is noise.

```js
import "@grethel-labs/design/themes/knot.css";
import { knot } from "@grethel-labs/design/themes/knot";
```

Without a bundler, copy `dist/themes/knot.css` and the folder `dist/themes/knot` beside it.

## A theme is a folder

```text
theme.json   name, contract version, origin, licence, tokens
theme.css    rules for elements, without layer or scope
index.ts     exports a Theme; painters go here
```

Start from [`src/themes/plain`](../src/themes/plain). `theme.json` holds every token of the contract; `theme.schema.json` from the package helps your editor. Every colour has a light and a dark value, written as `#rrggbb`. Only `shade`, which lies over the page behind a dialog, may be see-through.

## A theme of your own

It lives in your own package and needs no change here:

```js
import { readFileSync, writeFileSync } from "node:fs";
import { checkTheme, themeCss } from "@grethel-labs/design/contract";

const file = JSON.parse(readFileSync("theme.json", "utf8"));
console.log(checkTheme(file)); // [] when it is complete and its contrast is enough
writeFileSync("ember.css", themeCss(file, readFileSync("theme.css", "utf8")));
```

`themeCss` adds the layer and the scope, and refuses an incomplete file. [`test/fixtures/themes/ember`](../test/fixtures/themes/ember) is such a theme, and the browser tests use it.

`checkTheme` looks at names, gaps, values and the contrast of all pairs that appear on each other: 4.5 for text, 3 for lines and focus. It does not read `theme.css`. It finds mistakes; it is **no protection against bad intent**. A theme is code like any other package you install.

Style input fields through tokens and the element around them, never through `input` or `textarea` directly: Safari 26.0 to 26.3 ignores scoped rules on them.

Ornament can be pictures of your own, light and dark: `background-image: var(--gl-light, url("light.svg")) var(--gl-dark, url("dark.svg"))`. The browser only loads the one it shows. Show a picture that moves only inside `@media (prefers-reduced-motion: no-preference)`; the elements stop CSS animations, but they cannot stop a picture.

A theme with painters exports functions, so its `index.ts` starts with `"use client"`. Then it can be passed on from a server component.
