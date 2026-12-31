# Themes

| Theme    | Look                                                      | State                                  |
| -------- | --------------------------------------------------------- | -------------------------------------- |
| `plain`  | simple, system font. The fallback, part of `elements.css` | available                              |
| `sketch` | drawn by hand                                             | available                              |
| `knot`   | knotwork and labyrinths                                   | **preview**, the look may still change |

## `sketch`

Outlines drawn by [rough.js](https://roughjs.com), headings and buttons in Excalifont. It is the look of OpsTend, moved without a change: a test holds the strokes of the pen to those drawn there.

```js
import "@grethel-labs/design/themes/sketch.css";
import { sketch } from "@grethel-labs/design/themes/sketch";
```

In React, `<Design theme={sketch}>` draws its area. When `data-gl-theme` stands on `<html>`, or without React, start the painter yourself; it returns a function that stops it:

```js
import { paint } from "@grethel-labs/design/paint";

paint([sketch]);
```

Pages without a bundler load one file instead, see [html.md](html.md#frames). For drawings of your own, `@grethel-labs/design/themes/sketch/pen` gives the pen: `draw`, `trace`, `markup` and `seedOf`.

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
theme.json     name, contract version, origin, licence, tokens
theme.css      rules for elements, without layer or scope
index.ts       exports a Theme
painters.ts    what it draws; only when it draws
fonts.css      @font-face rules, which cannot stand in a scope
assets/        fonts and the like, each with its licence
pictures.mjs   makes its pictures during the build; not in the package
```

Start from [`src/themes/plain`](../src/themes/plain). `theme.json` holds every token of the contract; `theme.schema.json` from the package helps your editor. All but the first three are optional. Every colour has a light and a dark value, written as `#rrggbb`. Only `shade`, which lies over the page behind a dialog, may be see-through.

## A theme of your own

It lives in your own package and needs no change here:

```js
import { readFileSync, writeFileSync } from "node:fs";
import { checkTheme, themeCss } from "@grethel-labs/design/contract";

const file = JSON.parse(readFileSync("theme.json", "utf8"));
console.log(checkTheme(file)); // [] when it is complete and its contrast is enough
writeFileSync("ember.css", themeCss(file, readFileSync("theme.css", "utf8")));
```

A third argument of `themeCss` takes your `@font-face` rules.

`themeCss` adds the layer and the scope, and refuses an incomplete file. [`test/fixtures/themes/ember`](../test/fixtures/themes/ember) is such a theme, and the browser tests use it.

`checkTheme` looks at names, gaps, values and the contrast of all pairs that appear on each other: 4.5 for text, 3 for lines and focus. It does not read `theme.css`. It finds mistakes; it is **no protection against bad intent**. A theme is code like any other package you install.

Style input fields through tokens and the element around them, never through `input` or `textarea` directly: Safari 26.0 to 26.3 ignores scoped rules on them.

Ornament can be pictures of your own, light and dark: `background-image: var(--gl-light, url("light.svg")) var(--gl-dark, url("dark.svg"))`. The browser only loads the one it shows. Show a picture that moves only inside `@media (prefers-reduced-motion: no-preference)`; the elements stop CSS animations, but they cannot stop a picture.

A table is a table or, where its place is narrow, a card for each row. Two more switches say which, so a theme that changes its spacing or lines says both: `padding: var(--gl-wide, 10px 14px) var(--gl-cards, 0)`. The first value is for the table, the second for the cards.

With `typing` at `1`, `Typed` and `typeOut(element)` let words appear as if typed; at `0` they are there at once.

## Drawing

`painters.frame(shape, size, seed)` returns path data for the outline of an element: `[{ part: "line", d: "M2 2 L98 2" }]`, with `line` for the outline, `hatch` for the strokes of a filling and `fill` for an area. The colours come from CSS on the element: `--gl-ink`, `--gl-ink-fill` and `--gl-ink-width`. Give the element a `border-color` of `--gl-ink` too; that border stands wherever nothing is drawn.

The painter calls you when an element is near the screen, at its real size, and again when size or theme change. The same arguments have to give the same strokes. What you return is checked: anything but path data, more than 200,000 characters, or an error in your code leaves the CSS border and one message in the console. An empty list leaves the border too.

`painters.mark(kind, shape, size, seed)` does the same for the six [marks](contract.md#marks); the first strokes to be drawn come first, because a mark appears stroke by stroke. Contract 1 also names `line`, for drawings; `sketch` has it, the elements that use it follow.

A theme with painters exports functions, so its `index.ts` starts with `"use client"`. Then it can be passed on from a server component.
