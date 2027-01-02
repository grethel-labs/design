# Third-party notices

## rough.js

Draws the strokes of the theme `sketch`. It is a dependency, pinned to 4.6.6, and part of `dist/themes/sketch.js` together with its own four dependencies. Origin: <https://github.com/pshihn/rough>.

- roughjs 4.6.6, Copyright (c) 2019 Preet Shihn
- hachure-fill 0.5.2, Copyright (c) 2023 Preet Shihn
- path-data-parser 0.1.0, Copyright (c) 2020 Preet Shihn
- points-on-curve 0.2.0, Copyright (c) 2020 Preet Shihn
- points-on-path 0.2.1, Copyright (c) 2020 Preet

All of them under the MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## shadcn/ui

`src/shadcn` holds code from [shadcn/ui](https://ui.shadcn.com), changed here; each file says what and as of when. `scripts/shadcn` holds the files as they were. Copyright (c) 2023 shadcn, MIT License, the same text as above.

## Base UI

The behaviour of the combobox. It is a dependency, pinned to `@base-ui/react` 1.10.0, and comes only with the entry `combobox`. Copyright (c) 2019 Material-UI SAS, MIT License, the same text as above. Origin: <https://github.com/mui/base-ui>.

## Tailwind CSS

Writes the CSS for the classes in `src/shadcn` when the package is built; it is not part of the package. Copyright (c) Tailwind Labs, Inc., MIT License. Origin: <https://github.com/tailwindlabs/tailwindcss>.

## Excalifont

The handwriting of the theme `sketch`, `Excalifont-Regular.woff2`. Copyright (c) 2024 by Excalidraw, designers Your Own Font Foundry and Ján Filípek / DizajnDesign. Origin: <https://github.com/excalidraw/excalidraw>, taken over from OpsTend at `47facd7d` without a change (SHA-256 `e4423b318e11432aff2e6e865e300b7ca270f92321a3f56632268fede01c1b48`). SIL Open Font License 1.1; the full text is beside the font in `dist/themes/sketch/Excalifont-LICENSE.txt`.

## Our own work from other repositories

The labyrinth of the theme `knot` and the patterns in `src/patterns` follow the seeded patterns in [grethel-labs/tabletop](https://github.com/grethel-labs/tabletop) (`src/web/patterns.ts`, Apache-2.0). The theme `sketch` comes from [grethel-labs/opstend](https://github.com/grethel-labs/opstend) (`web/src/look`, Apache-2.0).

React is a peer dependency and not part of the package.
