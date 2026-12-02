# Contributing

Use Node.js 22 and `npm ci`. Run `npm run check:release` before submitting changes. Check Android phone and tablet behavior using `docs/testing.md`.

Keep reusable components independent of `src/screens/`. Callers own feature state, validation, and persistence. Put shared appearance in `theme/`, app identity in `app.identity.json`, and persistent native configuration in Expo config/plugins. Generated Android and iOS projects are not tracked.

Never commit credentials, signing keys, generated installers, or real user data.
