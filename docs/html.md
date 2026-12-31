# Plain HTML

Everything here works without React and without a script. Load the style sheet and mark an area:

```html
<link rel="stylesheet" href="/design/elements.css" />
<main data-gl-theme="plain">…</main>
```

`data-gl-theme` can stand on `<html>` or on any element, also inside another area. Light and dark follow the device; `data-gl-scheme="light"`, `"dark"` or `"auto"` on the same or an inner element decides otherwise. Pages without `data-gl-theme` stay as they are.

## Frames

A theme can draw the outline of an element, as `sketch` does. For that the element holds an empty place, always its first child: `<span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>`. Without it, without the script, on paper and with forced colours a CSS border stands there, so leave it out when your theme draws nothing.

`dist/themes/sketch.js` fills the places, also in what you add to the page later. It needs no bundler:

```html
<link rel="stylesheet" href="/design/elements.css" />
<link rel="stylesheet" href="/design/themes/sketch.css" />
<script type="module" src="/design/themes/sketch.js"></script>
```

Elements with an `id` are drawn with a hand of their own, so neighbours do not look like copies. When a script changes the words of an element, change a `<span>` around them and not the `textContent` of the element, which would remove the place too.

## Examples

A test compares every example below with what the React element renders.

## Button

<!-- example: button/plain -->

```html
<button type="button" class="gl-button">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Open
</button>
```

The one thing to do here:

<!-- example: button/primary -->

```html
<button type="button" class="gl-button gl-button-primary">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Save
</button>
```

It takes something away:

<!-- example: button/danger -->

```html
<button type="button" class="gl-button gl-button-danger">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Remove
</button>
```

Without an outline:

<!-- example: button/quiet -->

```html
<button type="button" class="gl-button gl-button-quiet">Cancel</button>
```

The one that holds, of several:

<!-- example: button/pressed -->

```html
<button type="button" class="gl-button" aria-pressed="true">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Day
</button>
```

At work:

<!-- example: button/busy -->

```html
<button type="button" class="gl-button" aria-disabled="true" aria-busy="true">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <span class="gl-spinner" aria-hidden="true"></span>
  Saving
</button>
```

Not possible now, with the reason. **Known gap:** the reason is a `title` for now, which neither keyboard nor touch can reach. Say it in the text beside the button too, until the element shows it itself. `aria-disabled` keeps the button reachable, but it does not stop a press: your script has to ignore it. Use `disabled` instead when you have no script.

<!-- example: button/off -->

```html
<button type="button" class="gl-button" title="Enter a name first." aria-disabled="true">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Save
</button>
```

It sends the form it stands in:

<!-- example: button/submit -->

```html
<button type="submit" class="gl-button gl-button-primary">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Send
</button>
```

## Field

A label, help, the box with the native field in it, and what is wrong with it. The same `gl-box` and `gl-input` hold an `input`, a `select` or a `textarea`.

<!-- example: field/plain -->

```html
<div class="gl-field">
  <label class="gl-label" for="name">Name</label>
  <span class="gl-help" id="name-help">This is how others see it.</span>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <input class="gl-input" id="name" aria-describedby="name-help" />
  </span>
</div>
```

With a problem. `aria-invalid` colours the box, the sentence says what to do:

<!-- example: field/problem -->

```html
<div class="gl-field">
  <label class="gl-label" for="port">Port</label>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <input
      class="gl-input"
      id="port"
      inputmode="numeric"
      aria-invalid="true"
      aria-describedby="port-why"
      value="99999"
    />
  </span>
  <span class="gl-why" id="port-why">Enter a number from 1 to 65535.</span>
</div>
```

Not possible now:

<!-- example: field/off -->

```html
<div class="gl-field">
  <label class="gl-label" for="region">Region</label>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <input class="gl-input" id="region" disabled value="Europe" />
  </span>
</div>
```

## State

A sign and a word. The sign comes from the class and is silent for screen readers, so the word has to say it all.

