// Static checks: metadata, CSP, no tracking, official links only, page matches manifest, README links. No dependencies.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { URL_PREFIX } from "../tools/lib.mjs";

let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error("FAIL:", m); } };
const read = f => readFileSync(f, "utf8");
const manifest = JSON.parse(read("releases/manifest.json"));
const pages = ["index.html", "faq.html"];
const REPO = "https://github.com/ezzyousef/figure-studio-downloads";
const stable = manifest.releases.find(r => r.version === manifest.channels.stable.latest);
const asset = stable.assets[0];

for (const f of [...pages, "style.css", "README.md", "docs/RELEASE_PROCESS.md"]) ok(existsSync(f), `${f} exists`);
for (const f of pages) {
  const h = read(f);
  ok(/<html lang="en"/.test(h), `${f}: lang`);
  ok(/<title>[^<]{3,}<\/title>/.test(h), `${f}: title`);
  ok(/name="viewport"/.test(h), `${f}: viewport`);
  ok(/<meta name="description" content="[^"]{20,}"/.test(h), `${f}: description`);
  ok(/Content-Security-Policy/.test(h) && /default-src 'none'/.test(h) && /style-src 'self'/.test(h) && /form-action 'none'/.test(h) && /base-uri 'none'/.test(h), `${f}: strict CSP meta`);
  ok(!/script-src/.test(h) || /script-src 'none'/.test(h), `${f}: scripts not permitted`);
  ok(/name="referrer" content="no-referrer"/.test(h), `${f}: referrer policy`);
  ok(!/<script/i.test(h), `${f}: no script element at all`);
  ok(!/\sstyle=|<style/.test(h), `${f}: no inline style`);
  ok(!/\son[a-z]+=/i.test(h), `${f}: no inline event handlers`);
  ok(/<main/.test(h) && (h.match(/<h1/g) || []).length === 1, `${f}: main landmark and one h1`);
  ok(/class="skip"/.test(h), `${f}: skip link`);
  ok(!/<(img|iframe|embed|object|video|audio|form|link\b[^>]*rel="(stylesheet|preload|prefetch))[^>]*(src|href)="https?:/i.test(h), `${f}: no third-party resource`);
  ok(!/google-analytics|googletagmanager|gtag|plausible|matomo|hotjar|facebook|doubleclick|segment\.com|cdn\./i.test(h), `${f}: no tracker or CDN names`);
  for (const m of h.matchAll(/<a\b[^>]*href="(https?:[^"]+)"[^>]*>/g)) {
    ok(m[1].startsWith(REPO) || m[1].startsWith("https://github.com/ezzyousef/"), `${f}: external link stays on the owner's GitHub: ${m[1]}`);
    ok(/rel="[^"]*noopener/.test(m[0]), `${f}: noopener ${m[1]}`);
  }
  for (const m of h.matchAll(/(?:src|href)="(?!https?:|#|mailto:)([^"]+)"/g)) ok(existsSync(m[1].split("#")[0] || f), `${f}: local ref ${m[1]} resolves`);
  for (const m of h.matchAll(/href="#([^"]+)"/g)) ok(h.includes(`id="${m[1]}"`), `${f}: anchor #${m[1]} exists`);
}
const css = read("style.css");
ok(!/url\(\s*["']?https?:/.test(css) && !/@import/.test(css), "css loads nothing remote");

// Both pages must agree with the manifest: every hash, byte count, MiB size and download anchor.
const allAssets = manifest.releases.flatMap(r => r.assets);
const idx = read("index.html");
const fq = read("faq.html");
for (const [f, h] of [["index.html", idx], ["faq.html", fq]]) {
  for (const m of h.matchAll(/\b[0-9a-f]{64}\b/g)) ok(allAssets.some(a => a.sha256 === m[0]), `${f}: hash is in the manifest: ${m[0]}`);
  for (const m of h.matchAll(/\b[0-9a-fA-F]{40,}\b/g)) ok(allAssets.some(a => a.sha256 === m[0]), `${f}: no other long hex string: ${m[0]}`);
  for (const m of h.matchAll(/([\d,]{6,}) bytes/g)) ok(allAssets.some(a => a.size === Number(m[1].replace(/,/g, ""))), `${f}: displayed byte count ${m[1]} is in the manifest`);
  for (const m of h.matchAll(/([\d.]+) MiB/g)) ok(allAssets.some(a => (a.size / 1048576).toFixed(1) === m[1]), `${f}: displayed MiB ${m[1]} matches a manifest size`);
  for (const m of h.matchAll(/href="([^"]+)"/g)) {
    if (/\/releases\/download\//.test(m[1]) || /\.(exe|msi|zip|7z)$/i.test(m[1])) ok(allAssets.some(a => a.url === m[1]), `${f}: download link is an official manifest asset: ${m[1]}`);
    if (/^https?:/.test(m[1])) ok(m[1] === REPO || m[1].startsWith(REPO + "/"), `${f}: link stays in this repository: ${m[1]}`);
  }
}
ok(idx.includes(asset.sha256), "index shows the manifest SHA-256");
ok(idx.includes(asset.url), "index links the official asset URL");
ok(idx.includes(asset.name), "index names the asset");
ok(idx.includes(stable.notes_url), "index links the official release page");
ok(idx.includes(stable.version) && idx.includes(stable.date), "index shows the stable version and date");
ok(idx.includes((asset.size / 1048576).toFixed(1) + " MiB") && idx.includes(asset.size.toLocaleString("en-US") + " bytes"), "index shows size in MiB and exact bytes");
ok(!/2\.3\.0/.test(idx) || /not released/i.test(idx), "page does not present 2.3.0 as released");
ok(/SmartScreen/.test(idx) && (asset.code_signed ? true : /not signed/i.test(idx)), "unsigned installer and SmartScreen stated");
ok(asset.code_signed || (/Get-AuthenticodeSignature/.test(idx) && /NotSigned/.test(idx) && idx.includes((asset.code_signed_source.match(/\d{4}-\d{2}-\d{2}/) || ["no date"])[0])), "unsigned claim names its evidence (Get-AuthenticodeSignature, NotSigned, date)");
ok(/matching checksum proves[^.]*file that was published[.] It does not prove that the software is safe/i.test(idx), "page says a checksum does not prove safety");
ok(/Windows 10 x64 not yet verified/.test(idx) && /end of standard support/.test(idx) && !/Windows 10[^.]*\bis supported/i.test(idx), "Windows 10 not claimed, end of support noted");
ok(/\[support email — to be confirmed by the owner\]/.test(fq) && !/@[a-z0-9-]+\.[a-z]{2,}/i.test(idx + fq), "support email is a placeholder, no address invented");
ok(/Never post a licence key/.test(idx) && /Never post a licence key/.test(fq), "warning not to post licence keys on both pages");
ok(idx.includes(REPO + "/issues") && fq.includes(REPO + "/issues"), "both pages link GitHub Issues");
ok(/cannot be switched off remotely/.test(fq) && /uninstall/.test(fq), "faq states licence transfer steps and no remote revocation");
ok(/Windows/.test(idx) && /64-bit/.test(idx), "OS requirement stated");
ok(/privacy/i.test(idx) && /licen[cs]e/i.test(idx), "licence and privacy notes present");
ok(/Get-FileHash/.test(idx), "verification instructions present");
ok(/manifest is not signed/i.test(idx) === !existsSync("releases/manifest.json.sig"), "page signature claim matches presence of a signature file");
ok(!/full notes/i.test(idx), "no overstated 'full notes' link label");

const faq = fq;
for (const w of ["activation", "device", "migrat", "support", "private key", "projects"]) ok(new RegExp(w, "i").test(faq), `faq covers ${w}`);

// README: every link is https and on the owner's GitHub; no secrets or key material anywhere.
const readme = read("README.md");
for (const m of readme.matchAll(/\]\((https?:[^)]+)\)/g)) ok(m[1].startsWith("https://github.com/ezzyousef/"), `README link official: ${m[1]}`);
function walk(d) { return readdirSync(d).flatMap(n => { if ([".git", "node_modules"].includes(n)) return []; const p = d + "/" + n; return statSync(p).isDirectory() ? walk(p) : [p]; }); }
for (const f of walk(".").filter(f => !f.includes("package-lock") && !/\.(png|ico)$/.test(f))) {
  const t = read(f);
  ok(!/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/.test(t), `${f}: no private key block`);
  ok(!/ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}/.test(t), `${f}: no token pattern`);
}
ok(!walk(".").some(f => /\.(exe|msi|zip|7z|pem|key)$/i.test(f) && !f.endsWith("manifest-public-key.pem")), "no installers or key files committed (assets live in GitHub Releases)");

