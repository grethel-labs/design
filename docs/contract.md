# The element contract

Every visible part of a page can say what it is: an id, a kind, a name, a state. From that the page keeps an index. Tests read it instead of guessing selectors, a form marks what is missing, a guide points at something, and an assistant, if the app has one, knows what a person sees. The package has no assistant and shows nothing about one.

It is optional. An element without an `id` needs no `Page` and enters nothing.

## Set up

```jsx
import { Page } from "@grethel-labs/design/elements";

<Page name="My app">…</Page>;
```

`Page` stands once, around the whole app. What it does not know it asks through ports; each has a default:

| Property  | Default                 | What it is for                                                                                                                                          |
| --------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | "Page"                  | what the app is called when the document has no title                                                                                                   |
| `texts`   | English                 | `{ say(text) }` translates the few words of this package                                                                                                |
| `routes`  | `hashRoutes`            | `{ current(), watch(tell), href(path), go(path), hold?(guard) }`: the address, when it changes, where a path leads, and how to hold a person. Read once |
| `rules`   | built in                | what only a person may do, and what is asked first; see [Rules](#rules)                                                                                 |
| `exposed` | only under a test robot | whether code outside finds the page as `window.page`; the default is `navigator.webdriver`                                                              |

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

**Secrets.** The value of a `secret` or a `password` is dropped before it enters the register, whatever the spec says, and stays out when a button shows the field as text. It is not in the index, a mark, an error or an event. `<Choice secret>` is for a secret that is chosen: only a person chooses it. Do not put it into the name or the `why` of a mark: those are shown.

**Say from the start that a field is secret.** What a field says before it turns into a `password` has been in the index already, and nobody can take that back. From the moment it is one its value is gone, and stays so. Where a secret comes back in other texts, it is found from three characters on; shorter ones are everywhere by chance and stay.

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

## Actions

What does something lists its actions:

```jsx
useElement({
  id: "disk/erase",
  kind: "button",
  name: "Erase",
  actions: [
    { name: "press", effect: "change", call: "POST /api/disks/7/erase", run: askForConfirmation },
  ],
});
```

`effect` is `look` (changes what is shown), `draft` (what is typed, not saved) or `change` (something that lasts). `input` is a small JSON Schema. `disabled` on the element says why it cannot be used now.

`await page.invoke(id, action, input)` does it for everyone who is not the person at the screen. In this order it refuses

1. what is not there,
2. what is only for a person, and every action that takes the value of a secret,
3. what is `disabled`,
4. an input that is not what the schema says,
5. everything but `look` while a question is open.

The answer is `{ ok: true }`, with `job` for a change that ended in a preview or `waits` for an open confirmation, or `{ ok: false, reason }`. A `change` that ended in neither is reported as refused, but by then its `run` has run: a `run` with that effect must never carry the change out itself. A reason leaves out secrets that were typed on the page and the input it was given.

### Rules

```jsx
<Page
  rules={{
    person: [{ calls: /^POST \/api\/vault\/unseal$/, reason: "Only you can unseal the vault." }],
    asks: { "POST /api/updates/check": "The app asks for new versions." },
  }}
>
```

- `person`: found by the `names` of the action or by its `call`. An action can also say `by: "person"` itself. Approving, revealing and typing secrets, signing in and changing roles are always for a person.
- `asks`: calls that only ask or test. A person's press sends them; for everyone else a question opens first. `asks` on the action gives its own sentence.

Rules are only ever added. An empty list, another render or an action without `by` takes none away.

### No security boundary

**The index is a help for operating a page, not a border.** `page.spec(id)` does not tell what an action runs, so `invoke` is the only way the page offers. But a script inside the page can press every button, call the functions of the app and send requests on its own, past all of these rules. Whether something is allowed has to be decided by your server, every time. Never give a language model a way to run code in the page.

## Questions

Two questions are for a person. Put both windows into the app once, inside `<Page>`:

```jsx
<AskFirst name="Robo asks" />
<LeaveQuestion />
```

- `AskFirst` stands before something that an assistant only asks or tests. An app without it refuses such actions; nothing else changes.
- `LeaveQuestion` stands before a person goes while something typed is not sent. Forms say so with their `SaveBand`, or with `useUnsaved({ count, summary, drop, stays, values })`. What is typed counts as still there on the same page with the same `tab` in the address (`#/settings?tab=mail`); `stays` says otherwise. The question hangs on the address: tabs that switch in place (`onSelect`) do not change it, so a form below them has to stay drawn, or the tabs get a `path`. Without the question nobody is held. Reload and close are asked by the browser.

Both start at the button that does nothing, and code cannot press the other one. For windows of your own, `useQuestion()` gives `{ sentence, name, answer(yes) }` and `useLeaving()` gives `{ count, summaries, stay(), leave() }`, or `null` while there is nothing to ask.

`SaveBand` asks nothing once a save took what is typed: when `onSave` answers `ok`, or earlier with `onSave={async (held) => …}`: `held(outcome)` says that something else, such as a job, holds the values until that promise fails.

Holding a person needs `hold` of the routes. `hashRoutes` has it; a router behind `#` reads `hashRoutes.current()` so that it does not draw a page the person has not left for. With real paths, use the blocker of your router and `page.forms.lostAt(address)`.

A link with `?el=<id>`, `#/disks?el=disk/erase`, opens the page, scrolls to the element and marks it.

## An assistant

An app with an assistant takes two functions from an entry of their own; no other part of the package loads it.

```js
import { act, pageData } from "@grethel-labs/design/assistant";

const data = pageData(page, { shareTyped: false });
const did = await act(
  page,
  { kind: "invoke", target: "disk/erase", action: "press" },
  { name: "Ada" },
);
```

`pageData` is the page as data. What a person typed is told as its length unless the element says `share: "value"` or the person shares it, and it is taken out wherever the page repeats it, also from the address. Secrets always are. `act` marks, points, fills in or invokes, and says what became of it; changes only with `changes: true`.

What can be chosen is told as value and name, because the page shows "Daily" where the action takes "daily": `choices: [{ value: "daily", name: "Daily" }]`, with `several: true` where a list is taken. For actions of your own, put the names into `enumNames` of the schema, in the order of `enum`. A model writes everything as text, so `act` reads "7" for a number and "true" for a yes. `page.invoke` takes neither.

Put `data-gl-assistant` on the assistant's own window, so that what is typed there is not taken for a part of the page, and `data-gl-private` on fields that hold something secret without being an element.

## Controls

`Button`, `Field`, `Choice`, `Combobox`, `Switch`, `Setting`, `Link`, `NavLink` and `Tabs` are in the index with an `id`, and code can use them through `page.invoke`. What they take is strict: a number for a field of type `number`, the `value` of an option, `true` or `false`.

`Combobox` is for a long choice: a person finds an option by typing. It takes what `Choice` takes, and has an entry of its own:

```jsx
import { Combobox } from "@grethel-labs/design/combobox";

<Combobox id="server" name="Server" options={servers} value={server} onChange={setServer} />;
```

`disabled` is a sentence, never `true`: "Enter a name first." Below a field or a choice it can always be seen. A button, a switch and a single chip stay within reach and say it when they are pressed or reached with the keyboard.

A form tells a control what to say about its value: `edited`, `missing="A name is needed."`, `problem="At most 9."`. The element is marked as long as that is true.

`to` of a link and `path` of a tab are paths inside your app. Your `routes` turn them into an address with `href` and go there with `go`, so a router of your own is used too. `href` leads out of the app, in a new tab.

`Setting` is one value with its name, help and origin. Its `type` says what is set: a kind of text, `yes-no`, `choice`, `list`, `secret` or `read`. Of a secret only a person learns anything beyond that it exists and when it was changed.

## The order in which a page appears

Data comes in any order, and a button must not move away under a finger. Give `useTurns` the one box your pages stand in:

```jsx
const box = useRef(null);
useTurns(box);
return <main ref={box}>{page}</main>;
```

While a part shows `<Loading />`, what stands after it is not drawn, cannot be reached and is not in the index. A part that shows nothing until its data is there puts `<Waits on={!data} />` in its place. What was drawn once stays, and after ten seconds nothing is held back. `data-together` on a row lets it wait as a whole; `data-announces` on an empty place where news is read out keeps it there from the start.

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

A node of a drawing gets its outline once more behind it, and the badge. `data-outline` names the parts when it has several.

Marks are drawn inside an area, `data-gl-theme`. A theme with a `mark` painter draws them, at most 50 at a time; the rest, and every other theme, has CSS borders.