<!-- example: state/ok -->

```html
<span class="gl-state gl-state-ok">running</span>
```

<!-- example: state/warn -->

```html
<span class="gl-state gl-state-warn">3 days old</span>
```

<!-- example: state/bad -->

```html
<span class="gl-state gl-state-bad">not reachable</span>
```

<!-- example: state/info -->

```html
<span class="gl-state gl-state-info">waiting</span>
```

<!-- example: state/idle -->

```html
<span class="gl-state">off</span>
```

## Card

Choose the level of the heading that fits your page.

<!-- example: card/plain -->

```html
<section class="gl-card">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <header class="gl-card-head"><h3>Storage</h3></header>
  <div class="gl-card-body"><p>120 GB of 400 GB are in use.</p></div>
</section>
```

The most important one. Use `gl-card-main` **at most once on a page**; a theme may decorate it:

<!-- example: card/main -->

```html
<section class="gl-card gl-card-main">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <header class="gl-card-head">
    <h3>Photos</h3>
    <span class="gl-state gl-state-ok">running</span>
  </header>
  <div class="gl-card-body"><p>The last backup is from today, 02:10.</p></div>
</section>
```

## Table

On a phone each row becomes a card, and every cell shows the name of its column from `data-label`. The first cell of a row is its heading.

**Keep the roles.** They look needless on a `<table>`, but some browsers stop telling screen readers that it is one once its rows are laid out as cards.

<!-- example: table/plain -->

```html
<table class="gl-table" role="table">
  <thead role="rowgroup">
    <tr role="row">
      <th role="columnheader" scope="col">App</th>
      <th role="columnheader" scope="col">State</th>
      <th role="columnheader" scope="col" class="gl-number">Memory</th>
    </tr>
  </thead>
  <tbody role="rowgroup">
    <tr role="row">
      <th role="rowheader" scope="row">Photos</th>
      <td role="cell" data-label="State"><span class="gl-state gl-state-ok">running</span></td>
      <td role="cell" data-label="Memory" class="gl-number">1,240 MB</td>
    </tr>
    <tr role="row">
      <th role="rowheader" scope="row">Wiki</th>
      <td role="cell" data-label="State"><span class="gl-state gl-state-bad">stopped</span></td>
      <td role="cell" data-label="Memory" class="gl-number">0 MB</td>
    </tr>
  </tbody>
</table>
```

## Empty and loading

<!-- example: place/empty -->

```html
<div class="gl-empty">
  <h3>No apps yet</h3>
  <p>Get the first one from the catalogue.</p>
  <button type="button" class="gl-button gl-button-primary">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    Open the catalogue
  </button>
</div>
```

Use `role="status"` so that screen readers say it:

<!-- example: place/loading -->

```html
<div class="gl-loading" role="status"><p>Loading photos</p></div>
```

## Dialog

The browser's own dialog keeps the focus inside, closes with Escape and gives the focus back.

<!-- example: dialog/plain -->

```html
<dialog class="gl-dialog" id="sure" aria-labelledby="sure-title">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <form method="dialog">
    <header class="gl-dialog-head"><h2 id="sure-title">Remove photos?</h2></header>
    <div class="gl-dialog-body">
      <p>The data stays in the bin for 14 days. Until then you can bring it back.</p>
    </div>
    <footer class="gl-dialog-foot">
      <button type="submit" class="gl-button">
        <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
        Keep
      </button>
      <button type="submit" class="gl-button gl-button-danger">
        <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
        Remove photos
      </button>
    </footer>
  </form>
</dialog>
```

Open it with one line of script, `document.getElementById("sure").showModal()`, or without any where [invoker commands](https://developer.mozilla.org/docs/Web/API/Invoker_Commands_API) work: `<button commandfor="sure" command="show-modal">`.

## Title of a page

`<h1 class="gl-title">Photos</h1>`, once on a page. A theme may put a sign before it.