// Private keys: ignore rules exist and nothing key-like is tracked.
const gi = read(".gitignore");
for (const rule of ["*.pem", "*key*.pem", "*.key", "manifest-key*"]) ok(gi.split(/\r?\n/).includes(rule), `.gitignore has ${rule}`);
ok(gi.split(/\r?\n/).includes("!releases/manifest-public-key.pem"), ".gitignore allows only the public key file");
const tracked = spawnSync("git", ["ls-files"], { encoding: "utf8" }).stdout.split(/\r?\n/).filter(Boolean);
for (const f of tracked) {
  ok(!/\.key$|manifest-key/i.test(f) && (!/\.pem$/i.test(f) || f === "releases/manifest-public-key.pem"), `tracked file is not a key file: ${f}`);
  if (existsSync(f) && !/\.(png|woff2)$/.test(f)) ok(!/PRIVATE KEY-----/.test(read(f)) || f === "tests/static.test.mjs", `tracked file holds no private key: ${f}`);
}
ok(/outside the (repository|checkout)/i.test(read("docs/RELEASE_PROCESS.md")) && !/-out manifest-key\.pem/.test(read("docs/RELEASE_PROCESS.md")), "release process puts the private key outside the checkout");

// Workflow: least privilege, no deploy, no secrets.
const wf = existsSync(".github/workflows/check.yml") ? read(".github/workflows/check.yml") : "";
ok(/permissions:\s*\n\s*contents: read/.test(wf), "workflow has read-only permissions");
ok(!/secrets\.|pages: write|deploy|gh release|upload-artifact/i.test(wf), "workflow has no secrets, deploy, or release step");
ok(/verify:online/.test(wf), "workflow checks release assets online");
ok(URL_PREFIX.startsWith(REPO), "url prefix is this repository's releases");
console.log(`static: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
