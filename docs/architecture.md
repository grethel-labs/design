# Architecture

## Two halves

|          | Elements                                                     | Theme                                             |
| -------- | ------------------------------------------------------------ | ------------------------------------------------- |
| Owns     | behaviour, accessibility, structure, sizes (targets ≥ 44 px) | colours, fonts, corners, frames, ornament, motion |
| Knows    | the names of tokens and drawing places                       | the theme contract                                |
| Must not | import a theme, a pen or a font                              | change text, state or behaviour                   |

A state always has a sign and a word from the element. A theme only colours it.

## Folders

| Folder         | Holds                                             | May import        |
| -------------- | ------------------------------------------------- | ----------------- |
| `src/contract` | token names, theme types, checks, the CSS builder | nothing           |
| `src/elements` | the elements with their sizes                     | `contract`, React |
| `src/themes/*` | one folder per theme                              | `contract`        |

`test/unit/direction.test.ts` reads every import and fails when one points elsewhere. Themes do not import each other. Folders for drawings, panels and the painter follow.

## Cascade layers

`gl.elements` → `gl.plain` → `gl.theme` → `gl.fallback` → your CSS.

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

`data-gl-theme` starts an area. The rules of a theme end where the next area begins, so nested themes do not mix. Colours are written as `light-dark(…)` and `data-gl-scheme` sets `color-scheme`.

The colours are registered with `@property`, so `getComputedStyle` gives a real colour for `--gl-accent`. The tokens are set on each area with a theme or a scheme. To change one token yourself, set it there too: `[data-gl-theme], [data-gl-scheme] { --gl-accent: … }`.

## What is public

These follow semantic versioning from 1.0.0 on:

- the entries in `exports`, and the types and properties of the elements,
- token names, `data-gl-*` attributes, layer names and the classes in [html.md](html.md),
- the theme contract, its schema and its checks.

Not public: files without an entry, elements and classes not in `html.md`, the exact colours, strokes and ornament of a theme.

A new optional place in the contract is a minor version. A new mandatory token raises the contract version and is a major version; older themes then get that token from `plain`.
