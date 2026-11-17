// Manifest dry-run tests: validation, tamper detection, signature round trip with a throwaway key, plan-entry. Offline.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateKeyPairSync } from "node:crypto";
import { spawnSync } from "node:child_process";
import { validateManifest, signBytes, verifyBytes, sha256File } from "../tools/lib.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error("FAIL:", m); } };
const raw = readFileSync("releases/manifest.json");
const base = JSON.parse(raw.toString("utf8"));
const clone = () => structuredClone(base);
const has = (m, re) => validateManifest(m).some(p => re.test(p));

ok(validateManifest(base).length === 0, `shipped manifest valid: ${validateManifest(base)}`);
{ const m = clone(); m.releases[0].assets[0].url = "https://example.com/x.exe"; ok(has(m, /official release download URL/), "foreign host refused"); }
{ const m = clone(); m.releases[0].assets[0].url = m.releases[0].assets[0].url.replace("/v2.2.0/", "/v9.9.9/"); ok(has(m, /official release download URL/), "wrong tag in url refused"); }
{ const m = clone(); m.releases[0].assets[0].sha256 = "ABC"; ok(has(m, /sha256/), "bad hash refused"); }
{ const m = clone(); m.releases[0].assets[0].sha256 = m.releases[0].assets[0].sha256.toUpperCase(); ok(has(m, /sha256/), "uppercase hash refused (one canonical form)"); }
{ const m = clone(); m.releases[0].version = "2.2"; ok(has(m, /semver/), "non-semver refused"); }
{ const m = clone(); m.releases[0].status = "revoked"; ok(has(m, /revoked_reason/), "revoked needs a reason"); ok(has(m, /latest 2\.2\.0 is revoked/), "revoked release cannot be channel latest"); }
{ const m = clone(); m.releases[0].rollback_to = "1.0.0"; ok(has(m, /rollback_to/), "rollback to unknown release refused"); }
{ const m = clone(); m.channels.stable.latest = "3.0.0"; ok(has(m, /not in releases/), "latest must exist"); }
{ const m = clone(); m.releases[0].assets[0].size = 0; ok(has(m, /size/), "zero size refused"); }
{ const m = clone(); delete m.releases[0].assets[0].code_signed; ok(has(m, /code_signed/), "code_signed must be stated"); }
{ const m = clone(); m.releases.push(structuredClone(m.releases[0])); ok(has(m, /duplicate/), "duplicate version refused"); }
{ const m = clone(); m.releases[0].version = "2.3.0"; m.releases[0].tag = "v2.3.0"; ok(!m.channels.stable.latest.startsWith("2.3"), "2.3.0 is not claimed as latest"); }
ok(!/2\.3\.0/.test(raw.toString("utf8")), "manifest never mentions unreleased 2.3.0");

// Signature round trip with a throwaway key generated here (never a real key).
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const pubPem = publicKey.export({ type: "spki", format: "pem" }), privPem = privateKey.export({ type: "pkcs8", format: "pem" });
const sig = signBytes(raw, privPem);
ok(verifyBytes(raw, sig, pubPem), "valid signature verifies");
ok(!verifyBytes(Buffer.concat([raw, Buffer.from(" ")]), sig, pubPem), "tampered manifest fails");
const other = generateKeyPairSync("ed25519").publicKey.export({ type: "spki", format: "pem" });
ok(!verifyBytes(raw, sig, other), "wrong key fails");
ok(!verifyBytes(raw, "not-base64!!", pubPem), "garbage signature fails without throwing");

// CLI dry runs in a temp dir; tools run from the repo root.
const dir = mkdtempSync(join(tmpdir(), "fsd-"));
try {
  const mp = join(dir, "manifest.json");
  writeFileSync(mp, raw);
  const keyFile = join(dir, "k.pem"); writeFileSync(keyFile, privPem);
  const s = spawnSync("node", ["tools/sign-manifest.mjs", keyFile, mp], { encoding: "utf8" });
  ok(s.status === 0, `sign tool ran: ${s.stderr}`);
  ok(!s.stdout.includes("PRIVATE KEY"), "sign tool never prints the private key");
  const v = spawnSync("node", ["tools/verify-manifest.mjs", "--manifest", mp, "--require-signature"], { encoding: "utf8" });
  ok(v.status !== 0 && /no signature or public key/.test(v.stderr), "required signature fails when no public key is committed");
  const unsigned = spawnSync("node", ["tools/verify-manifest.mjs"], { encoding: "utf8" });
  ok(unsigned.status === 0 && /NOT SIGNED/.test(unsigned.stdout), "shipped manifest verifies and says it is unsigned");

  const art = join(dir, "FigureStudio-9.9.9-test-Setup.exe"); writeFileSync(art, "hello");
  const p = spawnSync("node", ["tools/plan-entry.mjs", "9.9.9", "beta", art], { encoding: "utf8" });
  const entry = JSON.parse(p.stdout);
  ok(entry.assets[0].sha256 === sha256File(art) && entry.assets[0].sha256 === "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824", "plan-entry hashes the real bytes (known SHA-256 of 'hello')");
  ok(entry.assets[0].size === 5 && entry.assets[0].url.startsWith("https://github.com/ezzyousef/figure-studio-downloads/releases/download/v9.9.9/"), "plan-entry builds the official URL");
  ok(raw.equals(readFileSync("releases/manifest.json")), "plan-entry wrote nothing to the manifest");
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log(`manifest: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
