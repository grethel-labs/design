# Contributing

```sh
npm ci
npx playwright install chromium firefox webkit
npm run check      # format, build, types, lint, gallery, tests
npm start          # the gallery on http://localhost:8771
npm run examples   # pack, install and open every example
```

Run a single browser with `npm test -- --project=chromium`.

## A new element

1. One file per element in `src/elements`, sizes and behaviour in a CSS file next to it, its look without a theme in `src/themes/plain/theme.css`.
2. Show every state in `gallery/examples.tsx`, with long text too.
3. If it works without React, document the HTML in `docs/html.md`. A test compares both.
4. Classes and variables start with `gl-`. No rule may reach outside of our elements.

Targets are at least 44 px, text at least 12 px, and everything works with the keyboard, at 320 px and with reduced motion.

## Pull requests

Small ones, with one `release:*` label ([Releasing](docs/releasing.md)) and a line in `CHANGELOG.md` for what users notice. Comments and documentation are in plain English. Findings of scanners are fixed, not dismissed, and tests are not loosened.
