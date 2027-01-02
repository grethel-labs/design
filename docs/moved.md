# Where files came from

The elements and the hand-drawn look began in [OpsTend](https://github.com/grethel-labs/opstend), in `web/src` (state of commit `47facd7d`). This is the place of each of its 88 files. Most are still to be moved; the table is the plan and the check that nothing is lost.

| Before                                | Now                                                                        | Note                                                                             |
| ------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `elements/types.ts`                   | `elements/contract/types.ts`                                               | moved; the owner `zorec` of a mark is now `assistant`                            |
| `elements/register.ts`                | `elements/contract/register.ts`                                            | moved                                                                            |
| `elements/siblings.ts`                | `elements/contract/siblings.ts`                                            | moved                                                                            |
| `elements/entries.ts`                 | `elements/contract/entries.ts`                                             | moved                                                                            |
| `elements/marking.ts`                 | `elements/contract/marking.ts`                                             | moved                                                                            |
| `elements/marks.ts`                   | `elements/contract/marks.ts`                                               | moved; asks the theme for strokes. Marks on drawings are in `marks-svg.ts`       |
| `elements/view.ts`                    | `elements/contract/view.ts`                                                | moved; actions are in `actions.ts` and check their input                         |
| `elements/words.ts`                   | `elements/contract/words.ts`                                               | moved; texts come from a port                                                    |
| `elements/typed.ts`                   | `elements/contract/typed.ts`                                               | moved; starts with `Page`, not on import                                         |
| `elements/useElement.ts`              | `elements/contract/useElement.ts`                                          | moved                                                                            |
| `elements/Page.tsx`                   | `elements/contract/Page.tsx`                                               | moved; addresses and texts come from ports                                       |
| `elements/turns.tsx`                  | `elements/contract/turns.ts`                                               | moved; `Waits` stands in `elements/parts/Loading.tsx`                            |
| `elements/leave.ts`                   | `elements/contract/leave.ts`                                               | moved; starts with `Page`. The history is in `ports/routes.ts`                   |
| `elements/links.ts`                   | `elements/contract/links.ts`                                               | moved; addresses come from a port                                                |
| `elements/zorec.ts`                   | `elements/contract/assistant.ts`                                           | moved; an entry of its own. The assistant gets its name from the consumer        |
| `elements/AskZorec.tsx`               | `elements/parts/AskFirst.tsx`                                              | moved; who asks is said by the consumer: `<AskFirst name="Zorec asks" />`        |
| `elements/person-only.ts`             | `elements/contract/rules.ts`                                               | moved; the rules with paths of its API stay in OpsTend, also those for unsealing |
| `elements/asking.ts`                  | `elements/contract/rules.ts`                                               | moved; the list of calls stays in OpsTend                                        |
| `elements/why.ts`                     | `elements/controls/why.ts`                                                 | moved; also says why when a control is reached with the keyboard                 |
| `elements/why.css`                    | `elements/controls/why.css`                                                | moved                                                                            |
| `elements/index.ts`                   | `elements/index.ts`                                                        |                                                                                  |
| `elements/parts/Dialog.tsx`           | `elements/parts/Dialog.tsx`                                                | moved; what has the focus first is marked with `FIRST`                           |
| `elements/parts/dialog.css`           | `elements/parts/dialog.css`                                                | moved                                                                            |
| `elements/parts/Fact.tsx`             | `elements/parts/Fact.tsx`                                                  | moved; `Facts` holds them, a list of terms. A big one is `BigFact`               |
| `elements/parts/fact.css`             | `elements/parts/fact.css`                                                  | moved                                                                            |
| `elements/parts/Groups.tsx`           | `elements/parts/Groups.tsx`                                                | moved                                                                            |
| `elements/parts/groups.css`           | `elements/parts/list.css`                                                  | moved                                                                            |
| `elements/parts/LeaveQuestion.tsx`    | `elements/parts/LeaveQuestion.tsx`                                         | moved                                                                            |
| `elements/parts/List.tsx`             | `elements/parts/List.tsx`                                                  | moved                                                                            |
| `elements/parts/list.css`             | `elements/parts/list.css`                                                  | moved                                                                            |
| `elements/parts/named.tsx`            | `elements/parts/named.tsx`                                                 | moved; without an id a part only looks right and needs no `<Page>`               |
| `elements/parts/Row.tsx`              | `elements/parts/Row.tsx`                                                   | moved                                                                            |
| `elements/parts/SaveBand.tsx`         | `elements/parts/SaveBand.tsx`                                              | moved; it does not know jobs, see below                                          |
| `elements/parts/saveband.css`         | `elements/parts/band.css`                                                  | moved; `--gl-band-gap` keeps it clear of the bar of the app                      |
| `elements/parts/Section.tsx`          | `elements/parts/Section.tsx`                                               | moved; the level of its heading can be chosen                                    |
| `elements/parts/section.css`          | `elements/parts/card.css`                                                  | moved                                                                            |
| `elements/parts/State.tsx`            | `elements/parts/State.tsx`                                                 | moved                                                                            |
| `elements/parts/state.css`            | `elements/parts/state.css`                                                 | moved                                                                            |
| `elements/parts/Table.tsx`            | `elements/parts/Table.tsx`                                                 | moved; becomes cards by the width of its place, not of the screen                |
| `elements/parts/Text.tsx`             | `elements/parts/Text.tsx`                                                  | moved                                                                            |
| `elements/controls/Button.tsx`        | `elements/controls/Button.tsx`                                             | moved; without `id` it needs no `<Page>`                                         |
| `elements/controls/button.css`        | `elements/controls/button.css`                                             | moved                                                                            |
| `elements/controls/Choice.tsx`        | `elements/controls/Choice.tsx`                                             | moved; the reason why it is off stands below it                                  |
| `elements/controls/choice.css`        | `elements/controls/choice.css`                                             | moved, with the styles of `Switch`                                               |
| `elements/controls/Field.tsx`         | `elements/controls/Field.tsx`                                              | moved; the reason why it is off stands below it                                  |
| `elements/controls/field.css`         | `elements/controls/field.css`                                              | moved                                                                            |
| `elements/controls/FilePick.tsx`      | `elements/controls/FilePick.tsx`                                           | moved; a button that opens the field, so it can be small or hold an icon         |
| `elements/controls/formMarks.ts`      | `elements/controls/formMarks.ts`                                           | moved                                                                            |
| `elements/controls/Link.tsx`          | `elements/controls/Link.tsx`                                               | moved; `look="alone"` for a link on a line of its own                            |
| `elements/controls/native.tsx`        | `elements/controls/native.tsx`, `asked.tsx`                                | moved; `asked.tsx` is what stands around a control                               |
| `elements/controls/NavLink.tsx`       | `elements/controls/NavLink.tsx`                                            | moved                                                                            |
| `elements/controls/navlink.css`       | `elements/controls/navlink.css`                                            | moved; `gl-nav-short` for the narrow navigation                                  |
| `elements/controls/Setting.tsx`       | `elements/controls/Setting.tsx`                                            | moved; its types are in `setting.ts`                                             |
| `elements/controls/setting.css`       | `elements/controls/setting.css`                                            | moved; follows the width of its place                                            |
| `elements/controls/Switch.tsx`        | `elements/controls/Switch.tsx`                                             | moved                                                                            |
| `elements/controls/Tabs.tsx`          | `elements/controls/Tabs.tsx`                                               | moved                                                                            |
| `elements/controls/tabs.css`          | `elements/controls/tabs.css`                                               | moved                                                                            |
| `elements/controls/ZorecButton.tsx`   | stays in OpsTend                                                           | draws the figure of OpsTend's assistant                                          |
| `look/pen.ts`                         | `themes/sketch/pen.ts`                                                     | moved                                                                            |
| `look/shapes.ts`                      | `themes/sketch/shapes.ts`                                                  | moved                                                                            |
| `look/underlay.ts`                    | `themes/sketch/painters.ts`                                                | moved                                                                            |
| `look/typing.ts`                      | `elements/typing.ts`                                                       | moved; `type` is called `typeOut`                                                |
| `look/motion.ts`                      | `elements/motion.ts`                                                       | started; dialogs come and go, pages and tabs follow                              |
| `look/motion.css`                     | `themes/sketch/motion.css`                                                 |                                                                                  |
| `look/marks.css`                      | `elements/marks.css`                                                       | moved; themes only bring strokes                                                 |
| `look/typed.css`                      | `elements/parts/typed.css`                                                 | moved                                                                            |
| `look/tokens.css`                     | `themes/sketch/theme.json`, `theme.css`, `fonts.css`, `elements/frame.css` | moved                                                                            |
| `look/easel.ts`                       | `paint/easel.ts`                                                           | moved; `inking` and `askAgain` follow with `Page`                                |
| `look/Sketch.tsx`                     | `elements/Frame.tsx`, `paint/paint.ts`                                     | moved; elements leave a place, the theme of the area fills it                    |
| `look/Typed.tsx`                      | `elements/parts/Typed.tsx`                                                 | moved; types only in themes with `typing`                                        |
| `look/fonts/Excalifont-Regular.woff2` | `themes/sketch/assets/`                                                    | moved                                                                            |
| `look/fonts/LICENSE.txt`              | `themes/sketch/assets/Excalifont-LICENSE.txt`                              | moved                                                                            |
| `look/nav.ts`                         | `elements/navigation.ts`                                                   | the list of areas stays in OpsTend                                               |
| `look/drawings/Beat.tsx`              | `drawings/Beat.tsx`                                                        | moved                                                                            |
| `look/drawings/Drawing.tsx`           | `drawings/Drawing.tsx`                                                     | moved; the `id` of a link may be left out                                        |
| `look/drawings/Flow.tsx`              | `drawings/Flow.tsx`                                                        | moved; strokes come from the theme, arrows are in CSS where it has none          |
| `look/drawings/HostBox.tsx`           | `drawings/HostBox.tsx`                                                     | moved                                                                            |
| `look/drawings/Stations.tsx`          | `drawings/Stations.tsx`                                                    | moved; the next station is hatched in every theme                                |
| `look/drawings/Timeline.tsx`          | `drawings/Timeline.tsx`                                                    | moved; `Event` is `TimelineEvent`, `by: "opstend"` is `by: "system"`             |
| `look/drawings/drawings.css`          | `drawings/drawings.css`                                                    | moved; the crooked strokes are in `themes/sketch`                                |
| `look/drawings/index.ts`              | `drawings/index.ts`                                                        | moved                                                                            |
| `look/drawings/progress.ts`           | `drawings/progress.ts`                                                     | moved                                                                            |
| `look/zorec/Figure.tsx`               | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/Notes.tsx`                | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/cable.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/moods.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/poses.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/zorec.css`                | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |

## Also moving in, from `web/src/components`

| Before                   | Now                                      | Note                                                                         |
| ------------------------ | ---------------------------------------- | ---------------------------------------------------------------------------- |
| `components/Loading.tsx` | `elements/parts/Loading.tsx`             | moved; `Empty` stands there too                                              |
| `components/Note.tsx`    | `elements/parts/Text.tsx`                | moved. Its plain form is `<Text quiet>`                                      |
| `components/Copy.tsx`    | `elements/controls/Copy.tsx`             | moved; `label` is called `name`                                              |
| `components/Icon.tsx`    | `elements/parts/Icon.tsx`                | moved; a small set, consumers add their own                                  |
| `components/Diagram.tsx` | `drawings/Diagram.tsx`                   | moved; an entry of its own. An empty picture is told as a problem            |
| `components/mapTheme.ts` | `drawings/shades.ts`                     | moved; the colours are those of the area and no longer of the page           |
| `components/Panel.tsx`   | `panel/PanelView.tsx`, `panel/Parts.tsx` | moved; it reaches the service through a `connection` of the app              |
| `components/panel/`      | `panel/`                                 | moved; `SchemaForm` is `Fields.tsx`, `common.tsx` is `desk.ts` and `show.ts` |

## What OpsTend has to look at when it moves over

Found by reading its code and its tests at `47facd7d`, and by running a copy of its whole web app on this package with demo data. Two pages were compared with the original, the network and the settings, at 1280 and 375 px in light colours. Their index was the same, element by element.

- **Base rules go into a layer.** Rules of its `styles.css` for `a`, `button`, `input`, `h1` to `h3`, `code` and `*` win over the package while they stand outside of a layer. Put them into `@layer base` and write `@layer base, gl;` first.
- **`components/Loading.tsx` has to go.** `page.ready()` looks for the `Loading` of the package. With the old one it answers before the page is there.
- **Texts.** Its catalog is loaded inside of `<Page>`, but `texts` is a prop of `Page`. The catalog has to move up, or into a store.
- **Its own rules for old class names** no longer hold: "More" in the bar of the phone, the buttons of the presets, the rows of `systems/hosts` and of the jobs.
- **Types** name most of the rest: about 45 errors, in 11 files of its own beside the files that are replaced. Among them: an icon given as any text, `Tabs` without a `name`, `pageContext`, which is `pageData`.

- **Notes without a tone.** 59 of its 78 `<Note>` give none and are warnings by that. The default is still `warn`. Notes now have a sign, and `warn` and `bad` a word for screen readers: tests that compare the whole text of a note see "Warning:" in front.
- **Tables become cards earlier.** They follow the width of their place and not of the window: below 480 px, or 800 px from five columns on. 21 files use `<Table>`.
- **The save band does not know jobs.** `onSave` gets a function `held`. Call it with the outcome of the job as soon as there is one, from `watchJobs`: the values are then held, and no longer once the outcome fails. "Still waiting" is not a failure, so catch `StillWaiting` before.
- **Class names.** Its browser tests look for `.saveband`, `.row`, `.card`, `.fact`, `.btn` and `.banner`. Here they are `.gl-band`, `.gl-row`, `.gl-card`, `.gl-fact`, `.gl-button` and `.gl-note`; `data-el` stays and is the better way to find something.
- **Notes with `tone="plain"`** are `<Text quiet>`.
- **`location.replace` while a person is held.** OpsTend goes one step too far back in the history then. `hashRoutes` tells a replaced entry from a new one.
- **Room for the figure.** Its save band leaves room for Zorec at the lower right. That stays in OpsTend, as a margin of `.gl-band-place`.
- **An `id` on a button** puts it into the index and needs `<Page>`. OpsTend has no button with an `id` only for its HTML; the one with `id={null}` works as before.
- **"Discard" of the save band is for a person only.** In OpsTend an assistant may press it. What a person typed cannot be brought back.
- **The page says it is ready before the questions listen.** Here an assistant was refused in that moment, which is fixed. OpsTend signs its windows in just as late, but does not refuse: the question waits and is shown a moment later. Only "Leave this page?" could be missed there, by leaving in the first moment with something typed.
- **What waits** is found by `.gl-loading` and no longer by `data-waits-load`. `data-together`, `data-announces` and `data-later` stay. `useTurns(box)` reads the page from the address; give it a name as the second argument where the path does not name the page.
- **A box with `data-announces` in it holds back only once.** In OpsTend `hold` in `elements/turns.tsx` asks whether the box was drawn before it looks at its parts. After the first change on the page everything in that box is shown, though something above it still waits. Fixed here, with a test.
- **Why something is off can be seen.** Below a field and a choice the reason is a sentence now, so such a form is a line higher. A button, a box to tick and a single chip say it when pressed or reached with the keyboard.
- **An option that is off gives its reason:** `disabled` of an option is a sentence and no longer `true`. In a menu it stands behind the name.
- **What code may fill in is stricter:** `set` of a number takes a number and not "5", `select` takes the value of an option and not its name, `set` of a switch takes `true` and not "true". The schema of the action says so.
- **What stands in a closed dialog** is not in the index. In OpsTend it is, when its owner draws it all the time.
- **Choices are told as value and name:** `pageData` gives `choices: [{ value: "daily", name: "Daily" }]`, and `several: true` where a list of them is taken. OpsTend gives only the values, and its server turns each choice into a text (`_add` in `zorec/page.py`): it has to read `value` and `name` there and tell the model to answer with the value. Until then the model would see the object as Python writes it.
- **Numbers from a model:** `act` takes "7" for a number and "true" for a yes; `page.invoke` does not. A name in place of a value is refused by both; OpsTend takes it.
- **Setting:** `inputType="time"` is `type="time"`. `changedAt` is `changed`, a text the app has already written for a person ("3 days ago"). Entries of a list can be typed with new lines: in OpsTend an empty line is taken away while it is typed.
- **Routes** need `href` and `go`; `hashRoutes` has both. Links to the outside open only `http`, `https`, `mailto` and `tel`.
- **Buttons that only show a sign** have no `title` any more; the element shows the name itself. Tests that look for the `title` find the button by its name.
- **Long menus**, such as those of hosts and guests, can become a `Combobox`. It takes the same properties as `Choice`.
- **Panels ask the app.** `PanelView` takes a `connection` instead of `workload` and `start`: `read` gets `/panel/data/<source>` and gives `{ data, set }` of it, `run` is `start(() => api.post(…))`, `may` compares the role of the action with that of the person, `watch` tells on "job". Give `words={{ save: t("Prepare the change"), run: t("Create preview"), closed: t("Its own interface opens here once one of its ports is published.") }}`. `PanelResult` takes `id`, `data`, `secret`, `onShow` and a `note`, for "OpsTend keeps no copy"; show it only for a job that succeeded.
- **The dialog of a panel looks for what is missing** before it closes. In OpsTend it closes, the server refuses, and what was typed is gone. Its button has the id `panel-ask/<page>/run` and no longer `…/preview`.
- **In a panel** the first number of a size follows the language ("50,0 MiB"), the key of a row is its heading, a field with `writeOnly` no longer shows the value it has, whatever its type: it says that one is set, and can replace or remove it, and a button that works says so. Tests find the page by `data-gl-panel` instead of `data-testid="panel-page-…"`.
- **Secrets in a panel: for OpsTend.** Its standard says that read actions never print secrets, and a service that keeps to it cannot tell "unchanged" from "removed". New is a place for it in the envelope: `{"format": 1, "data": {…}, "set": ["password"]}`, described in [panel.md](panel.md#secrets-in-a-form). OpsTend has to pass `set` on with the data, keep the third argument of `run` with the job, show it in the preview ("Removes: password"), and give it to the command apart from the input on stdin, for instance as `OPSTEND_REMOVE=["password"]` next to `OPSTEND_PREVIEW`. It should refuse a name there that is no secret of the action's input, or that is in the input as well.
- **Secrets in a panel: for the services.** Nothing has to change. One that prints no secret gets the same input as before. One that wants "Remove" prints `set`, leaves alone what is not in the input, and removes what it is told to. One that prints a secret against the standard gets it back today when the form is saved, and no longer does here: **if it takes a missing key for "remove", it loses the secret**, so look for that before the move. A secret that may stay must not be in `required`.
- **In a timeline** only `system` is "By itself". In OpsTend it is everything that is not `person`, also when nobody knows. A service that did something itself writes `system`.
- **A wrong or far too large description** is said in the place of the part. Long tables show 200 rows at first, and 200 more with every press.
