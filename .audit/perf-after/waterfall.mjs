// Request waterfall of an app open on a throttled phone. usage: node waterfall.mjs <base> <3g|4g> <runs>
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const [BASE, NET, RUNS = "5"] = process.argv.slice(2);
const NETS = { "3g": { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }, "4g": { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 } };
const tok = (await fetch(BASE + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "admin", pw: "pw123456" }) })).headers.get("set-cookie").split(";")[0].split("=")[1];
const b = await chromium.launch(); const rows = [];
for (let r = 0; r < +RUNS; r++) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await ctx.addCookies([{ name: "gs_s", value: tok, url: BASE }]);
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", NETS[NET]); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.goto(BASE + "/"); await p.waitForFunction(() => window.__LIVE, null, { timeout: 120000 });
  rows.push(await p.evaluate(() => { const o = { html: performance.getEntriesByType("navigation")[0].responseEnd }; for (const e of performance.getEntriesByType("resource")) { const k = e.name.replace(location.origin, "").split("?")[0]; if (["/api/me", "/units.json", "/api/sync"].includes(k) && !o[k]) o[k] = [Math.round(e.startTime), Math.round(e.responseEnd)]; } o.html = Math.round(o.html); return o; }));
  await ctx.close();
}
console.log(NET, JSON.stringify(rows));
await b.close();
