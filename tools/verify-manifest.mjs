// Usage: node tools/verify-manifest.mjs [--online] [--require-signature] [--manifest path]
// Offline: schema, URL and hash format, signature (if a public key is committed).
// --online: asks the public GitHub API whether each asset exists and its digest/size match. Read-only, no token.
import { readFileSync, existsSync } from "node:fs";
import { validateManifest, verifyBytes } from "./lib.mjs";

const args = process.argv.slice(2);
const path = args.includes("--manifest") ? args[args.indexOf("--manifest") + 1] : "releases/manifest.json";
const bytes = readFileSync(path);
const m = JSON.parse(bytes.toString("utf8"));
let bad = 0;
const fail = (s) => { bad++; console.error("FAIL:", s); };

for (const p of validateManifest(m)) fail(p);

const sigPath = path + ".sig";
const keyPath = args.includes("--public-key") ? args[args.indexOf("--public-key") + 1] : "releases/manifest-public-key.pem";
const hasSig = existsSync(sigPath), hasKey = existsSync(keyPath);
if (hasSig && hasKey) {
  if (verifyBytes(bytes, readFileSync(sigPath, "utf8"), readFileSync(keyPath, "utf8"))) console.log("signature: valid");
  else fail("signature does not match manifest");
} else if (hasSig !== hasKey) fail(`incomplete signing files: ${hasSig ? "signature without public key" : "public key without signature"}`);
else if (args.includes("--require-signature")) fail("no signature or public key committed");
else console.log("signature: NOT SIGNED (owner has not signed this manifest yet)");

if (args.includes("--online")) {
  for (const r of m.releases) {
    const res = await fetch(`https://api.github.com/repos/ezzyousef/figure-studio-downloads/releases/tags/${r.tag}`, { headers: { accept: "application/vnd.github+json", "user-agent": "figure-studio-downloads-check" } });
    if (!res.ok) { fail(`${r.tag}: GitHub release lookup returned ${res.status}`); continue; }
    const rel = await res.json();
    if (rel.draft) fail(`${r.tag} is a draft`);
    for (const a of r.assets) {
      const live = (rel.assets || []).find(x => x.name === a.name);
      if (!live) { fail(`${r.tag}: asset ${a.name} does not exist`); continue; }
      if (live.size !== a.size) fail(`${a.name}: size ${live.size} != manifest ${a.size}`);
      if (!live.digest) fail(`${a.name}: GitHub gave no digest; download and hash it by hand`);
      else if (live.digest !== `sha256:${a.sha256}`) fail(`${a.name}: digest ${live.digest} != manifest`);
      if (live.browser_download_url !== a.url) fail(`${a.name}: url differs from GitHub's`);
    }
  }
}
console.log(bad ? `manifest: ${bad} problem(s)` : "manifest: ok");
process.exitCode = bad ? 1 : 0;
