// Check the prototype renders the same DOM as the baseline: map, one unit, the by-item tab, the fix tab.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch();
async function snap(base) {
  const tok = (await fetch(base + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "admin", pw: "pw123456" }) })).headers.get("set-cookie").split(";")[0].split("=")[1];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await ctx.addCookies([{ name: "gs_s", value: tok, url: base }]);
  const p = await ctx.newPage(); await p.goto(base + "/"); await p.waitForFunction(() => window.__LIVE, null, { timeout: 120000 }); await p.waitForTimeout(300);
  const o = { map: await p.innerHTML("#map") };
  for (const n of [300, 700, 1500]) { await p.locator(`#map button.c >> nth=${n}`).click(); await p.waitForTimeout(300); o["unit" + n] = (await p.innerHTML("#unit")).replace(/\d+ (นาที|ชม\.|วัน)[^<]*/g, "");
  await p.evaluate(() => document.getElementById("back").click()); await p.waitForTimeout(300); }
  await p.evaluate(() => document.getElementById("tItem").click()); await p.waitForTimeout(300); o.item = await p.innerHTML("#vItem");
  await p.evaluate(() => document.getElementById("tFix").click()); await p.waitForTimeout(300); o.fix = await p.innerHTML("#vFix");
  await ctx.close(); return o;
}
const a = await snap(process.argv[2]), c = await snap(process.argv[3]);
for (const k of Object.keys(a)) console.log(k, a[k].length, c[k].length, a[k] === c[k].replaceAll("/api/thumb/", "/api/blob/") ? "SAME" : "DIFF");
await b.close();
