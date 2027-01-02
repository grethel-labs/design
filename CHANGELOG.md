# Changelog

User-visible changes are listed here. Versions come from pull request labels; see [docs/releasing.md](docs/releasing.md).

## Unreleased

### Added

- Theme contract, version 1: tokens, drawing places, JSON Schema, `checkTheme` and `themeCss`.
- Theme `plain`, the fallback for every other theme.
- `Design`, an area with its own theme and its own light or dark.
- `Button`, for React and plain HTML.
- Colours of your own: one is enough, for the page, an area (`<Design colours>`) or an element (`<Tint>`), and everything stays readable. `ColourPick` lets a person choose, `palette` and `checkColours` are for code.
- Drawings made from data, in the new entry `@grethel-labs/design/drawings`: `Flow`, `HostBox`, `Timeline`, `Stations` and `Beat`.
- Forms for data, in the new entry `@grethel-labs/design/data`: `Measure`, `Trend`, `Excerpt`, `Change` and `Effects` ([docs/data.md](docs/data.md)).
- `Diagram`, any PlantUML source in the colours of its area, in the new entry `@grethel-labs/design/drawings/diagram`. excaliplant draws it, an optional peer.
- `PanelView` and `PanelResult`, pages that a service describes in data, in the new entry `@grethel-labs/design/panel` ([docs/panel.md](docs/panel.md)).
- A panel tells which secrets are set (`set`), removes one only when told to (`remove`), and never sends one back. `checkPanel` says what is wrong with a description.
- `by` of an event in a `Timeline` may be left out when nobody knows who it was.
- The signs of notes and states are right on a page that does not say how it is encoded.
- `Choice` takes `secret`: what is chosen is not in the index, and only a person chooses it.
- Patterns behind a page or a part of it: `Ground`, with `mandala`, `labyrinth` and `plait` from the new entry `@grethel-labs/design/patterns`. `PatternPick` lets a person choose.
- `Slider`, a number between two others.
- `<Design page>` sets the theme for the whole page.
- `Page` and `useElement`: parts of a page say what they are; an index of them, marks and `ready` ([docs/contract.md](docs/contract.md)).
- Actions: `page.invoke`, rules for what only a person may do.
- Parts for React: `Section`, `Table`, `List`, `Groups`, `Facts`, `Fact`, `BigFact`, `Meter`, `State`, `Text`, `Note`, `Empty`, `Loading`, `Icon`. With an id they are in the index of the page.
- A table becomes cards where its place is narrow, also in a small card on a large screen.
- Windows: `Dialog`, `AskFirst` before an assistant tests something, `LeaveQuestion` before something typed is lost. `SaveBand` for what is not saved yet; `useQuestion`, `useLeaving` and `useUnsaved` for your own.
- Controls: `Field`, `Choice` (menu, chips, list) and `Switch`; `Button` can be small and hold an icon. What is off says why, for keyboard, finger and screen reader.
- `Combobox`, a long choice with a search, in the entry `@grethel-labs/design/combobox`. It is built on shadcn/ui and Base UI, which an app without it does not load.
- The name of a button that only shows a sign is shown by mouse, by keyboard, and by a finger held on it.
- `Link`, `NavLink`, `Tabs`, `Setting`, `FilePick` and `Copy`. Links and tabs go through the routes of the app.
- An assistant is told the value and the name of each choice, and may write numbers as text.
- `Button` with an `id` is in the index of the page, and code can press it.
- `useTurns` and `Waits`: a page appears from the top down, so nothing moves away. `Typed` and `typeOut`: words that appear as if typed, in themes that do so.
- A person is asked before another tab, or a step back, takes away what they typed.
- Links to one element with `?el=`.
- `assistant`, an entry for apps that have one.
- Field, state, card, table, list, facts, text, note, dialog, title, empty and loading places as classes for plain HTML.
- Theme `sketch`: drawn by hand, the look of OpsTend.
- `paint`: draws the frames of a theme, on React and plain HTML pages.
- `themes/sketch/pen`: the pen for drawings of your own.
- Theme `knot`, a preview: knotwork, a triquetra and a labyrinth.
