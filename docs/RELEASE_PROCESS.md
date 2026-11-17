# Release process (owner-controlled)

Nothing here publishes automatically. Every step that changes what the public can download is run by the owner by hand.

## Where things live

- **Installers**: GitHub Release assets of this repository (`releases/download/vX.Y.Z/...`). A release asset may be up to 2 GiB; the repository itself holds no installers.
- **This page**: static files in the repository root. GitHub Pages is not enabled at the time of writing. Pages is a different service from release hosting (site size soft limit 1 GB, 100 GB/month soft bandwidth). Enabling it is an owner decision.
- **Manifest**: `releases/manifest.json`, with an optional detached Ed25519 signature `releases/manifest.json.sig` and public key `releases/manifest-public-key.pem`.

## Publishing a new version

1. Build and test in the application repository. Keep the build's own SHA-256 manifest.
2. Dry run: `node tools/plan-entry.mjs 2.3.0 stable <path-to-installer>` prints the entry with the hash computed from the file. Nothing is written.
3. Create the GitHub release and upload the installer yourself (draft first). Confirm the digest GitHub shows equals the dry-run hash.
4. Paste the entry into `releases/manifest.json`, set `stable.latest`, set `code_signed` truthfully, update the version block in `index.html` (the tests refuse a page that disagrees with the manifest).
5. `npm test` and `npm run verify:online`. Both must pass.
6. Optional: sign. On an offline machine, generate the private key at an absolute path outside the repository and outside any synced or cloud folder, for example `openssl genpkey -algorithm ed25519 -out C:/Keys/figure-studio-manifest-key.pem`. Never write it inside the checkout. Then run `node tools/sign-manifest.mjs C:/Keys/figure-studio-manifest-key.pem`, and commit only the `.sig` and the public key it prints (`releases/manifest-public-key.pem`). Back the private key up offline. `.gitignore` blocks `*.pem`, `*key*.pem`, `*.key` and `manifest-key*` as a second guard (only the public key file is allowed), and a test fails if any key file or private key block is tracked. After signing, update the page wording about the unsigned manifest; the test checks that the claim matches the file. A signature without its public key, or the reverse, makes verification fail.
7. Merge by pull request. Do not announce a version that is not yet uploaded.

## Rollback and revoked releases

- To withdraw a bad release, set its `status` to `revoked` (or `withdrawn`) with `revoked_reason`, move `channels.*.latest` to the last good version, and point `rollback_to` at it. The validator refuses a revoked release as latest or a rollback target that is not available.
- Mark the GitHub release as pre-release or edit its notes; deleting the asset is a last resort because it breaks anyone verifying an older download.
- Installed copies are never changed remotely. There is no auto-update. A user who installed a revoked build is told on the page and in the release notes, and installs the good version over it. Projects and licences are kept by the installer.

## Compromised manifest signing key

1. Stop signing. Generate a new key offline.
2. Replace the public key, re-sign the manifest, and add a dated notice on the page and in the repository.
3. Re-check every listed hash against the GitHub release digests (`npm run verify:online`) and against a local rebuild.
4. The manifest signature never protects installed software or licences; those keys are separate and are not stored here.

## Code-signing the installer

The application's release script supports Authenticode signing with a certificate already installed in Windows. No certificate has been obtained, so installers are unsigned and the page says so. When one exists, set `code_signed: true` for that asset and change the page's SmartScreen section.

## What the CI does

`.github/workflows/check.yml` has read-only permissions, no secrets, no deploy and no release step. It runs the tests and a read-only comparison of the manifest with the public GitHub release API.
