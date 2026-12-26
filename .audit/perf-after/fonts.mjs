// Cold open on 3G at 4x CPU: when the last web font file has arrived, from CDP network events, relative to the page request.
// usage: node fonts.mjs <base>
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2];
const tok = (await fetch(BASE + "/api/login", { method: "POST", body: JSON.stringify({ id: "admin", pw: "pw123456" }) })).headers.get("set-cookie").split(";")[0].split("=")[1];
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }); await ctx.addCookies([{ name: "gs_s", value: tok, url: BASE }]);
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const req = new Map(); let t0 = null, errors = 0;
cdp.on("Network.requestWillBeSent", e => { if (t0 === null) t0 = e.timestamp; req.set(e.requestId, { url: e.request.url, start: e.timestamp }); });
cdp.on("Network.loadingFinished", e => { const r = req.get(e.requestId); if (r) r.end = e.timestamp; });
cdp.on("Network.loadingFailed", e => { const r = req.get(e.requestId); if (r && /fonts\.g/.test(r.url)) errors++; });
await p.goto(BASE + "/");
const t1 = Date.now(); while (Date.now() - t1 < 60000) { const w = [...req.values()].filter(r => r.url.includes(".woff2")); if (w.length >= 3 && w.every(r => r.end)) break; await p.waitForTimeout(250); }
await p.waitForTimeout(1000);
const ms = t => Math.round((t - t0) * 1000), f = [...req.values()].filter(r => /fonts\.g/.test(r.url)), w = f.filter(r => r.url.includes(".woff2"));
console.log(JSON.stringify({ css: ms(f.find(r => r.url.includes("css2")).end), firstWoff2Start: ms(Math.min(...w.map(r => r.start))), lastWoff2: ms(Math.max(...w.map(r => r.end))), woff2: w.length, errors }));
await b.close();
