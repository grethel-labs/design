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
| `elements/turns.tsx`                  | `elements/contract/turns.tsx`                                              | follows with the loading place                                                   |
| `elements/leave.ts`                   | `elements/contract/leave.ts`                                               | moved; starts with `Page`. The history is in `ports/routes.ts`                   |
| `elements/links.ts`                   | `elements/contract/links.ts`                                               | moved; addresses come from a port                                                |
| `elements/zorec.ts`                   | `elements/contract/assistant.ts`                                           | moved; an entry of its own. The assistant gets its name from the consumer        |
| `elements/AskZorec.tsx`               | `elements/parts/AskFirst.tsx`                                              | started: `useQuestion`; the window follows with the dialog                       |
| `elements/person-only.ts`             | `elements/contract/rules.ts`                                               | moved; the rules with paths of its API stay in OpsTend, also those for unsealing |
| `elements/asking.ts`                  | `elements/contract/rules.ts`                                               | moved; the list of calls stays in OpsTend                                        |
| `elements/why.ts`                     | `elements/controls/why.ts`                                                 |                                                                                  |
| `elements/why.css`                    | `elements/controls/why.css`                                                |                                                                                  |
| `elements/index.ts`                   | `elements/index.ts`                                                        |                                                                                  |
| `elements/parts/Dialog.tsx`           | `elements/parts/Dialog.tsx`                                                |                                                                                  |
| `elements/parts/dialog.css`           | `elements/parts/dialog.css`                                                |                                                                                  |
| `elements/parts/Fact.tsx`             | `elements/parts/Fact.tsx`                                                  | moved; `Facts` holds them, a list of terms. A big one is `BigFact`               |
| `elements/parts/fact.css`             | `elements/parts/fact.css`                                                  | moved                                                                            |
| `elements/parts/Groups.tsx`           | `elements/parts/Groups.tsx`                                                | moved                                                                            |
| `elements/parts/groups.css`           | `elements/parts/list.css`                                                  | moved                                                                            |
| `elements/parts/LeaveQuestion.tsx`    | `elements/parts/LeaveQuestion.tsx`                                         | started: `useLeaveQuestion`; the window follows with the dialog                  |
| `elements/parts/List.tsx`             | `elements/parts/List.tsx`                                                  | moved                                                                            |
| `elements/parts/list.css`             | `elements/parts/list.css`                                                  | moved                                                                            |
| `elements/parts/named.tsx`            | `elements/parts/named.tsx`                                                 | moved; without an id a part only looks right and needs no `<Page>`               |
| `elements/parts/Row.tsx`              | `elements/parts/Row.tsx`                                                   | moved                                                                            |
| `elements/parts/SaveBand.tsx`         | `elements/parts/SaveBand.tsx`                                              | job progress comes from a port                                                   |
| `elements/parts/saveband.css`         | `elements/parts/saveband.css`                                              |                                                                                  |
| `elements/parts/Section.tsx`          | `elements/parts/Section.tsx`                                               | moved; the level of its heading can be chosen                                    |
| `elements/parts/section.css`          | `elements/parts/card.css`                                                  | moved                                                                            |
| `elements/parts/State.tsx`            | `elements/parts/State.tsx`                                                 | moved                                                                            |
| `elements/parts/state.css`            | `elements/parts/state.css`                                                 | moved                                                                            |
| `elements/parts/Table.tsx`            | `elements/parts/Table.tsx`                                                 | moved; becomes cards by the width of its place, not of the screen                |
| `elements/parts/Text.tsx`             | `elements/parts/Text.tsx`                                                  | moved                                                                            |
| `elements/controls/Button.tsx`        | `elements/controls/Button.tsx`                                             | started; index, icon and marks follow                                            |
| `elements/controls/button.css`        | `elements/controls/button.css`                                             | started; index, icon and marks follow                                            |
| `elements/controls/Choice.tsx`        | `elements/controls/Choice.tsx`                                             |                                                                                  |
| `elements/controls/choice.css`        | `elements/controls/choice.css`                                             |                                                                                  |
| `elements/controls/Field.tsx`         | `elements/controls/Field.tsx`                                              |                                                                                  |
| `elements/controls/field.css`         | `elements/controls/field.css`                                              |                                                                                  |
| `elements/controls/FilePick.tsx`      | `elements/controls/FilePick.tsx`                                           |                                                                                  |
| `elements/controls/formMarks.ts`      | `elements/controls/formMarks.ts`                                           |                                                                                  |
| `elements/controls/Link.tsx`          | `elements/controls/Link.tsx`                                               |                                                                                  |
| `elements/controls/native.tsx`        | `elements/controls/native.tsx`                                             |                                                                                  |
| `elements/controls/NavLink.tsx`       | `elements/controls/NavLink.tsx`                                            |                                                                                  |
| `elements/controls/navlink.css`       | `elements/controls/navlink.css`                                            |                                                                                  |
| `elements/controls/Setting.tsx`       | `elements/controls/Setting.tsx`                                            |                                                                                  |
| `elements/controls/setting.css`       | `elements/controls/setting.css`                                            |                                                                                  |
| `elements/controls/Switch.tsx`        | `elements/controls/Switch.tsx`                                             |                                                                                  |
| `elements/controls/Tabs.tsx`          | `elements/controls/Tabs.tsx`                                               |                                                                                  |
| `elements/controls/tabs.css`          | `elements/controls/tabs.css`                                               |                                                                                  |
| `elements/controls/ZorecButton.tsx`   | stays in OpsTend                                                           | draws the figure of OpsTend's assistant                                          |
| `look/pen.ts`                         | `themes/sketch/pen.ts`                                                     | moved                                                                            |
| `look/shapes.ts`                      | `themes/sketch/shapes.ts`                                                  | moved                                                                            |
| `look/underlay.ts`                    | `themes/sketch/painters.ts`                                                | moved                                                                            |
| `look/typing.ts`                      | `themes/sketch/typing.ts`                                                  |                                                                                  |
| `look/motion.ts`                      | `elements/motion.ts`                                                       | started; dialogs and lists follow                                                |
| `look/motion.css`                     | `themes/sketch/motion.css`                                                 |                                                                                  |
| `look/marks.css`                      | `elements/marks.css`                                                       | moved; themes only bring strokes                                                 |
| `look/typed.css`                      | `themes/sketch/typed.css`                                                  |                                                                                  |
| `look/tokens.css`                     | `themes/sketch/theme.json`, `theme.css`, `fonts.css`, `elements/frame.css` | moved                                                                            |
| `look/easel.ts`                       | `paint/easel.ts`                                                           | moved; `inking` and `askAgain` follow with `Page`                                |
| `look/Sketch.tsx`                     | `elements/Frame.tsx`, `paint/paint.ts`                                     | moved; elements leave a place, the theme of the area fills it                    |
| `look/Typed.tsx`                      | `elements/parts/Typed.tsx`                                                 | types only in themes with `typing`                                               |
| `look/fonts/Excalifont-Regular.woff2` | `themes/sketch/assets/`                                                    | moved                                                                            |
| `look/fonts/LICENSE.txt`              | `themes/sketch/assets/Excalifont-LICENSE.txt`                              | moved                                                                            |
| `look/nav.ts`                         | `elements/navigation.ts`                                                   | the list of areas stays in OpsTend                                               |
| `look/drawings/Beat.tsx`              | `drawings/Beat.tsx`                                                        |                                                                                  |
| `look/drawings/Drawing.tsx`           | `drawings/Drawing.tsx`                                                     |                                                                                  |
| `look/drawings/Flow.tsx`              | `drawings/Flow.tsx`                                                        | strokes come from the theme                                                      |
| `look/drawings/HostBox.tsx`           | `drawings/HostBox.tsx`                                                     |                                                                                  |
| `look/drawings/Stations.tsx`          | `drawings/Stations.tsx`                                                    |                                                                                  |
| `look/drawings/Timeline.tsx`          | `drawings/Timeline.tsx`                                                    |                                                                                  |
| `look/drawings/drawings.css`          | `drawings/drawings.css`                                                    |                                                                                  |
| `look/drawings/index.ts`              | `drawings/index.ts`                                                        |                                                                                  |
| `look/drawings/progress.ts`           | `drawings/progress.ts`                                                     |                                                                                  |
| `look/zorec/Figure.tsx`               | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/Notes.tsx`                | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/cable.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/moods.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/poses.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |
| `look/zorec/zorec.css`                | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                                    |

## Also moving in, from `web/src/components`

| Before                   | Now                          | Note                                                                                    |
| ------------------------ | ---------------------------- | --------------------------------------------------------------------------------------- |
| `components/Loading.tsx` | `elements/parts/Loading.tsx` | moved; `Empty` stands there too                                                         |
| `components/Note.tsx`    | `elements/parts/Text.tsx`    | moved; `info` unless a tone is given (before: `warn`). Its plain form is `<Text quiet>` |
| `components/Copy.tsx`    | `elements/controls/Copy.tsx` |                                                                                         |
| `components/Icon.tsx`    | `elements/parts/Icon.tsx`    | moved; a small set, consumers add their own                                             |
| `components/Diagram.tsx` | `drawings/Diagram.tsx`       |                                                                                         |
| `components/mapTheme.ts` | `drawings/mapTheme.ts`       |                                                                                         |
| `components/Panel.tsx`   | `panel/Panel.tsx`            |                                                                                         |
| `components/panel/`      | `panel/`                     |                                                                                         |
