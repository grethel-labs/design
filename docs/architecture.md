# Architecture

## Two halves

|          | Elements                                                     | Theme                                             |
| -------- | ------------------------------------------------------------ | ------------------------------------------------- |
| Owns     | behaviour, accessibility, structure, sizes (targets ≥ 44 px) | colours, fonts, corners, frames, ornament, motion |
| Knows    | the names of tokens and drawing places                       | the theme contract                                |
| Must not | import a theme, a pen or a font                              | change text, state or behaviour                   |

A state always has a sign and a word from the element. A theme only colours it.

## Folders

| Folder         | Holds                                                    | May import                          |
| -------------- | -------------------------------------------------------- | ----------------------------------- |
| `src/contract` | token names, theme types, checks, the CSS builder        | nothing                             |
| `src/paint`    | draws what a theme with painters returns                 | `contract`                          |
| `src/patterns` | patterns for a ground, made from a number                | `contract`                          |
| `src/ports`    | what an app hands in: texts, addresses                   | nothing                             |
| `src/elements` | the elements, and what they say about themselves         | `contract`, `paint`, `ports`, React |
| `src/shadcn`   | code from shadcn/ui, changed as little as possible       | React, Base UI                      |
| `src/drawings` | small pictures made from data, an entry of their own     | `elements`, React                   |
| `src/data`     | forms for data, an entry of their own                    | `elements`, React                   |
| `src/combobox` | the combobox, an entry of its own                        | `elements`, `shadcn`, React         |
| `src/panel`    | pages a service describes in data, an entry of their own | `elements`, `drawings`, React       |
| `src/themes/*` | one folder per theme                                     | `contract`                          |

`test/unit/direction.test.ts` reads every import and fails when one points elsewhere. Themes do not import each other. `src/paint` knows no theme either: it gets them handed over.

## Drawing

Elements leave an empty place, `gl-frame`, or `gl-mark` for a mark, and draw nothing. The painter finds these places, asks the theme of their area for strokes and puts them there as SVG. All places share one observer for sizes and one for what is near the screen; drawing takes at most 6 ms of a frame, and at most 400 frames and 50 marks are drawn at a time. The rest keeps its CSS border.

Whether a place is shown at all is decided in `src/elements/frame.css`, not by themes: not on paper and not with forced colours.

## shadcn/ui and Base UI

Most controls are the browser's own. A long choice with a search is the one that browsers do not have, so `Combobox` takes it from shadcn/ui, which builds on Base UI. It has an entry of its own: `test/unit/bundle.test.ts` fails when Base UI comes along with anything else.

Tailwind runs only when the package is built, over `src/shadcn`. Its classes have the prefix `gl:` and take their colours from our tokens, so themes reach them. The build fails when a class would need rules for the whole page.

`npm run shadcn` shows what has changed at shadcn/ui since a file was taken over; with `-- --ours` also what differs here. It changes nothing.

While the list is open, Base UI hides the rest of the page from screen readers with `aria-hidden`, but leaves it in the order of the Tab key. axe calls that `aria-hidden-focus`. Nobody gets there: Tab and Shift+Tab close the list first, and `test/browser/combobox.test.ts` shows it. Only for that reason the check of the open list leaves this one rule out. **Look at it again with every new version of Base UI:** put the rule back, and keep it if it passes.

There is no tooltip from shadcn/ui. Our own hint (`controls/hint.ts`) already says why a control is off, by mouse, keyboard and finger, inside a dialog too. It now says the names of signs as well, without Base UI for every button.

## The page

Elements with an id enter a register, `Page`, which gives an index and carries marks: [contract.md](contract.md). A mark is a node the register puts into the element by itself, outside of React, so marking one of 500 rows renders nothing anew.

`page.invoke` does what elements offer, and every rule holds in it. What only an assistant needs is an entry of its own, `assistant`; `test/unit/direction.test.ts` fails when something else loads it.

## Cascade layers

`gl.elements` → `gl.plain` → `gl.theme` → your CSS.

CSS outside of any layer always beats CSS inside one. That is why your rules win over ours, and also why a broad rule such as `button { padding: 0 }` reaches our elements. Put such base rules into a layer that comes first:

```css
@layer base, gl.elements;
@layer base {
  button {
    padding: 0;
  }
}
```

Rules for reduced motion and for paper hold in every theme. They are `!important` in our first layer, which no later layer can override.

## Areas

`data-gl-theme` starts an area. The rules of a theme end where the next area begins, so nested themes do not mix. `data-gl-scheme` chooses light, dark or `auto`, the choice of the device. Without it an area follows the one around it, and the outermost area the device.

`<Design page>` puts both on `<html>`, for a theme that holds for everything.

The tokens are set on each area with a theme or a scheme. To change one token yourself, set it there too: `[data-gl-theme], [data-gl-scheme] { --gl-accent: … }`.

## Chosen colours

`src/contract/palette.ts` turns chosen colours into a full set, and the same pairs that `checkTheme` reads decide what can be read. It only calculates, so it runs on a server too. `<Design>` and `<Tint>` set the result as custom properties on their node, by script: a `style` attribute in a page from a server would need a weaker content security policy. Until the script runs, such a page shows the colours of the theme.

A theme never learns of it. It reads the same tokens as before, so no theme needs a rule for a chosen colour.

`<Ground>` has an observer of its own and is no place of the painter: a pattern belongs to the app and not to the theme, and is drawn once and not at every size.

## What is public

These follow semantic versioning from 1.0.0 on:

- the entries in `exports`, and the types and properties of the elements,
- token names, `data-gl-*` attributes, layer names and the classes in [html.md](html.md),
- the theme contract, its schema and its checks.

Not public: files without an entry, elements and classes not in `html.md`, the exact colours, strokes and ornament of a theme.

A new optional place in the contract is a minor version. A new mandatory token raises the contract version and is a major version; older themes then get that token from `plain`.
