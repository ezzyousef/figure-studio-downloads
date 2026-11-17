# Implementation plan (all done unless stated)

| Milestone | Work | Acceptance | State |
|---|---|---|---|
| A correctness | Manifest schema and validator (official URLs only, canonical hashes, revoked/rollback rules); tests written before the page | `tests/manifest.test.mjs` | done |
| B user value | `index.html` (version, date, size, SHA-256, official asset link, requirements, unsigned/SmartScreen note, verify steps, release notes, licence/privacy), `faq.html` | `tests/static.test.mjs` ties every hash and link on the page to the manifest | done |
| C accessibility / design | Self-hosted fonts, strict CSP, skip link, reduced motion, light/dark | axe WCAG 2.2 AA clean at 360 and 1280 px, light and dark; no overflow at 360 px | done |
| D integrations | Optional detached Ed25519 signature (`tools/sign-manifest.mjs`, `verify-manifest.mjs`), `plan-entry.mjs` dry run, read-only online asset check, CI workflow (read-only, no secrets, no deploy) | dry-run and tamper tests | done; signature itself NOT created (no owner key) |
| E docs | `docs/RELEASE_PROCESS.md` (publish, rollback, revoked, key compromise, hosting limits), README, five reports | | done |

Left out: RSS/JSON feed (the manifest is already machine-readable); beta and historical entries (none exist); Pages enablement; actual signing; dependency-licence notice generation (no runtime dependencies; font licences are included in `fonts/`).
