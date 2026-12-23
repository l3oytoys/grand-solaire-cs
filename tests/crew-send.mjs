// ส่งงาน in the crew web (owner 2026-12-23): the rooms each contractor has to go into.
import assert from "node:assert/strict";
import { ALICE } from "./harness.mjs";
export async function crewSend({ session, browser, base }) {
  const A = await session(ALICE), now = Date.now(), H = { "content-type": "application/json" }, ph = "t_0123456789";
  const put = async (p, d) => assert.ok([200, 201].includes((await A("PUT", "/api/doc/" + p, d)).status), p);
  await put("items_extra/cceil1", { th: "ฝ้าห้องน้ำ", en: "Bathroom ceiling", g: "0", tr: "ce", at: now });
  await put("items_extra/cair1", { th: "คอมแอร์", en: "Condenser", g: "0", tr: "ot", at: now });
  await put("settings/trades", { map: { cair1: "ac" }, names: {}, extra: [], hide: [] });
  await put("settings/crews", { list: [{ k: "send", n: "ทีมส่ง", items: ["0", "19", "20", "cceil1", "cair1"] }] });
  const b = (o) => [..."-".repeat(29)].map((c, i) => o[i] || c).join("");
  await put("r2/u812", { b: b({ 0: "x", 20: "x", 19: "w" }), e: { cceil1: "x" }, c: false, d: "", at: now });
  await put("r2/u816", { b: b({ 20: "x", 0: "1" }), e: {}, c: false, d: "", at: now });
  await put("r2/u902", { b: b({ 20: "x" }), e: { cair1: "x" }, c: false, d: "", at: now });
  const iss = (id, k, i, t, x = {}) => put("issues/" + id, { k, u: k.slice(1), i, st: "open", t, ph: [], ph2: [], by: "alice", at: now, ...x });
  await iss("isend1", "u812", 0, "อ่างแตก", { tr: "pl" });
  await iss("isend2", "u812", 20, "Need test, ปิดรู", { tr: "el", ph: [ph] });
  // A leak above the ceiling: the job is the ceiling's, the contractor CS picked is the plumber.
  await iss("isend3", "u812", "cceil1", "ท่อรั่ว, .", { tr: "pl" });
  await iss("isend4", "u816", 20, "need test", { tr: "el" });
  await iss("isend5", "u902", 20, "โคมหลุด", { tr: "el" });
  // A crew ticket copies its item's trade; the map CS edits later counts instead.
  await iss("isend6", "u902", "cair1", "แจ้งปัญหา\nน้ำแอร์หยด", { tr: "ot", by: "ช่าง (Web)", crew: { id: "x", n: "ช่างทดสอบ" } });
  await iss("isend7", "u902", 20, "ปิดแล้ว", { tr: "fu", st: "closed" });

  await A("POST", "/api/crew-accounts", { login: "sendtest", name: "ผู้ส่งงาน", tm: "send", pw: "temp-pass-1x" }, H);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), errors = [], posts = [];
  p.on("pageerror", (e) => errors.push(e.message)); p.setDefaultTimeout(8000);
  await p.addInitScript(() => { window.print = () => { window.__pr = (window.__pr || 0) + 1 }; navigator.clipboard.writeText = async (t) => { if (window.__noClip) throw 0; window.__copied = t } });
  await p.goto(base + "/crew"); await p.fill("#login", "sendtest"); await p.fill("#pass", "temp-pass-1x"); await p.click("#entry button[type=submit]");
  await p.fill("#newpass", "new-send-test"); await p.fill("#repeat", "new-send-test"); await p.click("#entry button[type=submit]");
  await p.waitForSelector(".v2 main h1"); p.on("request", (r) => { if (r.method() !== "GET" && !/\/tr$/.test(r.url())) posts.push(r.url()) });
  const act = (a, root = "") => `${root}[data-act="${a}"]`, sub = () => p.textContent(".sdsub"), sheetGone = () => p.waitForSelector("#sheet", { state: "hidden" });
  await p.click(act("v2:send")); await p.waitForSelector(".snr");
  const rows = await p.evaluate(() => Object.fromEntries(sdList().flatMap(([, l]) => l.map((x) => [x.id, x.n]))));
  assert.deepEqual([rows["POY|pl"], rows["POY|el"], rows["MOTI|el"], rows["MOTI|ac"]], [1, 2, 1, 1], "rooms by side and trade: " + JSON.stringify(rows));
  assert.ok(!rows["POY|ce"], "the ceiling with a leak is the plumber's"); assert.ok(!rows["MOTI|ot"] && !rows["MOTI|fu"], "the map's trade, and closed tickets are out");

  // POY or MOTI alone, kept for next time.
  const heads = () => p.locator(".snr").evaluateAll((l) => [...new Set(l.map((e) => e.dataset.act.slice(3).split("|")[0]))]);
  assert.deepEqual((await heads()).sort(), ["MOTI", "POY"]); await p.click(act("sds:MOTI")); assert.deepEqual(await heads(), ["MOTI"]);
  await p.reload(); await p.waitForSelector(".snr"); assert.deepEqual(await heads(), ["MOTI"]); await p.click(act("sds:POY")); assert.deepEqual(await heads(), ["POY"]);
  await p.click(act("sds:")); assert.equal((await heads()).length, 2); posts.length = 0;
  await p.click(act("sd:POY|el")); await p.waitForSelector("#sheet .snk"); assert.equal(await sub(), "เลือกแล้ว 2 ห้อง");
  assert.equal(await p.locator("#sheet .snk .photoBtn").count(), 1);
  await p.click(act("sdr:u816")); assert.equal(await sub(), "เลือกแล้ว 1/2 ห้อง"); assert.equal(await p.getAttribute(act("sdr:u816"), "aria-checked"), "false");
  await p.click(act("sdmsg")); let t = await p.inputValue("#sdt");
  assert.match(t, /^งานไฟฟ้า · POY\nต้องแก้ไข 1 ห้อง · ชั้น 8\n/); assert.match(t, /▪ 812 {2}[^\n]*: Need test, ปิดรู/); assert.doesNotMatch(t, /816|อ่างแตก|ปิดแล้ว/);
  await p.click(act("sdcopy")); assert.equal(await p.evaluate(() => window.__copied), t);
  // An edit is what gets copied, and stays when the order is switched and back.
  await p.fill("#sdt", t + "\nเข้าได้ 9 โมง"); await p.click(act("sdby:job")); assert.match(await p.inputValue("#sdt"), /▪ [^\n]+ \(1 ห้อง\)\nชั้น 8: 812$/); await p.click(act("sdby:room"));
  await p.evaluate(() => { window.__noClip = 1 }); await p.evaluate(() => document.addEventListener("copy", () => { window.__sel = document.activeElement.value }));
  await p.click(act("sdcopy")); assert.match(await p.evaluate(() => window.__sel), /เข้าได้ 9 โมง$/, "copies without the clipboard API inside a dialog");
  // Back (phone and ✕) steps to the rooms with the ticks kept, then to the list; the web stays open.
  await p.keyboard.press("Escape"); await p.waitForSelector("#sheet .snk"); assert.equal(await sub(), "เลือกแล้ว 1/2 ห้อง");
  await p.click(act("sdmsg")); await p.waitForSelector("#sdt"); await p.click(act("close", "#sheet .handle ")); await p.waitForSelector("#sheet .snk");
  await p.click(act("sdall:8")); assert.equal(await sub(), "เลือกแล้ว 2 ห้อง"); await p.click(act("sdall:8")); assert.equal(await sub(), "เลือกแล้ว 0/2 ห้อง");
  assert.ok(await p.isDisabled(act("sdmsg")) && await p.isDisabled(act("sdpdf"))); await p.click(act("sdall:8"));
  await p.click(act("sdpdf")); await p.waitForFunction(() => window.__pr === 1); const pdf = await p.textContent("#print");
  assert.match(pdf, /รายการห้องที่ต้องเข้าแก้[\s\S]*812[\s\S]*816/); assert.equal(await p.locator("#print .box").count(), 2);
  await p.mouse.click(195, 300); await p.waitForFunction(() => !document.body.classList.contains("printing")); assert.ok(await p.isVisible("#sheet"), "back where they were after printing");
  await p.click(act("sdc:w")); await p.waitForSelector(act("sdc:w") + ".on"); assert.ok(await p.locator("#sheet .snk").count() > 0, "not installed");
  await p.keyboard.press("Escape"); await sheetGone(); assert.equal(await p.textContent("#dock .selected"), "ส่งงาน");
  await p.click(act("sd:POY|pl")); await p.click(act("sdmsg")); t = await p.inputValue("#sdt");
  assert.match(t, /อ่างล้างหน้า: อ่างแตก/); assert.match(t, /ฝ้าห้องน้ำ: ท่อรั่ว(\n|$)/, "a lone dot is not a note"); await p.keyboard.press("Escape"); await p.waitForSelector("#sheet .snk"); await p.keyboard.press("Escape"); await sheetGone();
  // The page comes back after a reload, and on a computer list and rooms stand side by side.
  await p.reload(); await p.waitForSelector(".snr"); await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForSelector(".sdr .snk");
  await p.click(act("sds:MOTI")); assert.match(await p.textContent(".sdr h2"), /MOTI$/, "the rooms beside the list follow the side"); await p.click(act("sds:"));
  await p.click(act("sd:MOTI|ac")); assert.match(await p.textContent(".sdr"), /น้ำแอร์หยด/); assert.doesNotMatch(await p.textContent(".sdr"), /แจ้งปัญหา/); assert.equal(await p.locator("#sheet[open]").count(), 0);
  await p.evaluate(() => { window.__noClip = 0 }); await p.click(act("sdcopy", ".sdr ")); assert.match(await p.evaluate(() => window.__copied), /^งานแอร์ · MOTI/);
  assert.deepEqual(posts, [], "nothing is saved or sent"); assert.deepEqual(errors, []);
  await p.close();
  for (const d of ["items_extra/cceil1", "items_extra/cair1", "settings/trades", "settings/crews", "r2/u812", "r2/u816", "r2/u902", ...[1, 2, 3, 4, 5, 6, 7].map((n) => "issues/isend" + n)]) await A("DELETE", "/api/doc/" + d);
}
