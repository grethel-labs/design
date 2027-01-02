# Knotenstrang

A braid that runs down one side of a part of a page. Threads leave it for headings, rows, frames and dividers. It is a **preview**: names and looks may still change.

```jsx
import { Strand, Tap } from "@grethel-labs/design/elements";

<Strand>
  <Tap as="heading">
    <h2>Dates</h2>
  </Tap>
  <Tap as="row">…</Tap>
  <Tap as="frame">
    <img src="…" alt="…" />
  </Tap>
  <Tap as="divider" />
</Strand>;
```

Without React, mark the targets with `data-gl-tap="heading|row|frame|divider"`, load `elements.css` and start it. The returned handle has `update(options)` and `destroy()`.

```js
import { strand } from "@grethel-labs/design/paint";

strand(document.querySelector("main"));
```

## What it never does

It takes no clicks (except with `navigate`), and no thread crosses text or a control: a thread that would is left out. Without a script there is no strand and no empty column. On paper and with forced colours it is hidden. With reduced motion it is there at once.

## Behaviour

| Option      | Values                                         | Default   |
| ----------- | ---------------------------------------------- | --------- |
| `side`      | `left`, `right`                                | `left`    |
| `strands`   | 3 to 6                                         | 5         |
| `grow`      | `scroll`, `full`                               | `scroll`  |
| `taps`      | the kinds that get a thread                    | all four  |
| `loops`     | how often a strand goes around, 0 to 1         | 0.5       |
| `crossings` | how often neighbours cross, 0 to 1             | 0.6       |
| `start`     | `points`, `knot` or an element of your own     | `points`  |
| `end`       | the same                                       | `points`  |
| `seed`      | the same number gives the same braid           | 4711      |
| `navigate`  | a name; buttons on the bundle lead to headings | none      |
| `narrow`    | the options for areas narrower than 600px      | 4 strands |

A `Tap` takes `colour` (1 to 5), `wrap`, `round` and `path`, a function from where the thread leaves the column and the box of the target to the points of the thread.

## Looks

Custom properties, set by a theme or by the app on the area or above it:

`--gl-strand-1` to `--gl-strand-5`, `--gl-strand-edge`, `--gl-strand-glow`, `--gl-strand-light` (the light around the thread of the section being read, a warm shade of its own colour unless set), `--gl-strand-width`, `--gl-strand-gap`, `--gl-strand-row`, `--gl-strand-wave`, `--gl-strand-swing`, `--gl-strand-tip`, `--gl-strand-speed` (pixels a second). Sizes are plain numbers or `px`. The theme `knot` brings its golds; without colours it takes shades of `--gl-line2`.

## Not there yet

A single script for pages without a bundler, and a place in the gallery.
