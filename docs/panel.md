# Panels

A service says in data what its page shows: values, tables, forms, buttons, a link. `PanelView` shows it with the elements of this package, so it looks like the rest of the app, and the service writes no web code. The description is that of [OpsTend's panels](https://github.com/grethel-labs/opstend/blob/main/docs/reference/panels.md), version 1.1; no app needs OpsTend for it.

```jsx
import "@grethel-labs/design/elements.css";
import { Page } from "@grethel-labs/design/elements";
import { PanelView } from "@grethel-labs/design/panel";

const panel = {
  pages: [
    {
      id: "topics",
      title: "Topics",
      sections: [
        {
          type: "facts",
          source: "state",
          items: [{ key: "today", label: "Messages today", format: "number" }],
        },
        { type: "actions", actions: [{ action: "add", label: "Add a topic" }] },
      ],
    },
  ],
  actions: {
    add: {
      label: "Add a topic",
      input: { properties: { topic: { type: "string", title: "Topic" } }, required: ["topic"] },
    },
  },
};

<Page name="My app">
  <PanelView panel={panel} page={panel.pages[0]} connection={connection} />
</Page>;
```

It needs a `<Page>`: every part, row and button is an element with an id, `panel/<page>/<part>/…`.

## The connection

A panel never reaches a service by itself. It knows no address and no role; it asks the app:

| Call                              | The app                                                                                                                                                                                                        |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `read(source, signal)`            | gives `{ data }` of a source, and with `set` the names of the secrets that are set. When it throws, the person sees the message of the error.                                                                  |
| `run(action, input, remove)`      | prepares the action. It ends as a job in preview or at a confirmation of the app, as every change does ([contract.md](contract.md)), and answers `{ ok: true, job }` or `{ ok: true, waits: "confirmation" }`. |
| `may(action)`                     | says whether this person may press it. If not, it is not shown. **Your server has to check it again.**                                                                                                         |
| `watch(changed)`, if there is one | calls `changed` when data may be different, and gives back a function that stops it. However often it is called, a source is asked one at a time.                                                              |

When `run` fails: answer `{ ok: false, reason }` if the app has told the person itself. Throw, and the panel shows the message where the button is; what was typed into its dialog comes back.

Keep the connection the same object while it leads to the same service (`useMemo`). With another one the panel starts anew.

## Parts

| `type`    | Shows                                                                                                                                                                                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `facts`   | `items`, the values of the object that `source` gives                                                                                                                                                                                                                                                                                                 |
| `table`   | `columns` of the list that `source` gives; `key` tells the rows apart. `row_actions` are buttons on each row: `args` fills fields of the input from columns. `draw: "flow"` or `"timeline"` draws the first 30 rows above it. In a timeline, `by` names a column that says `person` or `system`; with anything else nothing is said about who it was. |
| `form`    | the input of the action `submit`, filled from `source`                                                                                                                                                                                                                                                                                                |
| `actions` | buttons. One whose input is not complete asks for it first.                                                                                                                                                                                                                                                                                           |
| `link`    | a link to `url`. The address has to come from the app, not from the service.                                                                                                                                                                                                                                                                          |

A type that is not known is left out. Values have a `format`: `text`, `bool`, `number`, `datetime`, `bytes` or `list`. Forms ask for text, numbers, yes or no, choices (`enum`) and lists of text; anything else is shown and cannot be changed. What has `format: "password"` or `writeOnly`, or holds something that has, is a secret. Limits such as `minimum` are help for the person; the server has to check the input.

- **What is too much is cut**, and the page says so: 50 parts on a page, 200 values, 30 columns, 30 buttons. Of a table 200 rows are shown, and 200 more with every press; of a long value the beginning, and all of it after a press.
- **What is described wrongly** is said in the place of the part, with where the mistake is. The other parts work. The input of an action is taken as a whole or not at all: at most 100 fields, nested 20 deep.

**Ids.** A "/" in a name of the service is written as `%2F`. The first row or part of a name keeps it, any other one of that name gets a number: `alerts#2`. What has no name is called by its place.

Just before something is sent, `may` is asked again. If the answer has changed, the panel says so and keeps what was typed.

- `lang` is the language of dates and numbers. Labels are shown as they are given: translate them before.
- `words` are what only the app can say: `save` and `run` for the two buttons ("Prepare the change"), `closed` for a link without an address.
- Use [`useTurns`](contract.md) around your pages, and no button moves while a slow source answers.

## Secrets in a form

A service should never send the value of a secret: what `read` gives goes to everyone who sees the page. Instead it says which ones are set, next to the data:

```js
{ data: { limit: 15 }, set: ["password"] }
```

`set: []` says that none is. With `set` the service promises two things:

- **A secret that is not in the input is unchanged.**
- **One that is named in `remove` is removed.** `run` gets these names apart from the input: `run("set", { limit: 20 }, ["password"])`.

The page then says "One is set", and a person can type another one or remove it. An empty field changes nothing.

Without `set` nobody knows what an empty field does to a secret. The page says that none is sent, offers no "Remove", and `remove` is empty. That is how services worked before there was `set`, and they go on working.

Whatever the service does, a value it sent is not shown, not in the index and **never sent back**, and neither is one from a row or a `default`. A secret in `required` has to be typed each time, so leave it out of there if it may stay. A field that holds a secret somewhere inside is hidden as a whole and not sent.

## Values that are shown once

`PanelResult` shows what an action gave back. `secret` names values that may be seen once; only a person can press "Show once", which calls `onShow`. They are never in the index, and gone with another `id`.

```jsx
<PanelResult
  id="panel-result/7"
  data={output}
  secret={["token"]}
  onShow={() => take(7)}
  note="The app keeps no copy."
/>
```

## Check a description

`checkPanel(panel)` gives everything that is wrong with one, for the tests of a service: `[{ at: "pages[0].sections[2].items", message: "This has to be a list." }]`. It is empty when all is right. `PanelView` checks the page it shows by itself.

## What a service cannot do

Whatever it sends is text. Nothing of it becomes markup, a script, a style or a request, and only an address with `http` or `https` becomes a link. `test/browser/panel.test.ts` tries it in every place a service can write to. An action that only reads is never a button, and one the panel does not name cannot be pressed.

It can still write what is not true. Show whose page it is, and let the app say what an action will do before anyone confirms it.
