// Dry run: hash local installers and print a manifest release entry. Writes nothing.
// Usage: node tools/plan-entry.mjs <version> <stable|beta> <file>...
import { statSync } from "node:fs";
import { basename } from "node:path";
import { sha256File, URL_PREFIX } from "./lib.mjs";

const [version, channel, ...files] = process.argv.slice(2);
if (!version || !channel || !files.length) { console.error("usage: plan-entry.mjs <version> <stable|beta> <file>..."); process.exit(2); }
const tag = `v${version}`;
const entry = {
  version, channel, status: "available", date: "FILL-IN", tag, notes_url: `${URL_PREFIX}tag/${tag}`,
  platform: { os: "windows", arch: "x64", min_os: null }, minimum_upgrade_from: null, mandatory: false, rollback_to: null, revoked_reason: null,
  assets: files.map(f => ({ name: basename(f), kind: "installer", url: `${URL_PREFIX}download/${tag}/${basename(f)}`, size: statSync(f).size, sha256: sha256File(f), sha256_source: "computed locally from the file to be uploaded", code_signed: false })),
};
console.log(JSON.stringify(entry, null, 2));
console.error("DRY RUN: nothing written. Review, set the date, merge into releases/manifest.json by hand.");
