# Security policy

Please **do not** open a public issue for a vulnerability. Use GitHub's [private vulnerability reporting](https://github.com/grethel-labs/design/security/advisories/new) with a small example. We aim to answer within 5 working days.

Only the latest version gets fixes.

## What we look after

- Nothing is loaded from the internet at runtime, and no script or style needs more than `default-src 'self'`.
- Theme files are data: `checkTheme` and `themeCss` refuse names and token values that could leave their place in the style sheet.
- The package has no install scripts.

A theme's own CSS and painters are code. Install only themes you trust.
