// Proves the incremental map update draws the same map as a full redraw, after teammates' changes arrive by poll,
// on a phone (map hidden behind the open unit, then shown again) and on a desktop (map beside the unit).
// usage: node eqmap.mjs <base>   (instrumented tree: window.__fullMap, __R, __LIVE)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2];
const cookie = (await fetch(BASE + "/api/login", { method: "POST", body: JSON.stringify({ id: "admin", pw: "pw123456" }) })).headers.get("set-cookie").split(";")[0];
const api = (m, p, b) => fetch(BASE + p, { method: m, headers: { cookie, "content-type": "application/json" }, body: b && JSON.stringify(b) }).then(r => { if (!r.ok) throw new Error(m + " " + p + " " + r.status); return r.json(); });
const units = await (await fetch(BASE + "/units.json", { headers: { cookie } })).json(), key = u => "u" + u.replace(/[^0-9A-Za-z]+/g, "-");
const b = await chromium.launch(); let n = 0, fails = 0;
async function poll(p) { const r0 = await p.evaluate(() => window.__R.length); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForFunction(r0 => window.__R.length > r0, r0, { timeout: 30000 }); await p.waitForTimeout(300); }
async function teammate(j) { const u = units[(j * 97) % units.length][0]; n++;
  await api("PUT", "/api/doc/r2/" + key(u), { b: (j % 2 ? "1" : "x").repeat(29), e: {}, c: false, d: "", by: "Kob", at: Date.now() });
  await api("PUT", "/api/doc/issues/ieq" + Date.now().toString(36) + j, { k: key(units[(j * 131) % units.length][0]), u: "x", i: 3, st: "open", t: "eq check", team: "", tr: "ot", due: "", ph: [], ph2: [], by: "Kob", at: Date.now() }); }
async function same(p, what) {
  const r = await p.evaluate(() => { const m = document.getElementById("map"), a = m.innerHTML, k = m.children.length; window.__fullMap(); return [a === m.innerHTML, a.length, k]; });
  console.log(what, r[0] ? "SAME" : "DIFF", r[1], "chars", r[2], "floors"); if (!r[0]) fails++;
}
for (const [name, opts] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ["desktop", { viewport: { width: 1200, height: 900 } }]]) {
  const ctx = await b.newContext(opts); await ctx.addCookies([{ name: "gs_s", value: cookie.split("=")[1], url: BASE }]);
  const p = await ctx.newPage(); await p.goto(BASE + "/"); await p.waitForFunction(() => window.__LIVE, null, { timeout: 120000 }); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__MUT = 0; new MutationObserver(l => { for (const x of l) window.__MUT += x.addedNodes.length; }).observe(document.getElementById("map"), { childList: true }); });
  for (let j = 0; j < 3; j++) { await teammate(j + (name === "phone" ? 0 : 10)); await poll(p); }
  console.log(name, "floors replaced by 3 polls (6 changed units):", await p.evaluate(() => window.__MUT));
  await same(p, name + " after polls:");
  await p.locator("#map button.c >> nth=900").click(); await p.waitForTimeout(500);
  await p.evaluate(() => window.__MUT = 0);
  await teammate(name === "phone" ? 5 : 15); await poll(p);
  console.log(name, "floors replaced while a unit is open:", await p.evaluate(() => window.__MUT));
  await p.evaluate(() => document.getElementById("back").click()); await p.waitForTimeout(800);
  await same(p, name + " after closing the unit:");
  await ctx.close();
}
await b.close(); console.log(JSON.stringify({ changes: n, fails })); if (fails) process.exit(1);
