# Where files came from

The elements and the hand-drawn look began in [OpsTend](https://github.com/grethel-labs/opstend), in `web/src` (state of commit `47facd7d`). This is the place of each of its 88 files. Most are still to be moved; the table is the plan and the check that nothing is lost.

| Before                                | Now                                                                        | Note                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `elements/types.ts`                   | `elements/contract/types.ts`                                               |                                                                            |
| `elements/register.ts`                | `elements/contract/register.ts`                                            |                                                                            |
| `elements/siblings.ts`                | `elements/contract/siblings.ts`                                            |                                                                            |
| `elements/entries.ts`                 | `elements/contract/entries.ts`                                             |                                                                            |
| `elements/marking.ts`                 | `elements/contract/marking.ts`                                             |                                                                            |
| `elements/marks.ts`                   | `elements/contract/marks.ts`                                               | asks the theme for its strokes instead of the pen                          |
| `elements/view.ts`                    | `elements/contract/view.ts`                                                |                                                                            |
| `elements/words.ts`                   | `elements/contract/words.ts`                                               | texts come from a port                                                     |
| `elements/typed.ts`                   | `elements/contract/typed.ts`                                               | starts with `Page`, not on import                                          |
| `elements/useElement.ts`              | `elements/contract/useElement.ts`                                          |                                                                            |
| `elements/Page.tsx`                   | `elements/contract/Page.tsx`                                               |                                                                            |
| `elements/turns.tsx`                  | `elements/contract/turns.tsx`                                              |                                                                            |
| `elements/leave.ts`                   | `elements/contract/leave.ts`                                               | starts with `Page`; addresses come from a port                             |
| `elements/links.ts`                   | `elements/contract/links.ts`                                               | addresses come from a port                                                 |
| `elements/zorec.ts`                   | `elements/contract/assistant.ts`                                           | the assistant gets its name from the consumer                              |
| `elements/AskZorec.tsx`               | `elements/parts/AskFirst.tsx`                                              |                                                                            |
| `elements/person-only.ts`             | `elements/contract/rules.ts`                                               | only the mechanism; the list of API paths stays in OpsTend                 |
| `elements/asking.ts`                  | `elements/contract/rules.ts`                                               | only the mechanism; the list of API paths stays in OpsTend                 |
| `elements/why.ts`                     | `elements/controls/why.ts`                                                 |                                                                            |
| `elements/why.css`                    | `elements/controls/why.css`                                                |                                                                            |
| `elements/index.ts`                   | `elements/index.ts`                                                        |                                                                            |
| `elements/parts/Dialog.tsx`           | `elements/parts/Dialog.tsx`                                                |                                                                            |
| `elements/parts/dialog.css`           | `elements/parts/dialog.css`                                                |                                                                            |
| `elements/parts/Fact.tsx`             | `elements/parts/Fact.tsx`                                                  |                                                                            |
| `elements/parts/fact.css`             | `elements/parts/fact.css`                                                  |                                                                            |
| `elements/parts/Groups.tsx`           | `elements/parts/Groups.tsx`                                                |                                                                            |
| `elements/parts/groups.css`           | `elements/parts/groups.css`                                                |                                                                            |
| `elements/parts/LeaveQuestion.tsx`    | `elements/parts/LeaveQuestion.tsx`                                         |                                                                            |
| `elements/parts/List.tsx`             | `elements/parts/List.tsx`                                                  |                                                                            |
| `elements/parts/list.css`             | `elements/parts/list.css`                                                  |                                                                            |
| `elements/parts/named.tsx`            | `elements/parts/named.tsx`                                                 |                                                                            |
| `elements/parts/Row.tsx`              | `elements/parts/Row.tsx`                                                   |                                                                            |
| `elements/parts/SaveBand.tsx`         | `elements/parts/SaveBand.tsx`                                              | job progress comes from a port                                             |
| `elements/parts/saveband.css`         | `elements/parts/saveband.css`                                              |                                                                            |
| `elements/parts/Section.tsx`          | `elements/parts/Section.tsx`                                               |                                                                            |
| `elements/parts/section.css`          | `elements/parts/section.css`                                               |                                                                            |
| `elements/parts/State.tsx`            | `elements/parts/State.tsx`                                                 |                                                                            |
| `elements/parts/state.css`            | `elements/parts/state.css`                                                 |                                                                            |
| `elements/parts/Table.tsx`            | `elements/parts/Table.tsx`                                                 |                                                                            |
| `elements/parts/Text.tsx`             | `elements/parts/Text.tsx`                                                  |                                                                            |
| `elements/controls/Button.tsx`        | `elements/controls/Button.tsx`                                             | started; index, icon and marks follow                                      |
| `elements/controls/button.css`        | `elements/controls/button.css`                                             | started; index, icon and marks follow                                      |
| `elements/controls/Choice.tsx`        | `elements/controls/Choice.tsx`                                             |                                                                            |
| `elements/controls/choice.css`        | `elements/controls/choice.css`                                             |                                                                            |
| `elements/controls/Field.tsx`         | `elements/controls/Field.tsx`                                              |                                                                            |
| `elements/controls/field.css`         | `elements/controls/field.css`                                              |                                                                            |
| `elements/controls/FilePick.tsx`      | `elements/controls/FilePick.tsx`                                           |                                                                            |
| `elements/controls/formMarks.ts`      | `elements/controls/formMarks.ts`                                           |                                                                            |
| `elements/controls/Link.tsx`          | `elements/controls/Link.tsx`                                               |                                                                            |
| `elements/controls/native.tsx`        | `elements/controls/native.tsx`                                             |                                                                            |
| `elements/controls/NavLink.tsx`       | `elements/controls/NavLink.tsx`                                            |                                                                            |
| `elements/controls/navlink.css`       | `elements/controls/navlink.css`                                            |                                                                            |
| `elements/controls/Setting.tsx`       | `elements/controls/Setting.tsx`                                            |                                                                            |
| `elements/controls/setting.css`       | `elements/controls/setting.css`                                            |                                                                            |
| `elements/controls/Switch.tsx`        | `elements/controls/Switch.tsx`                                             |                                                                            |
| `elements/controls/Tabs.tsx`          | `elements/controls/Tabs.tsx`                                               |                                                                            |
| `elements/controls/tabs.css`          | `elements/controls/tabs.css`                                               |                                                                            |
| `elements/controls/ZorecButton.tsx`   | stays in OpsTend                                                           | draws the figure of OpsTend's assistant                                    |
| `look/pen.ts`                         | `themes/sketch/pen.ts`                                                     | moved                                                                      |
| `look/shapes.ts`                      | `themes/sketch/shapes.ts`                                                  | moved                                                                      |
| `look/underlay.ts`                    | `themes/sketch/painters.ts`                                                | moved; the pieces that are drawn one after the other follow with the marks |
| `look/typing.ts`                      | `themes/sketch/typing.ts`                                                  |                                                                            |
| `look/motion.ts`                      | `themes/sketch/motion.ts`                                                  |                                                                            |
| `look/motion.css`                     | `themes/sketch/motion.css`                                                 |                                                                            |
| `look/marks.css`                      | `themes/sketch/marks.css`                                                  |                                                                            |
| `look/typed.css`                      | `themes/sketch/typed.css`                                                  |                                                                            |
| `look/tokens.css`                     | `themes/sketch/theme.json`, `theme.css`, `fonts.css`, `elements/frame.css` | moved                                                                      |
| `look/easel.ts`                       | `paint/easel.ts`                                                           | moved; `inking` and `askAgain` follow with `Page`                          |
| `look/Sketch.tsx`                     | `elements/Frame.tsx`, `paint/paint.ts`                                     | moved; elements leave a place, the theme of the area fills it              |
| `look/Typed.tsx`                      | `elements/parts/Typed.tsx`                                                 | types only in themes with `typing`                                         |
| `look/fonts/Excalifont-Regular.woff2` | `themes/sketch/assets/`                                                    | moved                                                                      |
| `look/fonts/LICENSE.txt`              | `themes/sketch/assets/Excalifont-LICENSE.txt`                              | moved                                                                      |
| `look/nav.ts`                         | `elements/navigation.ts`                                                   | the list of areas stays in OpsTend                                         |
| `look/drawings/Beat.tsx`              | `drawings/Beat.tsx`                                                        |                                                                            |
| `look/drawings/Drawing.tsx`           | `drawings/Drawing.tsx`                                                     |                                                                            |
| `look/drawings/Flow.tsx`              | `drawings/Flow.tsx`                                                        | strokes come from the theme                                                |
| `look/drawings/HostBox.tsx`           | `drawings/HostBox.tsx`                                                     |                                                                            |
| `look/drawings/Stations.tsx`          | `drawings/Stations.tsx`                                                    |                                                                            |
| `look/drawings/Timeline.tsx`          | `drawings/Timeline.tsx`                                                    |                                                                            |
| `look/drawings/drawings.css`          | `drawings/drawings.css`                                                    |                                                                            |
| `look/drawings/index.ts`              | `drawings/index.ts`                                                        |                                                                            |
| `look/drawings/progress.ts`           | `drawings/progress.ts`                                                     |                                                                            |
| `look/zorec/Figure.tsx`               | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                              |
| `look/zorec/Notes.tsx`                | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                              |
| `look/zorec/cable.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                              |
| `look/zorec/moods.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                              |
| `look/zorec/poses.ts`                 | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                              |
| `look/zorec/zorec.css`                | stays in OpsTend                                                           | the figure; it draws with `themes/sketch/pen`                              |

## Also moving in, from `web/src/components`

| Before                   | Now                          | Note                                 |
| ------------------------ | ---------------------------- | ------------------------------------ |
| `components/Loading.tsx` | `elements/parts/Loading.tsx` |                                      |
| `components/Note.tsx`    | `elements/parts/Note.tsx`    |                                      |
| `components/Copy.tsx`    | `elements/controls/Copy.tsx` |                                      |
| `components/Icon.tsx`    | `elements/parts/Icon.tsx`    | a small set; consumers add their own |
| `components/Diagram.tsx` | `drawings/Diagram.tsx`       |                                      |
| `components/mapTheme.ts` | `drawings/mapTheme.ts`       |                                      |
| `components/Panel.tsx`   | `panel/Panel.tsx`            |                                      |
| `components/panel/`      | `panel/`                     |                                      |
