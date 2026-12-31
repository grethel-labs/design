# Browsers

|               | Chrome, Edge | Firefox | Safari, also on iOS |
| ------------- | ------------ | ------- | ------------------- |
| `@layer`      | 99           | 97      | 15.4                |
| `@scope`      | 118          | 146     | 17.4, see below     |
| **Full look** | **118**      | **146** | **17.4**            |

Source: [MDN browser compatibility data](https://github.com/mdn/browser-compat-data) 8.1.14, read on 2026-12-31; pages [`@scope`](https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@scope) and [`@layer`](https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@layer).

Safari 26.0 to 26.3 does not apply rules in `@scope` to `<input>` and `<textarea>`. Our themes do not use such rules.

## Older browsers

Without `@scope`, every theme looks like `plain`, light and dark: readable and usable. A test shows it by hiding `@scope` from the browser. Nothing is drawn there either, so the frames are those of `plain`. Without `@layer` there is no styling at all.

## Why not `light-dark()`

WebKit 27.2 does not update `light-dark()` when an element switches its `color-scheme`; the old colour stays until something else changes. Two custom properties do the same job in every browser, see `src/contract/css.ts`.

## What is tested

CI runs the browser tests in current Chromium, Firefox and WebKit. WebKit on Linux is close to Safari but not the same; real iPhones are not part of it.

## Bundlers

The gallery tests run on Vite's output, the examples on that of Vite and Next.js. Some bundlers report that they drop `"use client"`; outside of server components it has no effect.
