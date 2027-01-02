# Plain HTML

Everything here works without React and without a script. Load the style sheet and mark an area:

```html
<link rel="stylesheet" href="/design/elements.css" />
<main data-gl-theme="plain">…</main>
```

`data-gl-theme` can stand on `<html>` or on any element, also inside another area. Light and dark follow the device; `data-gl-scheme="light"`, `"dark"` or `"auto"` on the same or an inner element decides otherwise. Pages without `data-gl-theme` stay as they are.

## Other colours

Write a small style sheet, in your build or on your server, and load it after ours:

```js
import { colourProperties, palette } from "@grethel-labs/design/contract";
import { sketch } from "@grethel-labs/design/themes/sketch";

const { colours } = palette(sketch.colours, "#6a3fc4");
const lines = colourProperties(colours).map(([name, value]) => `${name}: ${value};`);
writeFileSync("colours.css", `[data-gl-theme], [data-gl-scheme] { ${lines.join(" ")} }`);
```

With a selector of your own it holds for one area or element. More in [themes.md](themes.md#other-colours).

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

<!-- example: button/small -->

```html
<button type="button" class="gl-button gl-button-small">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Details
</button>
```

<!-- example: button/icon -->

```html
<button type="button" class="gl-button">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <svg class="gl-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20 11a8 8 0 0 0-14.9-3M4 5v4h4M4 13a8 8 0 0 0 14.9 3M20 19v-4h-4"></path>
  </svg>
  Look again
</button>
```

Only a sign, with its name in `aria-label`. The `title` shows it to a mouse. In React it is shown by the element, also to the keyboard and to a finger held on it, so it has no `title` there:

<!-- example: button/icon-only -->

```html
<button
  type="button"
  class="gl-button gl-button-quiet gl-button-icon"
  title="Close"
  aria-label="Close"
>
  <svg class="gl-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12"></path>
  </svg>
</button>
```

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
    <input id="name" class="gl-input" aria-describedby="name-help" type="text" />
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
      inputmode="numeric"
      id="port"
      class="gl-input"
      aria-invalid="true"
      aria-describedby="port-why"
      type="text"
      value="99999"
    />
  </span>
  <span class="gl-why" id="port-why">Enter a number from 1 to 65535.</span>
</div>
```

Still needed:

<!-- example: field/missing -->

```html
<div class="gl-field">
  <label class="gl-label" for="address">Address</label>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <input id="address" class="gl-input" aria-describedby="address-why" type="text" />
  </span>
  <span class="gl-why gl-why-missing" id="address-why">An address is still needed.</span>
</div>
```

Not possible now. The sentence says why, for everyone to see:

<!-- example: field/off -->

```html
<div class="gl-field">
  <label class="gl-label" for="region">Region</label>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <input
      id="region"
      class="gl-input"
      disabled
      aria-describedby="region-why"
      type="text"
      value="Europe"
    />
  </span>
  <span class="gl-why gl-why-off" id="region-why">It is set when the app is installed.</span>
</div>
```

Several lines, and letters of one width:

<!-- example: field/lines -->

```html
<div class="gl-field">
  <label class="gl-label" for="settings">Settings</label>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <textarea id="settings" class="gl-input gl-input-mono" rows="3">
mode: daily
keep: 14</textarea>
  </span>
</div>
```

## Choice

A menu:

<!-- example: choice/menu -->

```html
<div class="gl-field">
  <label class="gl-label" for="menu">Backup</label>
  <span class="gl-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <select class="gl-input" id="menu">
      <option value="daily" selected>Daily</option>
      <option value="weekly">Weekly</option>
      <option value="live" disabled>Live (The disk is too slow for it.)</option>
    </select>
  </span>
</div>
```

Beside each other. Your script sets `aria-pressed`, and `data-gl-frame` to `chosen` or `pill`. `data-gl-seed` is any word of your own; it keeps drawn neighbours from looking alike.

<!-- example: choice/chips -->

```html
<div class="gl-field">
  <span id="chips-label" class="gl-label">Backup</span>
  <div aria-labelledby="chips-label" class="gl-chips" role="group">
    <button type="button" class="gl-chip" aria-pressed="true">
      <span class="gl-frame" data-gl-frame="chosen" data-gl-seed="daily" aria-hidden="true"></span>
      Daily
    </button>
    <button type="button" class="gl-chip" aria-pressed="false">
      <span class="gl-frame" data-gl-frame="pill" data-gl-seed="weekly" aria-hidden="true"></span>
      Weekly
    </button>
    <button
      type="button"
      class="gl-chip"
      aria-pressed="false"
      title="The disk is too slow for it."
      aria-disabled="true"
    >
      <span class="gl-frame" data-gl-frame="pill" data-gl-seed="live" aria-hidden="true"></span>
      Live
    </button>
  </div>
</div>
```

With a sentence for each:

<!-- example: choice/list -->

```html
<div class="gl-field">
  <span id="plan-label" class="gl-label">Backup</span>
  <div aria-labelledby="plan-label" class="gl-choices" role="radiogroup">
    <label class="gl-choice">
      <span class="gl-frame" data-gl-frame="box" data-gl-seed="daily" aria-hidden="true"></span>
      <input type="radio" name="plan" checked value="daily" />
      <span class="gl-choice-words">
        <span class="gl-choice-name">Daily</span>
        <span class="gl-sub">Every night at two.</span>
      </span>
    </label>
    <label class="gl-choice">
      <span class="gl-frame" data-gl-frame="box" data-gl-seed="weekly" aria-hidden="true"></span>
      <input type="radio" name="plan" value="weekly" />
      <span class="gl-choice-words">
        <span class="gl-choice-name">Weekly</span>
        <span class="gl-sub">On Sundays.</span>
      </span>
    </label>
    <label class="gl-choice">
      <span class="gl-frame" data-gl-frame="box" data-gl-seed="live" aria-hidden="true"></span>
      <input type="radio" disabled name="plan" value="live" />
      <span class="gl-choice-words">
        <span class="gl-choice-name">Live</span>
        <span class="gl-sub">The disk is too slow for it.</span>
      </span>
    </label>
  </div>
</div>
```

<!-- example: choice/off -->

```html
<div class="gl-field">
  <span id="locked-label" class="gl-label">Backup</span>
  <div aria-labelledby="locked-label" aria-describedby="locked-why" class="gl-chips" role="group">
    <button type="button" class="gl-chip" aria-pressed="false" disabled>
      <span class="gl-frame" data-gl-frame="pill" data-gl-seed="daily" aria-hidden="true"></span>
      Daily
    </button>
    <button type="button" class="gl-chip" aria-pressed="true" disabled>
      <span class="gl-frame" data-gl-frame="chosen" data-gl-seed="weekly" aria-hidden="true"></span>
      Weekly
    </button>
  </div>
  <span class="gl-why gl-why-off" id="locked-why">Only an administrator can change this.</span>
</div>
```

## Switch

<!-- example: switch/on -->

```html
<label class="gl-tick">
  <input type="checkbox" checked />
  <span class="gl-tick-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"></path></svg>
  </span>
  <span class="gl-tick-words">Start with the machine</span>
</label>
```

<!-- example: switch/no -->

```html
<label class="gl-tick">
  <input type="checkbox" />
  <span class="gl-tick-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"></path></svg>
  </span>
  <span class="gl-tick-words">Reachable from outside</span>
</label>
```

A box that cannot be changed stays within reach, so that everyone gets the reason. Your script keeps it from changing; in React the reason appears beside it when it is pressed or reached with the keyboard:

<!-- example: switch/off -->

```html
<label class="gl-tick">
  <input type="checkbox" title="This cannot be turned off again." aria-disabled="true" checked />
  <span class="gl-tick-box">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"></path></svg>
  </span>
  <span class="gl-tick-words">Encrypted</span>
</label>
```

## Setting

The name on the left and the value on the right, below each other where the place is narrow. The parts are those of a field, a choice and a switch.

<!-- example: setting/text -->

```html
<div class="gl-setting">
  <div class="gl-setting-name">
    <label class="gl-label" id="host-label" for="host">Host name</label>
    <span class="gl-help" id="host-help">Others find it by this name.</span>
  </div>
  <div class="gl-setting-value">
    <span class="gl-box">
      <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
      <input id="host" aria-describedby="host-help" class="gl-input" type="text" value="attic" />
    </span>
    <div class="gl-help">Set by you.</div>
  </div>
</div>
```

<!-- example: setting/yes-no -->

```html
<div class="gl-setting">
  <div class="gl-setting-name">
    <label class="gl-label" id="start-label" for="start">Start with the machine</label>
  </div>
  <div class="gl-setting-value">
    <label class="gl-tick">
      <input type="checkbox" id="start" checked />
      <span class="gl-tick-box">
        <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"></path></svg>
      </span>
      <span class="gl-tick-words">on</span>
    </label>
  </div>
</div>
```

<!-- example: setting/choice -->

```html
<div class="gl-setting">
  <div class="gl-setting-name">
    <label class="gl-label" id="backup-label" for="backup">Backup</label>
    <span class="gl-why gl-why-off" id="backup-off">Only an administrator can change this.</span>
  </div>
  <div class="gl-setting-value">
    <span class="gl-box">
      <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
      <select id="backup" aria-describedby="backup-off" disabled class="gl-input">
        <option value="daily" selected>Daily</option>
        <option value="weekly">Weekly</option>
        <option value="live" disabled>Live (The disk is too slow for it.)</option>
      </select>
    </span>
  </div>
</div>
```

<!-- example: setting/several -->

```html
<div class="gl-setting">
  <div class="gl-setting-name"><span class="gl-label" id="days-label">Days</span></div>
  <div class="gl-setting-value">
    <div aria-labelledby="days-label" class="gl-ticks" role="group">
      <label class="gl-tick">
        <input type="checkbox" />
        <span class="gl-tick-box">
          <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"></path></svg>
        </span>
        <span class="gl-tick-words">Saturday</span>
      </label>
      <label class="gl-tick">
        <input type="checkbox" checked />
        <span class="gl-tick-box">
          <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"></path></svg>
        </span>
        <span class="gl-tick-words">Sunday</span>
      </label>
    </div>
  </div>
</div>
```

<!-- example: setting/secret -->

```html
<div class="gl-setting">
  <div class="gl-setting-name"><span class="gl-label" id="key-label">Key</span></div>
  <div class="gl-setting-value">
    <span>
      <span class="gl-dots" role="img" aria-label="hidden">••••••••</span>
      <span class="gl-sub">· changed 3 days ago</span>
    </span>
    <div class="gl-setting-more">
      <button type="button" class="gl-button gl-button-small">
        <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
        Change
      </button>
    </div>
  </div>
</div>
```

<!-- example: setting/read -->

```html
<div class="gl-setting">
  <div class="gl-setting-name"><span class="gl-label" id="version-label">Version</span></div>
  <div class="gl-setting-value"><span class="gl-setting-read">4.2</span></div>
</div>
```

## Link

Inside a sentence, on a line of its own, and with the look of a button. What leads out of your app opens in a new tab.

<!-- example: link/text -->

```html
<div class="gl-text">
  The disk is full:
  <a href="#/disks" class="gl-link">look at the disks</a>
  or read
  <a href="https://example.org/help" target="_blank" rel="noopener noreferrer" class="gl-link">
    what helps
  </a>
</div>
```

<!-- example: link/alone -->

```html
<a href="#/log" class="gl-link gl-link-alone">
  <svg class="gl-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
  </svg>
  The whole log
</a>
```

<!-- example: link/button -->

```html
<a href="#/disks/new" class="gl-button gl-button-primary">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Add a disk
</a>
```

## Navigation link

One area of your app. `aria-current` and the place for a drawing belong to the area of the open page.

<!-- example: nav/areas -->

```html
<a href="#/" class="gl-nav" aria-current="page">
  <span class="gl-frame" data-gl-frame="marker" aria-hidden="true"></span>
  <svg class="gl-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"></path>
  </svg>
  <span class="gl-nav-name">Overview</span>
</a>
<a href="#/jobs" class="gl-nav">
  <svg class="gl-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
  </svg>
  <span class="gl-nav-name">Jobs and log</span>
  <span class="gl-count" aria-hidden="true">3</span>
  <span class="gl-unseen">, 3 jobs wait for you</span>
</a>
```

<!-- example: nav/short -->

```html
<a href="#/jobs" class="gl-nav gl-nav-short" aria-current="page">
  <span class="gl-frame" data-gl-frame="marker" aria-hidden="true"></span>
  <svg class="gl-icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
  </svg>
  <span class="gl-nav-name">Jobs</span>
  <span class="gl-count" aria-hidden="true">3</span>
  <span class="gl-unseen">, 3 jobs wait for you</span>
</a>
```

## Tabs

With addresses they are links. On a narrow screen the row scrolls sideways; with `gl-tabs-wrap` it goes onto a second line. Many tabs as a list that opens on a phone are only in React, `narrow="choose"`.

<!-- example: tabs/paths -->

```html
<nav class="gl-tabs" aria-label="Jobs">
  <a href="#/jobs/all" class="gl-tab">All</a>
  <a href="#/jobs/open" class="gl-tab" aria-current="page">
    <span class="gl-frame" data-gl-frame="underline" aria-hidden="true"></span>
    Open
    <span class="gl-sub">· 3</span>
  </a>
  <a href="#/jobs/done" class="gl-tab">Done</a>
</nav>
```

Without addresses your script switches them. It sets `aria-selected`, `tabindex` and the place for a drawing, and moves with the arrow keys:

<!-- example: tabs/in-place -->

```html
<div class="gl-tabs" role="tablist" aria-label="Jobs" tabindex="-1">
  <button type="button" class="gl-tab" role="tab" aria-selected="false" tabindex="-1">All</button>
  <button type="button" class="gl-tab" role="tab" aria-selected="true" tabindex="0">
    <span class="gl-frame" data-gl-frame="underline" aria-hidden="true"></span>
    Open
    <span class="gl-sub">· 3</span>
  </button>
  <button type="button" class="gl-tab" role="tab" aria-selected="false" tabindex="-1">Done</button>
</div>
```

## Copy

Your script copies the value and changes the word on the button.

<!-- example: copy/line -->

```html
<div class="gl-copy" role="group" aria-label="Command">
  <code class="gl-code" tabindex="0">disks check --all</code>
  <button type="button" class="gl-button gl-button-small">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <svg class="gl-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 9h11v11H9zM5 15H4V4h11v1"></path>
    </svg>
    Copy
  </button>
</div>
```

<!-- example: copy/block -->

```html
<div class="gl-copy" role="group" aria-label="Settings">
  <pre class="gl-code gl-code-block" tabindex="0">
mode: daily
keep: 14</pre>
  <button type="button" class="gl-button gl-button-small">
    <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
    <svg class="gl-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 9h11v11H9zM5 15H4V4h11v1"></path>
    </svg>
    Copy
  </button>
</div>
```

## File from this device

Your script passes a press on the button to the field.

<!-- example: file/plain -->

```html
<button type="button" class="gl-button">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  Choose a file
</button>
<input type="file" hidden aria-label="Choose a file" accept=".json" />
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

Where no sign is wanted:

<!-- example: state/plain -->

```html
<span class="gl-state gl-state-plain">version 4</span>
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

With a line below the heading:

<!-- example: card/sub -->

```html
<section class="gl-card">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <header class="gl-card-head">
    <div>
      <h3>Backups</h3>
      <div class="gl-sub">Every night at two</div>
    </div>
  </header>
  <div class="gl-card-body"><p>14 are kept.</p></div>
</section>
```

## Table

Where the table has little room each row becomes a card, and every cell shows the name of its column from `data-label`. That depends on the `gl-table-place` around it and not on the screen: below 480 px, or below 800 px from five columns on. Without that place it always stays a table. The first cell of a row is its heading.

**Keep the roles.** They look needless on a `<table>`, but some browsers stop telling screen readers that it is one once its rows are laid out as cards.

<!-- example: table/plain -->

```html
<div class="gl-table-place">
  <table class="gl-table" role="table" aria-label="Apps">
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
</div>
```

## List

The role is needed: without bullets Safari no longer says that it is a list.

<!-- example: list/plain -->

```html
<div>
  <ul class="gl-list" role="list" aria-label="Apps">
    <li class="gl-row">
      <span class="gl-frame" data-gl-frame="row" aria-hidden="true"></span>
      <span>Photos</span>
      <span class="gl-state gl-state-ok">running</span>
    </li>
    <li class="gl-row">
      <span class="gl-frame" data-gl-frame="row" aria-hidden="true"></span>
      <span>Wiki</span>
      <span class="gl-state gl-state-bad">stopped</span>
    </li>
  </ul>
</div>
```

In groups that open and close:

<!-- example: list/groups -->

```html
<div>
  <details class="gl-group" data-group="running" open>
    <summary><span>running: 1</span></summary>
    <ul class="gl-list" role="list" aria-label="Apps that are running">
      <li class="gl-row">
        <span class="gl-frame" data-gl-frame="row" aria-hidden="true"></span>
        <span>Photos</span>
      </li>
    </ul>
  </details>
  <details class="gl-group" data-group="stopped">
    <summary><span>stopped: 1</span></summary>
    <ul class="gl-list" role="list" aria-label="Apps that are stopped">
      <li class="gl-row">
        <span class="gl-frame" data-gl-frame="row" aria-hidden="true"></span>
        <span>Wiki</span>
      </li>
    </ul>
  </details>
</div>
```

## Facts

<!-- example: fact/plain -->

```html
<dl class="gl-facts">
  <div class="gl-fact">
    <span class="gl-frame" data-gl-frame="row" aria-hidden="true"></span>
    <dt>Version</dt>
    <dd>4.2</dd>
  </div>
  <div class="gl-fact">
    <span class="gl-frame" data-gl-frame="row" aria-hidden="true"></span>
    <dt>Address</dt>
    <dd><a href="https://photos.example.org">photos.example.org</a></dd>
  </div>
</dl>
```

One number that says it all:

<!-- example: fact/big -->

```html
<div class="gl-card gl-big">
  <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
  <span class="gl-sub">Apps</span>
  <span class="gl-big-value">24</span>
  <span class="gl-sub">2 need you</span>
</div>
```

How full something is. The width of the bar is a number in the drawing, so no `style` is needed:

<!-- example: fact/meter -->

```html
<div
  class="gl-meter"
  role="meter"
  aria-valuemin="0"
  aria-valuemax="32"
  aria-valuenow="12"
  aria-valuetext="38 %"
  aria-label="Memory"
>
  <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
    <rect width="37.5" height="1"></rect>
  </svg>
</div>
```

From 75 % on, from 90 % on, and while nobody knows:

<!-- example: fact/meter-warn -->

```html
<div
  class="gl-meter gl-meter-warn"
  role="meter"
  aria-valuemin="0"
  aria-valuemax="400"
  aria-valuenow="320"
  aria-valuetext="80 %"
  aria-label="Storage"
>
  <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
    <rect width="80" height="1"></rect>
  </svg>
</div>
```

<!-- example: fact/meter-bad -->

```html
<div
  class="gl-meter gl-meter-bad"
  role="meter"
  aria-valuemin="0"
  aria-valuemax="40"
  aria-valuenow="39"
  aria-valuetext="98 %"
  aria-label="Backups"
>
  <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
    <rect width="97.5" height="1"></rect>
  </svg>
</div>
```

<!-- example: fact/meter-unknown -->

```html
<div class="gl-meter" role="img" aria-label="Processor: unknown"></div>
```

## Text and notes

<!-- example: text/plain -->

```html
<div class="gl-text">Updates come in the night.</div>
```

<!-- example: text/link -->

```html
<div class="gl-text">
  The rules are in
  <a href="https://photos.example.org/rules">the handbook</a>
  .
</div>
```

<!-- example: text/quiet -->

```html
<div class="gl-text gl-text-quiet">Last looked at 02:10.</div>
```

A note has a sign for each tone, from the style sheet. Where a person has to act, say it in a word for screen readers too, unseen.

<!-- example: note/info -->

```html
<div class="gl-note gl-note-info">The app restarts once.</div>
```

<!-- example: note/ok -->

```html
<div class="gl-note gl-note-ok">The backup can be read.</div>
```

<!-- example: note/warn -->

```html
<div class="gl-note gl-note-warn">
  <span class="gl-unseen">Warning:</span>
  This backup is 3 days old.
</div>
```

What has to be read out at once:

<!-- example: note/bad -->

```html
<div class="gl-note gl-note-bad" role="alert">
  <span class="gl-unseen">Error:</span>
  The disk is full.
</div>
```

## Icon

Strokes on a grid of 24. An icon only repeats a word beside it.

<!-- example: icon/plain -->

```html
<svg class="gl-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01"></path>
</svg>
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

## Save band

What is typed and not saved yet. It stays at the lower edge of what is seen; `--gl-band-gap` keeps it clear of a bar you have there.

<!-- example: band/typed -->

```html
<div class="gl-band-place" role="region" aria-label="Unsaved changes">
  <div class="gl-band">
    <div class="gl-band-words" role="status">
      <span>2 changes, not saved · the app restarts once</span>
    </div>
    <button type="button" class="gl-button">
      <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
      Discard
    </button>
    <button type="button" class="gl-button gl-button-primary">
      <span class="gl-frame" data-gl-frame="box" aria-hidden="true"></span>
      Save
    </button>
  </div>
</div>
```

<!-- example: band/saved -->

```html
<div class="gl-band-place" role="region" aria-label="Settings">
  <div class="gl-band">
    <div class="gl-band-words" role="status">Saved.</div>
    <button type="button" class="gl-button gl-button-quiet">Close</button>
  </div>
</div>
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
