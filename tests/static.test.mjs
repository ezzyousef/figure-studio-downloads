// Static checks: metadata, CSP, no tracking, official links only, page matches manifest, README links. No dependencies.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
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

// Page must agree with the manifest, and may not invent a hash.
const idx = read("index.html");
ok(idx.includes(asset.sha256), "index shows the manifest SHA-256");
const hashes = [...idx.matchAll(/\b[0-9a-f]{64}\b/g)].map(m => m[0]);
ok(hashes.length > 0 && hashes.every(x => manifest.releases.some(r => r.assets.some(a => a.sha256 === x))), "every hash on the page is in the manifest");
ok(idx.includes(asset.url), "index links the official asset URL");
ok(idx.includes(asset.name), "index names the asset");
ok(idx.includes(stable.notes_url), "index links the official release notes");
ok(idx.includes(`Version ${stable.version}`) || idx.includes(stable.version), "index shows the stable version");
ok(idx.includes(stable.date), "index shows the release date");
ok(idx.includes((asset.size / 1048576).toFixed(1) + " MiB"), "index size matches manifest bytes");
for (const a of idx.matchAll(/href="(https:\/\/github\.com\/ezzyousef\/figure-studio-downloads\/releases\/download\/[^"]+)"/g))
  ok(manifest.releases.some(r => r.assets.some(x => x.url === a[1])), `download link is in the manifest: ${a[1]}`);
ok(!/2\.3\.0/.test(idx) || /not released/i.test(idx), "page does not present 2.3.0 as released");
ok(/SmartScreen/.test(idx) && (asset.code_signed ? true : /not (digitally )?signed|unsigned/i.test(idx)), "unsigned installer and SmartScreen stated honestly");
ok(/Windows/.test(idx) && /64-bit/.test(idx), "OS requirement stated");
ok(/privacy/i.test(idx) && /licen[cs]e/i.test(idx), "licence and privacy notes present");
ok(/Get-FileHash/.test(idx), "verification instructions present");
ok(/not\b[^.]*\bsign(ed)?\b[^.]*manifest|manifest[^.]*not\b[^.]*signed|manifest[^.]*unsigned/i.test(idx) === !existsSync("releases/manifest.json.sig"), "page signature claim matches presence of a signature file");

const faq = read("faq.html");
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

// Workflow: least privilege, no deploy, no secrets.
const wf = existsSync(".github/workflows/check.yml") ? read(".github/workflows/check.yml") : "";
ok(/permissions:\s*\n\s*contents: read/.test(wf), "workflow has read-only permissions");
ok(!/secrets\.|pages: write|deploy|gh release|upload-artifact/i.test(wf), "workflow has no secrets, deploy, or release step");
ok(/verify:online/.test(wf), "workflow checks release assets online");
ok(URL_PREFIX.startsWith(REPO), "url prefix is this repository's releases");
console.log(`static: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
