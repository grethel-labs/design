# @grethel-labs/design

Interface elements that work with every keyboard, screen and colour setting, and themes that can be swapped without touching them. For React, and in large parts for plain HTML.

> **Early work.** Nothing is on npm yet. So far there is the theme contract, the themes `plain`, `sketch` and `knot` (a preview), one React element, the button, an [index of the page](docs/contract.md) with marks, and the first forms for plain HTML. Until 1.0.0 anything may change.

## Use it

With React:

```jsx
import "@grethel-labs/design/elements.css";
import { Button, Design } from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";

<Design theme={plain}>
  <Button look="primary" onPress={save}>
    Save
  </Button>
</Design>;
```

Without React:

```html
<link rel="stylesheet" href="/design/elements.css" />
<main data-gl-theme="plain">
  <button type="button" class="gl-button gl-button-primary">Save</button>
</main>
```

You need no Tailwind and no build plugin. Nothing is loaded from the internet, and a content security policy of `default-src 'self'` is enough. Complete projects are in [`examples`](examples): Vite, Next.js and plain HTML.

## How it is built

An element owns behaviour, accessibility and size. A theme owns colours, fonts, corners, ornament and motion. Elements never import a theme; a test enforces it.

- Themes apply to the whole page or to one area, and areas can stand inside each other.
- Light and dark are independent of the theme.
- Whatever a theme leaves out looks like `plain`.
- Your own CSS always wins, because ours is in cascade layers.

## Read on

- [Architecture](docs/architecture.md): folders, layers, what is public
- [Themes](docs/themes.md): use them, make your own
- [Drawings](docs/drawings.md): small pictures made from data
- [Forms for data](docs/data.md): a value, a trend, a log, a change, its effects
- [Panels](docs/panel.md): pages a service describes in data
- [Plain HTML](docs/html.md): every class with an example
- [Browsers](docs/browsers.md): which ones, and what older ones show
- [Where files came from](docs/moved.md): the move out of OpsTend
- [Contributing](CONTRIBUTING.md) · [Releasing](docs/releasing.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

Apache-2.0. Work by others is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
