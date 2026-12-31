# The element contract

Every visible part of a page can say what it is: an id, a kind, a name, a state. From that the page keeps an index. Tests read it instead of guessing selectors, a form marks what is missing, a guide points at something, and an assistant, if the app has one, knows what a person sees. The package has no assistant and shows nothing about one.

It is optional. An element without an `id` needs no `Page` and enters nothing.

> **In progress.** The index, the marks and `ready` are here. Running actions, rules for what only a person may do, questions before leaving, and marks on drawings follow.

## Set up

```jsx
import { Page } from "@grethel-labs/design/elements";

<Page name="My app">…</Page>;
```

`Page` stands once, around the whole app. What it does not know it asks through ports; each has a default:

| Property  | Default                 | What it is for                                                                             |
| --------- | ----------------------- | ------------------------------------------------------------------------------------------ |
| `name`    | "Page"                  | what the app is called when the document has no title                                      |
| `texts`   | English                 | `{ say(text) }` translates the few words of this package                                   |
| `routes`  | `hashRoutes`            | `{ current(), watch(tell) }`: the address, and when it changes. Read once                  |
| `exposed` | only under a test robot | whether code outside finds the page as `window.page`; the default is `navigator.webdriver` |

`window.page` shows what is on the page to every script in it. Leave it off when you do not need it.

## An element of your own

```jsx
import { Inside, useElement } from "@grethel-labs/design/elements";

function Disk({ disk }) {
  const id = `disks/${disk.serial}`;
  return (
    <section {...useElement({ id, kind: "section", name: disk.name, state: "ok" })}>
      <Inside of={id}>…</Inside>
    </section>
  );
}
```

- `id` is a path of short names, stable and unique on the page. Never the place in a list, never a translated text.
- `kind` is one of `page section dialog fact list row text node progress`, or for what does something `button field switch choice tab link setting secret password`.
- `name` is what a person calls it, `value` what it shows, `state` one of `ok warning problem busy off empty`.
- A `list` gives `rows` with a `count` and `at(place)`, so it knows its rows without drawing them all.
- `useElement(spec, { shape })` also takes the outline: `box`, `pill`, `circle` or `row`. A mark follows it.
- While its first data is on the way, a part calls `useHold(true)`, or shows something with the class `gl-loading`.
- What stands in `data-later` is not finished; the index leaves it out.

**Secrets.** The value of a `secret` or a `password` is dropped before it enters the register, whatever the spec says. It is not in the index, a mark, an error or an event. Do not put it into the name or the `why` of a mark: those are shown.

## Ask the page

`usePage()` gives it to elements, `window.page` to code outside.

| Call                           | Answer                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `index({ under, from })`       | all elements in the order of the page, parents first; of a list the first 50 rows, and how many more |
| `tree({ under, from, depth })` | the same, each with its `children`                                                                   |
| `find(id)`, `spec(id)`         | one element; `spec` is what it said about itself                                                     |
| `twice()`                      | ids that two elements carry: a mistake, look for it in a test                                        |
| `await ready()`                | when the data is there, nothing changes and the theme has drawn; `PageLoading` after 3 seconds       |
| `mark(id, kind, why, owner)`   | marks an element; `false` when there is none                                                         |
| `clear(owner, id, kind)`       | takes marks of this owner away, all of them or only some                                             |
| `reveal(id)`                   | brings an element into view and marks it                                                             |

## Marks

| Kind        | Badge | Outline              |
| ----------- | ----- | -------------------- |
| `important` | →     | full, filled         |
| `edited`    | •     | full                 |
| `missing`   | ?     | dashed               |
| `problem`   | !     | double, hatched      |
| `new`       | +     | dotted               |
| `done`      | ✓     | thin, lightly filled |

Colour only repeats what outline and badge say. The sentence `why` is a tip and is read to screen readers. A mark has an owner, `assistant`, `form` or `guide`, and each only takes away its own. Marks of `assistant` and `guide` go when the person opens another page.

Marks are drawn inside an area, `data-gl-theme`. A theme with a `mark` painter draws them, at most 50 at a time; the rest, and every other theme, has CSS borders.
