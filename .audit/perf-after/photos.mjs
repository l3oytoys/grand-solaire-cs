// Bytes of photo traffic when a phone scrolls the Fix list (thumbnails are 56-76 CSS px). usage: node photos.mjs <base>
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2];
const tok = (await fetch(BASE + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "admin", pw: "pw123456" }) })).headers.get("set-cookie").split(";")[0].split("=")[1];
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "gs_s", value: tok, url: BASE }]);
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable");
const img = new Map(); cdp.on("Network.responseReceived", e => { if (/\/api\/(blob|thumb)\//.test(e.response.url)) img.set(e.requestId, { url: e.response.url, cache: e.response.fromDiskCache || e.response.fromMemoryCache }); });
cdp.on("Network.loadingFinished", e => { const x = img.get(e.requestId); if (x) x.bytes = e.encodedDataLength; });
await p.goto(BASE + "/"); await p.waitForFunction(() => window.__LIVE, null, { timeout: 120000 });
await p.evaluate(() => document.getElementById("tFix").click()); await p.waitForTimeout(1000);
const screens = []; let y = 0; const H = await p.evaluate(() => document.body.scrollHeight);
for (let s = 0; s < 10; s++) { y += 844; await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(700); const v = [...img.values()]; screens.push([v.length, v.reduce((a, x) => a + (x.bytes || 0), 0)]); }
const thumbs = await p.evaluate(() => [...document.querySelectorAll("#vFix img[src*=\"/api/\"]")].slice(0, 3).map(i => [i.clientWidth, i.naturalWidth, i.naturalHeight]));
const v = [...img.values()];
console.log(JSON.stringify({ pageHeight: H, fixImgs: await p.evaluate(() => document.querySelectorAll("#vFix img[src*=\"/api/\"]").length), afterScreens: screens, uniqueUrls: new Set(v.map(x => x.url)).size, requests: v.length, bytes: v.reduce((a, x) => a + (x.bytes || 0), 0), thumbs }));
await b.close();
