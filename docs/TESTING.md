# Testing

## Local checks

Use the checked-in lockfile and run the Jest suite:

```sh
npm ci
npm test
```

Tests cover the Express routes, static assets, deck data, and CLI commands. The CLI tests add and then remove a temporary deck in `public/decks.json`.

## Continuous integration

`.github/workflows/ci.yml` runs `npm ci` and `npm test` for Node.js 22 and 24 on the latest Ubuntu, macOS, and Windows runners. Node 22.12 is the minimum supported version, matching the installed Commander CLI dependency.
