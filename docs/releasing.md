# Releasing

Releases follow the labels of merged pull requests, like in all grethel-labs repositories ([shared actions](https://github.com/grethel-labs/.github/blob/main/actions/README.md)).

| Label           | Effect on merge           |
| --------------- | ------------------------- |
| `release:major` | next major version        |
| `release:minor` | next minor version        |
| `release:patch` | next patch version        |
| `release:none`  | merged without publishing |

A branch name with `major`, `minor`, `patch` or `none` in it sets the label; otherwise it is `release:patch`. The version is set in the runner only, `package.json` in the repository keeps `0.0.0`.

A release builds and tests the package, attaches the package file to a signed GitHub release and publishes it to npm.

## Before npm is on

The npm step is skipped until the repository variable `PUBLISH_NPM` is `true`. A maintainer with access to the npm organisation does this once:

1. Merge with `release:minor`. This creates the GitHub release 0.1.0 with `grethel-labs-design-0.1.0.tgz`.
2. Publish exactly this file by hand: `npm publish grethel-labs-design-0.1.0.tgz --access public`.
3. On npm, add this repository as trusted publisher: workflow `release.yml`, environment `npm`.
4. Set the repository variable `PUBLISH_NPM` to `true`.

From then on every release is published without a stored token.
