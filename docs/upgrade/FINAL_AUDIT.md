# Final audit: figure-studio-downloads

Local work only. Nothing was pushed, merged, deployed or installed after the first push of `409e0e8`. The later commits are local and unpushed; the owner is reviewing the page locally.

## Confirmed

- **Installer facts (owner, 2026-11-17):** v2.2.0 asset downloaded; 86,098,380 bytes; SHA-256 `fcf63ce2…a687` recomputed and equal to the GitHub record, the manifest and the page. `Get-AuthenticodeSignature` reports `NotSigned`. Page and manifest now state both, with the source and date.
- **Codex review fixes (all six), each with a test:**
  1. Signing-key instructions require an absolute path outside the checkout; `.gitignore` blocks `*.pem`, `*key*.pem`, `*.key`, `manifest-key*` (only the public key file allowed); a test fails if any key file or private key block is tracked.
  2. Manifest CLI tests use temp-dir fixtures and an explicit `--public-key` argument (signed, unsigned, signature-only, key-only, tampered, wrong key). Enabling real signing cannot break them.
  3. `verify-manifest` rejects a signature without a public key or the reverse; unsigned is allowed only when both are absent.
  4. Both pages are checked against the manifest: every 64-hex hash, any other long hex string, every displayed byte count and MiB size, every download anchor, and every external link must stay inside this repository. The earlier report claim "every hash and link" was too broad for what the tests did at that time; it is now true of both pages.
  5. Unsigned statement now names its evidence instead of only the app docs.
  6. Release-page link no longer says "full notes".
- **Windows 10 evidence (read-only, `Figure_Studio-upgrade` on `upgrade/07-figure-studio`):**
  - `figure_studio.iss`: `ArchitecturesAllowed=x64compatible`, `ArchitecturesInstallIn64BitMode=x64compatible`, `PrivilegesRequired=lowest`; there is no `MinVersion` line, so Inno Setup's own default applies (not verified here).
  - `requirements-runtime.txt`: validated on Python 3.14.4 / Windows x64; PySide6, shiboken6 6.11.1 (Qt 6.11); numpy 2.4.6, pandas 3.0.3, matplotlib 3.10.9, scipy 1.18.0, pywin32 312, cryptography 50.0.0, lxml 6.1.1, Pillow 13.0.0. The bundled Python is the build machine's, as installed. These were validated only on Windows 11 (build machine reports 10.0.26300). `build.ps1` mentions Windows 10 and 11 only in a comment about the Universal CRT.
  - The installed PySide6 metadata lists only "Operating System :: Microsoft :: Windows"; no minimum Windows version is documented locally for Qt 6.11 or Python 3.14.
  - Conclusion: nothing in the repo proves or disproves Windows 10. The page says "Windows 11 x64 verified; Windows 10 x64 not yet verified" and notes that Windows 10 has reached the end of standard support.
- **Licence facts (read-only):**
  - The app uses its own `studio/licensing.py` (not `labkit/licence.py`): Ed25519-signed licence file, a `device` claim (one-way hash of the Windows MachineGuid and volume serial), unlock codes signed by the author key, activation record stamped to the machine.
  - Checked offline at every start. Expiry only if the licence states one.
  - No revocation list exists in `studio/licensing.py`; `docs/SECURITY_MODEL.md` says a copy already in someone's possession cannot be remotely revoked by this offline release.
  - The undeployed online service can suspend a licence or allow one move, but "suspending a licence stops new activations only" (`docs/ONLINE_LICENSING.md`).
  - `labkit/licence.py` says a revoked key can only be dropped from the next release. `labkit_issuer` issues device-bound licences from an activation request. Neither is used by Figure Studio 2.2.0 as shipped. No enforcement code was changed.
  - EULA clause 1.4: replacement-computer licence is free, with no limit on requests. The installer shows `LICENSE.txt` (`LicenseFile=LICENSE.txt` in the 2.3.0 `.iss`).
- **FAQ and support** written to those facts. Support email is a placeholder; no address invented. GitHub Issues linked; warning not to post keys on both pages.
- **Checks:** `npm test`: manifest 33, static 249, browser 36 (+ html-validate) all passing.

