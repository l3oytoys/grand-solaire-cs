// Phone-emulation perf harness for Grand Solaire CS (needs the instrumented copy: window.__R render log, window.__E emit log).
// usage: node harness.mjs <base> <mode> [runs]   mode: load | interact | sync | views
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [BASE, MODE, RUNS = "5"] = process.argv.slice(2);
const NETS = {
  "3g": { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }, // Lighthouse mobile ("slow 4G / fast 3G")
  "4g": { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 },     // DevTools "Fast 4G"
  none: null,
};
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const fmt = a => a; // raw values; agg.mjs computes median and range across alternating invocations

async function login() {
  const r = await fetch(BASE + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "admin", pw: "pw123456" }) });
  return r.headers.get("set-cookie").split(";")[0].split("=")[1];
}
const INIT = () => {
  window.__LT = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__LT.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true });
  window.__EV = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__EV.push([e.name, e.startTime, e.duration, e.processingStart - e.startTime, e.processingEnd - e.processingStart]); }).observe({ type: "event", durationThreshold: 16, buffered: true });
  const mo = new MutationObserver(() => { const m = document.getElementById("map"); if (m && m.querySelectorAll("button.c").length > 500 && !window.__MAP) { window.__MAP = performance.now(); } });
  document.addEventListener("DOMContentLoaded", () => mo.observe(document.getElementById("map"), { childList: true, subtree: true }));
};
async function newCtx(browser, token) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addCookies([{ name: "gs_s", value: token, url: BASE }]);
  await ctx.addInitScript(INIT);
  return ctx;
}
async function setup(page, net, cpu = 4) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Performance.enable");
  if (NETS[net]) await cdp.send("Network.emulateNetworkConditions", NETS[net]);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  const reqs = new Map();
  cdp.on("Network.responseReceived", e => { const r = reqs.get(e.requestId) || {}; reqs.set(e.requestId, { ...r, url: e.response.url, status: e.response.status, cache: e.response.fromDiskCache || e.response.fromMemoryCache }); });
  cdp.on("Network.requestServedFromCache", e => { const r = reqs.get(e.requestId) || {}; reqs.set(e.requestId, { ...r, cache: true }); });
  cdp.on("Network.loadingFinished", e => { const r = reqs.get(e.requestId) || {}; reqs.set(e.requestId, { ...r, bytes: e.encodedDataLength }); });
  return { cdp, reqs };
}
async function waitLive(page) {
  await page.waitForFunction(() => window.__LIVE, null, { timeout: 180000 });
  await page.waitForTimeout(300);
  return page.evaluate(() => ({ map: window.__MAP, live: window.__LIVE, emitEnd: window.__E[0][0] + window.__E[0][1], emit0: window.__E[0][1], R: window.__R, LT: window.__LT, nav: performance.getEntriesByType("navigation")[0].responseEnd }));
}
const short = u => u.replace(BASE, "").split("?")[0].replace(/\/api\/blob\/.*/, "/api/blob/*");

async function load(browser, token, net, runs) {
  const out = { cold: { map: [], live: [], bytes: [], lt: [], ltMax: [], heap: [] }, warm: { map: [], live: [], bytes: [], lt: [], ltMax: [] }, byUrl: {}, warmUrl: {} };
  for (let r = 0; r < runs; r++) {
    const ctx = await newCtx(browser, token), page = await ctx.newPage();
    for (const kind of ["cold", "warm"]) {
      const { reqs, cdp } = await setup(page, net);
      if (kind === "cold") await page.goto(BASE + "/", { waitUntil: "commit" }); else await page.reload({ waitUntil: "commit" });
      const m = await waitLive(page);
      await page.waitForTimeout(500);
      const o = out[kind];
      o.map.push(m.map); o.live.push(m.live);
      o.bytes.push([...reqs.values()].reduce((s, x) => s + (x.bytes || 0), 0));
      o.lt.push(m.LT.reduce((s, x) => s + x[1], 0)); o.ltMax.push(Math.max(0, ...m.LT.map(x => x[1])));
      if (kind === "cold") { const mt = await cdp.send("Performance.getMetrics"); o.heap.push(mt.metrics.find(x => x.name === "JSHeapUsedSize").value / 1e6); }
      if (r === 0) { const t = kind === "cold" ? out.byUrl : out.warmUrl; for (const x of reqs.values()) if (x.url) t[short(x.url)] = `${x.status} ${x.bytes} B${x.cache ? " (cache)" : ""}`; }
      if (r === 0) out[kind + "Detail"] = { R: m.R.map(x => x.map(v => typeof v === "number" ? +v.toFixed(0) : v)), LT: m.LT.map(x => x.map(v => +v.toFixed(0))), emit0: +m.emit0.toFixed(0), nav: +m.nav.toFixed(0) };
      await cdp.detach();
    }
    await ctx.close();
  }
  for (const k of ["cold", "warm"]) for (const f of Object.keys(out[k])) out[k][f] = fmt(out[k][f]);
  return out;
}

