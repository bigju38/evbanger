# EVBanger

## Branches

- Develop and test on permanent `staging`. Release only with explicit approval. A direct request to validate staging (“valide staging”) authorizes production release of the current staging commit.
- On approval, open or reuse the `staging` → `main` PR, merge the approved revision with a merge commit once required checks pass, and verify production.
- Keep `staging` after release and fast-forward it to `main`. If histories diverge, merge `main` into `staging` and retest. Never force-push.

## Tests

- Run `node --test --test-concurrency=1 tests/*.test.mjs` on Node.js 22+ before committing. Commit unit tests with every feature or behavior change, including fixes, presets, themes and languages.
- Run `node tests/browser.mjs` for UI, browser API or module loading changes. It requires Chromium and `playwright-core`.
- Run `node tests/perf.mjs` separately for audio changes to avoid timing interference.

## Project conventions

- Use English for code, comments, tests, documentation and commits. Translate UI and accessibility text in every `dist/locales/` dictionary using matching keys and placeholders.
- Edit `dist/` directly. It ships without a build step, so use native modules and relative URLs.
- Keep session coordination in `app.mjs` and rendering in `ui/` so driving and audio logic can run in Node.
- Preserve sound, exhaust and theme IDs because browsers store them as preferences.
- Keep GPS and motion data on device. Use synthetic trips in tests to protect location privacy.

## Versioning

- Increment the Settings version once per application release. Update every local `?v=N` to match, including nested imports and the audio worklet, to prevent stale assets. Skip bumps for docs, tests and unchanged redeployments.
- With every Settings version bump, prepend a dated entry to `CHANGELOG.md` in the same commit (`## vN - YYYY-MM-DD`). Use short English bullets under relevant Keep a Changelog headings (Added, Changed, Fixed, Removed). Describe what users can do or notice, and omit internal work.
