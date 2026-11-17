# Handoff

Repo `E:\Lab Apps\figure-studio-downloads`, branch `upgrade/15-figure-studio-downloads` (pushed; hash in the final report). Nothing merged to main.

## Owner decisions and actions
1. DONE by the owner 2026-11-17: hash recomputed and matching; installer confirmed NotSigned. Remaining items: see FINAL_AUDIT.md.
2. Confirm whether the 2.2.0 exe is Authenticode-signed. The page says unsigned (based on the app docs). Fix `code_signed` and the SmartScreen wording if wrong.
3. State the lowest supported Windows version (`min_os` is null; the page says unconfirmed).
4. Choose manifest signing: generate an offline Ed25519 key and run `tools/sign-manifest.mjs` (see RELEASE_PROCESS.md). Until then the page says the manifest is unsigned.
5. Add a support contact and the device-change process to the FAQ (marked as owner-to-confirm there).
6. Decide hosting: GitHub Pages is not enabled and enabling it is the owner's call. Add a licence for this repo if wanted (none exists).
7. Fuller release notes on the GitHub 2.2.0 release (its body is one line; the page uses the app's 2.2 notes).
8. Dev-only `npm audit` (basic-ftp via puppeteer-core): move to puppeteer-core 25 when convenient.
9. When 2.3.0 is built and tested, follow RELEASE_PROCESS.md; do not list it before it is uploaded.

Rollback of this work: delete the branch or revert its commits; main is untouched.
Next: the upgrade program is complete (repo 15 of 15).
