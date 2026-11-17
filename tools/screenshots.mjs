// Dev tool: screenshots of the local pages at 1440 and 390 px (light and dark) into docs/upgrade/screenshots.
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { extname } from "node:path";
const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(existsSync);
const types = { ".html": "text/html", ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json" };
const srv = createServer((q, r) => { const p = q.url === "/" ? "index.html" : q.url.split("?")[0].slice(1);
  if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); r.end(readFileSync(p)); }).listen(0);
mkdirSync("docs/upgrade/screenshots", { recursive: true });
const b = await puppeteer.launch({ executablePath: exe, headless: true });
for (const [name, page] of [["index", "index.html"], ["faq", "faq.html"]]) for (const w of [1440, 390]) for (const dark of [false, true]) {
  const pg = await b.newPage(); await pg.setViewport({ width: w, height: 900 });
  await pg.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }]);
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${page}`, { waitUntil: "networkidle0" });
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: `docs/upgrade/screenshots/${name}-${w}${dark ? "-dark" : ""}.png`, fullPage: true }); await pg.close();
}
await b.close(); srv.close();
