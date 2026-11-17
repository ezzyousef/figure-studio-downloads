# Figure Studio downloads

Installers for Figure Studio, published as assets of the official
[GitHub releases](https://github.com/ezzyousef/figure-studio-downloads/releases) of this repository.
A licence is needed to use them: ask the author for one. Install a new version over your current copy;
your licence, settings and projects are kept.

- `index.html`, `faq.html`: the static download page (no scripts, no tracking, no third-party requests, self-hosted fonts).
- `releases/manifest.json`: version, date, size and SHA-256 of every listed installer. Not signed yet.
- `docs/RELEASE_PROCESS.md`: owner-controlled publishing, rollback and key-compromise steps.
- `docs/upgrade/`: audit, plan, test report, release notes and handoff for this upgrade.

Checks: `npm install`, then `npm test` (manifest, page, html-validate, axe, 360 px) and `npm run verify:online`.
