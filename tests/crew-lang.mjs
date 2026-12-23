// Languages in the crew web and the LINE app (owner 2026-12-23 "eng ต้อง eng ทั้งหมด … เอาระบบแปลมาด้วย พวกคำแนะนำทั้งหลาย"):
// in English no Thai is left on any screen, what was typed reads translated, and what is stored stays as written.
import assert from "node:assert/strict";
import { ALICE } from "./harness.mjs";
export async function crewLang({ session, browser, base }) {
  const A = await session(ALICE), now = Date.now(), J = { "content-type": "application/json" }, put = async (p, d) => assert.ok([200, 201].includes((await A("PUT", "/api/doc/" + p, d)).status), p);
  const TR = { "ท่อรั่ว": "Pipe leaks", "ปิดรู": "Seal the hole", "ทีมทดสอบภาษา": "Language team", "รอฝ้า": "Waiting for the ceiling", "ปิดรู, เก็บสี": "Seal the hole, touch up paint", "เก็บสี": "Touch up paint", "ปิดรู, by Friday": "Seal the hole, by Friday" };
  for (const [t, v] of Object.entries(TR)) assert.equal((await A("POST", "/api/tr", { to: "en", texts: [t], set: v })).status, 200);
  await A("POST", "/api/tr", { to: "th", texts: ["Need grout"], set: "ต้องยาแนว" });
  await put("settings/crews", { list: [{ k: "lang", n: "ทีมทดสอบภาษา", items: ["0", "20"] }] });
  const b = (o) => [..."-".repeat(29)].map((c, i) => o[i] || c).join("");
  await put("r2/u812", { b: b({ 0: "x", 20: "x" }), e: {}, c: false, d: "", at: now }); await put("r2/u816", { b: b({ 0: "1", 20: "w" }), e: {}, c: false, d: "", at: now });
  for (const d of (await A("GET", "/api/sync?since=0")).body.docs) if (d.col === "issues" && ["u812", "u816", "u817"].includes(d.data?.k)) await A("DELETE", "/api/doc/issues/" + d.id); // left by the checks before
  const iss = (id, k, i, t, x = {}) => put("issues/" + id, { k, u: k.slice(1), i, st: "open", t, ph: [], ph2: [], by: "alice", at: now, ...x }), me = { by: "Somchai (Web)", crew: { id: "z1", n: "Somchai" } };
  await iss("ilang1", "u812", 0, "ท่อรั่ว", { tr: "pl" }); await iss("ilang2", "u812", 20, "ปิดรู, เก็บสี", { tr: "el" });
  await iss("ilang3", "u816", 20, "สถานะ: กำลังติดตั้ง\nปิดรู", { st: "note", ...me }); await iss("ilang4", "u817", 20, "สถานะ: กำลังติดตั้ง\nปิดรู", { st: "note", ...me });
  await iss("ilang5", "u816", 0, "สถานะ: เสร็จ\nNeed grout", { st: "note", ...me }); await iss("ilang6", "u817", 0, "แจ้งปัญหา\nรอฝ้า", { st: "note", ...me });
  const made = await A("POST", "/api/crew-accounts", { login: "langtest", name: "Lang Tester", tm: "lang", pw: "temp-pass-1x" }, J); assert.equal(made.status, 200);
  const id = (await A("GET", "/api/sync?since=0")).body.docs.find((d) => d.col === "crew" && d.data?.n === "Lang Tester").id; await A("PATCH", "/api/doc/crew/" + id, { adm: true });

  const names = [ALICE.name, ...(await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === "crew" && d.data?.n).map((d) => d.data.n)];
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), errors = [];
  p.on("pageerror", (e) => errors.push(e.message)); p.setDefaultTimeout(8000);
  await p.addInitScript(() => { if (!localStorage.getItem("gsCrewLang")) localStorage.setItem("gsCrewLang", "en"); window.print = () => { window.__pr = (window.__pr || 0) + 1 }; navigator.clipboard.writeText = async (t) => { window.__copied = t } });
  // Everything a person can see or a screen reader says, with people's names, the other language's own button and the bot's command left out.
  const left = [], thai = (where) => p.evaluate((names) => { const TH = /[\u0e00-\u0e7f]/, out = [], seen = (e) => e.closest("#print") ? document.body.classList.contains("printing") : e.checkVisibility?.() ?? true;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const e = n.parentElement; if (TH.test(n.data) && !e.closest("script,style,[data-act=lang],[data-act='repl:th']") && seen(e)) out.push(n.data.trim().slice(0, 60)); }
    for (const e of document.querySelectorAll("[aria-label],[title],[placeholder],[alt]")) for (const a of ["aria-label", "title", "placeholder", "alt"]) if (TH.test(e.getAttribute(a) || "") && seen(e)) out.push(a + "=" + e.getAttribute(a));
    if (TH.test(document.title)) out.push("title=" + document.title); return out.filter((x) => !/#ติดตั้ง/.test(x)
      // People's names stay as they are; so does a note from an earlier check that was asked for and has no translation here (there is no AI in tests).
      && TH.test([...names, ...[...TROFF.keys()].map((k) => k.slice(3))].sort((a, b) => b.length - a.length).reduce((y, n) => y.replaceAll(n, ""), x)) && !names.some((n) => n[0] === x)) }, names).then((l) => l.forEach((x) => left.push(where + ": " + x)));
  const act = (a, r = "") => `${r}[data-act="${a}"]`, tr = (t, r = "") => p.waitForFunction(([t, r]) => document.querySelector(r || "body").innerText.includes(t), [t, r]);
  await p.goto(base + "/crew"); await p.waitForSelector("#login"); await thai("sign in");
  assert.equal((await p.evaluate(async () => (await fetch("/crew.webmanifest")).json())).short_name, "GS Crew");
  await p.fill("#login", "langtest"); await p.fill("#pass", "temp-pass-1x"); await p.click("#entry button[type=submit]"); await p.waitForSelector("#newpass"); await thai("new password");
  await p.fill("#newpass", "new-lang-test"); await p.fill("#repeat", "new-lang-test"); await p.click("#entry button[type=submit]"); await p.waitForSelector(".v2 main h1");
  await tr("Language team"); await thai("summary");
  await p.click(act("v2:floor")); await p.evaluate(() => { setF2(8); render() }); await thai("floor"); await p.evaluate(() => room2("u812")); await p.waitForSelector("#sheet .rhead"); await thai("room");
  await p.evaluate(() => job2("20")); await tr("Seal the hole, touch up paint", "#sheet"); await p.click(act("hist:u812|20")); await thai("job");
  // The original is one tap away.
  await p.locator("#sheet .csnote .trb").click(); assert.match(await p.textContent("#sheet .csnote"), /ปิดรู, เก็บสี/); await p.locator("#sheet .csnote .trb").click(); await thai("job again");
  // Suggestions read in English; the note is stored in the words everyone else's is.
  await p.evaluate(() => { focus = "u816"; job2("20") }); await p.waitForSelector(".jt2 button"); await tr("Seal the hole", "#sheet .jt2"); await p.click('.jt2 [data-tip="ปิดรู"]');
  assert.equal(await p.inputValue("#sheet .jc textarea"), "Seal the hole"); assert.equal(await p.getAttribute('.jt2 [data-tip="ปิดรู"]', "aria-pressed"), "true"); await thai("a picked suggestion");
  await p.locator("#sheet .jc textarea").pressSequentially(", by Friday"); await p.click('#sheet [data-act^="jsave:"]'); await p.waitForFunction(() => !DR.size && !busy);
  const saved = (await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === "issues" && d.data?.k === "u816" && /by Friday/.test(d.data.t)); assert.equal(saved.length, 1); assert.match(saved[0].data.t, /ปิดรู, by Friday$/);
  await p.evaluate(() => { focus = "u817"; job2("0") }); await p.click(act("hist:u817|0")); await tr("Waiting for the ceiling", "#sheet .jb"); await thai("a problem");
  await p.reload(); await p.waitForSelector("#dock");
  await p.click(act("v2:log")); await tr("Pipe leaks"); await thai("history");
  await p.click(act("v2:send")); await p.waitForSelector(".snr"); await thai("send"); await p.click('.snr[data-act$="|pl"]'); await tr("Pipe leaks", "#sheet"); await thai("rooms to send");
  await p.click(act("sdmsg")); await p.waitForSelector("#sdt"); assert.match(await p.inputValue("#sdt"), /^Plumbing · POY\nTo fix 1 rooms? · floor 8[\s\S]*812[\s\S]*Pipe leaks$/); assert.doesNotMatch(await p.inputValue("#sdt"), /[\u0e00-\u0e7f]/); await thai("message");
  await p.click(act("sdpdf")); await p.waitForFunction(() => window.__pr === 1); await thai("PDF"); await p.evaluate(() => document.body.classList.remove("printing")); await p.keyboard.press("Escape"); await p.waitForSelector("#sheet .snk"); await p.keyboard.press("Escape"); await p.waitForSelector("#sheet", { state: "hidden" });
  for (const k of ["rep", "room", "floor", "item"]) { await p.click('.tools [data-act="print"]'); await p.click(act("pk:" + k)); await thai("print " + k); if (k === "room") { await p.selectOption("#prF", "8"); await p.click(act("pr:u812")) } const n = await p.evaluate(() => window.__pr); await p.click("#prGo"); await p.waitForFunction((n) => window.__pr === n + 1, n); await thai("printed " + k); await p.evaluate(() => document.body.classList.remove("printing")) }
  await p.click(act("find", ".tools ")); await p.fill("#sheet input", "leaks"); await tr("Pipe leaks", "#sheet"); await thai("search"); await p.evaluate(() => close(sheet)); await p.click(act("menu")); await thai("menu"); await p.evaluate(() => mg("p")); await p.waitForSelector("#sheet .mgp"); await thai("people"); await p.click(act("mgt:t")); await tr("Language team", "#sheet"); await thai("teams");
  await p.click(act("mgjobs:0")); await p.waitForSelector("#sheet .picks"); await thai("team jobs"); await p.click(act("mgback", "#sheet ")); await p.click(act("mgt:w")); await thai("requests"); await p.click(act("mgt:p")); await p.locator("#sheet .mgp").first().click(); await p.waitForSelector("#mgn"); await thai("a person");
  await p.evaluate(() => { close(sheet); installView() }); await p.waitForSelector(".inst"); await thai("install"); await p.evaluate(() => close(sheet));
  assert.deepEqual(left, [], "Thai left in English");
  // Back in Thai: an English note reads in Thai, and nothing else changed.
  await p.evaluate(() => { localStorage.setItem("gsCrewLang", "th") }); await p.reload(); await p.waitForSelector(".v2 main h1"); await p.evaluate(() => { focus = "u816"; F2 = 8; job2("0") }); await p.waitForSelector("#sheet .jb"); await p.click(act("hist:u816|0")); await tr("ต้องยาแนว", "#sheet"); assert.match(await p.textContent(".who"), /ทีมทดสอบภาษา/);
  assert.deepEqual(errors, []); await p.close();

  // The LINE app: the same translations. Correcting one is for CS.
  const l = await browser.newPage({ viewport: { width: 390, height: 844 } }), le = []; l.on("pageerror", (e) => le.push(e.message)); l.setDefaultTimeout(8000);
  await put("crew/Ulang", { n: "Line Tester", tm: "lang", ok: true, at: now }); await l.addInitScript(() => localStorage.setItem("gsCrewLang", "en")); await l.goto(base + "/liff?t=test:Ulang:Ulang"); await l.waitForFunction(() => D && !document.querySelector(".spin"));
  await l.evaluate(() => { openRoom("u812", "push", "0") }); await l.waitForFunction(() => document.body.innerText.includes("Pipe leaks")); await l.waitForFunction(() => document.querySelector("#hd").innerText.includes("Language team")); await l.locator("[data-trx]").first().click(); assert.match(await l.textContent("#app"), /ท่อรั่ว/);
  await l.evaluate(() => { FORM = null; openRoom("u816", "push", "20") }); await l.locator("[data-qt]", { hasText: "Seal the hole" }).first().click(); assert.match(await l.inputValue("#t"), /Seal the hole/);
  assert.deepEqual(le, []); await l.close();
  const bad = await fetch(base + "/api/crew/tr", { method: "POST", headers: { authorization: "Bearer test:Ulang:Ulang", "x-crew-id": "Ulang", ...J }, body: JSON.stringify({ to: "en", texts: ["ปิดรู"], set: "x" }) }); assert.equal(bad.status, 403);
  assert.equal((await fetch(base + "/api/crew/tr", { method: "POST", headers: J, body: JSON.stringify({ to: "en", texts: ["ปิดรู"] }) })).status, 401);
}