async function quiet(page) {
  let last = -1;
  for (let q = 0; q < 60; q++) { await page.waitForTimeout(1000); const n = await page.evaluate(() => window.__R.length * 1e6 + window.__LT.length); if (n === last && q >= 2) return; last = n; }
  throw new Error("page never went quiet");
}
async function interact(browser, token, net, runs) {
  const res = { openUnit: [], openUnitLT: [], openItem: [], openItemLT: [], tapDone: [], tapDoneLT: [], tapRenders: [], tapRenderMs: [] };
  for (let r = 0; r < runs; r++) {
    const ctx = await newCtx(browser, token), page = await ctx.newPage();
    await setup(page, net); await page.goto(BASE + "/"); await waitLive(page); await page.waitForTimeout(1000);
    const step = async (sel, key) => {
      await page.evaluate(() => { window.__LT.length = 0; window.__EV.length = 0; window.__R.length = 0; });
      const t0 = await page.evaluate(() => performance.now());
      await page.locator(sel).first().click();
      await quiet(page);
      const m = await page.evaluate(t0 => ({ ev: window.__EV.filter(e => e[0] === "click" && e[1] >= t0 - 50), LT: window.__LT, R: window.__R }), t0);
      res[key].push(Math.max(0, ...m.ev.map(e => e[2]))); res[key + "LT"].push(m.LT.reduce((s, x) => s + x[1], 0));
      return m;
    };
    const cell = ((+process.env.RUNIDX || 0) * 37 + 11) % 2000;
    await step(`#map button.c >> nth=${cell}`, "openUnit");
    await step("#unit button.it", "openItem");
    let m = await step('#sheet button[data-st="1"]', "tapDone");
    if (!m.R.length) { res.tapDone.pop(); res.tapDoneLT.pop(); m = await step('#sheet button[data-st="w"]', "tapDone"); }
    res.tapRenders.push(m.R.filter(x => !x[2]).length); res.tapRenderMs.push(m.R.filter(x => !x[2]).reduce((s, x) => s + x[1], 0));
    if (r === 0) res.tapDetail = { R: m.R.map(x => x.map(v => typeof v === "number" ? +v.toFixed(0) : v)), LT: m.LT.map(x => x.map(v => +v.toFixed(0))) };
    await ctx.close();
  }
  for (const k of Object.keys(res)) if (!k.endsWith("Detail")) res[k] = fmt(res[k]);
  return res;
}

async function sync(browser, token, net, runs) {
  // another user taps one checklist item; this phone picks it up on its next 15 s poll
  const ctx = await newCtx(browser, token), page = await ctx.newPage();
  await setup(page, net); await page.goto(BASE + "/"); await waitLive(page);
  const res = { emit: [], render: [], renders: [], docs: [], idleEmits: 0 };
  await page.evaluate(() => { window.__R.length = 0; window.__E.length = 1; });
  await page.waitForTimeout(31000); // two idle polls
  res.idleEmits = await page.evaluate(() => window.__E.length - 1);
  res.idleRenders = await page.evaluate(() => window.__R.length);
  for (let r = 0; r < runs; r++) {
    await page.evaluate(() => { window.__R.length = 0; window.__E.length = 0; });
    await fetch(BASE + "/api/doc/r2/u" + (601 + r), { method: "PUT", headers: { cookie: "gs_s=" + token, "content-type": "application/json" }, body: JSON.stringify({ b: "1".repeat(29), e: {}, c: false, d: "", by: "Kob", at: Date.now() }) });
    await page.waitForFunction(() => window.__E.length > 0 && window.__E.some(e => e[2] > 0), null, { timeout: 40000 });
    await page.waitForTimeout(200);
    const m = await page.evaluate(() => ({ E: window.__E.filter(e => e[2] > 0), R: window.__R.filter(x => !x[2]) }));
    res.emit.push(m.E[0][1]); res.docs.push(m.E[0][3]); res.renders.push(m.R.length); res.render.push(m.R.reduce((s, x) => s + x[1], 0));
  }
  const c2 = await page.context().newCDPSession(page); await c2.send("Performance.enable"); const mt = await c2.send("Performance.getMetrics");
  res.heapAfter = (mt.metrics.find(x => x.name === "JSHeapUsedSize").value / 1e6).toFixed(1) + " MB";
  for (const k of ["emit", "render", "renders", "docs"]) res[k] = fmt(res[k]);
  await ctx.close();
  return res;
}

async function views(browser, token, net, runs) {
  const res = { mapRender: [], itemTab: [], dashTab: [], fixTab: [] };
  for (let r = 0; r < runs; r++) {
    const ctx = await newCtx(browser, token), page = await ctx.newPage();
    await setup(page, net); await page.goto(BASE + "/"); await waitLive(page); await page.waitForTimeout(800);
    const tab = async (id, key) => {
      await page.evaluate(() => { window.__R.length = 0; window.__LT.length = 0; });
      const d = await page.evaluate(id => { const t = performance.now(); document.getElementById(id).click(); return performance.now() - t; }, id);
      await page.waitForTimeout(800); res[key].push(d);
    };
    // full render() in map view, forced via the same path a sync change takes
    await tab("tItem", "itemTab");
    await tab("tDash", "dashTab");
    await tab("tFix", "fixTab");
    await tab("tMap", "mapRender");
    await ctx.close();
  }
  for (const k of Object.keys(res)) res[k] = fmt(res[k]);
  return res;
}

const token = await login();
const browser = await chromium.launch();
const net = process.argv[5] || "4g";
const fn = { load, interact, sync, views }[MODE];
console.log(JSON.stringify({ mode: MODE, net, cpu: "4x", result: await fn(browser, token, net, +RUNS) }, null, 1));
await browser.close();
