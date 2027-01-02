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
| `read(source, signal)`            | gives the data of a source. When it throws, the person sees the message of the error.                                                                                                                          |
| `run(action, input)`              | prepares the action. It ends as a job in preview or at a confirmation of the app, as every change does ([contract.md](contract.md)), and answers `{ ok: true, job }` or `{ ok: true, waits: "confirmation" }`. |
| `may(action)`                     | says whether this person may press it. If not, it is not shown. **Your server has to check it again.**                                                                                                         |
| `watch(changed)`, if there is one | calls `changed` when data may be different, and gives back a function that stops it. However often it is called, a source is asked one at a time.                                                              |

When `run` fails: answer `{ ok: false, reason }` if the app has told the person itself. Throw, and the panel shows the message where the button is; what was typed into its dialog comes back.

Keep the connection the same object while it leads to the same service (`useMemo`). With another one the panel starts anew.

## Parts

| `type`    | Shows                                                                                                                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `facts`   | `items`, the values of the object that `source` gives                                                                                                                                                                |
| `table`   | `columns` of the list that `source` gives; `key` tells the rows apart. `row_actions` are buttons on each row: `args` fills fields of the input from columns. `draw: "flow"` or `"timeline"` draws the rows above it. |
| `form`    | the input of the action `submit`, filled from `source`                                                                                                                                                               |
| `actions` | buttons. One whose input is not complete asks for it first.                                                                                                                                                          |
| `link`    | a link to `url`. The address has to come from the app, not from the service.                                                                                                                                         |

A type that is not known is left out. Values have a `format`: `text`, `bool`, `number`, `datetime`, `bytes` or `list`. Forms ask for text, numbers, yes or no, choices (`enum`) and lists of text; anything else is shown and cannot be changed. What has `format: "password"` or `writeOnly`, or holds something that has, is a secret. Limits such as `minimum` are help for the person; the server has to check the input.

**Secrets.** The value a secret has is not shown and not in the index, whatever its type: the page only says that one is set. A person can type or choose another one, or take it away. An empty field keeps what is set, and `run` gets it as `read` gave it. Your server does better not to send it at all.

**Ids.** A "/" in a name of the service is written as `%2F`. The first row or part of a name keeps it, any other one of that name gets a number: `alerts#2`. What has no name is called by its place.

Just before something is sent, `may` is asked again. If the answer has changed, the panel says so and keeps what was typed.

- `lang` is the language of dates and numbers. Labels are shown as they are given: translate them before.
- `words` are what only the app can say: `save` and `run` for the two buttons ("Prepare the change"), `closed` for a link without an address.
- Use [`useTurns`](contract.md) around your pages, and no button moves while a slow source answers.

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

## What a service cannot do

Whatever it sends is text. Nothing of it becomes markup, a script, a style or a request, and only an address with `http` or `https` becomes a link. `test/browser/panel.test.ts` tries it in every place a service can write to. An action that only reads is never a button, and one the panel does not name cannot be pressed.

It can still write what is not true. Show whose page it is, and let the app say what an action will do before anyone confirms it.
