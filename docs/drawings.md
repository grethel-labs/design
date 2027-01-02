# Drawings

Small pictures made from data. Each takes what there is to show and a sentence that says the same; nobody gives pixels. They follow the theme and the colours of their area: `sketch` draws them by hand, the other themes with plain lines.

```jsx
import "@grethel-labs/design/elements.css";
import { Flow, Stations } from "@grethel-labs/design/drawings";

<Flow
  label="The sensor sends to the broker, and the house reads from it"
  stages={[
    { things: [{ key: "sensor", name: "Sensor" }] },
    { by: "MQTT", things: [{ key: "broker", name: "Broker", state: { tone: "ok", word: "running" } }] },
    { by: "reads", things: [{ key: "house", name: "House", to: { path: "/house" } }] },
  ]}
/>
<Stations label="Steps" done={2} total={4} />
```

| Drawing    | Shows                                                                    |
| ---------- | ------------------------------------------------------------------------ |
| `Flow`     | what leads to what: boxes with arrows, or a way with named steps         |
| `HostBox`  | a machine, a switch or a server elsewhere, and what runs on it           |
| `Timeline` | what happened, the newest first: by the system itself, or by a person    |
| `Stations` | how far something is, up to seven steps; with more it becomes a `Beat`   |
| `Beat`     | how far something is, as strokes. The last one is filled only at the end |

**The sentence** in `label` is what a screen reader says, so write into it what a person is to learn from the picture. As soon as something in a drawing leads somewhere, the drawing is a group with that sentence and its links can be reached. For `Stations` and `Beat` the label is only the name ("Steps"); the numbers are added, in the language of the app.

In a `Timeline` the station shows whether the system or a person did something. With a link in it, screen readers hear that as well ("By itself:", "By a person:"). Leave `by` out when nobody knows: the station is small then and says nothing. Without one the timeline is a single picture, and only your sentence is read: say there who did what.

**Links:** `to.path` is an address of the app. With `to.id` the link is in the [index of the page](contract.md) and can be marked; that needs a `<Page>`.

**Room:** a flow turns from the direction of reading to top-down when its own place is narrower than 600 px, whatever the size of the screen.

Drawings need React. They are an entry of their own, so a page without them does not load their script.

## Diagrams

`Diagram` draws any [PlantUML](https://plantuml.com) source with [excaliplant](https://github.com/grethel-labs/excaliplant), in the colours of its area, and draws it again when they change. It has an entry and a style sheet of its own, and excaliplant is an optional peer: install it next to this package. An app that does not use this entry neither installs nor loads any of it, and one that does loads it with the first diagram.

```sh
npm install @grethel-labs/excaliplant
```

```jsx
import "@grethel-labs/design/drawings/diagram.css";
import { Diagram } from "@grethel-labs/design/drawings/diagram";

<Diagram
  label="The sensor sends to the broker"
  source={`@startuml
[Sensor] --> [Broker] : sends
@enduml`}
/>;
```

- Its lines are drawn by hand in `sketch` and clean elsewhere. Its words are in Excalifont in every theme, because excaliplant measures them in it.
- It is not mirrored on a page that reads from right to left.
- `ratio` is the width by the height, 16 by 9 if left out. That room is kept while it loads.
- Its words never get smaller than 12 px. Where there is no room for that, the diagram scrolls in its place and gets higher than `ratio` says as soon as it is drawn: what is below it moves then. Until the first picture is there, `.gl-diagram` has `aria-busy="true"`. A box with a link gets smaller with it, so do not make such a link the only way to somewhere.
- A source that cannot be drawn is told in a note, and the last picture stays.
- Links open in a new tab, and only `http`, `https` and `mailto` are links. The source may come from a person or an assistant: nothing in it is run or loaded.
