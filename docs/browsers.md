# Browsers

|                | Chrome, Edge | Firefox | Safari, also on iOS |
| -------------- | ------------ | ------- | ------------------- |
| `@layer`       | 99           | 97      | 15.4                |
| `light-dark()` | 123          | 120     | 17.5                |
| `@scope`       | 118          | 146     | 17.4, see below     |
| `@property`    | 85           | 128     | 16.4                |
| **Full look**  | **123**      | **146** | **17.5**            |

Source: [MDN browser compatibility data](https://github.com/mdn/browser-compat-data) 8.1.14, read on 2026-12-31; pages [`@scope`](https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@scope), [`light-dark()`](https://developer.mozilla.org/docs/Web/CSS/Reference/Values/color_value/light-dark), [`@layer`](https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@layer).

Safari 26.0 to 26.3 does not apply rules in `@scope` to `<input>` and `<textarea>`. Our themes do not use such rules.

## Older browsers

- Without `@scope`, every theme looks like `plain`, light and dark.
- Without `light-dark()`, areas get the light colours of `plain`.

Both stay readable and usable. The tests show it by hiding these features from the browser. Without `@layer` there is no styling at all.

## What is tested

CI runs the browser tests in current Chromium, Firefox and WebKit. WebKit on Linux is close to Safari but not the same; real iPhones are not part of it.

## Bundlers

Vite rewrites `light-dark()` for older browsers. The style sheets are made for that, and the gallery tests run on Vite's output. Some bundlers also report that they drop `"use client"`; outside of server components it has no effect.