### Dependency advisory (puppeteer-core), exposure and options
- `npm audit` reports 12 findings. The chain is `puppeteer-core 24.4.0 > @puppeteer/browsers 2.8.0 > proxy-agent 6.5.0 > pac-proxy-agent 7.2.0 > get-uri 6.0.5 > basic-ftp 5.3.1`.
  - **basic-ftp (high, range <=6.2.3):** GHSA-c475-qrg2-pj4r (quadratic CPU in `Client.list()`), GHSA-5pm8-86m8-9m6r (`__proto__` in MLSD parser), GHSA-r4jh-29pc-gfqr (CR/LF in password or resume path). Latest basic-ftp is 6.2.6.
  - Also reported: extract-zip (GHSA-jmr9-qjv8-65gv, GHSA-7pqw-9j4j-h8q3, symlink traversal), zod (GHSA-mrhx-c7xc-m3w5, memory), and a moderate chain `html-validate 9.5.5 > glob / minimatch` (GHSA-3g3m-2fjr-6pw4, GHSA-g3hv-75wg-m249).
- **Exposure:** dev dependencies of local tests only. Nothing here is shipped or loaded by the page. The tests drive a locally installed Edge against `127.0.0.1` and never use FTP, a proxy auto-config file, zip extraction or untrusted input. The practical risk is very low. CI runs the same tests on a GitHub runner with no secrets and read-only permissions.
- **Options (nothing installed):**
  1. Upgrade `puppeteer-core` to 25.17.0 (its audit-suggested fix; needs Node >=22.12, CI uses Node 22) and `html-validate` to 11.21.1. Clears all 12 findings per `npm audit`. Risk: major versions, so test code (launch options, Chromium API) and lint rules may need small changes.
  2. `overrides` forcing `basic-ftp` to `^6.2.6` while keeping puppeteer 24: clears only the basic-ftp lines; `get-uri@6` asks for `basic-ftp ^5`, so the override crosses a major version of an unused code path. Risk: silent incompatibility nobody exercises; leaves extract-zip, zod and html-validate findings.
  3. Remove `puppeteer-core` and run axe through another route: biggest change, loses the automated accessibility suite.
  - Recommended: option 1. Commands for the owner to approve, in a throwaway copy first: `cd <temp copy> && npm install -D puppeteer-core@25.17.0 html-validate@11.21.1 --ignore-scripts && npm test && npm audit`. If both pass, apply the same in the repo and commit `package.json` and `package-lock.json`.

## Uncertain

- Whether Figure Studio 2.2.0 runs on Windows 10 x64 (see above), and the installer's own minimum Windows version.
- That the 2.2.0 release notes on the page match what shipped: they are taken from the app's `RELEASE_NOTES_2_2.md` (written as a release candidate); the GitHub release body is one sentence.
- That the shipped 2.2.0 installer shows the same EULA text as the 2.3.0 branch (`LicenseFile=LICENSE.txt` was read from the 2.3.0 branch).
- CI workflow never executed on GitHub; action versions are tags (`@v4`), not pinned commit SHAs.
- Contrast and layout were checked by axe and by viewing screenshots only; no screen reader, no real Windows high-contrast mode, no Lighthouse.
- Whether the installer's EULA acceptance suffices as a contract for the owner's jurisdiction; `docs/LICENSING_PROPOSAL.md` is a draft, not legal advice.

## Needs owner approval

1. Publishing the pushed branch's later commits (they are local only); merging; enabling GitHub Pages.
2. Support email address to replace the placeholder, or the decision to keep Issues only.
3. The repository licence wording in `docs/LICENSING_PROPOSAL.md` (all rights reserved vs permissive for scripts), and whether to add a `LICENSE` file at all.
4. The dependency upgrade in option 1 above (an install).
5. Creating a manifest-signing key offline and signing; Authenticode certificate purchase.
6. Fuller notes on the GitHub 2.2.0 release body.
7. Testing 2.2.0 or later on Windows 10 x64 before any Windows 10 claim; setting `min_os` in the manifest.
8. Pinning workflow actions to commit SHAs.
