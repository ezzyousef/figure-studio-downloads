// Owner-only, offline. Usage: node tools/sign-manifest.mjs <private-key.pem> [manifest]
// The key file is read once and never stored. Writes <manifest>.sig (base64 Ed25519 over the exact bytes).
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicKey, createPrivateKey } from "node:crypto";
import { signBytes, verifyBytes } from "./lib.mjs";

const [keyFile, manifest = "releases/manifest.json"] = process.argv.slice(2);
if (!keyFile) { console.error("usage: sign-manifest.mjs <private-key.pem> [manifest]"); process.exit(2); }
const pem = readFileSync(keyFile, "utf8"), bytes = readFileSync(manifest);
const sig = signBytes(bytes, pem);
const pub = createPublicKey(createPrivateKey(pem)).export({ type: "spki", format: "pem" });
if (!verifyBytes(bytes, sig, pub)) { console.error("self-check failed"); process.exit(1); }
writeFileSync(manifest + ".sig", sig + "\n");
console.log(`wrote ${manifest}.sig\nPublic key to commit as releases/manifest-public-key.pem:\n${pub}`);
