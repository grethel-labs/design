# Plain HTML

Everything here works without React and without a script. Load the style sheet and mark an area:

```html
<link rel="stylesheet" href="/design/elements.css" />
<main data-gl-theme="plain">…</main>
```

`data-gl-theme` can stand on `<html>` or on any element, also inside another area. Light and dark follow the device; `data-gl-scheme="light"`, `"dark"` or `"auto"` on the same or an inner element decides otherwise. Pages without `data-gl-theme` stay as they are.

A test compares every example below with what the React element renders.

## Button

<!-- example: button/plain -->

```html
<button type="button" class="gl-button">Open</button>
```

The one thing to do here:

<!-- example: button/primary -->

```html
<button type="button" class="gl-button gl-button-primary">Save</button>
```

It takes something away:

<!-- example: button/danger -->

```html
<button type="button" class="gl-button gl-button-danger">Remove</button>
```

Without an outline:

<!-- example: button/quiet -->

```html
<button type="button" class="gl-button gl-button-quiet">Cancel</button>
```

The one that holds, of several:

<!-- example: button/pressed -->

```html
<button type="button" class="gl-button" aria-pressed="true">Day</button>
```

At work:

<!-- example: button/busy -->

```html
<button type="button" class="gl-button" aria-disabled="true" aria-busy="true">
  <span class="gl-spinner" aria-hidden="true"></span>Saving
</button>
```

Not possible now, with the reason. `aria-disabled` keeps the button reachable, but it does not stop a press: your script has to ignore it. Use `disabled` instead when you have no script.

<!-- example: button/off -->

```html
<button type="button" class="gl-button" title="Enter a name first." aria-disabled="true">
  Save
</button>
```

It sends the form it stands in:

<!-- example: button/submit -->

```html
<button type="submit" class="gl-button gl-button-primary">Send</button>
```
