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

## Other colours

One colour is enough. The greys take its hue and keep their lightness, and everything stays readable, in light and dark:

```jsx
<Design page theme={sketch} colours="#6a3fc4">
```

| Where                | How                                                                        |
| -------------------- | -------------------------------------------------------------------------- |
| the whole page       | `<Design page theme={…} colours={…}>`                                      |
| an area              | `<Design theme={…} colours={…}>`; `colours={null}` is the theme's own      |
| one element or a few | `<Tint colour="#6a3fc4">` around a card, a button, a row; `inline` in text |

Areas inside follow, unless they say otherwise. That holds for `<Design>`; an element with nothing but `data-gl-scheme` starts again with the colours of the theme.

Each colour can be given by its name as well, for light, dark or both: `colours={{ accent: "#6a3fc4", card: { light: "#fffdf5" } }}`. All names are in `COLOURS`.

**What is moved.** A colour that cannot be read goes to the nearest tone of its hue that can. A ground goes as far towards the chosen colour as its text allows. `ok`, `warn` and `bad` stay as they are, also beside a red accent, and a chosen one that looks like another of them is left out. Anything but `#rrggbb` is left out too, so the value may come from a database.

**For a person** there is an element. It shows the colour in light and dark and says when it was moved; your app keeps the value, `""` stands for the theme:

```jsx
<ColourPick id="look/colour" name="Colour" value={colour} onChange={setColour} />
```

**In your code** have a test ask instead of relying on that: `checkColours(sketch.colours, "#6a3fc4")` lists what is too weak and moves nothing. `palette(sketch.colours, "#6a3fc4")` gives the colours and what was moved.

**What does not work.** `Tint` changes the accent, what stands on it and its soft ground. The ground, text and lines of a single element stay those of the area, otherwise a card in a hand-drawn page would look like one of another theme; take a `<Design>` for that. The pictures of `knot` keep the colours they were drawn in. A theme has to export its `colours`, as ours do; with only its name there is nothing to calculate from.

## A pattern behind it

Mandalas, labyrinths and plaits, made from a number by a few rules. The same number gives the same picture on every device, so an app can take its own id and looks like itself everywhere:

```jsx
import { Ground } from "@grethel-labs/design/elements";
import { labyrinth, mandala, plait } from "@grethel-labs/design/patterns";

<Design page theme={sketch}>
  <Ground page pattern={labyrinth} seed="garden">
    …
  </Ground>
</Design>;
```

- With `page` it lies behind everything and stays while the page scrolls. Without it, it is the ground of a part, such as the head of a card; where the part is higher than wide it runs out softly.
- `density` goes from 1 (few and large) to 5. `strength` goes from 0 to 100, and **100 is as strong as text can bear**: the limit is calculated from the colours. Links and states inside are moved a little where the strokes would hide them.
- It is decoration. It is not in the index, takes no press, and is left out on paper, with forced colours and for people who ask for more contrast.
- It is drawn when it comes near the screen. The last pictures are kept.

`PatternPick` lets a person choose, with density, strength and another one of the same kind. Its value is for your app to keep:

```jsx
<PatternPick name="Pattern" patterns={PATTERNS} value={value} onChange={setValue} />
<Ground page {...value} pattern={PATTERNS.find((one) => one.name === value.pattern)}>
```

**A pattern of your own** is a name, a title and a function that returns paths:

```js
const waves = {
  name: "waves",
  title: "Waves",
  draw: ({ seed, density, width, height }) => [{ part: "line", d: "M0 500Q…", width: 4 }],
};
console.log(checkPattern(waves)); // [] when it holds
```

`line` draws in the accent, `cut` takes away what lies below it, for strands that go over each other. What comes back is checked before it is drawn: path data only, at most 120,000 characters. Take your dice from the `seed` and never from `Math.random`; `checkPattern` draws everything twice and finds it. Once a pattern is in use, its rule must not change: everybody who stored a seed would get another picture.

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

`checkTheme` looks at names, gaps, values and the contrast of all pairs that appear on each other: 4.5 for text, 3 for lines and focus. `ok`, `warn` and `bad` have to look different. It does not read `theme.css`. It finds mistakes; it is **no protection against bad intent**. A theme is code like any other package you install.

Style input fields through tokens and the element around them, never through `input` or `textarea` directly: Safari 26.0 to 26.3 ignores scoped rules on them.

Ornament can be pictures of your own, light and dark: `background-image: var(--gl-light, url("light.svg")) var(--gl-dark, url("dark.svg"))`. The browser only loads the one it shows. Show a picture that moves only inside `@media (prefers-reduced-motion: no-preference)`; the elements stop CSS animations, but they cannot stop a picture.

A table is a table or, where its place is narrow, a card for each row. Two more switches say which, so a theme that changes its spacing or lines says both: `padding: var(--gl-wide, 10px 14px) var(--gl-cards, 0)`. The first value is for the table, the second for the cards.

With `typing` at `1`, `Typed` and `typeOut(element)` let words appear as if typed; at `0` they are there at once.

## Drawing

`painters.frame(shape, size, seed)` returns path data for the outline of an element: `[{ part: "line", d: "M2 2 L98 2" }]`, with `line` for the outline, `hatch` for the strokes of a filling and `fill` for an area. The colours come from CSS on the element: `--gl-ink`, `--gl-ink-fill` and `--gl-ink-width`. Give the element a `border-color` of `--gl-ink` too; that border stands wherever nothing is drawn.

The painter calls you when an element is near the screen, at its real size, and again when size or theme change. The same arguments have to give the same strokes. What you return is checked: anything but path data, more than 200,000 characters, or an error in your code leaves the CSS border and one message in the console. An empty list leaves the border too.

`painters.mark(kind, shape, size, seed)` does the same for the six [marks](contract.md#marks); the first strokes to be drawn come first, because a mark appears stroke by stroke. Contract 1 also names `line`, for drawings; `sketch` has it, the elements that use it follow.

A theme with painters exports functions, so its `index.ts` starts with `"use client"`. Then it can be passed on from a server component.
