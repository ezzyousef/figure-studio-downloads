// Shared helpers: manifest validation and detached Ed25519 signature checks. No dependencies.
import { createHash, createPublicKey, createPrivateKey, sign, verify } from "node:crypto";
import { readFileSync } from "node:fs";

export const URL_PREFIX = "https://github.com/ezzyousef/figure-studio-downloads/releases/";
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;
const SHA256 = /^[0-9a-f]{64}$/;
const STATUS = ["available", "revoked", "withdrawn"];

export const sha256File = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** Returns a list of problems; empty means the manifest is well formed. */
export function validateManifest(m) {
  const e = [];
  if (m.schema !== "figure-studio-release-manifest/1") e.push("schema must be figure-studio-release-manifest/1");
  if (!Array.isArray(m.releases) || !m.releases.length) return [...e, "releases must be a non-empty array"];
  const seen = new Set();
  for (const r of m.releases) {
    const id = `release ${r.version}`;
    if (!SEMVER.test(r.version || "")) e.push(`${id}: version is not semver`);
    if (seen.has(r.version)) e.push(`${id}: duplicate`);
    seen.add(r.version);
    if (!["stable", "beta"].includes(r.channel)) e.push(`${id}: channel must be stable or beta`);
    if (!STATUS.includes(r.status)) e.push(`${id}: status must be one of ${STATUS}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || "")) e.push(`${id}: date must be YYYY-MM-DD`);
    if (r.tag !== `v${r.version}`) e.push(`${id}: tag must be v${r.version}`);
    if (!(r.notes_url || "").startsWith(URL_PREFIX)) e.push(`${id}: notes_url must be an official GitHub release URL`);
    if (r.status !== "available" && !r.revoked_reason) e.push(`${id}: a revoked/withdrawn release needs revoked_reason`);
    if (r.rollback_to != null && !m.releases.some(x => x.version === r.rollback_to && x.status === "available")) e.push(`${id}: rollback_to must name an available release`);
    if (!Array.isArray(r.assets) || !r.assets.length) e.push(`${id}: no assets`);
    for (const a of r.assets || []) {
      const an = `${id} asset ${a.name}`;
      if (!a.name || /[\\/]/.test(a.name)) e.push(`${an}: bad name`);
      if (a.url !== `${URL_PREFIX}download/${r.tag}/${a.name}`) e.push(`${an}: url must be the official release download URL for ${r.tag}`);
      if (!SHA256.test(a.sha256 || "")) e.push(`${an}: sha256 must be 64 lowercase hex characters`);
      if (!Number.isInteger(a.size) || a.size <= 0) e.push(`${an}: size must be a positive integer`);
      if (typeof a.code_signed !== "boolean") e.push(`${an}: code_signed must be true or false`);
    }
  }
  for (const [ch, v] of Object.entries(m.channels || {})) {
    if (v.latest == null) continue;
    const r = m.releases.find(x => x.version === v.latest);
    if (!r) e.push(`channel ${ch}: latest ${v.latest} not in releases`);
    else if (r.channel !== ch) e.push(`channel ${ch}: latest ${v.latest} is on channel ${r.channel}`);
    else if (r.status !== "available") e.push(`channel ${ch}: latest ${v.latest} is ${r.status}`);
  }
  return e;
}

/** Detached Ed25519 signature over the exact manifest bytes (base64). */
export function signBytes(bytes, privateKeyPem) {
  return sign(null, bytes, createPrivateKey(privateKeyPem)).toString("base64");
}
export function verifyBytes(bytes, sigB64, publicKeyPem) {
  try { return verify(null, bytes, createPublicKey(publicKeyPem), Buffer.from(sigB64.trim(), "base64")); }
  catch { return false; }
}
