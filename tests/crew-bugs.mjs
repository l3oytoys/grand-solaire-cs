// The 16 symptom groups of wiki/crew-bug-review.md, each repeated the way it was found. Run by backend.mjs.
import assert from "node:assert/strict";
import { ALICE, answer, root } from "./harness.mjs";
export async function crewBugs({ session, login, browser, base }) {
  const A = await session(ALICE), J = { "content-type": "application/json" }, B29 = "-".repeat(29), PIC = root + "/public/gs-logo-gold.png";
  const doc = async (col, id) => (await A("GET", "/api/sync?since=0")).body.docs.find((d) => d.col === col && d.id === id);
  // A clean room: no notes, every point as in b.
  const kit = async (k, b = B29) => { const docs = (await A("GET", "/api/sync?since=0")).body.docs, o = docs.find((d) => d.col === "r2" && d.id === k); for (const d of docs) if (d.col === "issues" && d.data?.k === k) await A("DELETE", "/api/doc/issues/" + d.id); await A("PUT", "/api/doc/r2/" + k, { b, e: {}, c: false, d: "", at: Date.now() }, o ? { "x-base": String(o.at) } : {}); };
  const st = async (k, i = 0) => (await doc("r2", k)).data.b[i], iss = async (id) => (await doc("issues", id))?.data;
  await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["0", "1"] }, { k: "tb", n: "ทีม B", items: ["2"] }] });
  for (const [id, n] of [["Ua", "ช่างเอ"], ["Ub", "ช่างบี"]]) await A("PUT", "/api/doc/crew/" + id, { n, tm: "goi", ok: true, at: Date.now() });
  const as = (id) => async (path, body, h = {}) => { const r = await fetch(base + "/api/crew/" + path, { method: "POST", headers: { authorization: `Bearer test:${id}:${id}`, ...J, ...h }, body: JSON.stringify(body) }); return { s: r.status, ...(await r.json().catch(() => ({}))) }; };
  const a = as("Ua"), b = as("Ub"), set = (f, k, v, x = {}) => f("set", { k, i: "0", v, ...x }), fix = (f, id, x) => f("fix", { id, ...x });
  const cid = () => "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), openOn = async (k) => (await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === "issues" && d.data?.k === k && d.data.st === "open").map((d) => d.id);

  // 04: a save picked before someone else's report is skipped, and the new ticket stays; done on purpose still closes it.
  await kit("u501"); const p4 = await set(b, "u501", "p", { t: "น้ำรั่ว" });
  for (const v of ["1", "g", "w"]) assert.equal((await set(a, "u501", v, { quick: true })).s, 412, v);
  assert.deepEqual([await st("u501"), (await iss(p4.id)).st], ["x", "open"]);
  assert.deepEqual([(await set(a, "u501", "1")).st, (await iss(p4.id)).st], ["1", "closed"]);
  // 06: the same request again after its note was deleted changes nothing.
  await kit("u502"); const c6 = cid(), d6 = await set(a, "u502", "1", { cid: c6 });
  await fix(a, d6.id, { del: true }); const p6 = await set(b, "u502", "p", { t: "แตก" }), r6 = await set(a, "u502", "1", { cid: c6 });
  assert.deepEqual([r6.s, r6.dup, r6.iss, await st("u502"), (await iss(p6.id)).st, await iss(d6.id)], [200, true, null, "x", "open", undefined]);
  // 08: the first reporter takes theirs back (deleted, or changed to installing): the second report becomes the ticket.
  for (const how of [{ del: true }, { v: "g", t: "" }]) {
    await kit("u503");
    const p1 = await set(a, "u503", "p", { t: "สโลป" }), p2 = await set(b, "u503", "p", { t: "สโลปผิด" }); assert.equal(p2.iss.st, "note");
    const r = await fix(a, p1.id, how); assert.deepEqual([await openOn("u503"), await st("u503"), r.reopened], [[p2.id], "x", [p2.id]]);
    assert.equal((await fix(b, p2.id, { del: true })).st, "w", "the last one gone: not installed"); assert.equal(await st("u503"), "w");
  }
  // 09: done twice, the first one deleted: it stays done. The second deleted too: the problem comes back, once.
  await kit("u504"); { const p = await set(a, "u504", "p", { t: "บิ่น" }), d1 = await set(a, "u504", "1"), d2 = await set(b, "u504", "1");
    await fix(a, d1.id, { del: true }); assert.deepEqual([await st("u504"), (await iss(p.id)).st], ["1", "closed"]);
    const r = await fix(b, d2.id, { del: true }); assert.deepEqual([r.st, r.reopened, await openOn("u504")], ["x", [p.id], [p.id]]); }
  // A new problem in between: taking the done back leaves one ticket; taking the new problem back gives the old one its ticket.
  await kit("u505"); { const p1 = await set(a, "u505", "p", { t: "หนึ่ง" }), d = await set(a, "u505", "1"), p2 = await set(b, "u505", "p", { t: "สอง" });
    await fix(a, d.id, { del: true }); assert.deepEqual([await openOn("u505"), await st("u505")], [[p2.id], "x"]);
    await fix(b, p2.id, { del: true }); assert.deepEqual([await openOn("u505"), await st("u505")], [[p1.id], "x"]); }
  // 10: an old problem edited to done does not close a newer one.
  await kit("u506"); { const p1 = await set(a, "u506", "p", { t: "เก่า" }); await set(a, "u506", "1"); const p2 = await set(b, "u506", "p", { t: "ใหม่" });
    const r = await fix(a, p1.id, { v: "1", t: "เก่า" }); assert.deepEqual([r.s, r.kept, r.st, await openOn("u506"), await st("u506"), (await iss(p1.id)).t], [200, true, null, [p2.id], "x", "สถานะ: เสร็จ\nเก่า"]); }
  // 11: a CS ticket closed by a done comes back with the checklist at to fix.
  await kit("u507", "x" + B29.slice(1)); await A("PUT", "/api/doc/issues/icsb11", { k: "u507", u: "507", i: 0, st: "open", t: "ขอบบิ่น", ph: [], ph2: [], by: ALICE.id, at: Date.now() });
  { const d = await set(a, "u507", "1"); assert.equal((await iss("icsb11")).st, "closed"); const r = await fix(a, d.id, { del: true }); assert.deepEqual([r.st, await st("u507"), (await iss("icsb11")).st], ["x", "x", "open"]); }
  // 15: a page that sends the head back in the text does not double it.
  await kit("u508"); { const w = await set(a, "u508", "w", { t: "รอของ" }); await fix(a, w.id, { t: "สถานะ: ยังไม่ติดตั้ง\nรอของ" }); assert.equal((await iss(w.id)).t, "สถานะ: ยังไม่ติดตั้ง\nรอของ"); }
  // 02 (server): a save written under another account is refused.
  assert.equal((await set(a, "u508", "n", { t: "x" })).s, 200); assert.equal((await a("set", { k: "u508", i: "0", v: "n", t: "x" }, { "x-crew-id": "Ub" })).s, 401);

  // ---- LINE page
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" }), errs = [];
  const l = await ctx.newPage(); l.setDefaultTimeout(12000); l.on("pageerror", (e) => errs.push(e.message));
  const go = async (id) => { await l.goto(base + `/liff?t=test:${id}:${id}`); await l.waitForFunction((n) => document.getElementById("hd")?.textContent.includes(n) && D?.me?.id === n && boot.ok, id); };
  const open = (k, i) => l.evaluate(([k, i]) => { FORM = null; openRoom(k, "push", i); }, [k, i]), sent = [];
  l.on("request", (r) => { if (/\/api\/crew\/(set|photo)$/.test(r.url()) && r.method() === "POST") sent.push([r.url().endsWith("photo") ? "photo" : "set", r.url().endsWith("set") ? r.postDataJSON() : null]); });
  await kit("u601"); await kit("u602"); await go("Ua");
  // 01: leaving while the photo is on its way: 601 keeps its own words and photo, and the form of 602 is not touched.
  let free; const hold = new Promise((r) => free = r);
  await l.route("**/api/crew/photo", async (r) => { await hold; await r.continue(); });
  await open("u601", "0"); await l.click('.card.on [data-v="p"]'); await l.fill("#t", "ของ 601"); await l.setInputFiles('.card.on input[multiple]', PIC); await l.waitForSelector(".card.on .shot"); await l.click("#save");
  await l.waitForFunction(() => document.getElementById("save").disabled); await l.click("[data-back]"); await open("u602", "0"); await l.click('.card.on [data-v="n"]'); await l.fill("#t", "ของ 602");
  sent.length = 0; free(); await l.waitForFunction(() => D.iss.some((v) => v.k === "u601")); assert.equal(await l.inputValue("#t"), "ของ 602");
  assert.deepEqual(sent.filter((x) => x[0] === "set").map(([, x]) => [x.k, x.v, x.t, x.ph.length]), [["u601", "p", "ของ 601", 1]]);
  await l.click("#save"); await l.waitForFunction(() => D.iss.some((v) => v.k === "u602")); { const x = sent.at(-1)[1]; assert.deepEqual([x.k, x.v, x.t, x.ph.length], ["u602", "n", "ของ 602", 0]); }
  await l.unroute("**/api/crew/photo");
  // 14 + 03: the photo goes up once, whatever happens to the save; a busy answer keeps the save and says why.
  await kit("u603"); await open("u603", "0"); sent.length = 0; let mode = "drop";
  await l.route("**/api/crew/set", (r) => mode === "drop" ? r.abort() : mode === "go" ? r.continue() : r.fulfill({ status: +mode, contentType: "application/json", body: "{}" }));
  await l.click('.card.on [data-v="g"]'); await l.setInputFiles('.card.on input[multiple]', PIC); await l.waitForSelector(".card.on .shot"); await l.click("#save"); await l.waitForSelector("#qb");
  for (const [m, say] of [["503", "ขัดข้อง"], ["409", "ไม่ว่าง"]]) { mode = m; await l.waitForFunction(() => !qFlush.on); await l.evaluate(() => qFlush()); assert.match(await l.textContent("#qb"), new RegExp("รอส่ง 1 .*" + say)); }
  // 02: another account on the same phone does not send it, and does not see it.
  mode = "go"; sent.length = 0; await go("Ub"); await l.waitForTimeout(400); await l.evaluate(() => qFlush()); assert.equal(sent.length, 0); assert.equal(await l.locator("#qb").count(), 0);
  await go("Ua"); await l.waitForFunction(() => !mineQ().length); assert.deepEqual(sent.map((x) => x[0]), ["set"], "the photo is not sent again"); assert.equal(sent[0][1].ph.length, 1);
  { const v = (await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === "issues" && d.data?.k === "u603"); assert.deepEqual(v.map((d) => [d.data.crew.id, d.data.ph.length]), [["Ua", 1]]); }
  // 03: no signal and a full phone: nothing is called saved, and the form stays.
  await kit("u604"); await open("u604", "0"); mode = "drop"; await l.evaluate(() => { window.put0 = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await l.click('.card.on [data-v="n"]'); await l.fill("#t", "ยังไม่หาย"); await l.click("#save"); await l.waitForSelector("#toast >> text=เครื่องเต็ม"); assert.equal(await l.inputValue("#t"), "ยังไม่หาย"); assert.equal(await l.evaluate(() => Q.length), 0);
  await l.evaluate(() => { IDBObjectStore.prototype.put = put0; }); mode = "go"; await l.click("#save"); await l.waitForFunction(() => D.iss.some((v) => v.k === "u604" && !v.q)); await l.unroute("**/api/crew/set");
  // 04: rooms held and picked, then someone reports a problem in one: it is skipped by name, the rest is saved.
  for (const k of ["u701", "u702"]) await kit(k); await l.reload(); await l.waitForFunction(() => boot.ok); await l.evaluate(() => { go({ v: "floor", f: 7 }); MS = new Set(["u701", "u702"]); MI = new Set(["0"]); show(); });
  await set(b, "u701", "p", { t: "เพิ่งพบ" }); await l.evaluate(async () => { const b = document.getElementById("msgo"); b.classList.add("sure"); await msSave(b); });
  assert.match(await l.textContent("#toast"), /ติดตั้งแล้ว 1 รายการ.*ข้าม 701/); assert.deepEqual([await st("u701"), await st("u702"), (await openOn("u701")).length], ["x", "1", 1]);
  // 07: with the basin filter on, a fix on the toilet opens the toilet; going back, the filter is still on.
  await kit("u703"); await b("set", { k: "u703", i: "1", v: "p", t: "โยก" }); await l.reload(); await l.waitForFunction(() => boot.ok); await l.evaluate(() => { ITF = "0"; go({ v: "fix" }); });
  await l.click('.card.fx [data-k="u703"]'); await l.waitForSelector('.card.on [data-it="1"]'); await l.goBack(); await l.waitForSelector(".card.fx"); assert.equal(await l.evaluate(() => ITF), "0");
  // 12: not installed after installing ends it, in LINE and in CS. 13: the history shows what each entry said.
  await kit("u704"); await set(a, "u704", "g"); await set(a, "u704", "w"); await l.reload(); await l.waitForFunction(() => boot.ok);
  await l.evaluate(() => { ITF = ""; show(); }); assert.equal(await l.evaluate(() => pointState(D.by.get("u704"), "0")), "w");
  await kit("u705"); await set(a, "u705", "p", { t: "ไม่สโลป" }); await set(a, "u705", "1"); await l.reload(); await l.waitForFunction(() => boot.ok); await l.evaluate(() => { HF = "all"; go({ v: "hist" }); });
  assert.deepEqual((await l.locator('#hl [data-k="u705"] .pill').allTextContents()), ["✓ ติดตั้งแล้ว", "แจ้งปัญหา"]);
  // 15 (page): the editor shows the words without the head.
  await l.evaluate(() => editNote(D.iss.find((v) => v.k === "u508" && v.t.startsWith("สถานะ: ยัง")).id)); assert.equal(await l.inputValue("#edt"), "รอของ"); assert.equal(await l.locator("#ess .onw").count(), 1);
  assert.deepEqual(errs, []); await ctx.close();

  // ---- CS. 12: no "installing" tag once the crew says not installed. 11: leaving "to fix" with a ticket open asks first.
  const { page: cs, errors } = await login(ALICE); 
  await set(a, "u706", "g"); await cs.reload(); await cs.waitForSelector("#map .fl"); await cs.evaluate(() => pick("u704")); await cs.waitForSelector('#unit .it[data-i="0"]'); assert.equal(await cs.locator('#unit .it[data-i="0"] .goT').count(), 0);
  await cs.evaluate(() => pick("u706")); await cs.waitForSelector('#unit .it[data-i="0"] .goT');
  await cs.evaluate(() => { pick("u703"); itemSheet(1); }); assert.match(await answer(cs, () => cs.click('#sheet button[data-st="w"]'), false), /ใบแก้ที่ยังเปิดอยู่ 1 ใบ/); assert.equal(await st("u703", 1), "x");
  await answer(cs, () => cs.click('#sheet button[data-st="w"]')); await cs.waitForSelector('#sheet button[data-st="w"][aria-pressed="true"]'); for (let n = 0; n < 40 && await st("u703", 1) !== "w"; n++) await cs.waitForTimeout(100); assert.equal(await st("u703", 1), "w");
  assert.deepEqual(errors, []); await cs.context().close();

  // ---- crew web
  assert.equal((await A("POST", "/api/crew-accounts", { login: "bugtest", name: "ช่างทดสอบ", tm: "goi", pw: "temp-pass-1x" }, J)).status, 200);
  const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), w = await c2.newPage(); w.setDefaultTimeout(12000); w.on("pageerror", (e) => errs.push(e.message));
  await w.goto(base + "/crew"); await w.fill("#login", "bugtest"); await w.fill("#pass", "temp-pass-1x"); await w.click("#entry button[type=submit]"); await w.fill("#newpass", "new-crew-test"); await w.fill("#repeat", "new-crew-test"); await w.click("#entry button[type=submit]"); await w.waitForFunction(() => D?.units?.length);
  // 16
  assert.deepEqual(await w.evaluate(() => [pctOf({ "-": 0, w: 0, x: 1, 1: 199 }), pctOf({ "-": 0, w: 0, x: 0, 1: 200 }), pctOf({ "-": 0, w: 0, x: 0, 1: 0 })]), [99, 100, 0]);
  // 05: several rooms with a photo that did not go up: every save waits with the photo, then goes with it.
  for (const k of ["u801", "u802"]) await kit(k); await w.route("**/api/crew-web/photo", (r) => r.abort());
  await w.evaluate(async () => { await load(); const f = new File([new Uint8Array([255, 216, 255, 217])], "a.jpg", { type: "image/jpeg" }); await bulkDone([["u801", "0"], ["u802", "0"]], "w", "รอของ", ["Lt"], { Lt: f }); });
  assert.deepEqual(await w.evaluate(() => Q.map((j) => [j.k, j.ph.length])), [["u801", 1], ["u802", 1]]);
  await w.unroute("**/api/crew-web/photo"); await w.waitForFunction(() => !qBusy); await w.evaluate(() => qFlush()); await w.waitForFunction(() => !Q.length);
  for (const k of ["u801", "u802"]) assert.equal((await A("GET", "/api/sync?since=0")).body.docs.find((d) => d.col === "issues" && d.data?.k === k).data.ph.length, 1, k);
  // 04: the crew web skips a room changed since it was picked. 03: busy keeps the save.
  await kit("u801"); await kit("u802"); await w.evaluate(() => load()); await set(b, "u801", "p", { t: "แตก" }); await w.evaluate(() => bulkDone([["u801", "0"], ["u802", "0"]])); await w.waitForFunction(() => !Q.length && !qBusy);
  assert.deepEqual([await st("u801"), await st("u802")], ["x", "1"]);
  await kit("u803"); await w.route("**/api/crew-web/set", (r) => r.fulfill({ status: 409, contentType: "application/json", body: "{}" })); await w.evaluate(() => bulkDone([["u803", "0"]])); await w.evaluate(() => qFlush()); assert.equal(await w.evaluate(() => Q.length), 1);
  await w.unroute("**/api/crew-web/set"); await w.waitForFunction(() => !qBusy); await w.evaluate(() => qFlush()); await w.waitForFunction(() => !Q.length); assert.equal(await st("u803"), "1");
  // ---- 2026-12-23: what the second hunt found in the crew web.
  // An edit left unsaved is kept until the note is opened again; the saved text can be put back.
  await kit("u804"); const n8 = await w.evaluate(async () => { const r = await call("POST", "set", { k: "u804", i: "0", v: "p", t: "ข้อความเดิม", ph: [] }); await load(); return r.id; });
  const ed = async () => { await w.evaluate(() => { HOPEN = "u804"; room2("u804"); }); await w.click(`#sheet [data-act="edit:${n8}"]`); };
  await ed(); await w.fill("#t", "พิมพ์ค้าง"); await w.keyboard.press("Escape"); await w.waitForFunction(() => sheetKind === "room"); await ed(); assert.equal(await w.inputValue("#t"), "พิมพ์ค้าง");
  await w.click("#sheet [data-act=formold]"); assert.equal(await w.inputValue("#t"), "ข้อความเดิม"); await w.evaluate(() => close(sheet)); await w.waitForFunction(() => !history.state?.popup);
  // A room and a job typed together find the job in that room; the heading counts every room, more than are shown.
  assert.match(await w.evaluate(() => { q2 = "804 " + jobName("0"); return found2(); }), /hit:u804:0/);
  assert.deepEqual(await w.evaluate(() => { q2 = "5"; const h = document.createElement("div"); h.innerHTML = found2(); return [+h.querySelector("h3 small").textContent.replace(/,/g, "") === D.units.filter((u) => u.u.includes("5")).length, !!h.querySelector("[data-act=q2more]")]; }), [true, true]);
  // One rule: a point with an open ticket is to fix on the floor, in the summary, in ส่งงาน and on paper, whatever its status says.
  await w.evaluate(() => { BY.get("u804").st["0"] = "w"; index(); });
  assert.deepEqual(await w.evaluate(() => { const u = BY.get("u804"); return [sOf(u, "0"), viewSt(u, "0"), jobOf(u, "0").s, [...sdAll().x.values()].flat().some((r) => r.u === u && r.i === "0"), /ติดปัญหา/.test(prRoom(u))]; }), ["x", "p", "x", true, true]);
  // ---- 2026-12-24 (owner "การบันทึกทุกอย่างขอให้เร็วที่สุด"): a save shows at once, goes out behind, and is neither lost nor doubled.
  { const jb = (k, v) => `#sheet [data-act="jset:${k}:0:${v}"]`, on = () => w.evaluate(() => document.querySelector("#sheet .st4 .on")?.dataset.act.split(":").pop()), sentAll = () => w.waitForFunction(() => !Q.length && !qBusy, null, { timeout: 12000 });
    const notes = async (k) => (await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === "issues" && !d.del && d.data?.k === k), jobOpen = async (k) => { await kit(k); await w.evaluate(() => { if (sheet.open) close(sheet); }); await w.waitForFunction(() => !history.state?.popup); await w.evaluate(async (k) => { await load(); room2(k); job2("0"); }, k); await w.waitForTimeout(500); };
    // The server holds its answer: the status is on screen already, and a note typed meanwhile joins it.
    let go2; const held = new Promise((r) => { go2 = r; }); await jobOpen("u805"); await w.route("**/api/crew-web/set", async (r) => { await held; await r.continue(); }); await w.click(jb("u805", "g"));
    assert.deepEqual([await on(), await w.evaluate(() => Q.length)], ["g", 1], "shown before the server has answered");
    await w.fill("#sheet .jb textarea", "ระหว่างส่ง"); await w.click("#sheet .jf button[data-act^=jsave]"); await w.waitForSelector("#sheet .hist2 >> text=ระหว่างส่ง"); go2(); await sentAll(); await w.unroute("**/api/crew-web/set");
    assert.deepEqual((await notes("u805")).map((d) => d.data.t), ["สถานะ: กำลังติดตั้ง\nระหว่างส่ง"]);
    // Saved, but the answer was lost: sent again by itself, one note.
    await jobOpen("u806"); let lost = false; await w.route("**/api/crew-web/set", async (r) => { if (lost) return r.continue(); lost = true; await r.fetch(); await r.abort(); }); await w.click(jb("u806", "1")); await sentAll(); await w.unroute("**/api/crew-web/set");
    assert.deepEqual([(await notes("u806")).length, await st("u806")], [1, "1"]);
    // The room was written and the note was not (the database gave up in between): the same save again writes the note.
    { const cid = "half" + Date.now().toString(36), c2 = "back" + Date.now().toString(36), W2 = (b) => w.evaluate((b) => call("POST", "set", b).then((r) => r.st ?? "", (e) => e.status), b);
      await kit("u809"); const r2 = async (f) => { const d = (await A("GET", "/api/sync?since=0")).body.docs.find((d) => d.col === "r2" && d.id === "u809").data; await A("PUT", "/api/doc/r2/u809", { ...d, ...f, b: f.c0 + d.b.slice(1) }); };
      await r2({ c0: "1", cid }); assert.equal(await W2({ k: "u809", i: "0", v: "1", t: "ค้างกลางทาง", ph: [], cid, quick: true }), "1"); assert.equal(await W2({ k: "u809", i: "0", v: "1", t: "คนอื่น", ph: [], cid: cid + "x", quick: true }), 412);
      await r2({ c0: "w", cid: c2 }); assert.equal(await W2({ k: "u809", i: "0", v: "w", t: "ถอดคืน", ph: [], cid: c2, from: "1" }), "w");
      assert.deepEqual((await notes("u809")).map((d) => d.data.t).sort(), ["สถานะ: ยังไม่ติดตั้ง\nถอดคืน", "สถานะ: เสร็จ\nค้างกลางทาง"].sort()); }
    // Words added while the photos of the same note are still going up: both photos arrive.
    { await jobOpen("u810"); let n = 0, go3; const h3 = new Promise((r) => { go3 = r; }); await w.route("**/api/crew-web/photo?*", async (r) => { if (++n === 2) await h3; await r.continue(); });
      await w.evaluate(async () => { const px = (c) => new Promise((r) => { const x = document.createElement("canvas"); x.width = x.height = 40; const g = x.getContext("2d"); g.fillStyle = c; g.fillRect(0, 0, 40, 40); x.toBlob(r, "image/jpeg"); }), l = []; for (const c of ["red", "blue"]) { const b = await px(c); l.push({ file: b, url: URL.createObjectURL(b) }); } const { ph, fs } = picsOf(l); await jPost("u810", "0", "g", "สองรูป", ph, fs); index(); window.form = D.iss.find((v) => v.k === "u810"); qFlush(); });
      await w.waitForFunction(() => Q[0]?.ph.some((p) => p[0] !== "L") && Q[0].ph.some((p) => p[0] === "L")); await w.evaluate(() => noteEdit(form.id, { t: "สองรูป เพิ่มข้อความ", ph: form.ph }));
      go3(); await sentAll(); await w.unroute("**/api/crew-web/photo?*"); assert.deepEqual((await notes("u810")).map((d) => [d.data.t, d.data.ph.length]), [["สถานะ: กำลังติดตั้ง\nสองรูป เพิ่มข้อความ", 2]]); }
    // The search counts each job's rooms in one pass, the same as room by room.
    assert.deepEqual(await w.evaluate(() => D.items.map((x) => { const i = String(x.i), us = D.units.filter((u) => jobIds(u, i).length), c = jobLeft().get(jobKey(i)); return [c?.n || 0, c?.left || 0].join() === [us.length, us.filter((u) => jobOf(u, i).s !== "1").length].join(); }).every(Boolean)), true);
    // Refused: the screen goes back to what the server has.
    await jobOpen("u807"); await w.route("**/api/crew-web/set", (r) => r.fulfill({ status: 412, contentType: "application/json", body: "{}" })); await w.click(jb("u807", "1")); await sentAll(); await w.unroute("**/api/crew-web/set");
    await w.waitForFunction(() => document.querySelector("#sheet .st4 .on")?.dataset.act.split(":").pop() !== "1"); assert.equal(await st("u807"), "-");
    // Taken back before it left the phone: the server never hears of it.
    await jobOpen("u808"); await w.context().setOffline(true); await w.click(jb("u808", "g")); assert.equal(await on(), "g"); await w.click('#sheet [data-act^="jundo:"]'); await w.waitForFunction(() => !Q.length); await w.context().setOffline(false); assert.equal((await notes("u808")).length, 0);
    // Closed before it was sent: it is still shown when the page opens again, and then goes.
    await w.route("**/api/crew-web/set", (r) => r.abort()); await w.evaluate(async () => { await load(); await jPost("u808", "0", "1", "ก่อนปิดแอป"); }); await w.reload(); await w.waitForSelector("#dock");
    await w.waitForFunction(() => BY.get("u808")?.st["0"] === "1" && NOTES.get("u808|0")?.some((v) => /ก่อนปิดแอป/.test(v.t))); assert.equal(await st("u808"), "-"); await w.unroute("**/api/crew-web/set"); await w.evaluate(() => qFlush()); await sentAll(); assert.deepEqual([await st("u808"), (await notes("u808")).length], ["1", 1]); }
  // No signal while changing teams: the team on screen stays.
  await w.route("**/api/crew-web/data*", (r) => r.abort()); await w.evaluate(() => setTeam("tb")); assert.deepEqual(await w.evaluate(() => [D.team.k, !document.querySelector("main .boot")]), ["goi", true]); await w.unroute("**/api/crew-web/data*");
  assert.deepEqual(errs, []); await c2.close();
  await A("DELETE", "/api/doc/settings/crews"); for (const id of ["Ua", "Ub"]) await A("DELETE", "/api/doc/crew/" + id);
}
