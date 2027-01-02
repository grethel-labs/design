# Forms for data

Five ways to show what a system knows, so that a person who is no expert can act on it. They take data and words, never pixels, and follow the theme and the colours of their area. They are a **preview**: names and looks may still change.

```jsx
import "@grethel-labs/design/elements.css";
import { Effects, Measure, Trend } from "@grethel-labs/design/data";

<Measure name="Storage" value={212} max={480} unit="GB" bad="high" />
<Trend name="Load" unit="%" points={[{ at: "today, 14:00", short: "14:00", value: 22 }]} />
```

| Form      | Answers                                                             |
| --------- | ------------------------------------------------------------------- |
| `Measure` | How much is it, and how much room is left?                          |
| `Trend`   | How did it come to this?                                            |
| `Excerpt` | Which lines of this log matter, and what do they mean?              |
| `Change`  | What is different afterwards?                                       |
| `Effects` | What else does this touch, what gets lost, and is there a way back? |

With an `id` a form is in the [index of the page](contract.md), with what it says as text; that needs a `<Page>`. The data come from the app: dates, names and sentences are shown as they are given. The few words of this package are translated by `texts.say` of the `<Page>`. Numbers follow `lang`, or the browser without it. `show` writes a number yourself, for example bytes as "1.5 GiB".

They need React, and are an entry of their own: a page without them does not load their script.

## Measure

`bad` says which way is bad: `high` for what fills up, `low` for what runs out. It has to be given, because a full disk and a full battery look the same. `max` is the whole of it. It is worth a look from three quarters of the way on, and bad beyond `max` (`high`) or at nothing left (`low`); `warnAt` and `badAt` are for other limits. The word follows the value as well: with `badAt={450}` and a `max` of 500, 460 is "very high" and not "over the limit".

- `word` replaces the state ("full in 3 days"), `limitName` the word "Limit", and `note` adds a sentence.
- Over the limit the whole bar is the value. The limit is a line in it, and what is beyond is hatched.
- Without a value it says "unknown", and its bar is dashed. That is not the same as 0.
- For a small bar in a table there is `Meter`.

## Trend

One value over time, the oldest first, each as far from the next as from the one before. The line is exact in every theme.

- **One value for each trend.** Put several below each other, and give them the same `top` when they are to be compared.
- A value of `null` is a gap. The line stops there, and the gap is hatched and named.
- Nought is always on the axis, so a small change does not look like a large one.
- When one value is far above the others, the axis is neither cut nor bent. A sentence says where 90 of 100 values lie: "mostly 8 ms to 20 ms".
- It is read off with the mouse, a finger or the arrow keys, and as a table.

## Excerpt

Lines with their numbers; `{ skip: 212 }` says how many are left out, `before` and `after` how many there are around them. `mark` is `bad`, `warn` or `info`, and `note` says below a line what it means.

Where a line holds a secret, give it in pieces: `["password ", { secret: true }]`. The secret itself is never handed over, so it cannot be shown, copied or read by code. **The form does not look for secrets**: what you give as text is shown.

What comes from a log is never run. Colours of a terminal are left out, and signs that could hide or turn around a part of a line are shown as `�`.

## Change

Each row has a `name`, and `from` and `to`. Without `from` it is new, without `to` it goes away; an empty text is an empty value. In long values the part that is different is marked. `{ secret: true }` for both says that it changes, and nothing more. `same` is the number of values that stay as they are.

## Effects

| `kind`    | Says                          |
| --------- | ----------------------------- |
| `gone`    | gets lost                     |
| `unknown` | nobody knows what happens     |
| `stops`   | cannot be reached for a while |
| `changes` | changes                       |
| `new`     | is added                      |
| `stays`   | stays as it is                |

The worst comes first, whatever the order you give. Long groups are folded, but never what gets lost or what nobody knows.

`back` is the way back, as a sentence; `false` says that there is none. Left out, the form says that nobody knows whether it can be undone. It is never silent about that.
