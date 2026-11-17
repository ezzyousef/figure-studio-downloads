# Upgrade audit: figure-studio-downloads (repo 15)

Branch `upgrade/15-figure-studio-downloads`, from `main` @ 840858e. Audited 2026-11-17.

## Baseline (before any change)

| Item | Result |
|---|---|
| Files | `README.md` only (5 lines, no links). No page, no build, no tests, no lint, no CI. |
| Build / tests / lint / link check | None existed. Nothing to run. |
| GitHub release state (read with `gh release view`) | One release: `v2.2.0`, published 2026-11-02, stable (not pre-release). One asset: `FigureStudio-2.2.0-shared-Setup.exe`, 86,098,380 bytes, GitHub digest `sha256:fcf63ce2...a687`. Release body is one sentence. 8 downloads. |
| GitHub Pages | Not enabled (API 404). Repo has no licence file. |

## Findings (DONE / PARTIAL / MISSING / UNVERIFIED)

| Area | Status | Evidence |
|---|---|---|
| Real, working download link | PARTIAL | Asset exists on GitHub; README gave no link |
| SHA-256 next to download | MISSING | none published |
| OS / version requirements | MISSING | App repo says: Windows x64 installer (`ArchitecturesAllowed=x64compatible`), per-user install, Python not required. Lowest Windows version not stated anywhere: UNVERIFIED |
| Unsigned installer / SmartScreen note | MISSING | App docs (`SECURITY_MODEL.md`, `RELEASE_WORKFLOW.md`): no signing certificate supplied, development builds unsigned. Whether the published 2.2.0 exe is signed was not checked on the binary (UNVERIFIED; the owner must confirm the page wording) |
| Release notes | PARTIAL | GitHub body is one line; real 2.2 notes exist in the app repo |
| Licence / privacy / FAQ | MISSING | EULA is in app repo `packaging/LICENSE.txt` |
| Signed manifest | MISSING | no keys exist, none invented |
| CI | MISSING | |
| Rollback / revocation / key compromise | MISSING | |

## Risks
- The 2.2.0 hash comes from GitHub's recorded digest, not from a local download of the 82 MiB file (network use was limited to metadata). The owner should recompute it once locally.
- Dev-only: `npm audit` reports `basic-ftp` (high, via the puppeteer-core 24.4.0 dependency chain). It is used only by the local test browser driver, never shipped, never run against FTP. The fix needs puppeteer-core 25 (breaking); left for the owner.
- App 2.3.0 (branch `upgrade/07-figure-studio`) is unreleased; nothing here lists or claims it.

## Design (owner request: not AI-looking)
Brief `_reference/DESIGN_BRIEF_NOT_AI_LOOKING.md` applied by hand: the skill's checker scripts are not present in the local copy, so the checklist was applied manually (no generic fonts, gradients, glass, emoji, card grids, stat counters, marketing copy).

- Fonts: Newsreader (headings, SIL OFL), IBM Plex Sans (text), IBM Plex Mono (hashes), self-hosted woff2 from `@fontsource` 5.3.0, licences in `fonts/`. Modular scale 1.25, line length 68ch, tabular numbers for figures.
- Palette: warm paper `#F6F3EC` with ink `#1D1B17`, one accent deep teal `#0B5563`; dark mode `#16150F`, `#E9E5DA`, accent `#79C4D2`. Hairline rules, overline labels, no cards or gradients.
- Layout: label column plus wide content column, ruled sections.
- Imagery: the only real product asset in any repo is the app icon (`img/figure-studio-icon.png`, copied from the app repo). No product screenshots exist, so none are shown and none were invented.
- "Before" was a README without a page, so there is no before screenshot.
