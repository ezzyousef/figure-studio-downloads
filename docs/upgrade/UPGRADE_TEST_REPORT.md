# Test report (only what was actually run; Windows 11, Node 25.9, Edge headless)

Command: `npm test` from the repo root, after `npm install`.

| Suite | Result |
|---|---|
| `node tests/manifest.test.mjs` | 33 passed, 0 failed (validation, signed/unsigned/partial-pair fixtures in temp dirs, tamper, wrong key, garbage signature, dry-run sign/verify with a throwaway key in a temp dir, plan-entry hashes known bytes and writes nothing) |
| `node tests/static.test.mjs` | 249 passed, 0 failed (metadata, CSP, no scripts or trackers or third-party requests, noopener, local refs and anchors, page matches manifest, unsigned/SmartScreen stated, no 2.3.0 claim, no key or token patterns, no binaries committed, workflow least privilege) |
| `html-validate index.html faq.html` | clean |
| `node tests/browser.test.mjs` (msedge, puppeteer-core 24.4.0, axe-core 4.10.2) | 36 passed, 0 failed (2 pages x light/dark x 360/1280 px: axe wcag2a/aa/21aa/22aa plus best practice, no overflow, no CSP violations, zero external requests; skip link first Tab stop; 24 px targets) |
| `node tools/verify-manifest.mjs --online` | run once by hand before the owner verified the installer himself: "manifest: ok" (asset exists; size and digest equal GitHub's). One read-only call to the public GitHub API. Signature: NOT SIGNED |

Defects found by the suite and fixed: 360 px overflow (grid item min-width with a long command), axe `scrollable-region-focusable` (scrollable `pre` made focusable), duplicate landmark names, online script crashing on exit on Windows (now uses `exitCode`).

Later local fixes (Codex review, owner facts): see FINAL_AUDIT.md.

Page weight, first load: index.html 6.6 KB, faq.html 3.8 KB, style.css 5.9 KB, five woff2 fonts plus icon about 149 KB on disk in total, zero scripts. Contrast: axe color-contrast passed in light and dark.

NOT RUN: download and local re-hash of the 82 MiB installer; installing it; SmartScreen behaviour; Lighthouse; the GitHub Actions workflow (never executed on GitHub); real signing (no key); screen-reader testing; the design skill's checker scripts (absent).

Screenshots: `docs/upgrade/screenshots/` (index and faq at 1440 and 390 px, light and dark; regenerate with `node tools/screenshots.mjs`). No before screenshot exists because no page existed.
