// Headless Edge/Chrome: axe WCAG 2.2 AA (light and dark), 360 px overflow, CSP violations, zero external requests, keyboard.
import puppeteer from "puppeteer-core";
import { readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";

const axeSrc = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const exe = [process.env.CHROME_PATH, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => p && existsSync(p));
if (!exe) { console.error("SKIP: no local Chromium-based browser found"); process.exit(0); }
const types = { ".html": "text/html", ".css": "text/css", ".json": "application/json" };
const srv = createServer((q, r) => {
  const p = q.url === "/" ? "index.html" : q.url.split("?")[0].slice(1);
  if (!existsSync(p)) { r.writeHead(404); return r.end("not found"); }
  r.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); r.end(readFileSync(p));
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}`;
let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error("FAIL:", m); } };
const browser = await puppeteer.launch({ executablePath: exe, headless: true });

for (const path of ["/index.html", "/faq.html"]) for (const dark of [false, true]) for (const width of [360, 1280]) {
  const pg = await browser.newPage();
  await pg.setViewport({ width, height: 800 });
  await pg.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }]);
  const external = [], csp = [];
  await pg.setRequestInterception(true);
  pg.on("request", r => { if (!r.url().startsWith(base) && !r.url().startsWith("data:")) { external.push(r.url()); r.abort(); } else r.continue(); });
  pg.on("console", m => /Content Security Policy/i.test(m.text()) && csp.push(m.text()));
  await pg.evaluateOnNewDocument(axeSrc);
  await pg.goto(base + path, { waitUntil: "load" });
  const res = await pg.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }));
  const tag = `${path} ${width}px dark=${dark}`;
  ok(res.violations.length === 0, `axe ${tag}: ${res.violations.map(v => v.id + ":" + v.nodes.length).join(",")}`);
  const w = await pg.evaluate(() => document.documentElement.scrollWidth);
  ok(w <= width, `no horizontal overflow ${tag}: scrollWidth ${w}`);
  ok(csp.length === 0, `no CSP violations ${tag}: ${csp}`);
  ok(external.length === 0, `no external requests ${tag}: ${external}`);
  if (width === 360 && !dark) {
    await pg.keyboard.press("Tab");
    ok(await pg.evaluate(() => document.activeElement.className) === "skip", `${path}: first Tab stop is the skip link`);
    const small = await pg.evaluate(() => [...document.querySelectorAll("a")].filter(a => { const r = a.getBoundingClientRect(); return r.height < 24 && getComputedStyle(a).display !== "inline"; }).length);
    ok(small === 0, `${path}: block links meet 24px target size`);
  }
  await pg.close();
}
await browser.close(); srv.close();
console.log(`browser (${exe.split("/").pop()}): ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
