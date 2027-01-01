// UI regression checks, driven in Chromium with the iPhone 13 profile. Run by `npm test`.
import assert from "node:assert/strict";
import { suite, check, answer, pw, run, ALICE, BOB } from "./harness.mjs";
const pwDevice = (({ defaultBrowserType, ...d }) => d)(pw.devices["iPhone 13"]);
// A 40x30 red PNG, inline so the test needs no image file (the repo ignores *.png).
const PNG = { name: "red.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAKUlEQVR4nO3NoQ0AAAwCMP5/ensBh2lS31wysVnFYrFYLBaLxWKxWFx5Pp2rjeB5c/4AAAAASUVORK5CYII=", "base64") };

suite("frontend: phone UI", async ({ session, login, persist, base, browser, ai }) => {
  const A = await session(ALICE);
  const docs = async (col) => (await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === col);
  const toFloor = async (page, f) => { if (await page.isVisible("#tbF")) { await page.click("#tbF"); await page.click(`#tbP [data-tbf="${f}"]`); } else await page.click(`#map [data-mfl="${f}"]`); await page.waitForSelector(`#map .fl[data-f="${f}"]`); };
  const fresh = async (page) => { await page.reload(); await page.waitForFunction(() => document.querySelector("#map .fl"), null, { timeout: 30000 }); };
  const openUnit = async (page, u) => { if (await page.isVisible("#back")) await page.click("#back"); if (!(await page.isVisible("#fQ"))) await page.click("#fBtn"); await page.fill("#fQ", ""); await page.fill("#fQ", u); await page.waitForSelector("#unit .pu-top"); };
  // Saves leave the phone through its outbox, so the server has them a moment later.
  const until = async (f, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, 250)); } };
  // Admins (room check D) reach the photo tools through the "⋯ จัดการรูป" menu on the photo.
  const ibvMenu = async (page, sel) => { if (!(await page.locator(".ibvMenu").count())) await page.click("[data-ibvmn]"); await page.click(`.ibvMenu ${sel}`); };
  // Admins see the CS step under the unit number; a tap opens the step box (csBlock) in a popup.
  const csBox = async (page) => { if (!(await page.locator("#unit #csOpen").count()) || await page.locator("#sheet:not([hidden]) .csb").count()) return;
    if (await page.isVisible("#shX")) { await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); }
    await page.click("#csOpen"); await page.waitForSelector("#sheet .csb"); };
  const csAdd = async (page) => { await csBox(page); await page.click("#csAdd"); };
  const openItem = async (page, i) => { await page.click(`#unit button.it[data-i="${i}"]`); await page.waitForSelector("#sheet #shT"); };
  const a = await login(ALICE, { phone: true }), b = await login(BOB, { phone: true });

  await check("a change saved elsewhere shows on an open page within seconds, not at the next poll", async () => {
    const { page } = b;
    await fresh(page); await openUnit(page, "512");
    await page.waitForTimeout(1500); // let the live socket open and the first poll finish
    await A("PUT", "/api/doc/r2/u512", { b: "1".repeat(29), e: {}, c: false, d: "", by: "x", at: Date.now() });
    await page.waitForSelector('#unit button.it[data-i="0"].st-1', { timeout: 5000 });
  });

  await check("back on a phone closes a sheet, then the unit, then goes to the map, and never leaves the app", async () => {
    const { page } = a;
    await fresh(page); const url = page.url();
    await page.click("#map"); await openUnit(page, "512"); await openItem(page, 0);
    await page.goBack(); await page.waitForSelector("#sheet", { state: "hidden" }); assert.ok(await page.isVisible("#unit .pu-top"), "the unit stays open");
    await page.goBack(); await page.waitForFunction(() => !document.body.classList.contains("uopen"));
    await page.click("#tFix"); await page.goBack(); await page.waitForSelector("#vMap:not([hidden])");
    await page.goBack(); await page.goBack(); await page.waitForTimeout(300);
    assert.equal(page.url(), url, "still in the app"); assert.ok(await page.isVisible("#map .fl"));
    // Android's back gesture is a close request while a drawer is open: the drawer goes down where it stands and history is not touched.
    const p2 = await a.ctx.newPage(); await p2.addInitScript(() => { const C = window.CloseWatcher; window.__cw = []; window.CloseWatcher = class extends C { constructor() { super(); __cw.push(this); } destroy() { __cw.splice(__cw.indexOf(this), 1); super.destroy(); } }; });
    await p2.goto(base); await p2.waitForSelector("#map .fl"); const back = () => p2.evaluate(() => __cw.pop().requestClose()), live = () => p2.evaluate(() => __cw.length);
    await openUnit(p2, "512"); assert.equal(await live(), 1, "an open unit is a drawer"); await openItem(p2, 0); await p2.waitForTimeout(350); assert.equal(await live(), 2);
    await p2.evaluate(() => { window.__pop = 0; addEventListener("popstate", () => __pop++); window.__y = []; const sh = document.getElementById("sheet"), f = () => { if (sh.hidden && getComputedStyle(sh).display !== "none") __y.push(Math.round(sh.getBoundingClientRect().top)); if (__y.length < 99) requestAnimationFrame(f); }; f(); });
    await back(); await p2.waitForSelector("#sheet", { state: "hidden" });
    const y = await p2.evaluate(() => __y); assert.ok(y.length > 2 && y.at(-1) > y[0] && y.every((v, i) => !i || v >= y[i - 1]), "the drawer slides down: " + y);
    assert.deepEqual(await p2.evaluate(() => [__pop, document.body.classList.contains("uopen"), document.getElementById("sheet").inert]), [0, true, false]); assert.equal(await live(), 1);
    // A drawer opened while the last one is still going down stays open.
    await openItem(p2, 0); await p2.evaluate(() => { closeSheet(); menuSheet(); }); await p2.waitForTimeout(400); assert.ok(await p2.isVisible("#sheet #m-lang")); assert.equal(await live(), 2); await back(); await p2.waitForSelector("#sheet", { state: "hidden" });
    await back(); await p2.waitForFunction(() => !document.body.classList.contains("uopen")); await p2.waitForTimeout(300); assert.equal(await live(), 0); assert.ok(await p2.isVisible("#map .fl")); await p2.close();
  });

  await check("the new-version bar leaves after 5 s, and its tap reopens the same unit and item after the reload", async () => {
    const { page } = a;
    await fresh(page); await page.evaluate(() => verBar()); await page.waitForSelector("#verB");
    await page.waitForSelector("#verB", { state: "detached", timeout: 7000 });
    await fresh(page); await openUnit(page, "512"); await openItem(page, 0);
    // A sheet locks the page scroll, so Playwright's click scrolls and retries forever: tap the bar where it is (it is on top).
    await page.evaluate(() => verBar()); const vb = await page.locator("#verB").boundingBox(); await page.mouse.click(vb.x + vb.width / 2, vb.y + vb.height / 2);
    await page.waitForFunction(() => document.body.classList.contains("uopen") && !document.querySelector("#sheet").hidden && document.querySelector("#sheet #shT"), null, { timeout: 30000 });
    assert.match(await page.textContent("#unit .pu-top"), /512/);
    await page.goBack(); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("the room gallery downloads every photo as one ZIP, named by item, status and date", async () => {
    const page = a.page, at = Date.now(), t = at.toString(36), PX = [PNG.buffer, Buffer.concat([PNG.buffer, Buffer.from([0])])];
    const ids = [];
    for (const buf of PX) ids.push((await A("POST", "/api/upload", new Uint8Array(buf), { "content-type": "image/png" })).body.id);
    await A("PUT", `/api/doc/issues/iz1${t}`, { k: "u514", u: "514", i: 6, st: "open", t: "zip a", team: "", tr: "ot", due: "", ph: [ids[0]], ph2: [], by: ALICE.name, at });
    await A("PUT", `/api/doc/issues/iz2${t}`, { k: "u514", u: "514", i: -1, st: "note", t: "zip b", team: "", tr: "", due: "", ph: [ids[1]], ph2: [], by: ALICE.name, at: at + 1 });
    await fresh(page); await openUnit(page, "514");
    await page.click("[data-gal]"); await page.waitForSelector("[data-galz]");
    // headless Chromium names a posted download "download", so the name is read from the answer's header
    const [dl, res] = await Promise.all([page.waitForEvent("download"), page.waitForResponse((r) => r.url().endsWith("/api/zip")), page.click("[data-galz]")]);
    assert.match(decodeURIComponent(res.headers()["content-disposition"]), /514.*\.zip$/);
    const z = (await import("node:fs")).readFileSync(await dl.path());
    // read the ZIP back: end record -> central directory -> each stored file, with its CRC checked
    const { crc32 } = await import("node:zlib"), e = z.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
    let o = z.readUInt32LE(e + 16); const names = [];
    for (let n = z.readUInt16LE(e + 10); n--; ) {
      const crc = z.readUInt32LE(o + 16), size = z.readUInt32LE(o + 20), nl = z.readUInt16LE(o + 28), lo = z.readUInt32LE(o + 42);
      names.push(z.toString("utf8", o + 46, o + 46 + nl));
      const data = z.subarray(lo + 30 + z.readUInt16LE(lo + 26), lo + 30 + z.readUInt16LE(lo + 26) + size);
      assert.equal(crc32(data), crc); assert.equal(data.length, size);
      o += 46 + nl;
    }
    assert.equal(names.length, 2);
    assert.match(names[0], /^001 .+ - .+ \d{4}-\d{2}-\d{2}\.png$/);
    assert.match(names[1], /^002 (ทั้งห้อง|Whole unit) - /);
    await page.click("#shX");
  });

  await check("the photo viewer fits a tall photo inside a computer screen", async () => {
    const d = await login(BOB);
    await d.page.evaluate(async () => { const c = Object.assign(document.createElement("canvas"), { width: 1500, height: 2000 }); c.getContext("2d").fillRect(0, 0, 1500, 2000);
      const u = URL.createObjectURL(await new Promise((r) => c.toBlob(r, "image/jpeg"))); lbOpen([u], 0); });
    await d.page.waitForFunction(() => document.querySelector("#lbS2 .on img")?.naturalWidth > 0);
    const r = await d.page.$eval("#lbS2 .on img", (im) => { const b = im.getBoundingClientRect(); return [b.top, b.bottom, innerHeight, b.width / b.height]; });
    assert.ok(r[0] >= 0 && r[1] <= r[2], `inside the screen: ${r}`); assert.ok(Math.abs(r[3] - 0.75) < 0.02, "not stretched");
    await d.page.context().close();
  });

  await check("a picked photo, not yet saved, opens in the photo viewer when tapped", async () => {
    const page = a.page;
    await fresh(page); await openUnit(page, "515"); await openItem(page, 6);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT");
    await page.setInputFiles("#cmP", [PNG, { ...PNG, name: "b.png" }]);
    await page.waitForSelector('#sheet [data-phg="cmP"] .pht:not(.add) img >> nth=1');
    await page.click('#sheet [data-phg="cmP"] .pht:not(.add) img >> nth=1');
    await page.waitForSelector("#lb");
    assert.equal(await page.textContent("#lbN"), "2 / 2");
    assert.match(await page.getAttribute("#lbS2 .on img", "src"), /^blob:/);
    await page.keyboard.press("Escape"); await page.waitForSelector("#lb", { state: "detached" });
    assert.equal(await page.$$eval('#sheet [data-phg="cmP"] .pht:not(.add)', (x) => x.length), 2, "photos still picked");
    await page.click("#shX");
  });

  await check("room gallery gathers every photo with its details", async () => {
    const page = a.page, at = Date.now(), t = at.toString(36);
    await A("PUT", `/api/doc/issues/ig1${t}`, { k: "u511", u: "511", i: 6, st: "open", t: "gallery crack", team: "", tr: "ot", due: "", ph: ["g1.png", "g2.png"], ph2: [], by: ALICE.name, at });
    await A("PUT", `/api/doc/issues/ig2${t}`, { k: "u511", u: "511", i: -1, st: "note", t: "gallery unit note", team: "", tr: "", due: "", ph: ["g3.png"], ph2: [], by: ALICE.name, at: at + 1 });
    await fresh(page); await openUnit(page, "511");
    assert.equal((await page.textContent("[data-gal] .bdg")).trim(), "3");
    await page.click("[data-gal]"); await page.waitForSelector(".gal .gti");
    assert.equal(await page.$$eval(".gal .gti", (x) => x.length), 3);
    await page.click('.gal [data-gf="note"]');
    assert.equal(await page.$$eval(".gal .gti", (x) => x.length), 1);
    await page.click('.gal [data-gf="all"]'); await page.click('.gal [data-gs="new"]');
    assert.equal(await page.$$eval(".gal .gti", (x) => x.length), 3);
    await page.click('.gal a.gti[data-ph$="|g2.png"]'); await page.waitForSelector("#lbD .gvgo");
    assert.match(await page.textContent("#lbD"), /gallery crack/);
    assert.match(await page.textContent("#lbD"), /2\/2/);
    { const r = await (await page.$("#lbD .gvgo")).boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); } // page.click/tap never settle on this button inside the viewer await page.waitForSelector("#ntF", { state: "attached" });
    await page.waitForSelector("#lb", { state: "detached" });
  });
  await check("whole-unit notes show a count badge on the note button", async () => {
    const page = a.page; await fresh(page); await openUnit(page, "510");
    assert.equal(await page.$("#addNote .bdg"), null, "no badge without notes");
    const at = Date.now();
    for (const j of [0, 1]) await A("PUT", `/api/doc/issues/ibd${j}${at.toString(36)}`, { k: "u510", u: "510", i: -1, st: "note", t: "unit note " + j, team: "", tr: "", due: "", ph: [], ph2: [], by: ALICE.name, at: at + j });
    await A("PUT", `/api/doc/issues/ibdx${at.toString(36)}`, { k: "u510", u: "510", i: 3, st: "note", t: "item note", team: "", tr: "", due: "", ph: [], ph2: [], by: ALICE.name, at });
    await fresh(page); await openUnit(page, "510");
    assert.equal((await page.textContent("#addNote .bdg")).trim(), "2");
    await page.click("#addNote .bdg"); await page.waitForSelector("#unF");
    assert.equal(await page.$("#unF .qtx"), null, "a whole-unit note offers no suggestions, though notes exist");
  });
  await check("editing a defect offers the item's quick texts", async () => {
    const id = "iqe" + Date.now().toString(36), at = Date.now();
    await A("PUT", `/api/doc/issues/${id}`, { k: "u508", u: "508", i: 7, st: "open", t: "loose hinge", team: "", tr: "ot", due: "", ph: [], ph2: [], by: ALICE.name, at });
    await A("PUT", `/api/doc/issues/${id}b`, { k: "u508", u: "508", i: 7, st: "note", t: "paint scratch", team: "", tr: "", due: "", ph: [], ph2: [], by: ALICE.name, at: at + 1 });
    const page = a.page; await fresh(page);
    await openUnit(page, "508"); await openItem(page, 7);
    await page.click(`#sheet [data-iss="${id}"]`, { button: "right" });
    await page.click('#ctx [data-ca="iedit"]'); await page.waitForSelector("#edF .qtc");
    await page.click('#edF .qtc[data-qt="paint scratch"]');
    assert.equal(await page.inputValue("#edT"), "loose hinge, paint scratch");
    // Owner 2026-12-25 "หน้าแก้ไขยังเป็นรูปแบบเก่า": the same card as in the item popup, with its Save beside the photo buttons; saving goes back at once, with the net slow.
    assert.equal(await page.locator("#edF.jc .jf button.pri").count(), 1); await page.route("**/api/doc/**", async (r) => { if (r.request().method() !== "GET") await new Promise((x) => setTimeout(x, 1200)); await r.continue().catch(() => {}); });
    const ms = await page.evaluate(() => new Promise((ok) => { const t = performance.now(); new MutationObserver((m, o) => { if (document.querySelector("#ntF")) { o.disconnect(); ok(performance.now() - t); } }).observe(document.querySelector("#sheet"), { childList: true, subtree: true }); document.querySelector("#edF button.pri").click(); }));
    assert.ok(ms < 700, "back in " + ms + " ms"); assert.match(await page.textContent("#sheet .cmL"), /loose hinge, paint scratch/); for (let n = 0; n < 40 && (await docs("issues")).find((d) => d.id === id).data.t !== "loose hinge, paint scratch"; n++) await page.waitForTimeout(150); assert.equal((await docs("issues")).find((d) => d.id === id).data.t, "loose hinge, paint scratch"); await page.unroute("**/api/doc/**");
  });
  await check("two users adding photos to the same defect at once keep both photos", async () => {
    const id = "icc" + Date.now().toString(36);
    await A("PUT", `/api/doc/issues/${id}`, { k: "u508", u: "508", i: 6, st: "open", t: "crack by window", team: "", tr: "ot", due: "", ph: [], ph2: [], by: ALICE.name, at: Date.now() });
    for (const { page } of [a, b]) {
      await fresh(page);
      await openUnit(page, "508"); await openItem(page, 6);
      await page.click(`#sheet [data-iss="${id}"]`, { button: "right" });
      await page.click('#ctx [data-ca="iedit"]'); await page.waitForSelector("#edF");
      await page.setInputFiles("#edP", PNG);
    }
    // both edit forms were opened from the same copy; alice saves first, then bob saves from his older copy
    for (const { page } of [a, b]) {
      const saved = page.waitForResponse((r) => r.url().includes(`/api/doc/issues/${id}`) && r.request().method() === "PATCH" && r.status() === 200);
      await page.click("#edF button.pri"); await saved;
    }
    assert.equal((await docs("issues")).find((d) => d.id === id).data.ph.length, 2);
  });

  await check("a cs_log save whose answer was lost, saved again, makes one entry", async () => {
    const { page } = a;
    await fresh(page); await openUnit(page, "508"); await csAdd(page); await page.waitForSelector("#csF");
    const text = "buyer signed handover form " + Date.now();
    await page.fill("#csT", text);
    let first = true;
    await page.route("**/api/doc/cs_log/*", async (route) => {
      if (!first) return route.continue();
      first = false; await route.fetch(); await route.abort("connectionreset"); // the server saved it, the phone never heard back
    });
    await answer(page, () => page.click("#csF button.pri"));
    await page.waitForSelector("#sheet", { state: "hidden" }); // kept on the phone; the outbox sends it again
    await page.waitForFunction(() => /ออฟไลน์|Offline/.test(document.getElementById("offB")?.textContent)); // the lost answer has come back
    await page.unroute("**/api/doc/cs_log/*");
    await page.evaluate(() => document.getElementById("offB").click());
    await page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    assert.equal((await docs("cs_log")).filter((d) => d.data.t === text).length, 1);
  });

  await check("saving a locked step asks once, Cancel writes nothing, and a handover warns about open defects and no signed document", async () => {
    const { page } = a, k = "u521", text = "handover " + Date.now();
    await A("PUT", "/api/doc/issues/icf" + Date.now().toString(36), { k, u: "521", i: 3, st: "open", t: "shower leaks", team: "", tr: "pl", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "521"); await csAdd(page); await page.waitForSelector("#csF");
    await page.selectOption("#csS", "hand"); await page.fill("#csT", text);
    const asked = await answer(page, () => page.click("#csF button.pri"), false);
    await page.focus("#csDate"); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    assert.equal(await page.locator("dialog.ask[open]").count(), 1, "the Enter that asks does not answer"); await page.keyboard.press("Escape"); await page.waitForSelector("dialog.ask", { state: "detached" });
    await page.waitForTimeout(800);
    assert.match(asked, /ถาวร/); assert.match(asked, /521/); assert.match(asked, /งานต้องแก้ 1 รายการ/); assert.match(asked, /เอกสารที่เซ็น/);
    assert.equal(await page.isVisible("#csF"), true, "the form stays open");
    assert.equal((await docs("cs_log")).filter((d) => d.data.t === text).length, 0, "nothing saved");
    await answer(page, () => page.click("#csF button.pri")); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.equal(await until(async () => (await docs("cs_log")).filter((d) => d.data.t === text).length), 1);
  });

  await check("a just-saved step shows once in the step history, before and after the next sync", async () => {
    const { page } = a, text = "step once " + Date.now();
    await fresh(page); await openUnit(page, "522");
    await csAdd(page); await page.waitForSelector("#csF");
    await page.selectOption("#csS", "note"); await page.fill("#csT", text);
    await answer(page, () => page.click("#csF button.pri")); await page.waitForSelector("#sheet", { state: "hidden" });
    await csBox(page);
    const shown = () => page.$$eval("#sheet .csh .lg", (x, t) => x.filter((e) => e.textContent.includes(t)).length, text);
    assert.equal(await shown(), 1, "right after saving");
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await page.waitForTimeout(1500);
    assert.equal(await shown(), 1, "after the next sync");
  });

  await check("the contractor job sheet can be limited to one floor, and the sheet has no mark-sent button", async () => {
    const { page } = a, t = Date.now().toString(36);
    for (const [u, f] of [["1103", 11], ["1203", 12]]) await A("PUT", `/api/doc/issues/ifl${u}${t}`, { k: "u" + u, u, i: 3, st: "open", t: "leak " + u, team: "", tr: "pl", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-jobs", (x) => x.click()); await page.waitForSelector("#sFl");
    await page.selectOption("#sTr", "pl"); await page.selectOption("#sFl", "12");
    const txt = await page.inputValue("#sTxt");
    assert.match(txt, /1203/); assert.doesNotMatch(txt, /1103/); assert.match(txt, /ชั้น 12/);
    assert.equal(await page.$("#sMark"), null); assert.equal(await page.$("#sUn"), null);
  });

  await check("the contractor job text heads each floor with its team, and the printed job sheet names the team of the floor (no team picker)", async () => {
    const { page } = a, t = Date.now().toString(36);
    for (const u of ["1105", "1205"]) await A("PUT", `/api/doc/issues/itm${u}${t}`, { k: "u" + u, u, i: 3, st: "open", t: "team leak " + u, team: "", tr: "pl", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-jobs", (x) => x.click()); await page.waitForSelector("#sTr");
    assert.equal(await page.$("#sTm"), null, "the job text has no team picker: floors already belong to a team");
    await page.selectOption("#sTr", "pl");
    const txt = await page.inputValue("#sTxt");
    assert.match(txt, /ชั้น 12 · ทีม MOTI ──[^]*team leak 1205[^]*ชั้น 11 · ทีม POY ──[^]*team leak 1105/, "each floor heading names its team");
    await fresh(page);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-print", (x) => x.click()); await page.waitForSelector("#pK");
    await page.selectOption("#pK", "fix"); await page.selectOption("#pT2", "pl");
    assert.equal(await page.$("#pTm2"), null, "the print sheet has no team picker");
    await page.selectOption("#pF2", "11");
    assert.match(await page.$eval('#pF2 option[value="11"]', (o) => o.textContent), /ชั้น 11 · ทีม POY/, "the floor dropdown names the floor's team");
    assert.match(await page.$eval('#pF option[value="12"]', (o) => o.textContent), /12 · ทีม MOTI/);
    const html = await page.evaluate(() => printFix());
    assert.match(html, /team leak 1105/); assert.doesNotMatch(html, /team leak 1205/); assert.match(html, /ทีม POY/);
  });

  await check("the job text can switch to not-installed work: per trade, floors name their team, items list their units", async () => {
    const { page } = a;
    await A("PUT", "/api/doc/r2/u1107", { b: "111w" + "1".repeat(25), e: {}, c: false, d: "", by: "x", at: Date.now() });
    await fresh(page);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-jobs", (x) => x.click()); await page.waitForSelector("#sK");
    await page.click('#sK [data-sk="w"]'); await page.selectOption("#sFl", "11");
    const txt = await page.inputValue("#sTxt");
    assert.match(txt, /🧰 งานติดตั้งช่าง/); assert.match(txt, /── ชั้น 11 · ทีม POY ──/); assert.match(txt, /▪ [^\n]+: [^\n]*1107/);
    assert.doesNotMatch(txt, /ชั้น 12/);
    await page.click('#sK [data-sk="fix"]'); assert.doesNotMatch(await page.inputValue("#sTxt"), /🧰/);
  });

  await check("work to do counts defects and not-installed everywhere: tab, map mode, side list, filter, dashboard, print", async () => {
    const { page } = a;
    await A("PUT", "/api/doc/r2/u1108", { b: "1111w" + "1".repeat(24), e: {}, c: false, d: "", by: "x", at: Date.now() });
    await fresh(page);
    await toFloor(page, 11);
    // The frame (owner 2026-12-22): one top bar and a bottom menu on a phone, with nothing cut off on the narrowest one.
    const was=page.viewportSize(); await page.setViewportSize({width:360,height:740});
    assert.deepEqual(await page.evaluate(()=>{const b=i=>document.getElementById(i).getBoundingClientRect(),n=document.getElementById("nav").getBoundingClientRect(),v=document.getElementById("vt");return [new Set(["who","inboxBtn","srch","fBtn"].map(i=>Math.round(b(i).top))).size,v.scrollWidth<=v.clientWidth,innerHeight-Math.round(n.bottom)===8,["tDash","tMap","tItem","tFix","menu"].every(i=>b(i).width>=44&&b(i).height>=44&&b(i).top>=n.top),document.documentElement.scrollWidth<=innerWidth]}),[1,true,true,true,true]);
    for (const [t, name] of [["tDash", "สรุป"], ["tItem", "รายการ"], ["tFix", "งานค้าง"], ["tMap", "ผังห้อง"]]) { await page.click("#" + t); assert.equal(await page.textContent("#vt"), name); assert.equal(await page.getAttribute("#" + t, "aria-selected"), "true"); }
    // The number filter waits behind the filter button and stays in view while it is filtering.
    if (await page.isVisible("#fQ")) await page.click("#fBtn"); assert.equal(await page.isVisible("#fQ"), false); await page.click("#fBtn"); await page.fill("#fQ", "11"); await page.click("#fBtn"); assert.equal(await page.isVisible("#fQ"), true); await page.fill("#fQ", ""); assert.equal(await page.isVisible("#fQ"), true, "it stays while being typed in"); await page.$eval("#fQ", (e) => e.blur()); assert.equal(await page.isVisible("#fQ"), false);
    // Installed from the home screen it opens without the browser's title bar.
    const mf = await page.evaluate(async () => { const r = await fetch(document.querySelector('link[rel="manifest"]').href), m = await r.json(); return [m.display, m.scope, (await Promise.all(m.icons.map((i) => fetch(i.src)))).every((x) => x.ok && /png/.test(x.headers.get("content-type")))]; });
    assert.deepEqual(mf, ["standalone", "/", true]);
    await toFloor(page, 11);
    await page.setViewportSize(was);
    assert.ok(Number((await page.textContent("#fixN .kr.ka")).replace(/,/g, "")) > 0, "the count of units not fully installed");
    assert.equal(await page.locator("#fixN .kr.ka").count(), 1, "the tab shows the not-installed count");
    await page.click("#mW");
    assert.equal(await page.getAttribute('#map .c[data-k="u1108"]', "style").then((x) => /--tc:var\(--sw\)/.test(x)), true, "a unit with only not-installed items is amber");
    assert.match(await page.textContent("#tleg"), /ยังไม่ติดตั้งครบ/);
    await page.click("#mP");
    assert.match(await page.getAttribute('#map .c[data-k="u1108"]', "class"), /\bwi\b/, "progress mode marks a unit with items not installed (class wi)");
    assert.match(await page.getAttribute('#map .c[data-k="u1108"]', "title"), /ยังไม่ติดตั้ง 1/);
    assert.deepEqual(await page.$$eval("#recent h3", (h) => h.map((x) => x.textContent.replace(/\s*\(.*$/, ""))), ["อัปเดตล่าสุด"], "side list shows recently updated only (work-to-do list removed)");
    assert.equal(await page.locator('#fShow option[value="w"]').count(), 1);
    await page.click("#tDash"); await page.waitForSelector('#dash [data-dkpi="w"]');
    assert.match(await page.evaluate(() => repPages().join("")), /ห้องยังไม่ติดตั้งครบ/);
    await page.click("#tMap");
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-print", (x) => x.click()); await page.waitForSelector("#pK");
    await page.selectOption("#pK", "inst"); assert.equal(await page.isVisible("#pT2"), true);
    await page.selectOption("#pF2", "11");
    const html = await page.evaluate(() => printInst());
    assert.match(html, /ใบงานติดตั้ง/); assert.match(html, /1108/); assert.match(html, /ทีม POY/);
  });

  await check("the fix list has no re-check tab: an old 'fixed' defect shows under ต้องแก้ and CS passes it with one tap", async () => {
    const { page } = a, id = "ifx" + Date.now().toString(36), cur = async () => (await docs("issues")).find((d) => d.id === id).data;
    await A("PUT", `/api/doc/issues/${id}`, { k: "u524", u: "524", i: 3, st: "fixed", t: "shower drips", fn: "valve", team: "", tr: "pl", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page); await page.click("#tFix");
    assert.deepEqual(await page.$$eval("#fxSeg button", (b) => b.map((x) => x.dataset.fst)), ["open", "w", "closed"]);
    await page.waitForSelector(`#fixList [data-fdone="${id}"]`);
    assert.equal(await page.locator(`#fixList [data-reopen], #fixList [data-fix]`).count(), 0);
    assert.equal(await page.locator("#fixList").getByText("รอตรวจซ้ำ").count(), 0);
    await page.click(`#fixList [data-fdone="${id}"]`);
    await page.waitForFunction(async (id) => (await (await fetch("/api/sync?since=0")).json()).docs.some((x) => x.id === id && x.data.st === "closed"), id, { polling: 300 });
    assert.equal((await cur()).cb, ALICE.name);
  });

  await check("project settings are admin-only: a non-admin's long-press offers no checklist changes and the menu has no settings; 'not in type' needs a second tap", async () => {
    const { page } = b;
    await fresh(page); await openUnit(page, "525");
    await page.click("#unit button.it >> nth=0", { button: "right" }); await page.waitForSelector('#ctx [data-ca="byitem"]');
    assert.deepEqual(await page.$$eval("#ctx [data-ca]", (x) => x.map((e) => e.dataset.ca)), ["byitem"]);
    await page.keyboard.press("Escape"); await page.waitForSelector("#ctx", { state: "detached" });
    await page.click("#unit h3.gh >> nth=0", { button: "right" }); await page.waitForTimeout(600);
    assert.equal(await page.$("#ctx"), null, "no category menu");
    assert.equal(await page.$("#unit [data-tyed2]"), null, "unit type is not a link to the type editor");
    await page.$eval("#menu", (x) => x.click()); await page.waitForSelector("#sheet #m-lang");
    assert.equal(await page.$("#m-types,#m-rooms,#m-trade"), null, "no settings in the menu");
    await page.keyboard.press("Escape");
    const { page: pa } = a, ty = async () => (await docs("settings")).find((d) => d.id === "typeitems")?.data.hide?.["1B-B"] || [];
    await fresh(pa); await openUnit(pa, "525");
    await pa.click("#unit button.it >> nth=0", { button: "right" }); await pa.click('#ctx [data-ca="tyoff"]');
    await pa.waitForTimeout(500);
    assert.deepEqual(await ty(), [], "one tap does nothing yet");
    assert.match(await pa.textContent('#ctx [data-ca="tyoff"]'), /แตะอีกครั้ง/);
    const inType = (await A("GET", "/units.json")).body.filter((r) => r[3] === "1B-B").length.toLocaleString();
    assert.ok((await pa.textContent('#ctx [data-ca="tyoff"]')).includes(`${inType} ห้อง`), "says how many units it hides the item in");
    await pa.click('#ctx [data-ca="tyoff"]');
    await pa.waitForFunction(async () => ((await (await fetch("/api/sync?since=0")).json()).docs.find((d) => d.id === "typeitems")?.data.hide?.["1B-B"] || []).length === 1, null, { polling: 300 });
    await A("PUT", "/api/doc/settings/typeitems", { hide: {}, only: {}, cnt: { "2B-A": { 0: 2 } }, by: "x", at: Date.now() });
  });

  await check("a customer item added on a later day than the last visit needs a reason, and the inspection sheet prints it with a server doc number, item numbers and page x/y", async () => {
    const { page } = a, k = "u526", text = "door scratch " + Date.now(), past = new Date(Date.now() - 3 * 864e5 + 7 * 36e5).toISOString().slice(0, 10);
    await A("PUT", "/api/doc/cs_log/lcu526" + Date.now().toString(36), { k, u: "526", s: "cust", r: 1, res: "fix", d: past, t: "", ph: [], by: "x", at: Date.now() - 3 * 864e5 });
    await fresh(page); await openUnit(page, "526"); await openItem(page, 13);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmC");
    await page.check("#cmC"); await page.fill("#cmT", text);
    await answer(page, () => page.click("#ntF button.pri"), false);
    await page.waitForFunction(() => /ต้องมีหมายเหตุ/.test(document.getElementById("cmMsg").textContent));
    const find = async () => (await docs("issues")).find((x) => x.data.t === text);
    assert.equal(await find(), undefined, "no reason, nothing saved");
    assert.match(await answer(page, () => page.click("#ntF button.pri"), "buyer found it on a walk-through"), /เพิ่มหลังลูกค้าตรวจครั้งที่ 1/);
    await page.waitForFunction(() => !document.getElementById("cmT")?.value);
    const d = (await until(find)).data;
    assert.deepEqual([d.src, d.add, d.rk], ["cu", 1, "buyer found it on a walk-through"]);
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-print", (x) => x.click()); await page.waitForSelector("#prF");
    await page.selectOption("#pK", "cust"); await page.click("#prF button.pri");
    await page.waitForFunction(() => window.__printed);
    const sheet = await page.evaluate(() => ({ head: document.querySelector("#print .qpage .qhd").textContent, pages: [...document.querySelectorAll("#print .qpn")].map((x) => x.textContent), nos: [...document.querySelectorAll("#print .qpage td.qno")].map((x) => x.textContent).filter(Boolean), body: document.getElementById("print").textContent }));
    assert.match(sheet.head, /GS-INS-\d{4}-\d{4}/);
    assert.deepEqual(sheet.pages, ["หน้า 1/1"]);
    assert.deepEqual(sheet.nos, ["1"], "the one item raised, numbered");
    assert.match(sheet.body, /เพิ่มหลังการตรวจครั้งที่ 1: buyer found it on a walk-through/);
    assert.match(sheet.body, /ลงนาม การตรวจครั้งที่ 2/);
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  });

  await check("the contractor job sheet print: one floor, a server doc number, numbered rows, page x/y and the CS re-check signature", async () => {
    const { page } = a, t = Date.now().toString(36);
    for (const [u, f] of [["1104", 11], ["1204", 12]]) await A("PUT", `/api/doc/issues/ijp${u}${t}`, { k: "u" + u, u, i: 19, st: "open", t: "socket loose " + u, team: "", tr: "el", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page); await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-print", (x) => x.click()); await page.waitForSelector("#prF");
    await page.selectOption("#pK", "fix"); await page.selectOption("#pT2", "el"); await page.selectOption("#pF2", "11"); await page.click("#prF button.pri");
    await page.waitForFunction(() => window.__printed);
    const p = await page.evaluate(() => ({ head: document.querySelector("#print .qhd").textContent, pages: [...document.querySelectorAll("#print .qpn")].map((x) => x.textContent), rows: [...document.querySelectorAll("#print td.qno")].map((x) => x.textContent), body: document.getElementById("print").textContent }));
    assert.match(p.head, /GS-JOB-\d{4}-\d{4}/); assert.match(p.head, /ชั้น 11/);
    assert.deepEqual(p.pages, ["หน้า 1/1"]); assert.deepEqual(p.rows, ["1"]);
    assert.match(p.body, /socket loose 1104/); assert.doesNotMatch(p.body, /1204/); assert.match(p.body, /ผู้ตรวจซ้ำ/);
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  });

  await check("a customer visit records the next appointment date or why there is none", async () => {
    const { page } = a, mine = async () => (await docs("cs_log")).filter((d) => d.data.k === "u527").map((d) => d.data);
    await fresh(page); await openUnit(page, "527"); await csAdd(page); await page.waitForSelector("#csF");
    await page.selectOption("#csS", "cust");
    await page.click("#csF button.pri");
    await page.waitForFunction(() => /วันนัดตรวจครั้งถัดไป/.test(document.getElementById("csMsg").textContent));
    await page.selectOption("#csWhy", "other"); await page.click("#csF button.pri");
    await page.waitForFunction(() => /ระบุเหตุผล/.test(document.getElementById("csMsg").textContent));
    assert.deepEqual(await mine(), [], "nothing saved yet");
    await page.fill("#csWhyT", "buyer abroad until January");
    await answer(page, () => page.click("#csF button.pri")); await page.waitForSelector("#sheet", { state: "hidden" });
    await csAdd(page); await page.waitForSelector("#csF");
    await page.selectOption("#csS", "cust"); await page.fill("#csNx", "2099-01-15");
    await answer(page, () => page.click("#csF button.pri")); await page.waitForSelector("#sheet", { state: "hidden" });
    await until(async () => (await mine()).length === 2);
    const got = (await mine()).sort((x, y) => x.at - y.at).map((d) => [d.r, d.nx || "", d.why || "", d.whyT || ""]);
    assert.deepEqual(got, [[1, "", "other", "buyer abroad until January"], [2, "2099-01-15", "", ""]]);
    await csBox(page); await page.click("#sheet .csh summary");
    const hist = await page.textContent("#sheet .csh");
    assert.match(hist, /ยังไม่มีนัด: อื่นๆ \(buyer abroad until January\)/); assert.match(hist, /นัดครั้งถัดไป 15 ม\.ค\./);
  });

  await check("customer items warn before their fix date (30 days, warned 7 before) in the unit view and fix list, and an admin can change both numbers", async () => {
    const { page } = a, t = Date.now().toString(36), day = 864e5;
    for (const [n, ago] of [["a", 25], ["b", 40], ["c", 1]]) await A("PUT", `/api/doc/issues/idl${n}${t}`, { k: "u528", u: "528", i: 3, st: "open", t: "cust " + n, team: "", tr: "pl", due: "", ph: [], ph2: [], by: "x", at: Date.now() - ago * day, src: "cu", rnd: 1 });
    await fresh(page); await openUnit(page, "528");
    await csBox(page); assert.match(await page.textContent("#sheet .csb .dlw"), /เลยกำหนดแก้ 1 · ใกล้ครบกำหนด 1 รายการ/);
    if (await page.isVisible("#shX")) await page.click("#shX");
    await page.click("#back"); await page.click("#tFix");
    const R = '#fixList .fxi:has(.fxk[data-k="u528"]) .dlw';
    const tags = async () => page.$$eval(R, (x) => x.map((e) => e.textContent.replace(/ \(.*\)/, "")).sort());
    await page.waitForFunction((R) => document.querySelectorAll(R).length === 2, R);
    assert.deepEqual(await tags(), ["⏰ อีก 5 วันครบกำหนดแก้", "⏰ เลยกำหนดแก้ 10 วัน"]);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-cfg", (x) => x.click()); await page.waitForSelector("#cf-days");
    await page.fill("#cf-days", "60"); await page.fill("#cf-warn", "21"); await page.click("#cfF button.pri"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.waitForFunction((R) => document.querySelectorAll(R).length === 1, R);
    assert.deepEqual(await tags(), ["⏰ อีก 20 วันครบกำหนดแก้"]);
    const cfg = (await docs("settings")).find((d) => d.id === "cfg").data;
    assert.deepEqual([cfg.days, cfg.warn], [60, 21]);
    await A("PUT", "/api/doc/settings/cfg", { by: "x", at: Date.now() });
    await page.click("#tMap");
  });

  await check("a wrong locked step is voided by long-press: it stays, struck out with who and when, and no longer sets the stage", async () => {
    const { page } = a, id = "lvf" + Date.now().toString(36);
    await A("PUT", `/api/doc/cs_log/${id}`, { k: "u530", u: "530", s: "hand", d: "2026-12-02", t: "handover by mistake", ph: [], by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "530"); await csBox(page);
    assert.match(await page.textContent("#sheet .csb .stp"), /ส่งมอบ/);
    await page.click("#sheet .csh summary");
    await page.click(`#sheet .lg[data-lg="${id}"]`, { button: "right" }); await page.click('#ctx [data-ca="lvoid"]');
    await page.waitForTimeout(400);
    assert.equal((await docs("cs_log")).some((d) => d.id === "v-" + id), false, "one tap does nothing yet");
    await page.click('#ctx [data-ca="lvoid"]');
    await page.waitForSelector("#sheet .lg.voided .vdb");
    assert.match(await page.textContent("#sheet .lg.voided"), /ยกเลิกแล้ว โดย Alice ทดสอบ[^]*handover by mistake/);
    assert.doesNotMatch(await page.textContent("#sheet .csb .stp"), /ส่งมอบ/);
    assert.equal((await docs("cs_log")).find((d) => d.id === id).data.t, "handover by mistake", "the entry itself is unchanged");
    assert.equal(await page.$(`#sheet .lg[data-lg="${id}"]`), null, "a voided entry offers no second void");
  });

  await check("tap targets on the unit screen and fix list are at least 44 px, the defect form says ช่าง, and a floor almost done shows 99.x%, not 100%", async () => {
    const { page } = a;
    const small = () => page.evaluate(() => [...document.querySelectorAll("button, select, input:not([type=hidden]):not([type=file])")].filter((e) => { if (e.closest("#vMap") && !e.closest("#unit")) return false; /* the map behind the drawer */ const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43.9 || r.width < 43.9); }).map((e) => (e.id || e.className) + " " + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height)));
    await fresh(page); await openUnit(page, "531");
    const sm = await small(); assert.deepEqual(sm, [], JSON.stringify(sm));
    await openItem(page, 3); await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmTr");
    assert.match(await page.textContent("#ntF .fx2 label"), /^ช่าง/); assert.doesNotMatch(await page.textContent("#ntF"), /ผรม\.|ผู้รับเหมา/);
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.click("#back"); await page.click("#tFix");
    assert.deepEqual(await small(), [], "fix list");
    const us = (await A("GET", "/units.json")).body.filter((r) => r[1] === 57).map((r) => r[0]);
    for (const [n, u] of us.entries()) {
      await fresh(page); await openUnit(page, u);
      const ids = await page.$$eval("#unit button.it", (x) => x.map((b) => b.dataset.i)), e = {};
      for (const i of ids) if (!/^\d+$/.test(i)) e[i] = "1";
      await A("PUT", `/api/doc/r2/u${u}`, { b: (n ? "1" : "x") + "1".repeat(28), e, c: false, d: "", by: "x", at: Date.now() });
    }
    await fresh(page); await page.click("#tDash"); await page.click('[data-dby="fl"]');
    const row = page.locator("#dash .tsR.tsFl", { hasText: /^ชั้น 57/ }); assert.equal(await row.locator("em").textContent(), "99%");
    await row.locator(".tsNm").click();
    await page.waitForSelector('#dash .pgm[data-dfl="57"]');
    await page.click('#dash .pgm[data-dfl="57"]'); await page.waitForSelector('#map .fl[data-f="57"]');
  });

  // The crew web's progress format in CS (owner 2026-12-22): by job or floor, rooms counted once per job, and the print says the same.
  await check("summary: progress by job and by floor counts rooms as the crew web does; a part opens the item list, the floor opens the map", async () => {
    const { page } = a, us = (await A("GET", "/units.json")).body.filter((r) => r[1] === 58).map((r) => r[0]);
    for (const [n, u] of us.entries()) await A("PUT", `/api/doc/r2/u${u}`, { b: (n === 0 ? "x" : n === 1 ? "w" : n === 2 ? "-" : "1") + "-".repeat(28), e: {}, c: false, d: "", by: "x", at: Date.now() });
    await A("PUT", "/api/doc/issues/ipg1", { k: "u" + us[1], u: us[1], i: 0, st: "note", t: "สถานะ: กำลังติดตั้ง", ph: [], by: "ช่างทดสอบ", at: Date.now() + 5, crew: { id: "d", n: "ช่างทดสอบ", tn: "ทีมทดสอบ" } });
    await A("PUT", "/api/doc/issues/ipg2", { k: "u" + us[0], u: us[0], i: 0, st: "open", t: "น้ำซึม", ph: [], by: "x", at: Date.now() });
    // One place per item here: an earlier check gives 2B-A two basins, and a room is done only when both passed.
    await A("PUT", "/api/doc/settings/typeitems", { hide: {}, only: {}, cnt: {}, by: "x", at: Date.now() });
    const was = page.viewportSize();
    for (const w of [390, 1366]) {
      await page.setViewportSize({ width: w, height: 844 }); await fresh(page); await page.click("#tDash");
      await page.waitForFunction(() => { const g = progOf(""); return g.J[0].f[g.FL.indexOf(58)]?.g === 1; }); /* the seeded rooms have arrived */ await page.click('[data-dby="job"]'); await page.click('[data-dso="ord"]');
      const first = page.locator("#dash .tsR.jb").first(), b = first.locator(".tsNm"), name = await b.locator("span").first().textContent(), rows = () => page.$$eval("#dash .tsR[data-dst]", (l) => l.map((e) => ({ n: e.querySelector(".tsNm span").textContent, p: parseFloat(e.querySelector("em").textContent.replace("<", "")), o: +(e.querySelector(".fx").textContent.replace(/[^\d]/g, "")) || 0, w: +(e.querySelector(".wt").textContent.replace(/[^\d]/g, "")) || 0 })));
      await b.click(); assert.equal(await b.getAttribute("aria-expanded"), "true");
      const v = await page.evaluate(() => { const g = progOf(""), i = g.FL.indexOf(58); return [g.J[0].name, g.J[0].f[i], i]; });
      assert.deepEqual(v.slice(0, 2), [name, { n: us.length, d: us.length - 3, g: 1, b: 1, w: 0 }], "one room each: to fix, installing, not checked");
      const cell = page.locator(`#dash [data-pgo="0:${v[2]}"]`); assert.match(await cell.getAttribute("aria-label"), new RegExp(`^58 ${Math.round((us.length - 3) * 100 / us.length)}%$`));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await b.click(); assert.equal(await page.locator("#dash .tsGp.on").count(), 0, "a second press closes it"); await b.click(); await page.waitForTimeout(350);
      await cell.click(); await page.waitForSelector("#biMain"); assert.equal(await page.getAttribute("#tItem", "aria-selected"), "true"); assert.match(await page.textContent(".bisel summary"), new RegExp(name.replace(/[^ก-๙a-zA-Z ]/g, "."))); if (w > 999) assert.equal(await page.textContent("#tbL"), "58");
      await page.click("#tDash"); assert.equal(await page.locator('#dash .tsGp.on [data-dst="j0"]').count(), 1, "what was open is still open on the way back");
      // Orders, and the contractor rows: each is the sum of its jobs, and its numbers open exactly the list they count.
      await page.click('[data-dso="slow"]'); let l = await rows(); assert.ok(l.length > 20 && l.every((x, i) => !i || x.p >= l[i - 1].p), "slowest first");
      await page.click('[data-dso="fix"]'); l = await rows(); assert.ok(l[0].o > 0 && l.every((x, i) => !i || x.o <= l[i - 1].o), "most to fix first"); await page.click('[data-dso="wait"]'); l = await rows(); assert.ok(l.every((x, i) => !i || x.w <= l[i - 1].w), "most waiting first");
      await page.click('[data-dby="tr"]'); assert.equal(await page.getAttribute('[data-dso="slow"]', "aria-pressed"), "true");
      assert.ok(await page.evaluate(() => { const g = progOf(""), sum = (l) => l.reduce((a, v) => a + v.n + v.d * 1e4, 0); return sum(Object.values(g.tr)) === sum([g.all]) && document.querySelectorAll("#dash .tsR.tr").length >= Object.keys(g.tr).length; }), "the contractors add up to the building");
      { const tr = await page.evaluate((W) => { const r = [...document.querySelectorAll('#dash .tsR.tr[data-dst^="t"]')].find((e) => /\d/.test(e.querySelector(".fx").textContent)); if (!W) r.querySelector(".tsNm").click(); return [r.dataset.dst.slice(1), +r.querySelector(".fx").textContent.replace(/[^\d]/g, "")]; }, w > 999);
        const go = page.locator(`#dash [data-dtr="${tr[0]}"][data-dtk="open"]`); await go.click(); await page.waitForSelector("#vFix:not([hidden])"); assert.equal(await page.$eval("#fTr", (e) => e.value), tr[0]); assert.equal(+(await page.textContent('#fxSeg [data-fst="open"] b')).replace(/,/g, ""), tr[1], "the list has as many as the number said"); await page.click("#tDash"); await page.waitForSelector("#dash .tsR.tr"); }
      { const row = page.locator('#dash .tsR[data-dst="j0"]'); await page.click('[data-dby="job"]'); const go = w > 999 ? row.locator('[data-dbk="d"]') : page.locator('#dash [data-dbi="0"][data-dbk="d"]'); if (w < 999) await row.locator(".tsNm").click(); await go.click(); await page.waitForSelector("#biMain"); assert.match(await page.textContent(".bisel summary"), new RegExp(name.replace(/[^ก-๙a-zA-Z ]/g, "."))); await page.click("#tDash"); }
      if (w > 999) { const sky = page.locator("#dash .sky"), bx = await sky.boundingBox(); await page.mouse.move(bx.x + bx.width * (v[2] + .5) / await page.locator("#dash .sky i").count(), bx.y + 40); assert.match(await page.textContent("#tip"), /ชั้น 58 · เสร็จ/); assert.ok(await page.isVisible("#dash .tsLn")); await page.mouse.move(5, 5); assert.equal(await page.isVisible("#tip"), false); }
      await page.click("#dash .tsTm summary"); assert.equal(await page.locator("#dash .tsTm [data-dteam]").count(), await page.locator('#dash [data-dteam-sel]:not([data-dteam-sel=""])').count()); assert.ok(await page.isVisible("#dash .tsTm table")); await page.evaluate(() => renderDash()); assert.ok(await page.isVisible("#dash .tsTm table"), "a redraw leaves it open"); await page.click("#dash .tsTm summary");
      await page.click('[data-dby="fl"]'); const row = page.locator("#dash .tsR.tsFl", { hasText: /^ชั้น 58/ }), pc = await row.locator("em").textContent(); await row.locator(".tsNm").click();
      // The report is the crew web's: a preview of the very pages that are printed, in the language picked, with the parts picked.
      { await page.evaluate(() => { window.print = () => { window.__rp = [...document.querySelectorAll("#print .rp")].map((e) => e.textContent); }; window.__rp = null; });
        await page.click("#dPrint"); await page.waitForSelector(".rpv .rp"); const P = () => page.$$eval(".rpv .rp", (l) => l.map((e) => e.textContent));
        assert.equal(await page.inputValue("#pK"), "sum"); let pg = await P(); assert.match(pg[0], /ของงานทั้งตึก[\s\S]*งานค้างแก้[\s\S]*ผู้อนุมัติ/); assert.ok(pg.some((x) => /แยกตามทีม[\s\S]*แยกตามช่าง/.test(x)) && !pg.some((x) => /รายละเอียด/.test(x)), "the long list of defects is left out until asked for");
        const row = await page.evaluate(() => [...document.querySelectorAll(".rpv .dn tr")].find((r) => r.cells[0].textContent === "58").lastElementChild.textContent); assert.ok(row === pc || row === "–" && pc === "0%", `floor 58: ${row} in the report, ${pc} on the page`);
        assert.ok(await page.$$eval(".rpv .rp", (l) => l.every((r) => { const f = r.querySelector(".sg3") || r.querySelector(".pf"), e = [...r.children].filter((x) => !x.matches(".sg3,.pf")).at(-1); return e.offsetTop + e.offsetHeight <= f.offsetTop; })), "nothing runs into the foot of a page");
        await page.click('[data-rpt="fix"]'); await page.click('[data-rpt="sign"]'); await page.click('[data-plang="en"]'); pg = await P(); assert.match(pg[0], /of all work is done/); assert.doesNotMatch(pg[0], /Approved by/); assert.ok(pg.some((x) => /Open defects[\s\S]*Details/.test(x)));
        await page.click("#prF button.pri"); await page.waitForFunction(() => window.__rp); const out = await page.evaluate(() => window.__rp); assert.deepEqual(out.slice(0, pg.length), pg, "what is printed is what was shown");
        await page.evaluate(() => { dispatchEvent(new Event("afterprint")); localStorage.removeItem("gsPLang"); }); }
      await page.click('#dash .pgm[data-dfl="58"]'); await page.waitForSelector('#map .fl[data-f="58"]');
    }
    await page.setViewportSize(was); await A("DELETE", "/api/doc/issues/ipg2");
    await A("PUT", "/api/doc/settings/typeitems", { hide: {}, only: {}, cnt: { "2B-A": { 0: 2 } }, by: "x", at: Date.now() });
  });

  await check("a contractor name with script in it shows as text", async () => {
    const { page } = a; await fresh(page);
    await openUnit(page, "504"); await page.click("#unit button.it >> nth=0");
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmTr");
    await answer(page, () => page.selectOption("#cmTr", "__new"), "<img src=x onerror=__xss=1>");
    await page.waitForFunction(() => [...document.querySelectorAll("#cmTr option")].some((o) => o.selected && o.textContent.includes("<img")));
    const saved = page.waitForResponse((r) => r.url().includes("/api/doc/issues/") && r.request().method() === "PATCH");
    await page.fill("#cmT", "tile cracked"); await page.click("#ntF button.pri"); await saved;
    await page.waitForFunction(() => [...document.querySelectorAll("#sheet .cmL .note")].some((e) => e.textContent.includes("<img src=x onerror=__xss=1>")));
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    assert.equal(await page.$$eval("#sheet .cmL img[onerror]", (x) => x.length), 0);
  });

  await check("a category name with script in it shows as text in Contractor per item", async () => {
    const { page } = a; await fresh(page);
    await openUnit(page, "505");
    await page.click("#unit h3.gh >> nth=0", { button: "right" }); await page.click('#ctx [data-ca="gnew"]');
    await page.fill("#ctx input[name=th]", "<img src=x onerror=__xss2=1>"); await page.click("#ctx form.cin button.pri");
    await page.waitForFunction(() => [...document.querySelectorAll("#unit h3.gh")].some((h) => h.textContent.includes("<img")));
    await page.waitForTimeout(700); // a second menu within 600 ms of the last is ignored on purpose (one press can fire both pointer and contextmenu)
    await page.click("#unit button.it >> nth=0", { button: "right" }); await page.click('#ctx [data-ca="move"]');
    await page.$$eval("#ctx [data-pick]", (bs) => bs.find((x) => x.textContent.includes("<img")).click());
    await page.waitForResponse((r) => r.url().includes("/api/doc/settings/groups"));
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-trade", (x) => x.click());
    await page.waitForFunction(() => [...document.querySelectorAll("#sheet h3")].some((h) => h.textContent.includes("<img src=x onerror=__xss2=1>")));
    assert.equal(await page.evaluate(() => window.__xss2), undefined);
  });

  await check("deliveries: a non-admin adds a container, moves its ETA (the old date stays in its history) and receives it with a photo; it shows on the dashboard", async () => {
    const { page } = b; await fresh(page);
    const iso = (d) => new Date(Date.now() + d * 864e5 + 7 * 36e5).toISOString().slice(0, 10);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-ship", (x) => x.click());
    await page.click("#shAdd"); await page.fill("#shN", "Room door-11"); await page.fill("#shLd", iso(-2)); await page.fill("#shEta", iso(3));
    /* a second press while the first is on its way adds nothing */
    await page.evaluate(() => { const b = document.querySelector("#shF button[type=submit]"); b.click(); b.click(); });
    const mine = async () => (await docs("ship")).find((d) => d.data.name === "Room door-11");
    assert.ok(await until(mine), "saved on the server");
    await page.waitForSelector('#shF:not([data-id=""])'); /* the add form gives way to the item before the date is changed */
    assert.equal((await docs("ship")).filter((d) => d.data.name === "Room door-11").length, 1, "added once");
    assert.equal(await page.$("#shDel"), null, "no delete button for a non-admin");
    await page.fill("#shEta", iso(5)); await page.click("#shF button[type=submit]");
    assert.ok(await until(async () => (await mine())?.data.eta === iso(5)));
    await page.waitForFunction(() => /เดิม|was/.test(document.getElementById("sheet").textContent)); /* history keeps the old date */
    await page.setInputFiles("#shP", PNG); await page.fill("#shRt", "2 panels broken");
    await page.click("#shR button.pri");
    const rc = await until(async () => { const d = await mine(); return d?.data.rc?.ph?.length && !d.data.rc.ph[0].startsWith("l-") ? d.data.rc : null; }, 40000);
    assert.equal(rc.t, "2 panels broken");
    await page.waitForSelector("#shUn");
    await page.click("#shX"); await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-ship", (x) => x.click());
    await page.click('[data-shtab="rcv"]'); await page.waitForSelector(`#shipL [data-ship="${(await mine()).id}"]`);
    await A("PUT", "/api/doc/ship/sdash1", { no: 99, name: "Rain shower test", qty: 1, ld: iso(-1), eta: iso(40), rc: null, h: [], by: "x", at: 1 });
    await page.click("#shX"); await fresh(page); await page.click("#tDash");
    await page.waitForFunction(() => document.querySelector("#dash .dship")?.textContent.includes("Rain shower test"));
    await page.click('#dash .dship [data-ship="sdash1"]'); await page.waitForSelector("#shEta"); assert.equal(await page.inputValue("#shEta"), iso(40), "a container weeks away is on the summary and opens from it"); await page.click("#shX");
  });

  await check("an admin types a contractor's contact in contractor settings; it shows under the contractor picker with a call link", async () => {
    const { page } = a; await fresh(page);
    await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-trade", (x) => x.click());
    await page.fill('#trF [data-trct="pl"]', "ช่างเอ 081-234-5678");
    await Promise.all([page.waitForResponse((r) => r.url().includes("/api/doc/settings/trades") && r.ok()), page.click("#trF button.pri")]);
    assert.equal((await docs("settings")).find((d) => d.id === "trades").data.ct.pl, "ช่างเอ 081-234-5678");
    await openUnit(page, "532"); await openItem(page, 3); await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmTr");
    await page.selectOption("#cmTr", "pl");
    assert.equal(await page.getAttribute('[data-ctof="cmTr"] a', "href"), "tel:0812345678");
    await page.selectOption("#cmTr", "el");
    assert.equal(await page.textContent('[data-ctof="cmTr"]'), "");
    await page.click("#shX"); await page.click("dialog.ask[open] .y"); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("unit type and furniture with script in them show as text in the item menu and the room checklist print", async () => {
    const { page } = a;
    await A("PUT", "/api/doc/unit_meta/u507", { type: "<img src onerror=__x3=1>", fu: "<img src onerror=__x4=1>", sqm: "<img src onerror=__x5=1>", by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "507");
    await page.click("#unit button.it >> nth=0", { button: "right" }); await page.waitForSelector("#ctx [data-ca]");
    await page.keyboard.press("Escape");
    await page.evaluate(() => { window.print = () => {}; });
    await page.$eval("#prt", (x) => x.click()); await page.waitForSelector("#prF"); await page.click("#prF button.pri");
    await page.waitForFunction(() => document.body.textContent.includes("<img src onerror=__x4=1>"));
    assert.deepEqual(await page.evaluate(() => [window.__x3, window.__x4, window.__x5]), [undefined, undefined, undefined]);
  });

  const needsFix = async (page, u, i, text) => {
    await fresh(page); await openUnit(page, u); await openItem(page, i);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT");
    await page.fill("#cmT", text); await page.setInputFiles("#cmP", PNG);
  };
  // A save reaches the server from the phone's outbox a moment after the screen shows it, so wait for it (wait=false: expect none).
  const defect = async (text, wait = true) => { for (let n = 0; ; n++) { const d = (await docs("issues")).find((d) => d.data.t === text); if (d || !wait || n > 40) return d; await new Promise((r) => setTimeout(r, 250)); } };

  await check("a failed photo upload does not block the save: the reason shows, the photo waits on the phone and goes up on retry", async () => {
    const { page } = a, text = "crack by window, see photo " + Date.now();
    await page.route("**/api/upload*", (r) => r.fulfill({ status: 502, contentType: "application/json", body: '{"error":"telegram upload failed: Bad Request: chat not found"}' }));
    await needsFix(page, "508", 7, text);
    await page.click("#ntF button.pri");
    await page.waitForFunction(() => /chat not found/.test(document.getElementById("warn")?.textContent), null, { timeout: 60000 });
    assert.equal(await defect(text, false), undefined, "the defect waits for its photo");
    assert.match(await page.textContent("#offB"), /2/, "the defect and its photo wait to be sent");
    // Only the save that names the photo waits: a result ticked now reaches everyone.
    await fresh(page); await openUnit(page, "519"); await openItem(page, 9); await page.click('#sheet button[data-st="1"]');
    for (let n = 0; (await docs("r2")).find((d) => d.id === "u519")?.data.b[9] !== "1"; n++) { assert.ok(n < 40, "a refused photo holds back other saves"); await new Promise((r) => setTimeout(r, 250)); }
    assert.equal(await defect(text, false), undefined, "the defect still waits for its photo");
    await page.unroute("**/api/upload*");
    // The app also retries by itself, so the button may be gone before the tap.
    await Promise.race([page.click("#offB"), page.waitForSelector("#offB", { state: "hidden" })]);
    const d = await defect(text);
    assert.equal(d?.data.ph.length, 1, "saved with the photo on retry");
    assert.equal(d.data.ph[0].startsWith("l-"), false);
  });

  await check("a result the server refuses says so long enough to read, and the server's result shows again", async () => {
    const { page } = a; await fresh(page); await openUnit(page, "518"); const was = await page.getAttribute('#unit button.it[data-i="6"]', "class");
    await page.route("**/api/doc/r2/*", (r) => r.request().method() === "GET" ? r.continue() : r.fulfill({ status: 403, contentType: "application/json", body: "{}" }));
    await openItem(page, 6); await page.click(`#sheet button[data-st="${/st-1/.test(was) ? "w" : "1"}"]`);
    await page.waitForFunction(() => /ไม่สำเร็จ|Not saved/.test(document.getElementById("warn").textContent) && !document.getElementById("warn").hidden);
    await page.waitForTimeout(1500); assert.match(await page.textContent("#warn"), /ไม่สำเร็จ|Not saved/, "wiped by the refresh right after it"); await page.unroute("**/api/doc/r2/*");
    await page.waitForFunction((c) => document.querySelector('#unit button.it[data-i="6"]').className.replace(" last", "") === c.replace(" last", ""), was);
  });

  await check("a new photo also uploads a thumbnail, and the defect's photo grid shows the thumbnail and opens the full photo", async () => {
    const { page } = a, text = "thumb check " + Date.now();
    await needsFix(page, "520", 7, text);
    await page.click("#ntF button.pri");
    await page.waitForFunction(() => !document.getElementById("cmT")?.value);
    const id = (await defect(text))?.data.ph[0];
    assert.ok(id, "saved with the photo");
    assert.equal((await A("PUT", "/api/thumb/" + id, new Uint8Array([255, 216, 255]), { "content-type": "image/jpeg" })).status, 409, "a thumbnail is stored");
    const enc = encodeURIComponent(id);
    // the open sheet showed the phone's copy while it uploaded; once up, its links move to the server's id (the phone's copy is gone)
    await page.waitForSelector(`#sheet a[href="/api/blob/${enc}"] img[src="/api/thumb/${enc}"]`);
  });

  await check("a save the network drops waits on the phone, shows as waiting to send, and is sent later without uploading the photo again", async () => {
    const { page } = a, text = "plaster patch " + Date.now();
    let uploads = 0, failed = false;
    page.on("request", (r) => { if (r.url().includes("/api/upload")) uploads++; });
    await needsFix(page, "509", 7, text);
    await page.route("**/api/doc/issues/*", (r) => { if (!failed && r.request().method() !== "GET") { failed = true; return r.abort("connectionreset"); } return r.continue(); });
    await page.click("#ntF button.pri");
    await page.waitForFunction(() => !document.getElementById("cmT")?.value);
    await page.waitForFunction(() => /รอส่ง|to send/.test(document.getElementById("offB")?.textContent) && !document.getElementById("offB").hidden);
    await page.unroute("**/api/doc/issues/*");
    await page.evaluate(() => document.getElementById("offB").click());
    await page.waitForFunction(() => document.getElementById("offB").hidden);
    const d = await defect(text);
    assert.equal(d?.data.ph.length, 1); assert.equal(d.data.ph[0].startsWith("l-"), false, "saved with the server's photo id: " + d.data.ph[0]);
    // Playwright sometimes misses the one upload request (seen twice, with the defect correctly saved), so this checks "never twice".
    assert.ok(uploads <= 1, "the photo is not uploaded again: " + uploads);
  });

  await check("offline: checks and a defect with a photo are kept on the phone, survive a reload, and are sent when the network is back", async () => {
    const { page } = a, ctx = page.context(), text = "offline crack " + Date.now();
    await fresh(page); await page.waitForFunction(() => navigator.serviceWorker?.controller);
    await fresh(page); await page.waitForTimeout(1500); // this load goes through /sw.js, which keeps the page and the unit list
    await ctx.setOffline(true);
    await needsFix(page, "513", 7, text);
    await page.click("#ntF button.pri");
    await page.waitForFunction(() => !document.getElementById("cmT")?.value);
    await page.waitForFunction(() => /ออฟไลน์|Offline/.test(document.getElementById("offB")?.textContent));
    assert.equal(await defect(text, false), undefined, "not on the server yet");
    await fresh(page);
    await page.waitForFunction(() => /รอส่ง|to send/.test(document.getElementById("offB")?.textContent));
    await ctx.setOffline(false);
    await page.evaluate(() => document.getElementById("offB").click());
    await page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    const d = await defect(text);
    assert.equal(d?.data.ph.length, 1, "sent with its photo");
    assert.ok(!d.data.ph[0].startsWith("l-"), "the photo has the server's id");
  });

  await check("a photo saved before it was made small does not hold the save, and goes up small", async () => {
    const { page } = a, text = "big photo " + Date.now();
    await fresh(page);
    // Making a photo small takes 1.5 s here; the save must not wait for it.
    await page.evaluate(() => { const real = window.createImageBitmap; window.createImageBitmap = async (...x) => { await new Promise((r) => setTimeout(r, 1500)); return real(...x); }; });
    const big = await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 3000; c.height = 2250; const g = c.getContext("2d"); for (let n = 0; n < 4000; n++) { g.fillStyle = `hsl(${n * 7 % 360} 80% 50%)`; g.fillRect(n * 97 % 3000, n * 61 % 2250, 60, 40); } const b = await new Promise((r) => c.toBlob(r, "image/jpeg", .95)); return Array.from(new Uint8Array(await b.arrayBuffer())); });
    await openUnit(page, "514"); await openItem(page, 7); await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT"); await page.fill("#cmT", text);
    await page.setInputFiles("#cmP", { name: "big.jpg", mimeType: "image/jpeg", buffer: Buffer.from(big) }); await page.waitForSelector('[data-phg="cmP"] img');
    const t0 = Date.now(); await page.click("#ntF button.pri");
    await page.waitForFunction(() => !document.getElementById("cmT")?.value, null, { polling: 30 });
    assert.ok(Date.now() - t0 < 1200, "the save waited for the photo: " + (Date.now() - t0) + " ms");
    await page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    const d = await defect(text); assert.equal(d?.data.ph.length, 1); assert.ok(!d.data.ph[0].startsWith("l-"));
    const got = Buffer.from(await (await fetch(base + "/api/blob/" + encodeURIComponent(d.data.ph[0]), { headers: { cookie: (await page.context().cookies()).map((c) => c.name + "=" + c.value).join("; ") } })).arrayBuffer());
    const wh = await page.evaluate(async (a) => { const i = new Image(); i.src = URL.createObjectURL(new Blob([new Uint8Array(a)])); await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, Array.from(got));
    assert.deepEqual(wh, [1280, 960], "sent small");
  });

  await check("offline: a CS step is kept on the phone and sent when the network is back", async () => {
    const { page } = a, ctx = page.context(), text = "offline step " + Date.now();
    await fresh(page); await page.waitForFunction(() => navigator.serviceWorker?.controller);
    await openUnit(page, "516");
    await ctx.setOffline(true);
    await csAdd(page); await page.waitForSelector("#csF");
    await page.selectOption("#csS", "note"); await page.fill("#csT", text);
    await answer(page, () => page.click("#csF button.pri")); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.waitForFunction(() => /รอส่ง|to send/.test(document.getElementById("offB")?.textContent));
    await csBox(page);
    assert.equal(await page.$$eval("#sheet .csh .lg", (x, t) => x.some((e) => e.textContent.includes(t)), text), true, "shown on the phone");
    await ctx.setOffline(false);
    await page.evaluate(() => document.getElementById("offB").click());
    await page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    assert.equal((await docs("cs_log")).filter((d) => d.data.t === text).length, 1);
  });

  await check("a photo upload that hangs on a weak signal is given up after 20 s: the defect saves and the photo follows", async () => {
    const { page } = a, text = "slow photo " + Date.now();
    let hold = true;
    await page.route("**/api/upload*", (r) => { if (!hold) return r.continue(); }); // held: never answered
    await needsFix(page, "517", 7, text);
    await page.click("#ntF button.pri");
    await page.waitForFunction(() => !document.getElementById("cmT")?.value, null, { timeout: 40000 });
    await page.waitForFunction(() => /รอส่ง|to send/.test(document.getElementById("offB")?.textContent));
    hold = false; // the outbox's own try may still be held (it waits 30 s), then it sends again
    await page.evaluate(() => document.getElementById("offB").click());
    await page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 60000 });
    const d = await defect(text);
    assert.equal(d?.data.ph.length, 1, "saved with its photo");
    assert.ok(!d.data.ph[0].startsWith("l-"), "the photo has the server's id");
    await page.unroute("**/api/upload*");
  });

  await check("a sheet closed with a photo picked does not show that photo again when reopened", async () => {
    const { page } = a;
    await needsFix(page, "510", 7, "");
    await answer(page, () => page.click("#shX")); await page.waitForSelector("#sheet", { state: "hidden" });
    await openItem(page, 7);
    assert.equal(await page.$$eval("#sheet .pht:not(.add)", (x) => x.length), 0);
  });

  await check("a defect on Bathroom 2 stays on Bathroom 2, and Done closes it", async () => {
    const { page } = a, text = "basin 2 chipped " + Date.now();
    await A("PUT", "/api/doc/settings/typeitems", { hide: {}, only: {}, cnt: { "2B-A": { 0: 2 } }, by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "537"); await openItem(page, "1~2");
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT");
    await page.fill("#cmT", text); await page.click("#ntF button.pri");
    await page.waitForFunction((t) => [...document.querySelectorAll("#sheet .cmL .cmt")].some((e) => e.textContent === t), text);
    assert.equal((await page.textContent("#sheet h3.ish small")).trim(), "(1)", "listed on the Bathroom 2 item");
    assert.match(await page.textContent("#shT .shk2"), / 2\b/, "the header names Bathroom 2");
    assert.equal((await defect(text)).data.i, "1~2");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); await openItem(page, 1);
    assert.equal(await page.$$eval("#sheet .cmL .cmt", (x, t) => x.filter((e) => e.textContent === t).length, text), 0, "Bathroom 1 does not show Bathroom 2 history");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); await openItem(page, "1~2");
    await page.click('#sheet button[data-st="1"]');
    await page.waitForFunction(async (t) => (await (await fetch("/api/sync?since=0")).json()).docs.some((d) => d.data?.t === t && d.data.st === "closed"), text, { polling: 500 });
    const open = (await docs("issues")).filter((d) => d.data.k === "u537" && d.data.i === "1~2" && d.data.st === "open");
    assert.deepEqual(open, []);
  });

  await check("closing a sheet with unsaved text asks first, and Cancel keeps the text", async () => {
    const { page } = a;
    await fresh(page); await openUnit(page, "508"); await openItem(page, 3);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT"); await page.fill("#cmT", "half-written defect");
    await answer(page, () => page.click("#scrim", { position: { x: 5, y: 5 } }), false);
    assert.equal(await page.isVisible("#sheet"), true);
    assert.equal(await page.inputValue("#cmT"), "half-written defect");
    await answer(page, () => page.keyboard.press("Escape")); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("the question box is the app's own: back, Escape and a tap outside answer no and nothing behind it moves", async () => {
    const { page } = a, box = page.locator("dialog.ask[open]");
    await fresh(page); await openUnit(page, "508"); await openItem(page, 3);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT"); await page.fill("#cmT", "half-written defect");
    for (const no of [() => page.keyboard.press("Escape"), () => page.mouse.click(5, 5), () => page.evaluate(() => history.back())]) {
      const url = page.url(), st = await page.evaluate(() => JSON.stringify(history.state));
      await page.click("#shX"); await box.waitFor(); assert.doesNotMatch(await box.innerText(), /https?:|workers|localhost/);
      await no(); await box.waitFor({ state: "detached" }); await page.waitForTimeout(250);
      assert.equal(await page.isVisible("#sheet"), true); assert.equal(await page.inputValue("#cmT"), "half-written defect");
      assert.equal(page.url(), url); assert.equal(await page.evaluate(() => JSON.stringify(history.state)), st, "history stays where it was");
    }
    await page.evaluate(() => history.back()); await box.waitFor(); await box.locator(".y").click(); await page.waitForSelector("#sheet", { state: "hidden" });
    await openItem(page, 3); await page.fill("#cmT", "again"); assert.match(await answer(page, () => page.click("#shNext")), /ยังไม่ได้บันทึก/);
    await page.waitForFunction(() => document.getElementById("sheet").dataset.i !== "3");
    assert.equal(await page.locator("#sheet").isVisible(), true); await page.keyboard.press("Escape"); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("a photo or item arrow moves once per press, also when the finger drifts, and never opens the photo at the end", async () => {
    const { page } = a; for (let n = 0; n < 4; n++) await A("PUT", "/api/doc/inbox/nv" + n, { k: "u524", u: "524", f: 5, ph: "nv" + n, at: n + 1, by: "alice" });
    await fresh(page); await openUnit(page, "524"); await page.waitForSelector("#unit .ibBar"); await page.click("#unit .ibBar[data-ibv],#unit .ibBar [data-ibv]"); await page.locator("#unit button.it").first().click(); await page.waitForSelector("#sheet .ibvN.r"); await page.waitForTimeout(500); // the drawer is up
    const at = async () => (await page.textContent("#sheet .ibvC")).match(/(\d+)\/4/)[1], cdp = await page.context().newCDPSession(page);
    const box = async (q) => { const b = await page.locator(q).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const press = async ([x, y], d) => { const t = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints }); await t("touchStart", [{ x, y }]); if (d) await t("touchMove", [{ x: x + d, y: y + 6 }]); await t("touchEnd", []); await page.waitForTimeout(450); };
    const r = await box("#sheet .ibvN.r"); await press(r, 0); assert.equal(await at(), "2", "a tap"); await press(r, -25); assert.equal(await at(), "3", "a drift of 25 px"); await press(r, 25); assert.equal(await at(), "4", "a drift the other way");
    const l = await box("#sheet .ibvN.l"); await press(l, 30); assert.equal(await at(), "3", "back");
    for (let n = 0; n < 4; n++) await page.mouse.click(...r); await page.waitForTimeout(200); assert.equal(await at(), "4"); assert.equal(await page.locator("#lb").count(), 0, "pressing past the last photo opens nothing");
    await page.locator("#sheet .ibvN.l").focus(); await page.waitForTimeout(450); await page.keyboard.press("Enter"); assert.equal(await at(), "3", "a key still works");
    const i = await page.getAttribute("#sheet", "data-i"); await press(await box("#shNext"), 25); assert.equal(+(await page.getAttribute("#sheet", "data-i")), +i + 1, "the item arrow");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); for (let n = 0; n < 4; n++) await A("DELETE", "/api/doc/inbox/nv" + n);
  });

  await check("'use this photo' counts on the first press: right after an arrow, on either half, tapped twice; two attaches at once both end", async () => {
    const { page } = a; for (let n = 0; n < 4; n++) await A("PUT", "/api/doc/inbox/tk" + n, { k: "u527", u: "527", f: 5, ph: "ptk" + n, at: n + 1, by: "alice" });
    await fresh(page); await openUnit(page, "527"); await page.waitForSelector("#unit .ibBar"); await page.click("#unit .ibBar[data-ibv],#unit .ibBar [data-ibv]"); await page.locator("#unit button.it").first().click(); await page.waitForSelector("#sheet .ibvTk");
    const box = (q) => page.locator(q).boundingBox(), picks = () => page.locator("#sheet .ibvPk .on").count(), off = async () => { while (await picks()) await page.locator("#sheet .ibvPk .on").first().click(); await page.waitForTimeout(450); };
    const press = async (b, x = 0.5) => { await page.mouse.move(b.x + b.width * x, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); };
    for (const x of [0.1, 0.5, 0.9]) { await off(); await press(await box("#sheet .ibvTk"), x); assert.equal(await picks(), 1, "pressed at " + x); }
    await off(); const r = await box("#sheet .ibvN.r"), t = await box("#sheet .ibvTk"); await page.mouse.click(r.x + 20, r.y + 20); await page.mouse.click(t.x + t.width / 2, t.y + 20); await page.waitForTimeout(200); assert.equal(await picks(), 1, "right after an arrow");
    await off(); await page.mouse.click(t.x + t.width / 2, t.y + 20); await page.mouse.click(t.x + t.width / 2, t.y + 20); await page.waitForTimeout(200); assert.equal(await picks(), 1, "tapped twice"); await off();
    // The first item's save is still on its way when the second one starts: neither is left on "Attaching…".
    const slow = async (r) => { const id = JSON.parse(r.request().postData()).id; await new Promise((x) => setTimeout(x, 900)); await r.fulfill({ json: { id: "sent" + id } }); }; await page.route("**/api/promote", slow);
    const [i0, i1] = await page.$$eval("#unit button.it", (e) => e.slice(0, 2).map((x) => x.dataset.i)); await page.click("#sheet [data-ibpk='0']"); await page.click("#sheet [data-ibgo]"); assert.equal(await page.locator("#sheet .ibvAt .spn").count(), 1, "attaching"); await page.evaluate((i) => itemSheet(+i), i1); await page.click("#sheet [data-ibpk='1']"); await page.click("#sheet [data-ibgo]");
    await page.waitForSelector("#sheet .ibvPk .dn", { timeout: 9000 }); await page.waitForTimeout(700); assert.equal(await page.locator("#sheet .ibvAt .spn").count(), 0); await page.evaluate((i) => itemSheet(+i), i0); await page.waitForSelector("#sheet .ibvPk .dn"); await page.click("#sheet [data-ibpk='2']"); assert.equal(await page.locator("#sheet [data-ibgo]").count(), 1, "the first item can attach again");
    // A press held while a save's redraw is due still counts.
    await page.click("#sheet [data-ibgo]"); await page.waitForSelector("#sheet .ibvAt .spn", { state: "attached", timeout: 3000 }); await page.$eval("#sheet .ibvPk [data-ibpk='3']", (e) => { e.closest(".ibvPk").scrollLeft = 999; }); await page.waitForTimeout(100); const s = await box("#sheet .ibvPk [data-ibpk='3']"); await page.mouse.move(s.x + 30, s.y + 30); await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up(); await page.waitForTimeout(900);
    assert.equal(await page.getAttribute("#sheet .ibvPk [data-ibpk='3']", "aria-pressed"), "true", "held during the save's end"); assert.equal(await page.locator("#sheet .ibvPk .dn").count(), 2);
    await page.unroute("**/api/promote", slow); await off(); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); for (let n = 0; n < 4; n++) await A("DELETE", "/api/doc/inbox/tk" + n);
  });

  await check("a tap still counts when data from elsewhere lands during it; the own change draws at once", async () => {
    const { page } = a; await fresh(page); await openUnit(page, "525"); await page.waitForTimeout(600); const it = page.locator("#unit button.it").first(), b = await it.boundingBox();
    await it.evaluate((e) => { window.held = e; }); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.evaluate(() => emit(null, true)); await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => held.isConnected), "the pressed button stays"); await page.mouse.up(); await page.waitForSelector("#sheet #shT"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.waitForTimeout(500); await page.evaluate(() => { window.held = document.querySelector("#unit button.it"); emit(null, true); }); await page.waitForFunction(() => !held.isConnected, null, { timeout: 3000 });
    await page.evaluate(() => { window.held = document.querySelector("#unit button.it"); dispatchEvent(new Event("pointerup")); emit(null); }); await page.waitForTimeout(120); assert.ok(await page.evaluate(() => !held.isConnected), "no wait for a person's own change");
    await page.evaluate(() => { window.held = document.querySelector("#who .av"); }); const people = page.waitForResponse((r) => r.url().endsWith("/api/people")); await A("PUT", "/api/doc/settings/taptest", { n: 1 }); await people; await page.waitForTimeout(600);
    assert.ok(await page.evaluate(() => held.isConnected), "a sync leaves the picture button alone"); await A("DELETE", "/api/doc/settings/taptest");
  });

  await check("closing the item picker by a tap on the table opens nothing under it; the number on Sort photos is a badge; the photo on screen has a clear ring", async () => {
    const { page } = a; for (let n = 0; n < 3; n++) await A("PUT", "/api/doc/inbox/rg" + n, { k: "u526", u: "526", f: 5, ph: "rg" + n, at: n + 1, by: "alice" });
    await fresh(page); const css = (q, k) => page.locator(q).first().evaluate((e, k) => getComputedStyle(e)[k], k);
    await page.waitForSelector("#inboxBtn .ibBdg:not([hidden])"); assert.equal(await css("#inboxBtn .ibBdg", "backgroundColor"), "rgb(217, 173, 69)"); assert.ok(parseFloat(await css("#inboxBtn .ibBdg", "borderRadius")) >= 8);
    await page.click("#tItem"); await page.waitForSelector(".bitop select"); assert.equal(await css(".bitop select", "contain"), "paint", "iPhone: a long floor name must not widen the page");
    await page.click(".bisel summary"); await page.waitForSelector(".bisel[open]");
    // The item picker has a search (owner 2026-12-25): only what matches is seen; picking works on what is left.
    const seen = () => page.$$eval(".bisel .bsi", (x) => x.filter((e) => e.offsetHeight).length), whole = await seen(); await page.fill("#biQ", "ฝักบัว"); assert.ok((await seen()) > 0 && (await seen()) < whole, "the search leaves only what matches"); assert.equal(await page.isVisible(".bstop"), false); await page.fill("#biQ", "zzz"); assert.ok(await page.isVisible(".bsno")); await page.fill("#biQ", ""); assert.equal(await seen(), whole);
    const pb = await page.locator(".bisel .bisp").boundingBox(), vw = page.viewportSize().width;
    const cell = await page.evaluate((r) => { for (const e of document.querySelectorAll(".bmc")) { const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (x > r && x < innerWidth && document.elementFromPoint(x, y) === e) return [x, y]; } }, pb.x + pb.width);
    assert.ok(cell, "a cell beside the picker, width " + vw); await page.mouse.move(...cell); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up(); await page.waitForTimeout(400);
    assert.equal(await page.locator(".bisel[open]").count(), 0); assert.equal(await page.isVisible("#sheet"), false, "nothing opens under it"); await page.mouse.click(...cell); await page.waitForSelector("#sheet #shT"); await page.click("#shX"); await page.click("#tMap");
    await openUnit(page, "526"); await page.click("#unit .ibBar[data-ibv],#unit .ibBar [data-ibv]"); await page.locator("#unit button.it").first().click(); await page.waitForSelector("#sheet .ibvPk .cu");
    assert.equal(await css("#sheet .ibvPk .cu", "outlineWidth"), "3px"); assert.equal(await css("#sheet .ibvPk .cu", "outlineColor"), await css("#sheet .shm", "color"), "a ring in the text colour");
    const size = (q) => page.locator(q).first().evaluate((e) => e.offsetWidth); assert.ok(await size("#sheet .ibvPk .cu") > await size("#sheet .ibvPk [data-ibpk]:not(.cu)") + 20, "and it is larger than the others"); assert.equal(await css("#sheet .ibvPk [data-ibpk]:not(.cu) img", "opacity"), "0.6"); assert.equal(await css("#sheet .ibvPk .cu img", "opacity"), "1");
    // The next photo grows into view: same pictures (no blink), the popup keeps its height, and the strip ends with the photo inside it.
    const h0 = await page.locator("#sheet").evaluate((e) => e.offsetHeight); await page.evaluate(() => { window.held = [...document.querySelectorAll("#sheet .ibvPk img")]; }); await page.click("#sheet .ibvN.r");
    assert.ok(await page.evaluate(() => document.querySelector("#sheet .ibvPk .cu").getAnimations().length > 0), "it grows"); assert.equal(await page.locator("#sheet").evaluate((e) => e.offsetHeight), h0); await page.waitForTimeout(700);
    assert.ok(await page.evaluate(() => held.every((i) => i.isConnected)), "the small photos stay"); assert.equal(await page.getAttribute("#sheet .ibvPk .cu", "data-ibpk"), "1"); assert.equal(await size("#sheet .ibvPk [data-ibpk='0']"), 64);
    assert.ok(await page.evaluate(() => { const c = document.querySelector("#sheet .ibvPk .cu").getBoundingClientRect(), s = document.querySelector("#sheet .ibvPk").getBoundingClientRect(); return c.left >= s.left && c.right <= s.right; }), "inside the strip");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); for (let n = 0; n < 3; n++) await A("DELETE", "/api/doc/inbox/rg" + n);
  });

  await check("a browser without light-dark() (iPhone below iOS 17.5) shows the same colours, also after a theme change", async () => {
    const seen = async (old) => { const ctx = await browser.newContext({ ...pwDevice, storageState: await a.page.context().storageState() }); if (old) await ctx.addInitScript(() => { const f = CSS.supports.bind(CSS); CSS.supports = (...x) => String(x[1]).startsWith("light-dark") ? false : f(...x); });
      const page = await ctx.newPage(); await page.goto(base + "/"); await page.waitForSelector("#map .fl"); const out = [];
      for (const t of ["light", "dark"]) { await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, t); await page.waitForTimeout(500); out.push(await page.evaluate(() => ["body", "#hd", "#nav", "#tMap", "#map .fl", "#map button"].map((q) => { const s = getComputedStyle(document.querySelector(q)); return [q, s.color, s.backgroundColor, s.borderTopColor, s.boxShadow].join(" "); }))); }
      const left = await page.evaluate(() => [...document.querySelectorAll("style")].filter((e) => e.textContent.includes("light-dark(")).length); await ctx.close(); return { out, left }; };
    const [now, old] = [await seen(false), await seen(true)]; assert.equal(old.left, 0); assert.ok(now.left > 0); assert.deepEqual(old.out, now.out); assert.notDeepEqual(old.out[0], old.out[1]);
  });

  await check("a person's own menu: their picture opens it, back and a tap outside only close it, a new name keeps the picture on older work, faces sit on the tile's edge", async () => {
    const A = await session(ALICE);
    const nm = (await A("GET", "/api/me")).body.name, j = { "content-type": "application/json" };
    for (const name of ["", " ", "x".repeat(41), "a\u0001b"]) assert.equal((await A("POST", "/api/name", { name }, j)).status, 400);
    const jpg = await (async () => { const { page: q } = await login(ALICE, { phone: true }); const d = await q.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 144; return c.toDataURL("image/jpeg", .8); }); await q.close(); return d; })();
    assert.equal((await A("POST", "/api/avatar", { photo: jpg }, j)).status, 200);
    await A("PUT", "/api/doc/r2/u501", { b: "2" + "-".repeat(28), e: {}, c: false, d: "", by: nm, at: Date.now() });
    for (const phone of [true, false]) {
      const { page: p, errors } = await login(ALICE, { phone }), on = () => p.evaluate(() => [document.querySelector("#meP").classList.contains("open"), document.body.classList.contains("uopen")].join());
      await p.waitForSelector('#map .c[data-k="u501"] .recentCrew'); 
      const g = await p.evaluate(() => { const t = document.querySelector('#map .c[data-k="u501"]'), a = t.getBoundingClientRect(), b = t.querySelector(".recentCrew").getBoundingClientRect(); return [getComputedStyle(t).overflow, b.right > a.right, b.bottom > a.bottom, new Set([...document.querySelectorAll("#map .c")].map((e) => getComputedStyle(e).marginBottom)).size]; });
      assert.deepEqual(g, ["visible", true, true, 1], "faces over the edge, no tile with a gap of its own");
      await p.click("#who"); await p.waitForSelector("#meP.open"); const r = await p.evaluate(() => { const b = document.querySelector("#meP").getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; }); assert.ok(r, "inside the screen");
      assert.deepEqual(await p.$$eval("#meP button", (x) => x.map((e) => e.id)), ["m-name", "avatar", "clearAvatar", "m-pw", "m-logout"]);
      await p.goBack(); await p.waitForTimeout(150); assert.equal(await on(), "false,false"); assert.ok(await p.isVisible("#map"));
      await p.click("#who"); const b = await p.locator('#map .c[data-k="u512"]').boundingBox(); await p.mouse.click(phone ? b.x + 20 : 1000, phone ? b.y + 20 : 420); await p.waitForTimeout(450); assert.equal(await on(), "false,false", "the tap outside opens nothing");
      await p.click("#who"); await p.keyboard.press("Escape"); assert.equal(await on(), "false,false");
      await p.click("#who"); await p.click("#m-pw"); await p.waitForSelector("#sheet #pwO"); assert.equal(await on(), "false,false"); await p.click("#shX"); await p.waitForSelector("#sheet", { state: "hidden" });
      const to = nm + (phone ? " ก" : " ข"); await p.click("#who"); await p.click("#m-name"); await p.fill("dialog.ask input", to); await p.click("dialog.ask .y"); await p.waitForSelector(".svT.on, #svT"); await p.waitForTimeout(300);
      assert.equal((await A("GET", "/api/me")).body.name, to); await p.click("#who"); assert.equal(await p.textContent("#meP .meH b"), to); assert.deepEqual(errors, []); await p.close();
    }
    const f = (await A("GET", "/api/faces")).body.p; for (const n of [nm, nm + " ก", nm + " ข", "alice"]) assert.equal(f["cs:" + n], jpg, "picture under " + n);
    assert.equal((await A("POST", "/api/name", { name: nm }, j)).status, 200); await A("POST", "/api/avatar", { photo: "" }, j);
  });
  await check("the room opened last keeps its ring on the map after leaving it and after the app is opened again, on phone and PC", async () => {
    for (const phone of [true, false]) {
      const d = await login(ALICE, { phone }), { page } = d, ring = () => page.evaluate(() => [...document.querySelectorAll("#map .c")].filter((e) => getComputedStyle(e).outlineStyle === "solid").map((e) => e.dataset.k));
      await page.waitForSelector("#map .fl"); await page.evaluate(() => pick("u513")); await page.waitForSelector("#unit .pu-top"); await page.click("#back"); await page.waitForFunction(() => !document.body.classList.contains("uopen"));
      await page.waitForSelector('#map .c[data-k="u513"]'); assert.deepEqual(await ring(), ["u513"]); await fresh(page); await page.waitForSelector('#map .c[data-k="u513"]'); assert.deepEqual(await ring(), ["u513"], "after a new start"); await page.context().close();
    }
  });

  await check("a checked unit with photos left over: one tap keeps them all as extra photos, they no longer wait, and undo or a photo's button puts them back", async () => {
    const { page } = a, k = "u525"; await A("PUT", "/api/doc/r2/" + k, { b: "1".repeat(29), e: {}, c: false, d: "", by: "x", at: Date.now() });
    for (let n = 0; n < 3; n++) await A("PUT", "/api/doc/inbox/xk" + n, { k, u: "525", f: 5, ph: "xk" + n, at: n + 1, by: "alice" });
    const mine = async () => (await docs("inbox")).filter((d) => d.data.k === k), kept = async () => (await mine()).filter((d) => d.data.x === 1).length;
    const until = async (n) => { for (let i = 0; i < 40 && await kept() !== n; i++) await page.waitForTimeout(150); assert.equal(await kept(), n); assert.equal((await mine()).length, 3, "no photo is lost"); };
    await fresh(page); await openUnit(page, "525"); await page.waitForSelector("#unit .xBar"); await page.click("#unit [data-xkeep]"); await page.waitForSelector("#unit .xBar", { state: "detached" }); await until(3);
    assert.equal(await page.locator("#unit [data-rinbox] .bdg").count(), 0, "nothing waits"); await page.click("#svUndo"); await page.waitForSelector("#unit .xBar"); await until(0);
    await page.click("#unit [data-xkeep]"); await page.waitForSelector("#unit .xBar", { state: "detached" }); await until(3); await fresh(page); await openUnit(page, "525"); assert.equal(await page.locator("#unit .xBar").count(), 0, "still kept after a reload");
    await page.click("#unit [data-gal]"); await page.click('[data-gf="extra"]'); assert.equal(await page.locator("#sheet .gti").count(), 3); await page.locator("#sheet .gti").first().click(); await page.click("#lbD [data-xback]"); await until(2);
    await page.waitForFunction(() => document.querySelectorAll("#sheet .gti").length === 2); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); await page.waitForSelector("#unit .xBar");
    // One item still unchecked: the usual bar, no "keep all".
    await A("PUT", "/api/doc/r2/" + k, { b: "1".repeat(28) + "-", e: {}, c: false, d: "", by: "x", at: Date.now() }); await page.waitForSelector("#unit .ibBar:not(.xBar)");
    for (let n = 0; n < 3; n++) await A("DELETE", "/api/doc/inbox/xk" + n);
  });

  await check("an open unit: what is known about the room stands under its number, then one row of named buttons", async () => {
    const { page } = a, k = "u519";
    await A("PUT", "/api/doc/unit_meta/" + k, { hn: "99/519", sqm: "48.5", view: "Sea", fu: "FULL", sm: "ทดสอบ", pr: "y", by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "519"); await page.waitForFunction(() => /99\/519/.test(document.querySelector("#unit .inf")?.textContent || ""));
    const said = await page.textContent("#unit .inf"); for (const w of ["Priority", "99/519", "48.5", "Sea", "FULL", "ทดสอบ"]) assert.ok(said.includes(w), w + " in " + said);
    const g = await page.evaluate(() => { const r = (e) => e.getBoundingClientRect(), b = [...document.querySelectorAll("#unit .unB>button")]; return { tops: new Set(b.map((e) => r(e).top | 0)).size, named: b.every((e) => e.querySelector("em")?.textContent && r(e).height >= 44 && e.scrollWidth <= e.clientWidth + 12), below: r(document.querySelector("#unit .inf")).bottom <= r(b[0]).top, side: document.documentElement.scrollWidth <= innerWidth, floor: /ชั้น \d/.test(document.querySelector("#unit .pu-top").textContent) }; });
    // The type stands in place of the word "plan" and opens the plan (owner 2026-12-23); the plan leads an admin to the type's items.
    const ty = (await page.textContent("#unit .unB [data-uplan] em")).trim(); assert.match(ty, /^[\w-]+$/); assert.equal(await page.locator("#unit .mkc .tya").count(), 0, "the type is said once");
    await page.click("#unit .unB [data-uplan]"); await page.waitForSelector("#sheet .planImg"); await page.click(`#sheet [data-tyed="${ty}"]`); await page.waitForSelector("#tyF"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.deepEqual(g, { tops: 1, named: true, below: true, side: true, floor: false });
    // Every item box is one width, as on the desktop, and so are the four counts (owner 2026-12-23 "การแบ่ง box ไม่เท่ากันเหมือน desktop").
    const w = (q) => page.evaluate((q) => { const l = [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect().width); return Math.max(...l) - Math.min(...l); }, q);
    assert.ok(await w("#unit button.it") < 1, "item boxes differ"); assert.ok(await w("#unit .cnt>*") < 2, "counts differ"); assert.deepEqual(await page.$$eval("#unit .cnt use", (x) => x.map((e) => e.getAttribute("href"))), ["#i-unck", "#i-box", "#i-tofix", "#i-check"], "one icon per count");
    await page.locator("#unitLog").click(); await page.waitForSelector("#lgL"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await A("DELETE", "/api/doc/unit_meta/" + k);
  });

  await check("a plan or photo still loading shows a spinner, gone once it has loaded", async () => {
    const { page } = a;
    await fresh(page);
    await openUnit(page, "802"); await page.click('#unit [data-uplan]');
    await page.waitForSelector("#sheet .planImg img", { state: "attached" });
    // The test bucket has no plan pictures and the service worker hides requests from page.route, so a plan that has
    // not loaded is the image without the class the app's load/error listener adds.
    const plan = await page.evaluate(() => { const a = document.querySelector("#sheet a.planImg"), i = a.querySelector("img"), c = () => getComputedStyle(a, "::after").content;
      i.classList.remove("ok"); const r = [c(), i.getBoundingClientRect().height]; i.classList.add("ok"); return [...r, c()]; });
    assert.notEqual(plan[0], "none", "spinner while the plan loads");
    assert.ok(plan[1] > 40, "the waiting plan keeps its size, so the spinner shows");
    assert.equal(plan[2], "none", "no spinner once loaded");
    await page.keyboard.press("Escape"); await page.waitForSelector("#sheet", { state: "hidden" });
    const next = await page.evaluate(() => { const d = document.createElement("div"); d.className = "ibvImg"; d.innerHTML = '<div class="gsT"><div class="gsS on"><img alt=""></div></div>'; document.body.append(d); const s = d.querySelector(".gsS");
      const a = getComputedStyle(s, "::after").content; d.querySelector("img").classList.add("ok"); const b = getComputedStyle(s, "::after").content; d.remove(); return [a, b]; });
    assert.notEqual(next[0], "none", "spinner while the next photo loads"); assert.equal(next[1], "none");
  });

  await check("the unit plan has one Mirror toggle that flips the saved setting each tap", async () => {
    const { page } = a;
    await fresh(page);
    await openUnit(page, "802"); await page.click('#unit [data-uplan]');
    await page.waitForSelector(".mirBox");
    const key = await page.getAttribute(".mirBox", "data-mk");
    assert.ok(key);
    assert.equal(await page.locator(".mirBox button").count(), 1, "one button, no separate As plan button");
    const saved = async () => (await docs("settings")).find((d) => d.id === "mirror")?.data.m?.[key];
    const before = await page.getAttribute(".mirBox button", "aria-pressed");
    await page.click(".mirBox button");
    await page.waitForFunction((b) => document.querySelector(".mirBox button")?.getAttribute("aria-pressed") !== b, before);
    assert.equal(await saved(), before === "true" ? 0 : 1);
    await page.click(".mirBox button");
    await page.waitForFunction((b) => document.querySelector(".mirBox button")?.getAttribute("aria-pressed") === b, before);
    assert.equal(await saved(), before === "true" ? 1 : 0);
    const planState = () => page.evaluate(() => { const i = document.querySelector("#sheet .planImg img"); return i.classList.contains("mir") + "|" + i.getAttribute("src"); });
    const shown = await planState();
    await page.click(".mirBox button");
    await page.waitForFunction((b) => document.querySelector(".mirBox button")?.getAttribute("aria-pressed") !== b, before);
    assert.notEqual(await planState(), shown, "the plan picture follows the toggle");
    await page.click(".mirBox button");
    await page.waitForFunction((b) => document.querySelector(".mirBox button")?.getAttribute("aria-pressed") === b, before);
    assert.equal(await planState(), shown);
    await page.click("#shX");
  });

  await check("every unit shows, including ones with no team, and the Rooms sheet has no count block or house-number form", async () => {
    const { page } = a;
    await fresh(page);
    await openUnit(page, "534"); await page.click("#back");
    await page.click("#menu"); await page.click("#m-rooms"); await page.waitForSelector("#cmF");
    assert.equal(await page.locator("#sheet .ucount, #sheet #hnF, #sheet #ntT").count(), 0);
    assert.match(await page.textContent("#cmF h3"), /Combine room/);
    await page.click("#shX");
  });

  await check("units combined into one hide and come back when split; a hidden unit can be restored", async () => {
    const { page } = a, rooms = async () => { await page.click("#menu"); await page.click("#m-rooms"); await page.waitForSelector("#cmF"); }, tile = (u) => page.locator(`#map button[data-k="u${u}"]`);
    await fresh(page); await openUnit(page, "548"); await page.click("#back"); await tile("548").waitFor();
    await rooms(); await page.fill("#cmU", "548, 549"); await page.fill("#cmN", "548-549"); await page.click('#cmF button[type="submit"]');
    await page.waitForFunction(() => /548-549/.test(document.querySelector("#unit .un b")?.textContent || "")); await page.click("#back");
    assert.deepEqual([await tile("548").count(), await tile("549").count(), await tile("548-549").count()], [0, 0, 1]);
    await rooms(); await page.click('#sheet [data-split]'); await page.click("dialog.ask[open] .y"); await page.waitForFunction(() => !document.querySelector("#sheet [data-split]")); await page.click("#shX");
    assert.deepEqual([await tile("548").count(), await tile("549").count(), await tile("548-549").count()], [1, 1, 0]);
    await rooms(); await page.fill("#hdU", "549"); await page.click('#hdF button[type="submit"]'); await page.waitForSelector('#sheet [data-unhide="u549"]'); assert.equal(await tile("549").count(), 0);
    await page.click('#sheet [data-unhide="u549"]'); await page.waitForFunction(() => !document.querySelector('#sheet [data-unhide="u549"]')); await page.click("#shX"); assert.equal(await tile("549").count(), 1);
  });

  await check("a save answered after its form was left leaves the page now open alone, says when it failed, and a second tap adds nothing twice", async () => {
    const { page } = a, url = "**/api/doc/items_extra/*"; let go, n = 0, status = 200; await fresh(page);
    await page.route(url, async (r) => { n++; await new Promise((x) => go = x); await r.fulfill({ status, json: { ok: true, at: Date.now() } }); });
    const send = async () => { n = 0; await page.evaluate(() => addItemSheet(0)); await page.fill("#itTh", "ของทดสอบ"); await page.evaluate(() => { const f = document.getElementById("itF"); f.requestSubmit(); f.requestSubmit(); });
      await page.waitForTimeout(200); await page.evaluate(() => { closeSheet(); roomSheet(); }); await page.fill("#hdU", "1201"); const d = page.waitForResponse(url); go(); await d; await page.waitForTimeout(150); };
    await send(); assert.equal(n, 1, "one tap, one item"); assert.equal(await page.isVisible("#hdU") && await page.inputValue("#hdU"), "1201", "the form opened since stays, with its words");
    status = 400; await send(); assert.equal(await page.isVisible("#hdU") && await page.inputValue("#hdU"), "1201"); assert.match(await page.textContent("#warn"), /บันทึกไม่สำเร็จ/);
    await page.unroute(url); await fresh(page);
    // An edited defect is saved with the words it had at the tap, though the drawer shows another page before its photos are ready.
    const id = "ileft" + Date.now().toString(36); await A("PUT", `/api/doc/issues/${id}`, { k: "u509", u: "509", i: 7, st: "open", t: "before", team: "", tr: "ot", due: "", ph: [], ph2: [], by: ALICE.name, at: Date.now() });
    await fresh(page); await openUnit(page, "509"); await page.evaluate((x) => editSheet(x), id); await page.fill("#edT", "after");
    await page.evaluate(() => { document.getElementById("edF").requestSubmit(); closeSheet(); roomSheet(); });
    assert.ok(await until(async () => (await docs("issues")).some((d) => d.id === id && d.data.t === "after")), "the edit reached the server"); assert.ok(await page.isVisible("#hdU")); await A("DELETE", "/api/doc/issues/" + id);
    // So is a note with its photo: after the drawer moved on, the photo picker on screen is another one.
    const t = "left " + id; await fresh(page); await openUnit(page, "509"); await openItem(page, 3); await page.setInputFiles("#cmP", PNG); await page.waitForSelector('#sheet [data-phg="cmP"] .pht:not(.add) img'); await page.fill("#cmT", t);
    await page.evaluate(() => { document.getElementById("ntF").requestSubmit(); closeSheet(); roomSheet(); });
    const d = await until(async () => (await docs("issues")).find((x) => x.data.t === t)); assert.equal(d?.data.ph.length, 1, "the note keeps its photo"); await A("DELETE", "/api/doc/issues/" + d.id);
  });

  await check("search everything: units, items, notes and people from any tab, and back to the results", async () => {
    const put = (id, d) => A("PUT", "/api/doc/issues/" + id, { ph: [], by: "x", at: Date.now(), ...d });
    assert.equal((await put("isrch1", { k: "u531", u: "531", i: 2, st: "open", t: "srchword <b>tile</b> loose by the door" })).status, 200);
    await put("isrch2", { k: "u532", u: "532", i: 5, st: "note", t: "สถานะ: กำลังติดตั้ง\nsrchword from crew", crew: { id: "d", n: "ช่างค้นหา", tn: "ทีมค้นหา" } });
    await put("isrch3", { k: "u533", u: "533", i: -1, st: "note", t: "srchword whole unit" });
    for (const phone of [false, true]) {
      const { page, errors, ctx } = await login(ALICE, { phone }), R = "#srR ", find = async (q) => { await page.fill("#srQ", q); await page.waitForTimeout(250); };
      await page.click("#tDash"); await page.click("#srch"); await page.waitForSelector("#srQ:focus"); assert.equal(await page.locator(R + "button").count(), 0);
      await find("srchword"); await page.waitForSelector(R + '[data-srn="isrch3"]'); assert.equal(await page.locator(R + "[data-srn]").count(), 3);
      assert.match(await page.textContent(R + '[data-srn="isrch1"]'), /<b>tile<\/b>/, "a note's text stays text"); assert.equal(await page.locator(R + '[data-srn="isrch1"] span b').count(), 0);
      assert.match(await page.textContent(R + '[data-srn="isrch2"]'), /^532srchword from crew.*ช่างค้นหา.*ช่างกำลังติดตั้ง/);
      await find("531 SRCHWORD"); assert.deepEqual(await page.$$eval(R + "[data-srn]", (x) => x.map((e) => e.dataset.srn)), ["isrch1"], "every word must match");
      // A note opens its item; ‹ comes back to the same results.
      await page.click(R + '[data-srn="isrch1"]'); await page.waitForSelector('#sheet[data-i="2"]'); assert.equal(await page.getAttribute("#sheet", "data-i"), "2"); assert.match(await page.textContent("#unit .pu-top"), /531/);
      await page.click("#shB"); await page.waitForSelector(R + '[data-srn="isrch1"]'); assert.equal(await page.inputValue("#srQ"), "531 SRCHWORD");
      await find("srchword whole"); await page.click(R + '[data-srn="isrch3"]'); await page.waitForSelector("#unF", { state: "attached" }); await page.click("#shB"); await page.waitForSelector("#srQ");
      // A person lists their notes; a chip narrows to one kind.
      await find("ช่างค้นหา"); await page.click(R + '[data-srp="ช่างค้นหา"]'); await page.waitForSelector(R + '[data-srs="n"][aria-pressed=true]'); assert.equal(await page.locator(R + '[data-srn="isrch2"]').count(), 1); assert.equal(await page.locator(R + "[data-srp]").count(), 0);
      await page.click(R + '[data-srs=""]'); await page.waitForSelector(R + "[data-srp]");
      // An item opens across the floor; a full unit number and Enter opens the unit.
      await find("ห้อง"); assert.ok(await page.locator(R + "[data-srj]").count() > 1); const j = await page.getAttribute(R + "[data-srj]", "data-srj");
      await page.click(R + '[data-srm="j"]'); assert.ok(await page.locator(R + "[data-srj]").count() > 6); await page.click(R + `[data-srj="${j}"]`); await page.waitForSelector("#vItem .bigrid"); await page.waitForSelector("#sheet", { state: "hidden" });
      await page.click("#srch"); await find("534"); assert.equal(await page.getAttribute(R + ".srr", "data-k"), "u534", "the exact number comes first");
      await page.press("#srQ", "Enter"); await page.waitForSelector("#unit .pu-top"); assert.match(await page.textContent("#unit .pu-top"), /534/); await page.waitForSelector("#sheet", { state: "hidden" });
      if (phone) { await page.goBack(); await page.waitForSelector("#unit .pu-top", { state: "hidden" }); }
      await page.click("#srch"); await find("zzzznothing"); assert.match(await page.textContent("#srR"), /ไม่พบ/); if (phone) await page.goBack(); else await page.keyboard.press("Escape"); await page.waitForSelector("#srQ", { state: "hidden" });
      assert.deepEqual(errors, []); await page.close();
    }
    for (const n of [1, 2, 3]) await A("DELETE", "/api/doc/issues/isrch" + n);
  });

  await check("in the fix list a unit opens in place, Back returns to the list, and search finds item text", async () => {
    const { page } = a;
    assert.equal((await A("PUT", "/api/doc/issues/ifxsearch1", { k: "u530", u: "530", i: 2, st: "open", t: "fxsearch crack by the door", ph: [], ph2: [], by: "x", at: Date.now() })).status, 200);
    await fresh(page);
    await page.click("#tFix"); await page.waitForSelector('#fixList .fxk[data-k="u530"]');
    if (!(await page.isVisible("#fQ"))) await page.click("#fBtn"); await page.fill("#fQ", "fxsearch");
    await page.waitForFunction(() => document.querySelectorAll("#fixList .fxk").length === 1 && document.querySelector('#fixList .fxk[data-k="u530"]'));
    await page.click('#fixList .fxk[data-k="u530"]');
    await page.waitForSelector("#fxSide #unit .pu-top");
    assert.equal(await page.getAttribute("#tFix", "aria-selected"), "true", "still on the fix tab");
    assert.equal(await page.isVisible("#vMap"), false);
    await page.click("#back");
    await page.waitForSelector('#fixList .fxk[data-k="u530"]', { state: "visible" });
    await page.fill("#fQ", "");
    await page.click("#tMap");
  });

  await check("the to-fix list goes floor by floor, contractor chips count and filter it, an item opens in the right column, and passing one takes only its row away", async () => {
    const { page } = a, id = (n) => "ifxl" + n, now = Date.now(), img = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
    const put = (n, k, i, tr, x = {}) => A("PUT", `/api/doc/issues/${id(n)}`, { k: "u" + k, u: String(k), i, st: "open", t: "fxlist " + n, tr, ph: [], ph2: [], by: "x", at: now - n * 1e3, ...x });
    await put(1, 1306, 2, "pl"); await put(2, 531, 3, "pl", { ph: ["zz1.jpg", "zz2.jpg"] }); await put(3, 531, 5, "el"); await put(4, 1307, 4, "pl", { due: "2026-01-02" });
    await page.route("**/api/{thumb,blob}/zz*", (r) => r.fulfill({ contentType: "image/gif", body: Buffer.from(img.split(",")[1], "base64") }));
    await fresh(page); await page.click("#tFix"); if (!(await page.isVisible("#fQ"))) await page.click("#fBtn"); await page.fill("#fQ", "fxlist");
    const rows = () => page.$$eval("#fixList .fxi", (x) => x.map((e) => e.dataset.iss)), chip = (k) => page.locator(`#fxC [data-fxt="${k}"]`);
    await page.waitForFunction(() => document.querySelectorAll("#fixList .fxi").length === 4);
    const o = await rows(); assert.equal(o[0], id(4), "past its date comes first"); assert.deepEqual([...o.slice(1, 3)].sort(), [id(2), id(3)], "then floor 5"); assert.equal(o[3], id(1), "then floor 13");
    assert.match(await page.textContent("#fixList h3.over"), /เลยกำหนด/); assert.deepEqual(await page.$$eval("#fixList h3", (h) => h.slice(1).map((e) => e.firstChild.textContent)), ["ชั้น 5", "ชั้น 13"]);
    assert.equal(await page.locator(`[data-iss="${id(2)}"] .fxp img`).count(), 1, "one photo shown"); assert.equal(await page.textContent(`[data-iss="${id(2)}"] .fxp span`), "2");
    await page.click(`[data-iss="${id(2)}"] .fxp >> nth=0`); await page.waitForSelector("#lb"); assert.match(await page.textContent("#lbN"), /1\s*\/\s*2/); await page.click("#lbX"); await page.waitForSelector("#lb", { state: "detached" });
    assert.equal(await chip("").locator("b").textContent(), "4"); assert.equal(await chip("pl").locator("b").textContent(), "3");
    await chip("el").click(); assert.deepEqual(await rows(), [id(3)]); assert.equal(await page.inputValue("#fTr"), "el"); assert.equal(await chip("pl").locator("b").textContent(), "3", "the other chips keep their counts");
    await page.click("#sendTeam"); await page.waitForSelector("#sTr"); assert.equal(await page.inputValue("#sTr"), "el", "the summary starts with the contractor on screen"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await chip("").click(); await page.click(`[data-edit="${id(2)}"]`); await page.waitForSelector("#sheet.itS"); await page.evaluate(() => Promise.all(document.getElementById("sheet").getAnimations().map((x) => x.finished)));
    if (await page.evaluate(() => innerWidth > 900)) { const g = await page.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return [r("#sheet").left - r("#fxMain").right, r("#sheet").right - r("#fxSide").right, document.querySelectorAll("#fixList .fxi.on").length]; }); assert.ok(g[0] > 0 && Math.abs(g[1]) < 2, "beside the list, not over it " + g); assert.equal(g[2], 1);
      await page.click("#shX"); await page.click(`[data-iss="${id(1)}"] .fxk`); await page.waitForSelector("#fxSide #unit .pu-top"); await page.click(`[data-edit="${id(2)}"]`); await page.waitForSelector("#sheet.itS"); assert.equal(await page.isVisible("#unit"), false, "the item takes the unit's place"); }
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.click(`[data-fdone="${id(2)}"]`); await page.waitForFunction((k) => !document.querySelector(`#fixList [data-iss="${k}"]`), id(2)); assert.deepEqual((await rows()).sort(), [id(1), id(3), id(4)]);
    await page.click('#fxSeg [data-fst="closed"]'); await page.waitForSelector(`#fixList [data-iss="${id(2)}"]`); assert.match(await page.textContent(`[data-iss="${id(2)}"] .fxm`), /ผ่าน/); await page.click('#fxSeg [data-fst="open"]');
    for (const n of [1, 2, 3, 4]) await A("DELETE", "/api/doc/issues/" + id(n)); await page.unroute("**/api/{thumb,blob}/zz*");
    await A("GET", "/api/sync?since=0"); await fresh(page); await page.evaluate(() => { document.getElementById("fQ").value = ""; setView("map"); });
  });

  await check("closing the contractor job sheet does not ask, because it holds nothing to save", async () => {
    const { page } = a;
    await fresh(page);
    await page.evaluate(() => document.getElementById("copy").click()); await page.waitForSelector("#sTxt");
    await page.waitForFunction(() => document.querySelector("#sTxt").value.length > 0);
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.equal(await page.locator("dialog.ask").count(), 0);
  });

  await check("changing the date in Record step and cancelling writes nothing", async () => {
    const { page } = a;
    await fresh(page); await openUnit(page, "511"); await csAdd(page); await page.waitForSelector("#csF");
    await page.fill("#csDate", "2026-12-01"); await page.dispatchEvent("#csDate", "change");
    await page.waitForTimeout(1000);
    assert.equal((await docs("r2")).find((d) => d.id === "u511"), undefined);
  });

  await check("admins see the CS step under the unit number (a tap opens the step box); other users keep the step box on the page", async () => {
    await fresh(a.page); await openUnit(a.page, "512");
    assert.equal(await a.page.locator("#unit .csb").count(), 0, "no step box on the admin page");
    assert.ok(await a.page.isVisible(".pu-top #csOpen"), "step under the number");
    await a.page.click("#csOpen"); await a.page.waitForSelector("#sheet .csb #csAdd"); await a.page.click("#shX");
    await fresh(b.page); await openUnit(b.page, "512");
    assert.ok(await b.page.isVisible("#unit .csb #csAdd")); assert.equal(await b.page.locator("#csOpen").count(), 0);
  });

  await check("a back-dated step does not become the current stage", async () => {
    const { page } = a, k = "u512";
    await A("PUT", "/api/doc/cs_log/lhand" + Date.now(), { k, u: "512", s: "hand", d: "2026-12-08", t: "", ph: [], by: "x", at: Date.now() - 1000 });
    await A("PUT", "/api/doc/cs_log/linsp" + Date.now(), { k, u: "512", s: "insp", d: "2026-11-20", t: "", ph: [], by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "512");
    await csBox(page); const pill = await page.textContent("#sheet .csb .stp");
    assert.match(pill, /ส่งมอบ|Handed/);
  });

  await check("a new user must set their own password before using the app, and an admin reset asks again", async () => {
    const CAROL = { id: "carol", name: "Carol", pw: "temp-pass-1" }, mine = "carol-own-pw";
    assert.equal((await A("PUT", "/api/users/carol", { name: CAROL.name, pw: CAROL.pw })).status, 200);
    const signIn = async (pw) => {
      const ctx = await a.ctx.browser().newContext({ ...pwDevice, timezoneId: "Asia/Bangkok" }), page = await ctx.newPage();
      await page.goto(new URL("/", a.page.url()).href); await page.fill("#id", CAROL.id); await page.fill("#pw", pw); await page.click("button[type=submit]");
      return { ctx, page };
    };
    const status = (page, p) => page.evaluate(async (p) => (await fetch(p)).status, p);
    let { ctx, page } = await signIn(CAROL.pw);
    await page.waitForSelector("#pwF");
    assert.deepEqual([await status(page, "/api/sync"), await status(page, "/units.json"), await status(page, "/api/me")], [403, 403, 200]);
    await page.click("#scrim", { position: { x: 5, y: 5 } }).catch(() => {}); await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#pwF"), true, "cannot be closed");
    await page.fill("#pwO", CAROL.pw); await page.fill("#pwN", CAROL.pw); await page.fill("#pwN2", CAROL.pw); await page.click("#pwF button.pri");
    await page.waitForFunction(() => /ไม่ซ้ำ|differ/.test(document.getElementById("pwMsg").textContent));
    await page.fill("#pwN", mine); await page.fill("#pwN2", mine); await page.click("#pwF button.pri");
    await page.waitForFunction(() => document.querySelector("#map .fl"), null, { timeout: 30000 });
    assert.equal(await status(page, "/api/sync"), 200, "in without signing in again");
    await ctx.close();
    assert.equal((await A("PUT", "/api/users/carol", { name: CAROL.name, pw: "temp-pass-2" })).status, 200);
    ({ ctx, page } = await signIn("temp-pass-2"));
    await page.waitForSelector("#pwF");
    assert.equal(await status(page, "/api/sync"), 403);
    await ctx.close();
  });

  await check("a floor plan shows the construction plan and the colour brochure plan, and the viewer swipes between them", async () => {
    const { page } = a;
    await fresh(page);
    await page.evaluate(() => planSheet("f", "50"));
    await page.waitForSelector("#sheet a.planImg.cplan", { state: "attached" });
    assert.deepEqual(await page.$$eval("#sheet a.planImg", (x) => x.map((e) => e.getAttribute("href").split("?")[0])), ["/plans/f-50.webp", "/plans/c-50.webp"]);
    await page.evaluate(() => planSheet("f", "46"));
    assert.deepEqual(await page.$$eval("#sheet a.planImg", (x) => x.map((e) => e.getAttribute("href").split("?")[0])), ["/plans/f-46-48.webp", "/plans/c-45-48.webp"], "floors 46-48 have their own PDF plan but share the brochure plan with 45");
    await page.$eval("#sheet a.planImg", (x) => x.click()); // the test bucket has no plan pictures, so the link has no size to tap
    await page.waitForFunction(() => document.getElementById("lbN")?.textContent === "1 / 2");
    await page.evaluate(() => lbGo(1));
    await page.waitForFunction(() => document.getElementById("lbN")?.textContent === "2 / 2");
    await page.evaluate(() => lbClose()); await page.click("#shX");
  });

  await check("Same as unit copies done and not-installed, never defects, and quick texts fill the defect box", async () => {
    const { page } = a, shut = async () => { if (await page.isVisible("#shX")) { await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); } };
    await fresh(page); await openUnit(page, "1305");
    await openItem(page, 0); await page.click('#sheet button[data-st="1"]'); await shut();
    await openItem(page, 1); await page.click('#sheet button[data-st="w"]'); await shut();
    await openItem(page, 2); await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT"); await shut();
    await A("PUT", "/api/doc/r2/u1306", { b: "---" + "1".repeat(26), e: {}, c: false, d: "", by: "x", at: Date.now() });
    await openUnit(page, "1306");
    await page.waitForSelector("#cpB"); assert.match(await page.textContent("#cpB"), /1305/);
    await page.click("#cpB"); await page.waitForSelector("#cpGo"); assert.equal(await page.locator("#sheet .cnt use").count(), 2, "an icon by each count");
    assert.match(await page.textContent("#sheet .note"), /1 /, "the defect in 1305 is named as not copied");
    await page.click("#cpGo");
    await page.waitForSelector('#unit button.it.st-1[data-i="0"]'); await page.waitForSelector('#unit button.it.st-w[data-i="1"]');
    assert.equal(await page.$eval('#unit button.it[data-i="2"]', (e) => e.className.includes("st-x")), false, "a defect is not copied");
    assert.equal(await page.$eval('#unit button.it[data-i="6"]', (e) => e.className.includes("st-1")), true, "an item already done stays done");
    const r = await until(async () => (await docs("r2")).find((d) => d.id === "u1306" && d.data.b?.[0] === "1" && d.data.b?.[1] === "w"));
    assert.ok(r, "server has the copied statuses");
    const hist = await until(async () => { const h = (await docs("issues")).filter((d) => d.data.k === "u1306" && d.data.ev); return h.some((d) => d.data.i === 0) && h; });
    assert.equal(hist.find((d) => d.data.i === 0)?.data.ev, "1", "a copied item has its status line in its history, as if checked here");
    assert.equal(hist.some((d) => [2, 6].includes(d.data.i)), false, "nothing for items not copied");
    await openItem(page, 0); await page.waitForSelector("#sheet .cmE"); await shut();
    // A unit with nothing left to check is not offered the copy, though its item 0 still differs from 1306, the unit saved last (owner 2026-12-23, room 108).
    await openUnit(page, "1307");
    const ex = await page.$$eval("#unit button.it[data-i]", (x) => Object.fromEntries(x.map((b) => b.dataset.i).filter((i) => !/^\d+$/.test(i)).map((i) => [i, "1"])));
    const put7 = (b) => A("PUT", "/api/doc/r2/u1307", { b, e: ex, c: false, d: "", by: "x", at: Date.now() });
    await put7("w-" + "1".repeat(27)); await page.waitForSelector('#unit button.it.st-0[data-i="1"]'); await page.waitForSelector("#cpB"); assert.match(await page.textContent("#cpB"), /1306/, "one item not checked: still offered");
    await put7("w" + "1".repeat(28)); await page.waitForSelector('#unit button.it.st-1[data-i="1"]'); assert.equal(await page.locator('#unit button.it.st-w[data-i="0"]').count(), 1); assert.equal(await page.locator("#unit button.it.st-0").count(), 0, "all checked"); assert.equal(await page.locator("#cpB").count(), 0, "all checked: not offered");
    const t = "ยาแนวไม่เต็ม " + Date.now(), e = "Need grout " + Date.now();
    for (const [n, x] of [[1, t], [2, t], [3, e], [4, e]]) await A("PUT", `/api/doc/issues/iqt${n}${Date.now().toString(36)}`, { k: "u508", u: "508", i: 5, st: "open", t: x, team: "", tr: "ot", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    const eth = "ยาแนวยังไม่ได้ทำ " + Date.now();
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--command", `INSERT INTO tr (k,out,at) VALUES ('th' || char(10) || '${e}', '${eth}', 1)`]);
    await A("PUT", `/api/doc/issues/iqo${Date.now().toString(36)}`, { k: "u508", u: "508", i: 9, st: "open", t: "other item note", team: "", tr: "ot", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "1307"); await openItem(page, 5);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#cmT");
    await page.click(`#sheet .qtx [data-qt="${t}"]`);
    assert.equal(await page.inputValue("#cmT"), t);
    await page.waitForFunction((x) => [...document.querySelectorAll("#sheet .qtx .qtc")].some((b) => b.textContent === x), eth);
    assert.equal(await page.$$eval("#sheet .qtx .qtc", (x) => x.some((b) => b.textContent === "other item note")), false, "only notes of this item are suggested");
    await page.click(`#sheet .qtx [data-qt="${e}"]`);
    assert.equal(await page.inputValue("#cmT"), t + ", " + eth, "an English note goes in as its Thai translation");
    assert.match(await page.getAttribute("#sheet .jt2", "title"), /กดค้าง/, "the row says that a hold edits");
    assert.equal(await page.$eval(`#sheet .qtc[data-qt="${e}"]`, (b) => b.classList.contains("trd")), true, "a translated suggestion shows the translate icon");
    const chip = await page.$(`#sheet .qtc[data-qt="${e}"]`), bx = await chip.boundingBox();
    await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
    await page.waitForSelector(".qte");
    assert.equal(await page.inputValue("#cmT"), t + ", " + eth, "holding does not add the text");
    assert.equal((await page.textContent(".qte .qto")).trim(), e, "the editor shows the original");
    assert.equal(await page.inputValue(".qte .qtT"), eth, "and the translation");
    const fixed = "ต้องยาแนวใหม่ " + Date.now();
    await page.fill(".qte .qtT", fixed); await page.click(".qte .qtSave");
    await page.waitForFunction(() => /✓/.test(document.querySelector(".qte .qtMsg").textContent));
    assert.deepEqual((await A("POST", "/api/tr", { to: "th", texts: [e] })).body.out, [fixed], "the fixed translation is saved for everyone");
    assert.equal((await page.textContent(`#sheet .qtc[data-qt="${e}"] .qtl`)).trim(), fixed);
    await page.click(".qte .qtIns");
    assert.equal(await page.inputValue("#cmT"), t + ", " + eth + ", " + fixed);
    assert.equal(await page.$$eval(".qte", (x) => x.length), 0, "adding closes the editor");
    await page.click(`#sheet .qtc[data-qt="${e}"]`, { button: "right" }); await page.waitForSelector(".qtpop .qte");
    assert.equal(await page.inputValue("#cmT"), t + ", " + eth + ", " + fixed, "right-click opens the editor and adds nothing");
    await page.mouse.click(5, 5); await page.waitForSelector(".qtpop", { state: "detached" });
    assert.equal(await page.isVisible("#sheet"), true, "tapping outside the popup closes only the popup");
    await page.fill("#cmT", ""); await shut();
  });

  await check("in English a Thai note shows its translation with a translate badge, the badge shows the original, and the contractor text is translated", async () => {
    const { page } = a, th = "กระเบื้องแตก " + Date.now(), en = "Cracked tile " + Date.now();
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--command", `INSERT INTO tr (k,out,at) VALUES ('en' || char(10) || '${th}', '${en}', 1)`]);
    await A("PUT", `/api/doc/issues/itr${Date.now().toString(36)}`, { k: "u508", u: "508", i: 7, st: "open", t: th, team: "", tr: "ot", due: "", ph: [], ph2: [], by: ALICE.name, at: Date.now() });
    const r = await A("POST", "/api/tr", { to: "en", texts: [th] });
    assert.deepEqual(r.body.out, [en], "the server answers from its cache");
    assert.equal((await A("POST", "/api/tr", { to: "fr", texts: [th] })).status, 400);
    await page.evaluate(() => localStorage.setItem("gsLang", "en"));
    try {
      await fresh(page); await openUnit(page, "508"); await openItem(page, 7);
      await page.waitForFunction((t) => [...document.querySelectorAll("#sheet .cmt")].some((e) => e.textContent.startsWith(t) && e.querySelector(".trb")), en);
      await page.click("#sheet .cmt .trb");
      await page.waitForFunction((t) => [...document.querySelectorAll("#sheet .cmt")].some((e) => e.textContent.startsWith(t) && e.querySelector(".trb.on")), th);
      assert.equal((await docs("issues")).find((d) => d.data.t === th)?.data.t, th, "the stored note is unchanged");
      await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
      await page.$eval("#menu", (x) => x.click()); await page.$eval("#m-jobs", (x) => x.click()); await page.waitForSelector("#sTr");
      await page.selectOption("#sTr", "ot");
      await page.waitForFunction((t) => document.querySelector("#sTxt").value.includes(t), en);
      assert.doesNotMatch(await page.inputValue("#sTxt"), new RegExp(th), "the job text for contractors carries the translation");
    } finally { await page.evaluate(() => localStorage.setItem("gsLang", "th")); await fresh(page); }
  });

  // owner 2026-12-23 "eng ต้อง eng ทั้งหมด": every CS screen, with people's names, notes nobody translated and the button back to Thai left out.
  await check("in English no CS screen keeps Thai: labels, item names, a contractor's status line", async () => {
    const { page } = a, body = "ปูแล้ว " + Date.now();
    await A("POST", "/api/tr", { to: "en", texts: [body], set: "Laid already" });
    await A("PUT", `/api/doc/issues/ien${Date.now().toString(36)}`, { k: "u508", u: "508", i: 6, st: "note", t: "สถานะ: กำลังติดตั้ง\n" + body, team: "", tr: "ot", due: "", ph: [], ph2: [], by: "Som (Web)", crew: { id: "zen", n: "Som" }, at: Date.now() });
    await page.evaluate(() => localStorage.setItem("gsLang", "en")); const left = [];
    const scan = async (w) => { await page.waitForTimeout(150); for (const x of await page.evaluate(() => { const TH = /[\u0e00-\u0e7f]/, out = [];
      const own = "#lang,#m-lang,[data-plang],.trx,.qtx,.fxn,.cmh,#who,#sTxt,.uR,script,style", tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) { const e = n.parentElement; if (TH.test(n.data.replaceAll("Alice ทดสอบ", "")) && !e.closest(own) && e.checkVisibility()) out.push(n.data.trim().slice(0, 60)); }
      for (const e of document.querySelectorAll("[aria-label],[title],[placeholder]")) for (const k of ["aria-label", "title", "placeholder"]) if (TH.test((e.getAttribute(k) || "").replaceAll("Alice ทดสอบ", "")) && !e.closest(".trx,.qtx")) out.push(k + "=" + e.getAttribute(k)); return out; })) left.push(w + ": " + x); };
    try {
      await fresh(page); for (const t of ["tDash", "tItem", "tFix", "tMap"]) { await page.$eval("#" + t, (x) => x.click()); await scan(t); }
      await openUnit(page, "508"); await scan("unit"); await openItem(page, 6);
      await page.waitForFunction(() => [...document.querySelectorAll("#sheet .cmt")].some((e) => e.textContent.startsWith("Status: installing\nLaid already"))); await scan("item");
      await page.click("#sheet .cmt .trb"); await page.waitForFunction((t) => [...document.querySelectorAll("#sheet .cmt")].some((e) => e.textContent.startsWith("สถานะ: กำลังติดตั้ง\n" + t)), body);
      for (const f of ["menuSheet", "printSheet", "sendSheet", "shipSheet", "typesSheet", "roomSheet", "grpSheet", "cfgSheet", "depsSheet", "searchSheet", "exportSheet", "inboxHubSheet"]) { await page.evaluate(f + "()"); await scan(f); }
      assert.equal(await page.getAttribute("#fFloor", "aria-label"), "Floor");
    } finally { await page.evaluate(() => localStorage.setItem("gsLang", "th")); await fresh(page); }
    assert.equal(await page.getAttribute("#fFloor", "aria-label"), "ชั้น"); assert.deepEqual(left, [], "Thai left in English");
  });

  await check("the drawer closes when dragged down from its top, and springs back after a short drag", async () => {
    const { page } = a, cdp = await page.context().newCDPSession(page);
    await fresh(page); await openUnit(page, "1307"); await openItem(page, 4);
    // Measured once the opening slide has ended: during it the title is still below the screen.
    await page.$eval("#sheet", (e) => Promise.all(e.getAnimations().map((x) => x.finished)));
    const h = await (await page.$("#sheet #shT")).boundingBox(), x = h.x + 20, y = h.y + h.height / 2;
    const drag = async (dys) => { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
      for (const dy of dys) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + dy, id: 1 }] }); await page.waitForTimeout(40); }
      await page.waitForTimeout(300); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await page.waitForTimeout(350); };
    await drag([20, 40]);
    assert.equal(await page.isVisible("#sheet"), true, "a short drag keeps the drawer");
    assert.equal(await page.$eval("#sheet", (e) => e.style.transform), "", "and it springs back");
    await drag([30, 90, 180, 260]);
    await page.waitForSelector("#sheet", { state: "hidden", timeout: 5000 }).catch(() => assert.fail("a long drag closes it"));
    await cdp.detach();
  });

  await check("suggestions put the most used first, and notes that read the same after translation count as one", async () => {
    const { page } = a, z = Date.now(), A4 = "ปิดฝ้า " + z, B1 = "ปิดรู " + z, C2 = "ทาสีใหม่ " + z, X2 = "close hole " + z;
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--command", `INSERT INTO tr (k,out,at) VALUES ('th' || char(10) || '${X2}', '${B1}', 1)`]);
    let n = 0; for (const [x, c] of [[B1, 1], [C2, 2], [X2, 2], [A4, 4]]) for (let j = 0; j < c; j++) await A("PUT", `/api/doc/issues/iqs${n++}${z.toString(36)}`, { k: "u509", u: "509", i: 12, st: "open", t: x, team: "", tr: "ot", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "1307"); await openItem(page, 12);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#sheet .qtc");
    await page.waitForFunction(([b, x]) => { const l = [...document.querySelectorAll("#sheet .qtc:not([hidden]) .qtl")].map((e) => e.textContent); return l.filter((t) => t === b).length === 1 && !l.includes(x); }, [B1, X2]);
    const shown = await page.$$eval("#sheet .qtc:not([hidden]) .qtl", (x) => x.map((e) => e.textContent));
    assert.deepEqual(shown.filter((t) => t.endsWith(String(z))), [A4, B1, C2], "4, then 1 + 2 merged, then 2");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("suggestions are one row, all of them, in the item popup and in the edit form", async () => {
    const { page } = a, z = Date.now();
    for (let j = 0; j < 7; j++) await A("PUT", `/api/doc/issues/iqm${j}${z.toString(36)}`, { k: "u512", u: "512", i: 9, st: "open", t: `fix ${j} ${z}`, team: "", tr: "ot", due: "", ph: [], ph2: [], by: "x", at: Date.now() });
    await fresh(page); await openUnit(page, "512"); await openItem(page, 9);
    await page.click('#sheet button[data-st="x"]'); await page.waitForSelector("#sheet .qtc");
    const vis = () => page.$$eval("#sheet .qtc", (x) => x.filter((e) => getComputedStyle(e).display !== "none").length);
    assert.ok(await page.$$eval("#sheet .qtc:not([hidden]) .qtl", (x, z) => x.filter((e) => e.textContent.endsWith(z)).length, String(z)) === 7, "the item popup has them all in its one row");
    await page.evaluate((id) => editSheet(id), `iqm0${z.toString(36)}`); await page.waitForSelector("#edF .qtc"); await page.waitForTimeout(100);
    assert.ok(await vis() >= 7, "the 7 notes are all in the row"); assert.equal(await page.$eval("#edF .jt2", (e) => new Set([...e.children].filter((c) => c.offsetHeight).map((c) => c.offsetTop)).size), 1, "in one line");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("the by-item view lists items in the unit page's order, as an admin arranged them", async () => {
    const { page } = a; await fresh(page);
    const order = () => page.$$eval("#vItem tr.bmg", (gs) => { const g = gs[0], out = []; for (let r = g.nextElementSibling; r && !r.classList.contains("bmg"); r = r.nextElementSibling) out.push(r.querySelector("[data-bii]").dataset.bii); return out; });
    await page.evaluate(() => setView("item")); await page.waitForSelector("#vItem .bmc");
    const before = await order(), gk = await page.$eval("#vItem tr.bmg [data-gk]", (x) => x.dataset.gk);
    assert.ok(before.length > 2);
    const cur = (await docs("settings")).find((d) => d.id === "groups");
    await A("PUT", "/api/doc/settings/groups", { list: [], move: {}, names: {}, order: [], inames: {}, hideg: [], ...cur?.data, iord: { ...cur?.data?.iord, [gk]: [...before].reverse() }, by: "x", at: Date.now() }, cur ? { "x-base": String(cur.at) } : {});
    await fresh(page); await page.evaluate(() => setView("item")); await page.waitForSelector("#vItem .bmc");
    assert.deepEqual(await order(), [...before].reverse());
    const now = (await docs("settings")).find((d) => d.id === "groups");
    await A("PUT", "/api/doc/settings/groups", { ...now.data, iord: { ...now.data.iord, [gk]: [] }, at: Date.now() }, { "x-base": String(now.at) });
    await page.evaluate(() => setView("map"));
  });

  await check("the by-item table: a unit number in every cell, counts that match the cells and filter them, the popup's number opens the unit", async () => {
    const { page } = a; await fresh(page); await page.evaluate(() => setView("item")); await page.waitForSelector("#vItem .bmc");
    const t = await page.evaluate(() => { const q = (s) => [...document.querySelectorAll("#vItem " + s)], bg = (e) => getComputedStyle(e).backgroundColor; return { bad: q(".bmc").filter((e) => !e.dataset.bk.replace("-", "").endsWith(e.textContent) || e.scrollWidth > e.clientWidth).map((e) => [e.dataset.bk, e.textContent]).slice(0, 5), n: Object.fromEntries(q("[data-bks]").map((e) => [e.dataset.bks, +e.querySelector("b").textContent.replace(/,/g, "")])), c: { x: q(".bmc:is(.bs-x,.bs-f)").length, w: q(".bmc.bs-w").length, "-": q(".bmc.bs-0").length, 1: q(".bmc.bs-1").length }, one: bg(q(".bmc.bs-1")[0]) }; });
    assert.deepEqual(t.bad, []); assert.deepEqual(t.n, t.c); assert.ok(t.n.w > 0 && t.n[1] > 0);
    const bg = (c) => page.$eval("#vItem .bmc." + c, (e) => getComputedStyle(e).backgroundColor), w = await bg("bs-w");
    await page.click('[data-bks="w"]'); assert.equal(await page.getAttribute('[data-bks="w"]', "aria-pressed"), "true"); assert.equal(await bg("bs-w"), w); assert.notEqual(await bg("bs-1"), t.one, "the others fade");
    await page.evaluate(() => render()); assert.notEqual(await bg("bs-1"), t.one, "a redraw keeps the filter"); await page.click('[data-bks="w"]'); assert.equal(await bg("bs-1"), t.one);
    const k = await page.$eval("#vItem .bmc", (e) => e.dataset.bk); await page.locator("#vItem .bmc").first().click(); await page.waitForSelector("#sheet .shuB"); await page.click("#sheet .shuB"); await page.waitForSelector("#unit button.it"); assert.ok((await page.textContent("#unit")).includes(k.slice(1))); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.keyboard.press("Escape"); await page.waitForSelector("#vItem .bmc", { state: "visible" }); await page.evaluate(() => setView("map"));
  });

  await check("on a computer a page without a place for the open unit takes the whole width", async () => {
    const d = (await login(ALICE)).page; await d.setViewportSize({ width: 1366, height: 800 });
    for (const [tab, main] of [["tDash", "#vDash"], ["tPlan", "#vPlan"], ["tItem", "#vItem"]]) {
      await d.click("#tMap"); await d.evaluate(() => pick("u531")); await d.waitForSelector("#unit .pu-top"); await d.click("#" + tab);
      const r = await d.evaluate((m) => ({ gap: innerWidth - document.querySelector(m).getBoundingClientRect().right, unit: document.body.classList.contains("uopen") }), main);
      assert.ok(r.gap < 40 && !r.unit, tab + " " + JSON.stringify(r));
    }
    await d.close();
  });

  await check("on a tablet the by-item cells are big enough for a finger, and the print picker's button stays in reach", async () => {
    const d = (await login(ALICE)).page;
    for (const [width, height] of [[1024, 768], [820, 1180]]) {
      await d.setViewportSize({ width, height }); const c = await d.context().newCDPSession(d); await c.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      await d.evaluate(() => setView("item")); const cell = await d.waitForSelector("#vItem .bmc"); const r = await cell.boundingBox();
      assert.ok(r.width >= 30 && r.height >= 30, width + " cell " + JSON.stringify(r));
      await d.evaluate(() => { document.querySelector("#menu").click(); }); await d.waitForSelector("#m-print", { state: "attached" }); await d.evaluate(() => document.querySelector("#m-print").click()); await d.waitForSelector("#prF"); await d.waitForTimeout(350);
      const g = await d.evaluate(() => { const s = document.querySelector("#sheet").getBoundingClientRect(), b = document.querySelector("#prF .pri").getBoundingClientRect(); return { in: b.bottom < s.bottom - 8, hit: document.elementFromPoint(b.x + 20, b.y + 10)?.matches(".pri"), inner: document.querySelector("#pRooms").scrollHeight - document.querySelector("#pRooms").clientHeight }; });
      assert.ok(g.in && g.hit && g.inner < 2, width + " print " + JSON.stringify(g)); await d.click("#shX"); await d.waitForSelector("#sheet", { state: "hidden" });
    }
    await d.close();
  });

  await check("a popup leaves the way it came: the veil fades with it on a phone, a docked one on a PC goes from its own place without a veil", async () => {
    // The first frame after the press: still there, in place, nothing gone at once.
    const leave = (page, q) => page.evaluate(async (q) => { const s = document.querySelector("#sheet"), v = document.querySelector(q || "#scrim"), x = s.getBoundingClientRect().left; document.querySelector(q ? "#uscr" : "#shX").click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const c = getComputedStyle(v); return { dx: Math.abs(s.getBoundingClientRect().left - x), o: +getComputedStyle(s).opacity, w: s.offsetWidth, v: c.display === "none" ? 0 : +c.opacity }; }, q);
    const { page } = a; await fresh(page); await openUnit(page, "531"); await openItem(page, 5); await page.waitForTimeout(400);
    let r = await leave(page); assert.ok(r.w > 0 && r.v > .4, "phone popup " + JSON.stringify(r)); await page.waitForSelector("#sheet", { state: "hidden" });
    r = await leave(page, "#uscr"); assert.ok(r.v > .4, "unit drawer veil " + r.v); await page.waitForFunction(() => !document.body.matches(".uopen,.ubye"));
    const d = (await login(ALICE)).page; await d.evaluate(() => pick("u531")); await d.click("#unit button.it"); await d.waitForTimeout(400);
    r = await leave(d); assert.ok(r.w > 0 && r.o > .5 && r.dx < 4 && r.v === 0, "docked popup " + JSON.stringify(r)); await d.waitForSelector("#sheet", { state: "hidden" }); assert.equal(await d.$eval("#sheet", (e) => e.classList.contains("dock")), false);
    await d.close();
  });

  await check("the by-item view rings the unit cell last opened", async () => {
    const { page } = a; await fresh(page);
    await page.evaluate(() => setView("item")); await page.waitForSelector("#vItem .bmc");
    const c = await page.$$eval("#vItem .bmc", (x) => [x[3].dataset.bk, x[3].dataset.bi]);
    await page.click(`#vItem .bmc[data-bk="${c[0]}"][data-bi="${c[1]}"]`); await page.waitForSelector("#sheet:not([hidden])");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.waitForFunction((c) => document.querySelector(`#vItem .bmc[data-bk="${c[0]}"][data-bi="${c[1]}"]`)?.classList.contains("last"), c);
    assert.equal(await page.$$eval("#vItem .last", (x) => x.length), 1);
    await page.evaluate(() => setView("map"));
  });

  await check("the fix page lists not-installed items by item (floors, then units) and by unit (one floor at a time)", async () => {
    const { page } = a; await fresh(page);
    await page.evaluate(() => setView("fix")); await page.waitForSelector('#fxSeg [data-fst="w"]');
    const n = +(await page.textContent('#fxSeg [data-fst="w"] b')).replace(/,/g, "");
    assert.ok(n > 0, "seed data has not-installed units");
    await page.click('#fxSeg [data-fst="w"]'); await page.waitForSelector("#fixList .wi");
    const first = await page.$eval("#fixList .wih", (b) => [b.dataset.wi, +b.querySelector(".n").firstChild.textContent.replace(/,/g, "")]);
    assert.ok(first[1] > 0 && first[1] <= n);
    assert.doesNotMatch(await page.textContent("#fixList .wih .nm b"), /ลบแล้ว|deleted/i, "items show their real names");
    await page.click("#fixList .wih"); await page.waitForSelector("#fixList .wi.on .wfl button[data-wf]");
    const fl = await page.$$eval("#fixList .wi.on .wfl button[data-wf] b", (x) => x.reduce((a, e) => a + +e.textContent, 0));
    assert.equal(fl, first[1], "floor counts add up to the item's units");
    await page.click("#fixList .wi.on .wfl button[data-wf]"); await page.waitForSelector("#fixList .wun button[data-k]");
    const k = await page.$eval("#fixList .wun button[data-k]", (b) => b.dataset.k);
    await page.click('[data-wm="unit"]'); await page.waitForSelector("#fixList .wu[data-k]");
    assert.equal(await page.$$eval("#fixList .wfs button.on", (x) => x.length), 1, "one floor shown");
    await page.click("#fixList .wu[data-k]"); await page.waitForSelector("#unit button.it");
    await page.evaluate(() => setView("map"));
  });

  await check("closing an item sheet marks that item with a ring and a pulse, and the ring moves to the next item opened", async () => {
    const { page } = a;
    await fresh(page); await openUnit(page, "1307"); await openItem(page, 4);
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.deepEqual(await page.$eval('#unit button.it[data-i="4"]', (e) => [e.classList.contains("last"), e.classList.contains("flash")]), [true, true]);
    await openItem(page, 5); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.equal(await page.$eval('#unit button.it[data-i="4"]', (e) => e.classList.contains("last")), false);
    assert.equal(await page.$eval('#unit button.it[data-i="5"]', (e) => e.classList.contains("last")), true);
  });

  await check("a read-only user sees the read-only badge, and tapping an item changes nothing", async () => {
    const { page } = b;
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: true })).status, 200);
    try {
      await fresh(page);
      await page.waitForFunction(() => document.body.classList.contains("ro") && /ดูอย่างเดียว|Read only/.test(document.getElementById("who").textContent));
      const before = (await docs("r2")).find((d) => d.id === "u510")?.data?.s;
      await openUnit(page, "510"); await openItem(page, 2); await page.click('#sheet button[data-st="1"]');
      await page.waitForFunction(() => /ดูได้อย่างเดียว|read only/i.test(document.getElementById("warn").textContent));
      await page.waitForTimeout(1500);
      assert.match(await page.textContent("#warn"), /ดูได้อย่างเดียว|read only/i, "the reason stays on screen");
      assert.equal((await docs("r2")).find((d) => d.id === "u510")?.data?.s, before, "no check saved");
    } finally {
      assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: false })).status, 200);
      await fresh(page);
    }
  });

  await check("on desktop, an item opens as an anchored popup beside the unit with pointer arrow, menus open as centered popups, and prev/next works on both desktop and phone", async () => {
    const d = await login(ALICE);
    // PC frame: the side menu holds the views, the tools and the account; the map has the full width until a unit opens.
    assert.deepEqual(await d.page.evaluate(() => { const r = (i) => document.getElementById(i).getBoundingClientRect(), n = r("nav"); return [["tDash", "tMap", "tItem", "tFix", "tPlan", "inboxBtn", "menu", "who"].filter((i) => !(r(i).width >= 44 && r(i).left >= n.left && r(i).right <= n.right)), n.left, r("map").left > n.right && r("srch").left > n.right, document.getElementById("unit").offsetWidth]; }), [[], 0, true, 0]);
    await d.page.click("#tPlan"); assert.equal(await d.page.isVisible("#vPlan"), true); await d.page.click("#tMap");
    try {
      const p = d.page;
      await openUnit(p, "1307"); await p.waitForSelector("#unit button.it"); assert.equal(await p.isVisible("#fQ"), false, "the filter box closes when the unit opens");
      const ids = await p.$$eval("#unit button.it[data-i]", (bs) => bs.slice(0, 3).map((x) => x.dataset.i));
      await p.click(`#unit button.it[data-i="${ids[0]}"]`);
      await p.waitForSelector("#sheet.dock #shT");
      assert.equal(await p.$eval("#scrim", (e) => e.hidden), true, "no blocking scrim when anchored beside #unit");
      const [sb, ub] = await Promise.all([p.locator("#sheet").boundingBox(), p.locator("#unit").boundingBox()]);
      assert.ok(sb.x + sb.width <= ub.x + 2, `anchored popup (${sb.x}+${sb.width}) sits to the left of #unit (${ub.x})`);
      assert.ok(sb.y > 60 && sb.y + sb.height <= p.viewportSize().height, `the popup keeps one height, so ‹ › never make it jump: ${sb.y} ${sb.height}`);
      assert.match(await p.$eval("#sheet", (e) => e.style.getPropertyValue("--at")), /^\d+px$/, "pointer arrow top is positioned");
      assert.equal(await p.$eval(`#unit button.it[data-i="${ids[0]}"]`, (e) => e.classList.contains("last")), true, "open item highlighted in #unit");
      await p.click(`#unit button.it[data-i="${ids[1]}"]`);
      await p.waitForFunction((id) => document.getElementById("sheet").dataset.i === id, ids[1]);
      assert.equal(await p.$eval(`#unit button.it[data-i="${ids[1]}"]`, (e) => e.classList.contains("last")), true, "highlight moves on direct click");
      await p.click("#shNext");
      await p.waitForFunction((id) => document.getElementById("sheet").dataset.i === id, ids[2]);
      // With the Thai layout the same keys write "/" and "ภ": they set the status too, and "/" does not open the search over the popup.
      await p.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "/", code: "Digit2", bubbles: true, cancelable: true })));
      assert.ok(await p.isVisible("#sheet .stbtns"), "the popup stays");
      await p.waitForSelector(`#unit button.it[data-i="${ids[2]}"].st-w`);
      await p.keyboard.press("4");
      await p.waitForSelector(`#unit button.it[data-i="${ids[2]}"].st-1`);
      assert.equal(await p.isVisible("#sheet.dock"), true, "popup stayed open while #unit updated live");
      await p.click("#shX"); await p.waitForSelector("#sheet", { state: "hidden" });
      await p.click("#menu"); await p.waitForSelector("#sheet:not([hidden])");
      assert.equal(await p.$eval("#sheet", (e) => e.classList.contains("dock")), false, "menu is centered popup, not anchored");
      assert.equal(await p.$eval("#scrim", (e) => e.hidden), false, "menu keeps scrim");
      const mb = await p.locator("#sheet").boundingBox();
      assert.ok(Math.abs((mb.x + mb.width / 2) - 550) < 30, `centered popup on desktop: ${JSON.stringify(mb)}`);
      await p.click("#shX");
      assert.deepEqual(d.errors, [], "no desktop console errors");
    } finally { await d.ctx.close(); }
    const { page } = a;
    await fresh(page); await openUnit(page, "1307");
    const pids = await page.$$eval("#unit button.it[data-i]", (bs) => bs.slice(0, 2).map((x) => x.dataset.i));
    await openItem(page, pids[0]);
    // Previous / next buttons on phones too (owner 2026-12-20: the swipe went, "เอาปุ่ม ถัดไป ก่อนหน้า กลับมา").
    assert.ok(await page.isVisible("#sheet #shNext"), "next button shows on a phone");
    assert.ok(await page.isDisabled("#sheet #shPrev"), "nothing before the first item");
    assert.equal(await page.locator("#sheet .shGh").count(), 0, "no swipe ghosts");
    await page.click("#sheet #shNext");
    await page.waitForFunction((id) => document.getElementById("sheet").dataset.i === id, pids[1]);
    await page.click("#sheet #shPrev");
    await page.waitForFunction((id) => document.getElementById("sheet").dataset.i === id, pids[0]);
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("photo inbox: quota bar shows; the unit photo viewer adds, deletes and keeps whole-unit photos", async () => {
    const { page } = a;
    await fresh(page);
    await page.click("#inboxBtn");
    await page.waitForSelector("#ibQBox .qbar");
    const sb = await page.locator("#sheet").boundingBox();
    const vw = page.viewportSize().width;
    assert.ok(sb && Math.abs(sb.x) <= 1 && Math.abs(sb.width - vw) <= 2, `mobile inbox drawer full width: ${JSON.stringify(sb)} vs vw=${vw}`);
    const qTxt = await page.textContent("#ibQBox");
    assert.match(qTxt, /10,000/, "daily free neuron quota shown");
    assert.match(qTxt, /บาท|THB/, "Baht overage cost readout shown");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await openUnit(page, "508");
    const notes = async () => (await docs("issues")).filter((x) => x.data.k === "u508" && x.data.i === -1 && x.data.st === "note");
    const w0 = (await notes()).length;
    // The inbox button opens the photo viewer even with no photos; photos are added, deleted and kept as whole-unit photos there
    await page.click("#unit [data-rinbox]");
    await page.waitForSelector("#ibvU .ibvE");
    await page.setInputFiles("#ibvAddG", [PNG, { ...PNG, name: "b.png" }]);
    await page.waitForFunction(() => document.querySelectorAll("#ibvU .ibvS button").length === 2);
    await ibvMenu(page, "[data-ibvdel]"); await page.click("dialog.ask[open] .y");
    await page.waitForFunction(() => document.querySelectorAll("#ibvU .ibvS button").length === 1);
    await ibvMenu(page, "[data-ibvwh]");
    await page.waitForSelector("#ibvU .ibvT span");
    await page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    for (let n = 0; n < 40 && (await notes()).length === w0; n++) await page.waitForTimeout(250);
    const w = await notes();
    assert.equal(w.length, w0 + 1, "one whole-unit photo note saved");
    assert.ok(w.every((x) => x.data.ph.every((id) => !id.startsWith("l-"))), "server blob ids stored");
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u508").length, 0, "the deleted and the kept photo left the inbox");
    await ibvMenu(page, '[data-ibvend="ask"]');
    await page.waitForSelector("#ibvU", { state: "detached" });
  });

  // 2026-12-25: a saved record redoes its own unit only (issMv) and a unit's counts are kept: another user's new, changed, moved and deleted record must each show, and the lists agree with a fresh page.
  await check("records from another user (new, changed, moved to another unit, deleted) reach the unit, the to-fix list and the summary the same as after a reload", async () => {
    const { page } = a; await fresh(page); const f = { t: "zq one", st: "open", i: 3, by: "bob", ph: [], ph2: [], tr: "pl", at: Date.now() };
    const see = () => page.evaluate(() => { const o = { n: document.querySelector("#fixN").textContent }; setView("fix"); o.l = [...document.querySelectorAll("#fixList")].map((e) => (e.textContent.match(/zq \w+/g) || []).join()).join(); setView("dash"); o.d = document.querySelector("#dash .tsKs").textContent + document.querySelector("#dash .tsB").textContent; setView("map"); return o; });
    const seen = async (w) => { await page.waitForFunction((w) => { setView("fix"); const t = (document.querySelector("#fixList").textContent.match(/zq \w+/g) || []).join(); setView("map"); return t === w; }, w, { polling: 400, timeout: 20000 }); const x = await see(); await fresh(page); await page.waitForTimeout(300); assert.deepEqual(x, await see(), "as after a reload: " + (w || "deleted")); };
    await A("PUT", "/api/doc/issues/zq1", { ...f, k: "u538", u: "538" }); await seen("zq one");
    await A("PUT", "/api/doc/issues/zq1", { ...f, k: "u538", u: "538", t: "zq two" }); await seen("zq two");
    await A("PUT", "/api/doc/issues/zq1", { ...f, k: "u539", u: "539", t: "zq two" }); await seen("zq two");
    for (const [u, w] of [["538", false], ["539", true]]) { await openUnit(page, u); assert.equal((await page.textContent("#unit")).includes("zq two"), w, u); }
    await fresh(page); await page.waitForTimeout(300);
    await A("DELETE", "/api/doc/issues/zq1"); await seen("");
  });

  await check("walk photos open on the unit page (non-admin): nothing is picked beforehand, the photo on screen and one from the strip go with the status, closing deletes the unused ones", async () => {
    const d = await login(BOB, { phone: true }), { page } = d;
    await openUnit(page, "536");
    await page.click("#unit [data-rinbox]");
    await page.waitForSelector("#ibvU .ibvE");
    await page.setInputFiles("#ibvAddG", [PNG, { ...PNG, name: "b.png" }, { ...PNG, name: "c.png" }]);
    await page.waitForFunction(() => document.querySelectorAll("#ibvU .ibvS button").length === 3);
    // Wait until all three are added (its toast), not just drawn, before stepping to the next photo.
    await page.waitForFunction(() => /เพิ่ม 3 รูป|Added 3 photo/.test(document.getElementById("svT")?.textContent));
    assert.match(await page.textContent("#ibvU .ibvC"), /1\/3/);
    // Under a loaded full run a tap here is now and then not taken: tap again until it moves (never past 2/3).
    for (let n = 0; n < 5 && /1\/3/.test(await page.textContent("#ibvU .ibvC")); n++) { await page.$eval('#ibvU [data-ibvgo="1"]', (e) => e.click()); await page.waitForTimeout(800); }
    await page.waitForFunction(() => /2\/3/.test(document.querySelector("#ibvU .ibvC")?.textContent));
    // Tapping the photo opens the viewer; a tap beside the photo closes it
    await page.$eval("#ibvU .ibvImg .on>img", (e) => e.click()); await page.waitForSelector("#lb .on .lbz img");
    const sb = await page.locator("#lb .lbs").boundingBox(); await page.mouse.click(sb.x + 6, sb.y + sb.height - 6);
    await page.waitForSelector("#lb", { state: "detached" });
    const chip = page.locator("#unit .it[data-i]").first(), i = await chip.getAttribute("data-i");
    const open = async () => (await docs("issues")).find((x) => x.data.k === "u536" && String(x.data.i) === i && x.data.st === "open");
    const n0 = (await open())?.data.ph?.length || 0;
    await chip.click();
    await page.waitForSelector("#sheet .ibvPk"); assert.equal(await page.locator("#sheet .ibvPk .on").count(), 0, "nothing is picked beforehand");
    assert.match(await page.textContent("#sheet .ibvC"), /2\/3/, "the photo that was on screen is on top of the popup");
    await page.click("#sheet .ibvTk"); await page.waitForSelector('#sheet .ibvPk [data-ibpk="1"].on'); // the photo on screen, one tap
    // Full screen: step to the next photo, pick it there, drop it again.
    await page.$eval("#sheet .ibvImg .on>img", (e) => e.click()); await page.waitForSelector("#lb .rgLb.on"); await page.keyboard.press("ArrowRight"); await page.waitForSelector("#lb .rgLb:not(.on)");
    await page.$eval("#lb .rgLb", (e) => e.click()); await page.waitForSelector('#sheet .ibvPk [data-ibpk="2"].on'); await page.$eval("#lb .rgLb", (e) => e.click()); await page.goBack(); await page.waitForSelector("#lb", { state: "detached" });
    assert.match(await page.textContent("#sheet .ibvC"), /3\/3/, "the popup follows the photo last seen full screen"); assert.equal(await page.locator('#sheet .ibvPk [data-ibpk="2"].on').count(), 0);
    await page.locator('#sheet .ibvPk [data-ibpk="0"]').dispatchEvent('click'); // a second photo for the same job
    await page.waitForSelector('#sheet .ibvPk [data-ibpk="0"].on');
    await page.click('#sheet [data-st="x"]');
    await page.waitForFunction(() => document.querySelectorAll("#sheet .ibvPk .dn").length === 2);
    const ok = async () => { const d = await open(); return d?.data.ph?.length === n0 + 2 && d.data.ph.every((x) => !x.startsWith("l-")) ? d : null; };
    for (let n = 0; n < 80 && !(await ok()); n++) await page.waitForTimeout(250);
    assert.ok(await ok(), "the open defect carries the two picked photos");
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u536").length, 1, "the used photos left the inbox");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.waitForSelector("#ibvU .ibvS .used");
    await ibvMenu(page, '[data-ibvend="ask"]');
    await page.click('dialog.ask[open] .y');
    await page.waitForSelector("#ibvU", { state: "detached" });
    for (let n = 0; n < 40 && (await docs("inbox")).some((x) => x.data.k === "u536"); n++) await page.waitForTimeout(250);
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u536").length, 0, "Done deleted the unused photo");
    await d.page.context().close();
  });

  // 2026-12-24: a save made while the outbox was closing its last run waited for the next sync although the screen said saved. The second save lands at each step of that end.
  await check("two saves in a row both go out at once, whichever moment the second one comes", async () => {
    const d = await login(BOB, { phone: true }), { page, errors } = d, id = "iflushrace";
    await A("PUT", "/api/doc/issues/" + id, { k: "u519", u: "519", i: 0, st: "note", t: "start", team: "", tr: "", due: "", ph: [], ph2: [], by: "bob", at: Date.now() });
    await page.evaluate((x) => {
      const keys = IDBObjectStore.prototype.getAllKeys, f = window.fetch; window.RACE = { n: -1, on: false };
      IDBObjectStore.prototype.getAllKeys = function (...a) { if (RACE.on && RACE.n-- === 0) { RACE.on = false; const t = RACE.t; queueMicrotask(() => qDoc("issues", x, "PATCH", { t })); } return keys.apply(this, a); };
      window.fetch = async (u, o) => { const r = await f(u, o); if (o?.method === "PATCH" && r.ok && RACE.n >= 0) RACE.on = true; return r; };
    }, id);
    for (let n = 0; n < 7; n++) {
      await page.evaluate(([x, n]) => { RACE.n = n; RACE.t = "second " + n; qDoc("issues", x, "PATCH", { t: "first " + n }); }, [id, n]);
      let t = ""; for (let k = 0; k < 25 && t !== "second " + n; k++) { await page.waitForTimeout(100); t = (await docs("issues")).find((x) => x.id === id).data.t; }
      if (t !== "second " + n) assert.ok(await page.evaluate(() => RACE.n >= 0), `the save at step ${n} was not sent: ${t}`); // fewer steps than that
      await page.evaluate(() => { RACE.n = -1; RACE.on = false; });
    }
    assert.deepEqual(errors, []); await d.page.context().close();
  });

  // Owner 2026-12-22: a photo and then a note (or the other way round) for one item are one record, whatever the status.
  await check("photo sorting: status, photo and words of one sitting are one record; new words later are their own", async () => {
    const d = await login(BOB, { phone: true }), { page, errors } = d, u = "518"; await openUnit(page, u); await page.click("#unit [data-rinbox]"); await page.waitForSelector("#ibvU .ibvE");
    await page.setInputFiles("#ibvAddG", ["a", "b", "c", "d", "e"].map((n) => ({ ...PNG, name: n + ".png" }))); await page.waitForFunction(() => /เพิ่ม 5 รูป/.test(document.getElementById("svT")?.textContent));
    const ids = await page.$$eval("#unit .it[data-i]", (x) => x.filter((e) => /^\d+$/.test(e.dataset.i)).slice(0, 4).map((e) => e.dataset.i));
    const recs = async (i) => (await docs("issues")).filter((x) => x.data.k === "u" + u && String(x.data.i) === i).map((x) => x.data);
    const until = async (i, f) => { for (let n = 0; n < 60 && !f(await recs(i)); n++) await page.waitForTimeout(200); const r = await recs(i); assert.ok(f(r), JSON.stringify(r.map((x) => [x.st, x.ev, x.t, x.ph?.length]))); };
    const open = async (i) => { await page.locator(`#unit .it[data-i="${i}"]`).click(); await page.waitForSelector("#sheet .ibvPk"); }, shut = async () => { await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); };
    const only = (j) => page.locator(`#sheet .ibvPk [data-ibpk="${j}"]`).dispatchEvent("click");
    const note = async (t) => { await page.fill("#cmT", t); await page.click("#ntF button.pri"); await noteDone(); }, noteDone = () => page.waitForFunction(() => document.getElementById("cmT")?.value === "" && !document.querySelector("#ntF.busy"));
    // To fix with a photo, then its words: the owner's screenshot. One more photo joins too; more words are a note of their own.
    await open(ids[0]); await only(0); await page.click('#sheet [data-st="x"]'); await page.waitForSelector("#cmTr"); await note("หน้าบาน");
    await until(ids[0], (r) => r.length === 1 && r[0].st === "open" && r[0].t === "หน้าบาน" && r[0].ph.length === 1);
    assert.equal(await page.locator("#sheet .cmL>div").count(), 1, "one line of history");
    await page.locator('#sheet .ibvPk [data-ibpk="1"]').dispatchEvent('click'); await page.waitForFunction(() => !/กำลังแนบ/.test(document.querySelector("#sheet .ibvAt")?.textContent)); await page.click("#sheet [data-ibgo]"); await until(ids[0], (r) => r.length === 1 && r[0].ph.length === 2);
    await note("ขอบบิ่น"); await until(ids[0], (r) => r.length === 2 && r.some((x) => x.st === "note" && x.t === "ขอบบิ่น") && r.some((x) => x.t === "หน้าบาน")); await shut();
    // Not installed, words first and then a photo.
    await open(ids[1]); await page.click('#sheet [data-st="1"]'); await page.waitForSelector('#sheet [data-st="1"][aria-pressed="true"]'); await page.click('#sheet [data-st="w"]'); await page.waitForSelector('#sheet [data-st="w"][aria-pressed="true"]'); const n1 = 2; await until(ids[1], (r) => r.length === n1);
    await note("รอของ"); await page.locator('#sheet .ibvPk [data-ibpk="2"]').dispatchEvent("click"); await page.waitForFunction(() => !/กำลังแนบ/.test(document.querySelector("#sheet .ibvAt")?.textContent)); await page.click("#sheet [data-ibgo]");
    await until(ids[1], (r) => r.length === n1 && r.some((x) => x.ev === "w" && /^สถานะ: ยังไม่ติดตั้ง\nรอของ$/.test(x.t) && x.ph.length === 1));
    const line = page.locator("#sheet .cmL>div").first(); assert.equal(await line.locator("img").count(), 1, "a status with a photo shows it"); assert.equal(await line.locator(".cmt").textContent(), "รอของ"); assert.match(await line.textContent(), /ยังไม่ติดตั้ง/); await shut();
    // Words typed and a photo picked, one Save; a status tapped while typing keeps the words.
    await open(ids[2]); await only(3); assert.match(await page.textContent("#sheet .ibvAt"), /แตะสถานะ/); await page.fill("#cmT", "พิมพ์ค้าง"); assert.match(await page.textContent("#sheet .ibvAt"), /พร้อมบันทึก/); await page.click('#sheet [data-st="1"]'); await page.waitForSelector('#sheet [data-st="1"][aria-pressed="true"]');
    await page.waitForFunction(() => document.getElementById("cmT").value === "พิมพ์ค้าง"); await page.locator('#sheet .ibvPk [data-ibpk="4"]').dispatchEvent('click'); await page.click("#ntF button.pri"); await noteDone();
    await until(ids[2], (r) => r.filter((x) => x.ev === "1").length === 1 && r.find((x) => x.ev === "1").ph.length === 2 && /พิมพ์ค้าง$/.test(r.find((x) => x.ev === "1").t) && !r.some((x) => !x.ev && x.t === "พิมพ์ค้าง"));
    // While the photo is still being sent: a second tap adds nothing, and moving on to the next item is not pulled back.
    await shut(); await open(ids[3]); await page.route("**/api/promote", async (r) => { await new Promise((x) => setTimeout(x, 1200)); await r.continue(); }); await only(0); const r0 = (await recs(ids[3])).length;
    await page.evaluate(() => { const b = document.querySelector('#sheet [data-st="1"]').getAttribute("aria-pressed") === "true" ? "w" : "1"; for (let n = 0; n < 2; n++) document.querySelector(`#sheet [data-st="${b}"]`).click(); });
    await page.click("#shNext"); const next = await page.getAttribute("#sheet", "data-i"); assert.notEqual(next, ids[3]); await page.unroute("**/api/promote");
    await until(ids[3], (r) => r.length === r0 + 1 && r.some((x) => x.ph.length === 1)); await page.waitForTimeout(400); assert.equal(await page.getAttribute("#sheet", "data-i"), next, "still on the next item");
    // A photo the server does not take: the reason is said over the drawer (the page's own line lies under it), and the pick stays for another try.
    await page.setInputFiles("#ibvAddG", { ...PNG, name: "f.png" }); await page.waitForSelector('#sheet .ibvPk [data-ibpk="5"]'); await only(5); await page.route("**/api/promote", (r) => r.fulfill({ status: 502, json: { error: "chat not found" } })); await page.click("#sheet [data-ibgo]");
    await page.waitForFunction(() => { const t = document.getElementById("svT"); return !t.hidden && /แนบรูปไม่สำเร็จ · chat not found/.test(t.textContent); }); await page.unroute("**/api/promote"); await page.click("#sheet [data-ibgo]"); await until(next, (r) => r.some((x) => x.ph?.length === 1));
    // Someone else's record is left alone.
    await A("PUT", "/api/doc/issues/ijoin1", { k: "u" + u, u, i: +ids[3], st: "note", t: "", ph: ["x1"], by: "alice", at: Date.now() + 1000 }); await shut(); await page.reload(); await openUnit(page, u); await page.locator(`#unit .it[data-i="${ids[3]}"]`).click(); await note("ของฉันเอง");
    await until(ids[3], (r) => r.some((x) => x.by !== "alice" && x.t === "ของฉันเอง") && r.some((x) => x.by === "alice" && x.t === ""));
    assert.deepEqual(errors, []); await d.page.context().close();
  });

  // Owner 2026-12-23: "เพิ่มการ cache สำหรับเปิดรูป ในตอนคัดรูป เพราะรอโหลดนาน".
  await check("walk photos are fetched ahead and kept: the unit's and the next unit's open with no network, one that gets a new id too, and signing out clears them", async () => {
    const up = async () => (await A("POST", "/api/upload?stage=1", new Uint8Array(PNG.buffer), { "content-type": "image/png" })).body.id, ids = [];
    for (let n = 0; n < 4; n++) { ids.push(await up()); const u = n < 3 ? "521" : "522"; await A("PUT", "/api/doc/inbox/pfw" + n, { k: "u" + u, u, f: 5, ph: ids[n], at: n + 1, by: "alice" }); }
    const d = await login(ALICE, { phone: true }), { page } = d, kept = () => page.evaluate(async () => (await (await caches.open("gs-ph")).keys()).map((r) => r.url.split("/").pop()));
    await page.waitForFunction(() => navigator.serviceWorker?.controller); await openUnit(page, "521"); await page.click("#unit [data-rinbox]"); await page.waitForSelector("#ibvU .ibvImg .on>img", { state: "attached" });
    const has = async (l) => { for (let n = 0; n < 50; n++) { const k = await kept(); if (l.every((x) => k.includes(x))) return; await page.waitForTimeout(100); } assert.fail("not fetched ahead: " + l + " / " + (await kept())); };
    await has(ids);
    await page.context().setOffline(true);
    const shown = (sel, id) => page.waitForFunction(([s, i]) => { const m = document.querySelector(s); return m && m.src.endsWith("/api/blob/" + i) && m.complete && m.naturalWidth > 0; }, [sel, id]);
    await shown("#ibvU .ibvImg .on>img", ids[0]); for (const id of ids.slice(1, 3)) { await page.$eval('#ibvU [data-ibvgo="1"]', (e) => e.click()); await shown("#ibvU .ibvImg .on>img", id); }
    await page.$eval("#ibvU .ibvImg .on>img", (e) => e.click()); await page.waitForSelector("#lb .on .lbz:not(.ld):not(.err) img"); await page.goBack(); await page.waitForSelector("#lb", { state: "detached" });
    await page.context().setOffline(false);
    const before = await kept(), pick = page.waitForEvent("filechooser"); await page.click("#ibvU [data-ibvmn]"); await page.click('#ibvU label[for="ibvAddG"]'); const ch = await pick; /* the page redraws while the camera is open */ await page.evaluate(() => { document.querySelector("#ibvAddG").id = "gone"; render(); }); assert.equal(await page.locator("#gone").count(), 0); await ch.element().evaluate((e) => { e.id = "ibvAddG"; }); await ch.setFiles([PNG]); let nid; for (let n = 0; n < 100 && !nid; n++) { nid = (await docs("inbox")).map((x) => x.data).find((v) => v?.k === "u521" && !ids.includes(v.ph) && !v.ph.startsWith("l-"))?.ph; await page.waitForTimeout(100); }
    assert.ok(nid && !before.includes(nid)); await has([nid]);
    await page.evaluate(() => unpick()); await page.click("#who"); await page.click("#meP #m-logout"); await page.waitForSelector("#pw"); assert.equal(await page.evaluate(() => caches.has("gs-ph")), false, "signing out clears the kept photos");
    for (const x of await docs("inbox")) if (["u521", "u522"].includes(x.data?.k)) await A("DELETE", "/api/doc/inbox/" + x.id);
    assert.deepEqual(d.errors, []); await page.context().close();
  });

  // Owner 2026-12-22: "บางทีก็แสดงรูปคัด บางทีก็ไม่แสดง". The strip shows for a unit with photos waiting, whoever looks and however the item was opened.
  await check("photo strip: shown in every item popup of a unit with photos waiting, for admins, users and 'view as user', without opening the photos first", async () => {
    await A("PUT", "/api/doc/inbox/ibst1", { k: "u519", u: "519", f: 5, ph: "x1", at: 1, by: "alice" }); await A("PUT", "/api/doc/inbox/ibst2", { k: "u519", u: "519", f: 5, ph: "x2", at: 2, by: "alice" });
    const n = (page) => page.locator("#sheet>:not(.shGh) .ibvPk [data-ibpk], #sheet>.ibvPk [data-ibpk]").count(), out = [];
    await Promise.all([[ALICE, true], [BOB, true], [ALICE, false], [BOB, false]].map(async ([who, phone]) => {
      const d = await login(who, { phone }), { page } = d, seen = async (w) => { await page.waitForSelector("#sheet .stbtns"); out.push([who.id || who.user || who, phone, w, await n(page)]); };
      await openUnit(page, "519"); const it = page.locator("#unit .it[data-i]"); await it.nth(0).click(); await seen("first item");
      await page.click("#shNext"); await seen("next item"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
      await page.click("#unit [data-rinbox]"); await it.nth(1).click(); await seen("photos open"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
      assert.ok(await page.isVisible(phone ? "#unit #ibvU .ibvS button" : "#ibv .ibvImg .on>img"), "the page still shows the photos after the popup closes");
      if (phone) { await page.click("#unit [data-rinbox]"); await page.click('dialog.ask[open] .n'); await it.nth(2).click(); await seen("photos closed again"); }
      assert.deepEqual(d.errors, []); await page.context().close();
    }));
    assert.deepEqual(out.filter((x) => x[3] !== 2), [], "two photos everywhere");
    // A photo someone else throws away leaves the open strip; a new one joins it.
    const d = await login(ALICE, { phone: true }), { page } = d; await page.evaluate(() => localStorage.setItem("gsViewU", "1")); await page.reload(); await openUnit(page, "519"); await page.locator("#unit .it[data-i]").first().click(); await page.waitForSelector("#sheet .ibvPk"); assert.equal(await n(page), 2, "view as user");
    await A("DELETE", "/api/doc/inbox/ibst1"); await A("PUT", "/api/doc/inbox/ibst3", { k: "u519", u: "519", f: 5, ph: "x3", at: 3, by: "bob" });
    await page.evaluate(() => dispatchEvent(new Event("online"))); await page.waitForFunction(() => { const s = [...document.querySelectorAll("#sheet .ibvPk img")].map((x) => x.src.split("/").pop()); return s.join() === "x2,x3"; });
    for (const i of ["ibst2", "ibst3"]) await A("DELETE", "/api/doc/inbox/" + i); await page.context().close();
  });

  await check("admins tap a status count to see only those items; a second tap shows all", async () => {
    const { page } = a, cnt = () => page.locator("#unit button.it[data-i]").count(), num = async (c) => +(await page.textContent(`#unit [data-cf="${c}"]`)).match(/\d+/)[0];
    await fresh(page); await openUnit(page, "1404");
    const all = await cnt();
    for (const c of ["1", "w"]) {
      const n = await num(c); assert.ok(n > 0 && n < all, `a real split for ${c}: ${n}/${all}`);
      await page.click(`#unit [data-cf="${c}"]`); await page.waitForSelector(`#unit [data-cf="${c}"].on`);
      assert.equal(await cnt(), n, "only the items counted on " + c);
      assert.equal(await page.locator("#unit button.it[data-i]:not(.st-" + c + ")").count(), 0);
    }
    await page.click('#unit [data-cf="w"]'); await page.waitForSelector("#unit .cnt .on", { state: "detached" });
    assert.equal(await cnt(), all, "all items again");
  });

  await check("room photo gallery : checklist chips, the usual popup; Add note / photo opens the unit's photos to pick in order, tagged with the items they are on; delete", async () => {
    const { page } = a;
    await fresh(page); await openUnit(page, "510");
    await page.click("#unit [data-rinbox]");
    await page.waitForSelector("#ibvU .ibvE");
    await page.setInputFiles("#ibvAddG", [PNG, { ...PNG, name: "b.png" }, { ...PNG, name: "c.png" }]);
    await page.waitForFunction(() => document.querySelectorAll("#ibvU .ibvS button").length === 3);
    await page.waitForFunction(() => /เพิ่ม 3 รูป|Added 3 photo/.test(document.getElementById("svT")?.textContent));
    assert.ok(await page.locator("#unit button.it[data-i]").count() > 0, "the usual checklist chips");
    assert.equal(await page.locator("#zD, #ibvU .ibvUse").count(), 0, "no zone rows, no 📎 on the photo");
    // The photo tools stay one labelled menu on the photo; a click elsewhere closes it
    await page.click("[data-ibvmn]"); await page.waitForSelector('.ibvMenu >> text=ลบรูปนี้');
    assert.match(await page.textContent(".ibvMenu"), /ถ่ายรูป[\s\S]*เพิ่มรูป[\s\S]*เก็บรูปนี้เป็นรูปทั้งห้อง[\s\S]*ปิดรูป/);
    await page.click("#unit .who"); await page.waitForSelector(".ibvMenu", { state: "detached" });
    // A chip opens the usual popup; "Add note / photo" opens the gallery, which names the item
    const chip = page.locator("#unit .it[data-i]").first(), i = await chip.getAttribute("data-i");
    assert.equal(await page.locator("#unit #ibvU.cmp .ibvImg .on>img:visible").count(), 0, "the unit page keeps only the photo strip");
    await chip.click(); await page.waitForSelector("#sheet .stbtns");
    assert.ok(await page.isVisible("#sheet #ibvU .ibvImg .on>img"), "the big walk photo is on top of the popup");
    assert.equal(await page.locator("#ibvU").count(), 1, "one viewer");
    const item = (await page.textContent("#sheet .shm")).trim();
    await page.click("#sheet .ibvAll"); await page.waitForSelector("#rgW .rgC");
    assert.ok((await page.textContent("#rgW .rgT")).startsWith(item.split(" ")[0]), "the gallery names the item: " + item);
    assert.equal(await page.locator("#rgW .rgC").count(), 3);
    const keys = await page.$$eval("#rgW .rgNo", (es) => es.map((e) => e.dataset.rgk));
    // Tap the circle to pick; tap the photo to see it large and pick it there too
    await page.click(`#rgW .rgNo[data-rgk="${keys[2]}"]`);
    await page.click(`#rgW [data-rgv="0"] img`); await page.waitForSelector("#lb .rgLb");
    assert.ok(await page.evaluate(() => { const t = document.getElementById("svT"); return !t || t.getBoundingClientRect().top >= document.querySelector("#lb .rgLb").getBoundingClientRect().bottom; }), "the saved word is not on the pick button");
    const lbb = await page.locator("#lb .rgLb").boundingBox(); await page.mouse.click(lbb.x + lbb.width / 2, lbb.y + lbb.height / 2);
    await page.waitForSelector("#lb .rgLb.on");
    assert.match(await page.textContent("#lb .rgLb"), /2/, "the viewer shows the pick number");
    await page.goBack(); await page.waitForSelector("#lb", { state: "detached" }); await page.waitForSelector("#rgW .rgC");
    assert.deepEqual(await page.$$eval("#rgW .rgC .rgNo", (es) => es.map((e) => e.textContent)), ["2", "", "1"], "numbers follow the tapping order");
    await page.click("#rgW [data-rgok]"); await page.waitForSelector("#rgW", { state: "detached" });
    assert.deepEqual(await page.$$eval("#sheet .ibvPk [data-ibpk]", (es) => es.map((e) => e.textContent.trim())), ["2", "", "1"], "the strip shows the same picks");
    assert.equal(await page.locator("#rgW").count(), 0);
    await page.fill("#cmT", "gallery note"); await page.click("#ntF button.pri");
    const note = async () => (await docs("issues")).find((x) => x.data.k === "u510" && String(x.data.i) === i && x.data.t === "gallery note");
    for (let n = 0; n < 80 && !((await note())?.data.ph?.length === 2 && (await docs("inbox")).filter((x) => x.data.k === "u510").length === 1); n++) await page.waitForTimeout(250);
    assert.equal((await note())?.data.ph.length, 2, "the note carries both picked photos");
    assert.ok((await note()).data.ph.every((x) => !x.startsWith("l-")), "server ids");
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u510").length, 1, "the used photos left the inbox");
    // Opened again: the used photos show "this item" and cannot be picked twice; the unused one can be deleted
    await page.click("#sheet .ibvAll"); await page.waitForSelector("#rgW .rgC");
    assert.equal(await page.locator("#rgW .rgC").count(), 3, "used photos stay in the gallery");
    assert.equal(await page.locator("#rgW .rgC.dn .rgTg .me").count(), 2, "tagged as on this item");
    await answer(page, () => page.click("#rgW .rgC:not(.dn) [data-rgd]"));
    await page.waitForFunction(() => document.querySelectorAll("#rgW .rgC").length === 2);
    for (let n = 0; n < 40 && (await docs("inbox")).some((x) => x.data.k === "u510"); n++) await page.waitForTimeout(250);
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u510").length, 0, "the deleted photo left the inbox");
    // Back closes the gallery only; the popup stays
    await page.goBack(); await page.waitForSelector("#rgW", { state: "detached" });
    assert.equal(await page.locator("#sheet:not([hidden]) .stbtns").count(), 1, "the popup is still open");
    // Editing the note offers the unit photos too; deleting it gives its photos back to the unit
    const nid = (await note()).id, nph = [...(await note()).data.ph].sort();
    await page.click(`#sheet [data-iss="${nid}"]`, { button: "right" }); await page.click('#ctx [data-ca="iedit"]'); await page.waitForSelector("#edF #rgR [data-rgo]");
    await page.click("#edF [data-rgo]"); await page.waitForSelector("#rgW .rgC");
    assert.equal(await page.locator("#rgW .rgC.dn").count(), 2, "the note's photos show as on this item");
    await page.goBack(); await page.waitForSelector("#rgW", { state: "detached" });
    await page.click("#edF ~ .row [data-deliss]"); await page.click("#edF ~ .row [data-deliss]");
    const back = async () => (await docs("inbox")).filter((x) => x.data.k === "u510" && x.data.back === 1).map((x) => x.data.ph).sort();
    for (let n = 0; n < 40 && (await back()).length < 2; n++) await page.waitForTimeout(250);
    assert.deepEqual(await back(), nph, "both photos are back in the unit's photos");
    if (await page.isVisible("#shX")) { await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); }
    await ibvMenu(page, '[data-ibvend="ask"]');
    await page.click('dialog.ask[open] .n'); // the two photos given back are waiting again
    await page.waitForSelector("#ibvU", { state: "detached" });
  });

  await check("a save the server refuses for now is kept and sent again, and text typed in a popup is asked about before it closes", async () => {
    const d = await login(ALICE, { phone: true }), { page } = d;
    let n = 0; await page.route("**/api/doc/r2/u521", (r) => r.request().method() === "GET" || ++n > 1 ? r.continue() : r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"x"}' }));
    await openUnit(page, "521"); await page.click('#unit .it[data-i="7"]'); await page.waitForSelector("#sheet .stbtns");
    const to = (await page.getAttribute('#sheet [data-st="1"]', "aria-pressed")) === "true" ? "w" : "1"; await page.click(`#sheet [data-st="${to}"]`);
    const at = async () => (await docs("r2")).find((x) => x.id === "u521")?.data.b?.[7]; for (let k = 0; k < 40 && (await at()) !== to; k++) await page.waitForTimeout(250);
    assert.equal(await at(), to, "the refused save went up later"); assert.ok(n > 1);
    await page.fill("#cmT", "ยังพิมพ์ไม่จบ"); await page.click("#shX"); await page.click("dialog.ask[open] .n");
    assert.equal(await page.inputValue("#cmT"), "ยังพิมพ์ไม่จบ", "cancel keeps the popup and the text");
    await page.click("#shX"); await page.click("dialog.ask[open] .y"); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.deepEqual(d.errors, []); await d.ctx.close();
  });

  await check("desktop room gallery: it opens above the docked popup", async () => {
    const d = await login(ALICE), { page } = d;
    await openUnit(page, "510"); await page.click("#unit [data-rinbox]"); await page.waitForSelector("#ibv .ibvImg");
    await page.setInputFiles("#ibvAddG", [{ ...PNG, name: "d.png" }]); await page.waitForSelector("#ibv .ibvS button");
    await page.click("#unit .it[data-i]"); await page.waitForSelector("#sheet .stbtns");
    await page.click("#sheet .ibvAll"); await page.waitForSelector("#rgW .rgC");
    assert.equal(await page.evaluate(() => { const r = document.querySelector("#rgW .rgC").getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("#rgW"); }), true, "the gallery is on top");
    // Escape closes the gallery and leaves the popup under it.
    await page.keyboard.press("Escape"); await page.waitForSelector("#rgW", { state: "detached" }); assert.ok(await page.isVisible("#sheet .stbtns"), "one step back, not two");
    // The strip under the big photo marks a picked photo as the strip in the popup does (owner 2026-12-23).
    await page.click("#sheet .ibvPk [data-ibpk]"); await page.waitForSelector("#ibv .ibvS .pk"); assert.equal(await page.textContent("#ibv .ibvS .pk i"), "1", "its number too");
    await page.click("#shX"); await page.click("dialog.ask[open] .y"); await page.waitForSelector("#sheet", { state: "hidden" });
    await ibvMenu(page, '[data-ibvend="ask"]'); await page.click('dialog.ask[open] .y').catch(() => {}); await page.waitForSelector("#ibvU, #ibv .ibvImg", { state: "detached" }).catch(() => {});
    assert.deepEqual(d.errors, []); await d.ctx.close();
  });

  await check("an admin can switch to 'view as user' in the menu: admin settings hide and the name shows the mode, and switch back", async () => {
    const { page } = a;
    await fresh(page);
    await page.click("#menu"); await page.waitForSelector("#m-viewu");
    assert.ok(await page.isVisible("#m-types"), "admin settings shown");
    await page.click("#m-viewu");
    await page.waitForSelector('#m-viewu[aria-checked="true"]');
    assert.equal(await page.locator("#m-types").count(), 0, "admin settings hidden in user view");
    assert.match(await page.textContent("#who"), /ผู้ใช้ทั่วไป|User view/);
    await page.click("#m-viewu");
    await page.waitForSelector('#m-viewu[aria-checked="false"]');
    await page.waitForSelector("#m-types");
    await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" });
  });

  await check("dragging a category heading in a typed unit saves the order for that type, and the menu says where it moves to", async () => {
    const { page } = a;
    await fresh(page); await openUnit(page, "525");
    const sks = await page.$$eval("#unit h3.gh", (x) => x.map((h) => h.dataset.sk));
    await page.click("#unit h3.gh >> nth=0", { button: "right" }); await page.waitForSelector("#ctx");
    assert.match(await page.textContent("#ctx .ctxT"), new RegExp(`1 จาก ${sks.length}[\\s\\S]*1B-B`), "the menu shows the position and the type it applies to");
    assert.match(await page.textContent('#ctx [data-ca="down"]'), /ไปไว้หลัง/, "move down names the neighbour");
    await page.keyboard.press("Escape"); await page.waitForSelector("#ctx", { state: "detached" });
    const h0 = await page.locator("#unit h3.gh").nth(0).boundingBox(), g1 = await page.locator("#unit .grp").nth(1).boundingBox();
    await page.mouse.move(h0.x + 20, h0.y + h0.height / 2); await page.mouse.down(); await page.waitForTimeout(600);
    for (let s = 1; s <= 8; s++) await page.mouse.move(h0.x + 20, h0.y + h0.height / 2 + (g1.y + g1.height - 4 - h0.y - h0.height / 2) * s / 8);
    await page.mouse.up();
    await page.waitForFunction(async ([a0, a1]) => { const o = (await (await fetch("/api/sync?since=0")).json()).docs.find((d) => d.id === "typeitems")?.data.ord?.["1B-B"] || []; return o.indexOf(a1) >= 0 && o.indexOf(a0) > o.indexOf(a1); }, [sks[0], sks[1]], { polling: 300, timeout: 10000 });
    await page.waitForFunction((a1) => document.querySelector("#unit h3.gh")?.dataset.sk === a1, sks[1]);
    await A("PUT", "/api/doc/settings/typeitems", { hide: {}, only: {}, cnt: { "2B-A": { 0: 2 } }, by: "x", at: Date.now() });
  });

  await check("with a drawer open, a swipe on the dimmed page or on the drawer never scrolls the page behind", async () => {
    const { page } = a;
    await fresh(page);
    await page.evaluate(() => scrollTo(0, 300)); const y0 = await page.evaluate(() => scrollY);
    assert.ok(y0 > 0, "the map page scrolls");
    await page.click("#inboxBtn"); await page.waitForSelector("#sheet:not([hidden])"); await page.waitForTimeout(300);
    const y1 = await page.evaluate(() => scrollY);
    const pt = await page.evaluate(() => { for (let y = 5; y < innerHeight; y += 10) if (document.elementFromPoint(20, y)?.id === "scrim") return { x: 20, y }; return null; });
    const cdp = await page.context().newCDPSession(page);
    const swipe = (x, y) => cdp.send("Input.synthesizeScrollGesture", { x, y, yDistance: -250, gestureSourceType: "touch", speed: 800 });
    if (pt) await swipe(pt.x, pt.y + 5);
    const h = await page.locator("#sheet .uh").boundingBox(); await swipe(h.x + h.width / 2, h.y + h.height / 2);
    assert.equal(await page.evaluate(() => scrollY), y1, "the page behind stayed put");
    await page.click("#shX");
  });

  await check("photo inbox cloud handoff: phone 1-tap drop streams to cloud pending inbox and another user sorts rooms on another device", async () => {
    await fresh(a.page);
    await a.page.click("#inboxBtn");
    await a.page.waitForSelector("#ibBulkIn", { state: "attached" });
    // 1-tap drop: streams 1-by-1 straight to D1 __pending__ + background upload (zero RAM staging, no extra button)
    // Walk photos go up several at a time (owner "อัพรูปช้า"): a slow server shows two uploads in flight together.
    let fly = 0, most = 0;
    await a.page.route((u) => u.pathname === "/api/upload" && u.search.includes("stage=1"), async (r) => { fly++; most = Math.max(most, fly); await new Promise((x) => setTimeout(x, 1500)); fly--; await r.continue(); });
    await a.page.setInputFiles("#ibBulkIn", [PNG, { ...PNG, name: "p2.png" }]);
    await a.page.waitForSelector("[data-pg]");
    await a.page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    await a.page.unroute((u) => u.pathname === "/api/upload" && u.search.includes("stage=1"));
    assert.ok(most >= 2, "uploads in flight together: " + most);
    const pendDocs = (await docs("inbox")).filter((x) => x.data.k === "__pending__");
    assert.equal(pendDocs.length, 2, "2 pending photos stored in D1 immediately");
    assert.ok(pendDocs.every((x) => !x.data.ph.startsWith("l-")), "uploaded to server/Telegram");
    // Another user (bob, e.g. on PC) opens the cloud room sorter directly from D1 and assigns unit 508
    await fresh(b.page);
    await b.page.click("#inboxBtn");
    await b.page.waitForSelector("[data-psort]");
    await b.page.$eval("#sheet", (e) => Promise.all(e.getAnimations().map((x) => x.finished)));
    await b.page.click("[data-passign]"); await b.page.waitForFunction(() => { const t = document.getElementById("svT"); return !t.hidden && /เลือกห้องก่อน/.test(t.textContent); });
    await b.page.click("[data-psort]");
    await b.page.waitForSelector('#bsCommit');
    assert.equal(await b.page.isChecked("#bsSkipD"), false, "door photos are kept by default (owner: อย่าเอารูปหน้าห้องออก)");
    await b.page.selectOption('[data-bssel="0"]', "u508");
    await b.page.click("#bsCommit");
    await b.page.waitForSelector("#ibvU .ibvImg");
    await b.page.waitForFunction(() => document.getElementById("offB").hidden, null, { timeout: 30000 });
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "__pending__").length, 0, "pending cleared");
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u508").length, 2, "both photos moved to u508 without re-upload");
    await ibvMenu(b.page, '[data-ibvend="ask"]'); await b.page.click('dialog.ask[open] .n');
    await b.page.waitForSelector("#ibvU", { state: "detached" });
    assert.equal((await docs("inbox")).filter((x) => x.data.k === "u508").length, 2, "Keep leaves the photos in the inbox");
  });

  await check("contractor app (LINE): join, an admin approves in the menu, 'installed' marks the item done, and every user sees NEW until they open the unit", async () => {
    await A("PUT", "/api/doc/items_extra/cabx", { g: "0", th: "ตู้อ่าง", en: "Cabinet", tr: "fu" });
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cabx"] }, { k: "tb", n: "ทีม b", items: [] }] });
    const ctx = await browser.newContext(pwDevice), lp = await ctx.newPage(), errs = [];
    lp.on("pageerror", (e) => errs.push(e.message));
    await lp.goto(base + "/liff?t=test:Ufe1:Somchai");
    await lp.click("#join"); await lp.waitForSelector("text=ส่งคำขอแล้ว");
    const { page } = a;
    await fresh(page);
    // He only asks; an admin approves and sets teams and rights in the crew web (backend.mjs drives those screens).
    const set = async (d) => assert.equal((await A("PATCH", "/api/doc/crew/Ufe1", d)).status, 200);
    await set({ ok: true, role: "lead", all: 1, tm: "", tms: [], ro: [] });
    await lp.reload(); await lp.click('[data-fl="5"]'); await lp.click('[data-k="u503"]');
    await lp.waitForSelector(".card.on .ro"); assert.equal(await lp.locator("#save").count(), 0, "view only: no save button");
    await set({ role: "", all: 0, tm: "goi", tms: ["goi", "tb"], ro: [] });
    await lp.reload(); await lp.click('[data-fl="5"]'); await lp.click('[data-k="u503"]');
    await lp.setInputFiles("input[data-file][multiple]", PNG);
    // A photo not sent yet opens full screen; back closes it and the photo stays in the form.
    await lp.click(".shot img[data-fi]"); await lp.waitForSelector("#lv [data-lv=rm]"); assert.equal(await lp.textContent("#lvn"), "1/1");
    await lp.goBack(); await lp.waitForSelector("#lv", { state: "detached" }); assert.equal(await lp.locator(".shot img[data-fi]").count(), 1);
    await lp.fill("#t", "ประกอบครบ"); await lp.click("#save");
    await lp.waitForSelector("text=บันทึกแล้ว 503");
    assert.equal((await docs("r2")).find((x) => x.id === "u503")?.data.e.cabx, "1", "done in the CS data");
    const n = (await docs("issues")).find((x) => x.data.crew?.id === "Ufe1" && x.data.k === "u503");
    assert.deepEqual([n.data.k, n.data.ph.length, n.data.ev], ["u503", 1, "1"]);
    // The team sees how many notes went in, and what was typed before comes back as a tap-to-add text.
    await lp.click("[data-back]"); assert.equal(await lp.textContent('.cell[data-k="u503"] .bdg'), "1");
    // The floor shows its progress, and rooms with nothing entered yet are grey.
    assert.match(await lp.textContent("#ftot"), /^1\/\d+ห้องเสร็จ · ชั้น \d+/); assert.ok(await lp.locator(".cell.g[data-k]").count() > 0, "grey rooms");
    await lp.click('[data-k="u505"]');
    await lp.click('[data-v="g"]');
    await lp.click("#save");
    await lp.waitForSelector(".card .pill.pg");
    await lp.click("[data-back]");
    await lp.waitForSelector('.cell.installing[data-k="u505"]');
    assert.equal((await docs("issues")).filter(x=>x.data.k==="u505"&&x.data.t==="สถานะ: กำลังติดตั้ง").length,1);
    // Live: a change saved in CS reaches the open contractor app without a reload.
    await A("PUT", "/api/doc/r2/u505", { b: "-".repeat(29), e: { cabx: "1" }, c: false, d: "" });
    await A("PUT", "/api/doc/issues/icsnote1", { k: "u504", u: "504", i: "cabx", st: "note", t: "บานไม่ตรง", team: "", tr: "fu", due: "", ph: [], ph2: [], by: "Alice", at: Date.now() });
    await lp.waitForSelector('.cell.k[data-k="u505"]', { timeout: 15000 });
    // A CS note leaves a room "not entered"; a contractor problem opens a fix.
    assert.equal(await lp.locator('.cell.g[data-k="u504"]').count(), 1, "a CS note does not count");
    await fetch(base + "/api/crew/set", { method: "POST", headers: { authorization: "Bearer test:Ufe1:Somchai", "content-type": "application/json" }, body: JSON.stringify({ k: "u504", i: "cabx", v: "p", t: "รอของ" }) });
    // At most one pull per 20 s (battery), so the second live change can take that long.
    await lp.waitForSelector('.cell.x[data-k="u504"]', { timeout: 25000 });
    await lp.click('[data-k="u503"]'); assert.match(await lp.textContent(".card .cmt"), /1/); assert.equal(await lp.textContent("#app .dh"), "ห้องน้ำ", "items sit under their category");
    await lp.click('[data-qt="ประกอบครบ"]'); assert.equal(await lp.inputValue("#t"), "ประกอบครบ");
    // LINE's back swipe steps back inside the app: room → floor → floors.
    await lp.goBack(); await lp.waitForSelector('.cell[data-k="u503"]'); await lp.goBack(); await lp.waitForSelector('[data-fl="5"]');
    // The app opens from the last data at once, and keeps it when the network fails.
    await lp.route("**/api/crew/data", (r) => r.abort()); await lp.reload();
    await lp.waitForSelector('[data-fl="5"]'); await lp.waitForSelector("text=แสดงข้อมูลล่าสุด"); await lp.unroute("**/api/crew/data");
    await page.waitForSelector('#map .mf.nw[data-mfl="5"]'); await toFloor(page, 5); await page.waitForSelector('#map .c.cnw[data-k="u503"]'); await page.waitForSelector("#crewBar");
    await openUnit(page, "503");
    await page.waitForSelector('#unit .it.inw[data-i="cabx"]');
    await openItem(page, "cabx");
    assert.match(await page.textContent("#sheet .crb"), /ทีม goi/);
    await page.click("#shX"); assert.equal(await page.locator('#unit .it.inw[data-i="cabx"]').count(), 0, "an opened item drops its NEW");
    await page.click("#back");
    await page.waitForSelector('#map .c.cnw[data-k="u503"]', { state: "detached" });
    await fresh(b.page);
    await toFloor(b.page, 5); await b.page.waitForSelector('#map .c.cnw[data-k="u503"]'); await b.page.waitForSelector("#crewBar");
    // The unit that slides in beside another already wears its NEW frames.
    await openUnit(b.page, "502"); assert.equal(await b.page.evaluate(() => { const u = document.querySelector("#unit"); ghMove(-60, u); const n = u.querySelectorAll('.shGh .it.inw[data-i="cabx"]').length; ghEnd(false); return n; }), 1);
    await b.page.waitForFunction(() => !document.querySelector(".shGh")); await b.page.click("#back"); await b.page.waitForSelector("#unit", { state: "hidden" });
    // Press and hold (right-click here) on one's own entry: change its text, then delete it, which undoes "installed".
    await lp.click('[data-fl="5"]'); await lp.click('[data-k="u503"]');
    // A real finger hold opens the editor, and lifting the finger does not close it again.
    await lp.locator(".h[data-nid]").evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const hb = await lp.locator(".h[data-nid]").boundingBox(), cdp = await ctx.newCDPSession(lp), tp = [{ x: hb.x + 20, y: hb.y + 10 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp }); await lp.waitForTimeout(700);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await lp.waitForTimeout(400);
    assert.ok(await lp.isVisible("#ed"), "the editor stays open after the hold"); await lp.waitForTimeout(300); await lp.click("#edc");
    await lp.waitForSelector("#ed", { state: "detached" });
    await lp.click('.h[data-nid]', { button: "right" }); assert.equal(await lp.locator("#eph .shot").count(), 1, "the entry's photo can be edited"); await lp.fill("#edt", "ประกอบครบ แก้");
    await lp.click("#eds"); await lp.waitForSelector("#ed", { state: "detached" }); await lp.waitForSelector("text=แก้ไขแล้ว");
    assert.ok(await until(async () => (await docs("issues")).find((x) => x.data.crew?.id === "Ufe1" && x.data.k === "u503")?.data.t === "สถานะ: เสร็จ\nประกอบครบ แก้"), "edited");
    // The status switches to needs fixing in the editor, without deleting the entry, and back to installed.
    const cabx = async () => (await docs("r2")).find((x) => x.id === "u503")?.data.e.cabx;
    await lp.click('.h[data-nid]', { button: "right" }); await lp.click('[data-es="p"]'); await lp.click("#eds"); await lp.waitForSelector("#ed", { state: "detached" });
    assert.ok(await until(async () => await cabx() === "x"), "a crew problem opens a fix"); assert.equal(await lp.textContent(".card.on .pill"), "ต้องแก้");
    await lp.click('.h[data-nid]', { button: "right" }); await lp.click('[data-es="g"]'); await lp.click("#eds"); await lp.waitForSelector("#ed", { state: "detached" }); await lp.waitForSelector(".card.on .pill.pg"); assert.equal(await cabx(), "w", "installing leaves CS alone");
    await lp.click('.h[data-nid]', { button: "right" }); await lp.click('[data-es="1"]'); await lp.click("#eds"); await lp.waitForSelector("#ed", { state: "detached" });
    assert.ok(await until(async () => await cabx() === "1"), "installed again"); await lp.waitForSelector(".card.on .pill >> text=ติดตั้งแล้ว");
    // Editing only the text or photos keeps the status: an installed entry stays installed.
    await lp.click('.h[data-nid]', { button: "right" }); await lp.fill("#edt", "ประกอบครบ แก้คำ"); await lp.click("#eds"); await lp.waitForSelector("#ed", { state: "detached" });
    await lp.waitForSelector(".h >> text=ประกอบครบ แก้คำ"); assert.equal(await cabx(), "1", "a text edit keeps installed");
    await lp.click('.h[data-nid]', { button: "right" }); await lp.click("#edd"); await lp.click("#edd");
    await lp.waitForSelector("text=ลบแล้ว · 503 กลับเป็นยังไม่ติดตั้ง");
    assert.equal((await docs("r2")).find((x) => x.id === "u503")?.data.e.cabx, "w", "undone in the CS data");
    await lp.click("[data-back]"); await lp.waitForSelector('.cell.w[data-k="u503"]');
    // History shows everyone's entries with a mine/others filter; the theme switch sits behind the avatar.
    await lp.click('.back[data-tab="home"]'); await lp.click('[data-tab="hist"]'); await lp.click('[data-hf="me"]'); assert.equal(await lp.locator('#app .card[data-k="u503"]').count(), 0, "my entry was deleted");
    await lp.click('[data-hf="all"]'); assert.equal(await lp.locator('#app .card[data-k="u504"]').count(), 1, "contractors' entries only: the CS note on 504 is not listed");
    // Search narrows by room, person, item or text; a word that matches nothing shows the empty note.
    const room = (await lp.textContent("#hl .card b")).trim(); await lp.fill("#hq", room);
    await lp.waitForFunction((r) => [...document.querySelectorAll("#hl .card b")].every((b) => b.textContent.trim() === r) && document.querySelector("[data-hclr]"), room);
    await lp.fill("#hq", "ไม่มีคำนี้แน่นอน"); await lp.waitForSelector("text=ไม่พบรายการที่ค้นหา"); assert.equal(await lp.evaluate(() => document.activeElement.id), "hq", "focus stays while typing");
    await lp.click("[data-hclr]"); assert.ok(await lp.locator("#hl .card[data-k]").count() > 0);
    // The fix tab lists my open problem (504, "รอของ"); history has the per-person summary.
    // A CS "x" on an item shows in the fix tab with the inspector's name and text.
    await A("PUT", "/api/doc/r2/u506", { b: "-".repeat(29), e: { cabx: "x" }, c: false, d: "" });
    await A("PUT", "/api/doc/issues/icsx1", { k: "u506", u: "506", i: "cabx", st: "open", t: "ขอบซิลิโคนไม่เต็ม", ph: [], ph2: [], by: ALICE.id, at: Date.now() });
    await lp.evaluate(() => load());
    await lp.click('[data-tab="fix"]'); await lp.waitForSelector('.card.fx:has([data-k="u504"]) >> text=รอของ');
    assert.equal(await lp.locator('#app [data-k="u504"]').count(),1,"a crew problem appears once");
    await lp.waitForSelector(`.card.fx >> text=ผู้ตรวจ ${ALICE.name}`); assert.match(await lp.textContent('.card.fx:has([data-k="u506"])'), /ขอบซิลิโคนไม่เต็ม/);
    await lp.click('.card.fx [data-k="u506"]'); await lp.waitForSelector(`.h >> text=ผู้ตรวจ ${ALICE.name}`);
    // Installing on a point to fix: it stays "to fix" with a second tag.
    await lp.click('[data-v="g"]'); await lp.click("#save"); await lp.waitForSelector(".card .pill.px + .pill.pg"); await lp.evaluate(() => history.back()); await lp.waitForSelector('[data-tab="hist"]'); assert.ok(await lp.locator('#app .card.fx [data-k="u504"]').count() === 1, "my open problem is listed");
    await lp.click('[data-tab="hist"]'); assert.match(await lp.textContent(".sum"), /ฉัน/, "summary per person");
    // Several rooms at once: hold a room number (right-click here), confirm with a second tap, all marked installed.
    await lp.click('[data-tab="home"]'); await lp.click('[data-fl="5"]');
    const pick = await lp.getAttribute(".cell[data-k]:not(.k):not(.x)", "data-k");
    await lp.click(`.cell[data-k="${pick}"]`, { button: "right" }); await lp.waitForSelector(`.cell.sel[data-k="${pick}"]`); await lp.click("#msgi"); await lp.click("#msgi"); await lp.waitForSelector(`.cell.installing[data-k="${pick}"]`);
    await lp.click(`.cell[data-k="${pick}"]`, { button: "right" }); await lp.click("#msgo"); await lp.click("#msgo"); await lp.waitForSelector("#msbar", { state: "detached" });
    assert.ok(await until(async () => (await docs("r2")).find((x) => x.id === pick)?.data.e.cabx === "1"), "marked installed in bulk");
    // Offline: the save waits on the phone and goes by itself once the network is back.
    await lp.route("**/api/crew/set", (r) => r.abort());
    const off = await lp.getAttribute(".cell[data-k]:not(.k):not(.x)", "data-k"); await lp.click(`.cell[data-k="${off}"]`);
    const offIt = await lp.getAttribute(".card [data-it]", "data-it"); await lp.click(`.card [data-it="${offIt}"]`); await lp.click('.seg [data-v="1"]'); await lp.click("#save");
    await lp.waitForSelector("#qb"); assert.notEqual((await docs("r2")).find((x) => x.id === off)?.data.e[offIt], "1", "not sent yet");
    await lp.unroute("**/api/crew/set"); await lp.click("[data-qf]"); await lp.waitForSelector("#qb", { state: "detached" });
    assert.ok(await until(async () => (await docs("r2")).find((x) => x.id === off)?.data.e[offIt] === "1"), "sent when back online");
    await lp.click("#hd"); await lp.click('[data-th="dark"]'); assert.equal(await lp.evaluate(() => document.documentElement.dataset.theme), "dark");
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cabx"] }, { k: "tb", n: "ทีม b", items: ["cabx", "7"] }] });
    await lp.click("#hd"); await lp.click('[data-tm="tb"]'); await lp.waitForSelector("#hd small >> text=ทีม b");
    assert.equal(await lp.evaluate(() => localStorage.getItem("gsCrewTm")), "tb", "the team choice stays on this phone");
    // A team with several jobs gets one job button (owner 2026-12-19, mockup A): it opens a sheet of jobs grouped by category; the pick stays.
    assert.match(await lp.textContent("#itSel"), /ทุกงาน/, "the job button shows all jobs at first");
    await lp.click("#itSel"); await lp.waitForSelector('#ed.ip [data-itf="7"]');
    assert.match(await lp.textContent('#ed.ip [data-itf="7"]'), /^ฉาบปูน/, "a built-in job shows its name, not #7");
    assert.equal(await lp.locator('#ed.ip [data-itf=""].on').count(), 1, "all jobs is picked");
    await lp.click('#ed.ip [data-itf="7"]'); await lp.waitForSelector("#ed", { state: "detached" });
    assert.match(await lp.textContent("#itSel"), /ฉาบปูน/, "the button names the picked job");
    assert.equal(await lp.evaluate(() => localStorage.getItem("gsCrewIt")), "7");
    await lp.click("#itSel"); await lp.waitForSelector("#ed.ip"); await lp.click("#edc"); await lp.waitForSelector("#ed", { state: "detached" });
    await lp.click('[data-fl="5"]'); await lp.waitForSelector('.bar >> text=ชั้น 5'); assert.match(await lp.textContent("#itSel"), /ฉาบปูน/, "the filter shows on the floor too");
    // Choosing several rooms: each job button names its category, so two jobs with one name (grout) can be told apart.
    const pk2 = await lp.getAttribute(".cell[data-k]:not(.k):not(.x)", "data-k");
    await lp.click(`.cell[data-k="${pk2}"]`, { button: "right" }); await lp.waitForSelector("#msbar .chips [data-mi]");
    for (const t of await lp.$$eval("#msbar [data-mi]", (x) => x.map((e) => e.textContent))) assert.match(t, /\(.+\)/, "job button shows its category: " + t);
    await lp.click("#msbar [data-ms]"); await lp.waitForSelector("#msbar", { state: "detached" });
    await lp.click("#itSel"); await lp.click('#ed.ip [data-itf=""]'); await lp.waitForSelector("#ed", { state: "detached" });
    assert.equal(await lp.locator("[data-print]").count(), 0, "no print button in the contractor app (owner 2026-12-19: LINE cannot print)");
    // English: the menu switches the language; screens, job and category names read in English, and the choice stays.
    await lp.click("#hd"); await lp.click('[data-lang="en"]'); await lp.waitForSelector('.bar >> text=Floor 5');
    assert.equal(await lp.evaluate(() => localStorage.getItem("gsCrewLang")), "en");
    await lp.click("#itSel"); assert.match(await lp.textContent('#ed.ip [data-itf="7"]'), /^Plaster/, "built-in job in English");
    for (const t of await lp.$$eval("#ed.ip button, #ed.ip h4", (x) => x.map((e) => e.textContent))) assert.doesNotMatch(t, /[\u0E00-\u0E7F]/, "no Thai in the job sheet: " + t);
    await lp.click("#edc"); await lp.waitForSelector("#ed", { state: "detached" });
    for (const t of await lp.$$eval("#itSel, .lg span, .hint, .bar", (x) => x.map((e) => e.textContent))) assert.doesNotMatch(t, /[\u0E00-\u0E7F]/, "no Thai left on the floor screen: " + t);
    // A room with several jobs opens on "not done" (owner 2026-12-19, mockup B); the tabs read in English too.
    await lp.click('.cell[data-k]'); await lp.waitForSelector('.rtab [data-rt="todo"].on');
    assert.match(await lp.textContent(".rtab"), /^Not done \d+Done \d+All \d+$/, "room tabs in English");
    await lp.click('[data-rt="all"]'); await lp.waitForSelector(".card .row");
    await lp.locator("#app [data-it]").first().click();
    await lp.fill("#t", "ท่อน้ำซึม");
    await answer(lp, () => lp.click('[data-rt="done"]'), false);
    assert.equal(await lp.inputValue("#t"), "ท่อน้ำซึม", "cancel tab switch keeps draft");
    await answer(lp, () => lp.locator("#app [data-it]").nth(1).click(), false);
    assert.equal(await lp.inputValue("#t"), "ท่อน้ำซึม", "cancel item change keeps draft");
    const nAll = await lp.locator("#app [data-it]").count(); await answer(lp, () => lp.click('[data-rt="done"]'));
    const nDone = await lp.locator("#app [data-it]").count(); await lp.click('[data-rt="todo"]');
    assert.equal(nDone + (await lp.locator("#app [data-it]").count()), nAll, "not done + done = all");
    await lp.click('[data-rt="all"]');
    for (const t of await lp.$$eval(".card .row, .dh, .bar", (x) => x.map((e) => e.textContent))) assert.doesNotMatch(t, /[\u0E00-\u0E7F]/, "no Thai left in the room: " + t);
    await lp.reload(); await lp.waitForSelector('[data-tab="home"] >> text=Installation');
    await lp.click("#hd"); await lp.click('[data-lang="th"]'); await lp.waitForSelector('[data-tab="home"] >> text=งานติดตั้ง');
    assert.deepEqual(errs, [], "contractor app errors");
    await ctx.close();
  });

  await check("CS names legacy crew string IDs, numeric IDs and repeated items in NEW", async () => {
    const { page } = a;
    for (const [n, i] of ["0", 0, "0~2", "cabsent"].entries()) {
      const r = await A("PUT", "/api/doc/issues/ilegacy" + n, { k: "u512", u: "512", i, st: "note", t: "test", ph: [], by: "Alice", at: Date.now(), crew: { id: "demo", n: "test", pic: "https://profile.line-scdn.net/big" } });
      assert.equal(r.status, 200);
    }
    await A("PUT", "/api/doc/crew/demo", { n: "test", pic: "https://profile.line-scdn.net/big", tm: "", ok: true, at: Date.now() });
    await page.route("https://profile.line-scdn.net/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="900" height="900" fill="#888"/></svg>' }));
    await page.evaluate(() => localStorage.removeItem("gsCrewSeen"));
    await fresh(page);
    await page.waitForSelector("#crewBar");
    await page.click("#crewBar");
    // The rows lost their style on 2026-12-22: each LINE profile photo filled the sheet.
    await page.waitForFunction(() => { const x = [...document.querySelectorAll('#sheet [data-crk="u512"]')]; return x.length > 3 && x.every((b) => { const i = b.querySelector("img"); return i?.naturalWidth && i.offsetWidth === 36 && i.offsetHeight === 36 && b.offsetHeight < 140; }); });
    const texts = await page.locator('#sheet [data-crk="u512"]').allTextContents();
    assert.equal(texts.filter(t => /อ่างล้างหน้า|Basin/.test(t)).length, 3);
    assert.equal(texts.filter(t => /รายการที่ลบแล้ว|removed item/.test(t)).length, 1);
    // A tap opens that very item with the note in view (owner 2026-12-24); the room's other notes stay new and ‹ returns to the list.
    await page.click('#sheet [data-crn="ilegacy0"]'); await page.waitForSelector('#sheet[data-i="0"] [data-iss="ilegacy0"].lit'); assert.match(await page.textContent("#unit .pu-top"), /512/);
    await page.click("#shB"); await page.waitForSelector('#sheet [data-crn="ilegacy3"]'); assert.equal(await page.locator('#sheet [data-crn="ilegacy0"]').count(), 0, "a seen note leaves the list");
    await A("DELETE", "/api/doc/crew/demo");
  });

  // Owner 2026-12-25 "รูปจากช่างไม่ต้องเอาใส่ลงมาให้คัดนะ": the unit photos offered beside the camera are the team's own.
  await check("a contractor's photos are not offered for picking, and go back to nobody's inbox when removed", async () => {
    const { page } = a, now = Date.now(), put = (id, x) => A("PUT", "/api/doc/issues/" + id, { k: "u523", u: "523", i: 4, st: "note", t: "x", by: "Alice", at: now, ...x }), inb = async () => (await docs("inbox")).filter((x) => x.data.k === "u523").length;
    assert.equal((await put("icrp1", { t: "สถานะ: เสร็จ", ph: ["crphoto1", "crphoto2"], crew: { id: "demo", n: "test" } })).status, 200);
    await fresh(page); await openUnit(page, "523"); await page.click('#unit .it[data-i="4"]'); await page.waitForSelector('#sheet [data-iss="icrp1"]'); assert.equal(await page.locator("#rgR").count(), 0, "only contractor photos: no button");
    await page.click(`#sheet [data-iss="icrp1"]`, { button: "right" }); await page.click('#ctx [data-ca="iedit"]'); await page.waitForSelector("#edF"); await page.click("#edF ~ .row [data-deliss]"); await page.click("#edF ~ .row [data-deliss]");
    for (let n = 0; n < 40 && (await docs("issues")).some((x) => x.id === "icrp1"); n++) await page.waitForTimeout(150); await page.waitForTimeout(400); assert.equal(await inb(), 0, "not put into the inbox");
    await put("icrp2", { ph: ["crphoto3"], crew: { id: "demo", n: "test" } }); await put("icrp3", { ph: ["csphoto1"] });
    await fresh(page); await openUnit(page, "523"); await page.click('#unit .it[data-i="4"]'); await page.waitForSelector("#rgR em"); assert.equal(await page.textContent("#rgR em"), "1", "the team's own photo only");
    await A("DELETE", "/api/doc/issues/icrp2"); await A("DELETE", "/api/doc/issues/icrp3"); await fresh(page);
  });

  await check("a crew's installing note shows beside the CS status and leaves with done or a later problem", async () => {
    const { page } = a, put = (id, t, at) => A("PUT", "/api/doc/issues/" + id, { k: "u513", u: "513", i: 3, st: "note", t, ph: [], by: "Alice", at, crew: { id: "demo", n: "test" } });
    const now = Date.now(), tag = '#unit .it[data-i="3"] .goT', open = async () => { await fresh(page); await page.evaluate(() => pick("u513")); await page.waitForSelector('#unit .it[data-i="3"]'); };
    assert.equal((await put("igoing1", "สถานะ: กำลังติดตั้ง\nรอกระจก", now - 2000)).status, 200);
    await open(); await page.waitForSelector(tag);
    assert.equal(await page.locator("#unit .goT").count(), 1, "only that item");
    const main = await page.locator('#unit .it[data-i="3"] small').textContent();
    assert.match(main, /ยังไม่|Not /, "the CS status stays");
    await page.click('#unit .it[data-i="3"]'); await page.waitForSelector("#sheet .ish .goT");
    await page.click('#sheet [data-st="1"]'); await page.waitForSelector(tag, { state: "detached" });
    await page.evaluate(() => itemSheet(3)); await page.click('#sheet [data-st="w"]'); await page.waitForSelector("#sheet .ish .goT");
    await page.click("#shX"); await page.waitForSelector(tag); // the item behind an open sheet redraws when the sheet closes
    assert.equal((await put("igoing2", "แจ้งปัญหา\nของยังไม่มา", now - 1000)).status, 200);
    await open(); assert.equal(await page.locator("#unit .goT:not(.pbT)").count(), 0, "a later problem replaces it");
    // On a point to fix the tag shows when the crew reported it after CS opened the fix.
    const s0 = (await docs("r2")).find((x) => x.id === "u513").data;
    assert.equal((await A("PUT", "/api/doc/r2/u513", { ...s0, b: s0.b.slice(0, 3) + "x" + s0.b.slice(4) })).status, 200);
    assert.equal((await put("igoing3", "สถานะ: กำลังติดตั้ง", Date.now() + 1000)).status, 200);
    await open(); await page.waitForSelector(tag + ":not(.pbT)");
  });

  await check("unit map: pick a floor, see its units; search, filter chips and the open unit lead to the right floor", async () => {
    const { page } = await login(ALICE, { phone: true });
    const fl = (f) => page.waitForSelector(`#map .fl[data-f="${f}"]`), box = (q) => page.$eval(q, (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; });
    await toFloor(page, 12);
    const ks = await page.$$eval("#map .c > b", (x) => x.map((e) => e.firstChild.data)); assert.ok(ks.length > 20 && ks.every((k) => k.startsWith("12")), "only this floor's units");
    assert.equal(await page.locator("#map .mf[aria-pressed=true]").count(), 1);
    await page.reload(); await fl(12);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll");
    const [l, r] = await box("#map .mf[aria-pressed=true]"); assert.ok(l >= 0 && r <= 390, "the chosen floor is in view");
    // A combined unit's long number wraps inside its card.
    await toFloor(page, 38); assert.equal(await page.$$eval("#map .c > b, #map .c small", (x) => x.filter((e) => e.scrollWidth > e.clientWidth + 1).length), 0, "no text runs out of a card"); await toFloor(page, 12);
    // A partial number narrows the floors, and the shown floor always has a match.
    await page.click("#fBtn"); await page.fill("#fQ", "330"); await fl(33); assert.ok(await page.$$eval("#map .c > b", (x) => x.length && x.every((e) => e.textContent.includes("330"))));
    await page.fill("#fQ", "99999"); await page.waitForSelector("#map .cells .note"); await page.fill("#fQ", ""); await fl(12);
    // A chip filters, shows the same number as its floors together, and a second tap clears it.
    await page.click('[data-mshow="w"]'); assert.equal(await page.inputValue("#fShow"), "w"); await page.waitForSelector("#map .c:not(.wi)", { state: "detached" });
    const n = await page.$eval('[data-mshow="w"] b', (e) => +e.textContent.replace(/,/g, "")); assert.equal(await page.$$eval("#map .mf small", (x) => x.reduce((a, e) => a + parseInt(e.textContent), 0)), n);
    await page.click('[data-mshow="w"]'); assert.equal(await page.inputValue("#fShow"), "");
    // Opening a unit on another floor and going back stays on that floor.
    await openUnit(page, "2005"); await page.click("#back"); await fl(20); await page.waitForSelector('#map .c.sel[data-k="u2005"]'); assert.equal(await page.inputValue("#fQ"), "", "the number that opened the unit does not stay as a filter");
    assert.equal(await page.locator("#mT").count(), 0); assert.deepEqual(await page.$$eval('#map [data-mfl="20"],#map [data-mfl="21"],#map [data-mfl="62"]', (x) => x.map((e) => e.dataset.side)), ["POY", "MOTI", ""], "each floor knows its team"); { const c = await page.$$eval('#map [data-mfl="21"] b,#map [data-mfl="22"] b,#map [data-mfl="23"] b,#map [data-mfl="62"] b', (x) => x.map((e) => getComputedStyle(e).color)); assert.ok(c[0] === c[1] && new Set(c).size === 3, "the number has the colour of the team: " + c); } assert.match(await page.textContent("#map .flh"), /ชั้น 20\s*POY/, "the floor names its team");
    for (const m of ["mS", "mW", "mP"]) { await page.click("#" + m); await page.waitForSelector(`#${m}[aria-pressed=true]`); assert.ok(await page.locator("#map .c").count() > 20); assert.equal(await page.locator("#map .c .tp").count(), 0, "no team name on every card"); }
    // By item: the two pickers sit side by side.
    await page.click("#tItem"); await page.waitForSelector("#biF"); const a = await box(".bisel"), b = await box("#biF"); assert.ok(a[1] - a[0] > 80 && a[1] <= b[0] + 1, "item and floor pickers do not overlap");
    const d = (await login(ALICE)).page; await d.click("#tItem"); await d.waitForSelector("#vItem .bimx");
    assert.equal(await d.$eval("#tDash", (e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.id; }), "tDash", "nothing covers the summary tab");
  });
  await check("desktop layout: floor picker, filters, export and folding menu; the by-item table keeps units, floor and scroll place in view", async () => {
    const { page: d, errors } = await login(ALICE), lab = () => d.textContent("#tbF .flt"), open = (q) => d.$eval(q, (e) => e.classList.contains("open"));
    // Floors: a panel with every floor, a step up or down, and the same floor on both pages.
    await toFloor(d, 12); assert.equal(await lab(), "FLOOR12"); await d.click('[data-tbs="1"]'); await d.waitForSelector('#map .fl[data-f="13"]'); await d.click('[data-tbs="-1"]'); await d.waitForSelector('#map .fl[data-f="12"]');
    await d.click("#tbF"); assert.ok(await d.locator("#tbP [data-tbf]").count() > 50); assert.equal(await d.getAttribute('#tbP [aria-pressed=true]', "data-tbf"), "12"); await d.keyboard.press("ArrowRight"); await d.keyboard.press("Enter"); await d.waitForSelector('#map .fl[data-f="13"]'); assert.equal(await open("#tbP"), false);
    await d.click("#tbF"); await d.keyboard.press("Escape"); assert.equal(await open("#tbP"), false); await d.click("#tbF"); await d.mouse.click(700, 850); assert.equal(await open("#tbP"), false, "a press outside closes it");
    // Filters: a part of a number narrows floors and shows on the button; clearing brings every floor back.
    await d.keyboard.press("Escape"); if (await d.isVisible("#back")) await d.click("#back"); await d.click("#fBtn"); await d.fill("#fQ", "330"); await d.waitForSelector('#map .fl[data-f="33"]'); assert.equal(await d.textContent("#fN"), "1"); await d.keyboard.press("Escape"); assert.equal(await d.isVisible("#fN"), true);
    await d.click("#tbF"); assert.ok(await d.locator("#tbP button:disabled").count() > 40, "floors without a match cannot be picked"); await d.click("#fBtn"); assert.equal(await open("#tbP"), false, "one panel at a time"); await d.click("#fClr"); assert.equal(await d.isVisible("#fN"), false); await d.keyboard.press("Escape");
    // Export holds the three outputs.
    for (const [b, q] of [["#copy", "#sTxt"], ["#xls", "#exF"], ["#prt", "#prF"]]) { await d.click("#xpB"); await d.click("#xpP " + b); await d.waitForSelector(q); assert.equal(await open("#xpP"), false); await d.click("#shX"); await d.waitForSelector("#sheet", { state: "hidden" }); }
    // By item: the table scrolls inside its box with its head in view, and a redraw keeps the place.
    await toFloor(d, 12); await d.click("#tItem"); await d.waitForSelector("#vItem .bimx"); assert.equal(await lab(), "FLOOR12"); assert.equal(await d.locator("#vItem tr:nth-child(2) td").count(), 53);
    await d.setViewportSize({ width: 1100, height: 500 }); await d.locator(".bimx").evaluate((e) => { e.scrollTop = 200; }); await d.waitForTimeout(100);
    const at = () => d.evaluate(() => { const b = document.querySelector(".bimx"), r = (e) => e.getBoundingClientRect(); return [b.scrollTop, [...b.querySelectorAll(".bmg th")].some((h) => Math.abs(r(h).top - r(b).top) < 3), r(b).bottom <= innerHeight]; });
    assert.deepEqual(await at(), [200, true, true]); await d.evaluate(() => render()); assert.deepEqual(await at(), [200, true, true]); await d.click("#tMap"); await d.click("#tItem"); assert.deepEqual(await at(), [200, true, true], "still there after another page");
    await d.setViewportSize({ width: 1100, height: 900 });
    await d.click('[data-tbs="1"]'); await d.waitForFunction(() => document.querySelector("#vItem .bmc")?.dataset.bk === "u1301"); assert.equal(await lab(), "FLOOR13"); await d.click("#tMap"); await d.waitForSelector('#map .fl[data-f="13"]');
    // One item: status buttons in the page, copy in the row above; "clear" returns to the table.
    await d.click("#tItem"); await d.click("#tbI summary"); await d.locator("#tbI [data-bonly]").nth(2).click(); await d.waitForSelector("#vItem .bigrid"); assert.equal(await d.locator("#tbX #biCopy").count(), 1); await d.locator("#vItem [data-bis]").nth(1).click({ force: true }).catch(() => {}); assert.equal(await d.locator("#tbX button").count(), 1); await d.click("#tbI summary"); await d.click("#tbI [data-bclr]"); await d.waitForSelector("#vItem .bimx");
    // "/" opens the search from any page, but not while typing.
    await d.click("#tDash"); await d.keyboard.press("/"); await d.waitForSelector("#srQ:focus"); await d.keyboard.type("a/b"); assert.equal(await d.inputValue("#srQ"), "a/b"); await d.keyboard.press("Escape"); await d.waitForSelector("#sheet", { state: "hidden" });
    // The menu folds; on a wide screen the choice is remembered.
    const nav = () => d.$eval("#nav", (e) => e.offsetWidth); assert.equal(await nav(), 68); await d.click("#navMin"); assert.equal(await nav(), 236); await d.setViewportSize({ width: 1440, height: 900 }); assert.equal(await nav(), 236); await d.click("#navMin"); assert.equal(await nav(), 68); await d.reload(); await d.waitForSelector("#map .fl"); assert.equal(await nav(), 68); await d.click("#navMin"); assert.equal(await nav(), 236);
    // Down to a phone and back: every control returns to its place.
    await d.setViewportSize({ width: 390, height: 800 }); await d.waitForSelector("#hd #fBtn"); await d.waitForSelector("#map .mf"); assert.deepEqual(await d.evaluate(() => [!!document.querySelector("#hd #srch"), !!document.querySelector("#hd #who"), !!document.querySelector("#key .mode"), document.querySelector("#mchips").parentNode.tagName, ["dtop", "dtb", "tbP", "xpP"].every((i) => !document.getElementById(i).offsetWidth), document.documentElement.scrollWidth <= innerWidth]), [true, true, true, "SECTION", true, true]);
    await d.click("#tItem"); await d.waitForSelector("#biF"); assert.equal(await d.locator(".bisel").count(), 1); await d.setViewportSize({ width: 1100, height: 900 }); await d.waitForSelector("#tbI .bisel"); assert.equal(await d.locator(".bisel").count(), 1);
    assert.deepEqual(errors, []); await d.close();
  });
  await check("a crew's problem keeps a tag in CS; plain progress from LINE does not, and CS done clears it", async () => {
    const { page } = a, at0 = Date.now() - 60000; let n = 0;
    const put = async (i, t, x = {}) => { const at = at0 + ++n * 1000; const r = await A("PUT", "/api/doc/issues/ipb" + n, { k: "u515", u: "515", i, st: "note", t, ph: [], by: "Alice", at, ...(x.ev ? x : { crew: { id: "demo", n: "test" } }) }); assert.equal(r.status, 200); };
    const tag = i => `#unit .it[data-i="${i}"] .pbT`, count = i => page.locator(tag(i)).count();
    const open = async () => { await fresh(page); await page.evaluate(() => pick("u515")); await page.waitForSelector('#unit .it[data-i="3"]'); };
    await put(3, "แจ้งปัญหา\nของยังไม่มา");
    await put(4, "แจ้งปัญหา\nประกอบตู้เรียบร้อย, รอติดตั้ง");
    await put(5, "แจ้งปัญหา\nยังไม่ติดตั้ง\nรอกระจก");
    await put(6, "แจ้งปัญหา\nรอติดตั้ง, กระเบื้องร้าว");
    await open(); await page.waitForSelector(tag(3));
    assert.deepEqual([await count(3), await count(4), await count(5), await count(6)], [1, 0, 0, 1], "only real problems");
    await page.click('#unit .it[data-i="3"]'); await page.waitForSelector("#sheet .ish .pbT");
    await page.click('#sheet [data-st="1"]'); await page.waitForSelector(tag(3), { state: "detached" });
    await page.waitForFunction(() => !document.querySelector("#sheet .pbT"));
    await page.waitForTimeout(1500); // the status note is written after the status
    // Reported after CS passed it: the tag comes back on the done item, and CS done again would clear it.
    const r = await A("PUT", "/api/doc/issues/ipbz", { k: "u515", u: "515", i: 3, st: "note", t: "แจ้งปัญหา\nกระเบื้องร้าว", ph: [], by: "Alice", at: Date.now() + 1000, crew: { id: "demo", n: "test" } });
    assert.equal(r.status, 200); await open(); await page.waitForSelector(tag(3));
    assert.equal(await page.locator('#unit .it[data-i="3"].st-1').count(), 1, "the CS status stays done");
    // The floor map marks the unit, counts the points (3 and 6), and can show only such units; progress notes do not count.
    await fresh(page); await page.waitForSelector('#map .c.cpb[data-k="u515"]');
    assert.match(await page.getAttribute('#map .c[data-k="u515"]', "title"), /ช่างติดปัญหา 2/); assert.equal(await page.locator("#map .mf u").count(), 0, "no crew problem number on the floors");
    await page.evaluate(() => { const f = document.getElementById("fShow"); f.value = "cp"; f.dispatchEvent(new Event("change")); });
    await page.waitForSelector("#map .c:not(.cpb)", { state: "detached" }); assert.equal(await page.locator('#map .c[data-k="u515"]').count(), 1, "only units with a crew problem stay");
    await page.evaluate(() => { const f = document.getElementById("fShow"); f.value = ""; f.dispatchEvent(new Event("change")); });
    // Installing: a drill with the number of points, taken out of "to install", and its own filter button.
    const it = await page.$eval('#map .c[data-k="u515"]', (e) => e.title); assert.doesNotMatch(it, /กำลังติดตั้ง/); assert.equal(await page.locator('#map .c[data-k="u515"] .cis .g').count(), 0);
    assert.equal((await A("PUT", "/api/doc/issues/ipgo", { k: "u515", u: "515", i: 9, st: "note", t: "สถานะ: กำลังติดตั้ง", ph: [], by: "Alice", at: Date.now() + 2000, crew: { id: "demo", n: "test" } })).status, 200);
    await page.waitForSelector('#map .c[data-k="u515"] .cis .g', { timeout: 20000 }); assert.equal(await page.textContent('#map .c[data-k="u515"] .cis .g'), "1"); assert.match(await page.getAttribute('#map .c[data-k="u515"]', "title"), /กำลังติดตั้ง 1/);
    await page.locator('[data-mshow="go"]').click(); await page.waitForFunction(() => { const c = [...document.querySelectorAll("#map .c")]; return c.length && c.every((e) => e.querySelector(".cis .g")); });
    await page.locator('[data-mshow="go"]').click(); await page.waitForSelector("#map .c:not(:has(.cis .g))");
    for (const i of [3, 6]) assert.equal((await A("PUT", "/api/doc/issues/ipbd" + i, { k: "u515", u: "515", i, st: "note", t: "สถานะ: เสร็จ", ev: "1", ph: [], by: "Alice", at: Date.now() + 5000, crew: { id: "demo", n: "test" } })).status, 200);
    await page.waitForSelector('#map .c.cpb[data-k="u515"]', { state: "detached", timeout: 20000 });
  });

  await check("a unit is a full drawer; ‹ › and a sideways finger show the page before leaving while the next comes in", async () => {
    // What a press shows, frame by frame: the box stays where it is, the new page and a copy of the old one move side by side.
    const film = (page, sel) => page.evaluate((sel) => { window.__f = []; const s = document.querySelector(sel), t0 = performance.now(); (function f() { const g = s.querySelector(":scope>.shGh"), n = s.querySelector(":scope>:not(.shGh):not(.ibvSh)"), r = s.getBoundingClientRect(), x = (e) => new DOMMatrix(getComputedStyle(e).translate === "none" ? "none" : `translate(${getComputedStyle(e).translate.split(" ")[0]})`).e; __f.push([Math.round(r.top), Math.round(r.height), Math.round(x(n)), g ? Math.round(x(g)) : null, s.clientWidth]); if (performance.now() - t0 < 600) requestAnimationFrame(f); })(); }, sel);
    const cut = async (page, dir) => { await page.waitForTimeout(700); const f = await page.evaluate(() => __f), m = f.filter((x) => x[3] != null); assert.equal(new Set(f.map((x) => x[0] + "/" + x[1])).size, 1, "the box keeps its place and height"); assert.ok(m.length > 3, "both pages are on screen: " + m.length); for (const [, , n, g, w] of m) assert.ok(Math.abs(n - g - dir * w) < 3, `side by side: ${n} ${g} ${w}`); assert.equal(f.at(-1)[2], 0); assert.equal(f.at(-1)[3], null); };
    const no = (page) => page.textContent("#unit>.pu-top .un b");
    for (const phone of [true, false]) {
      const { page, errors, ctx } = await login(ALICE, { phone }); await page.emulateMedia({ reducedMotion: "no-preference" }); await fresh(page); await toFloor(page, 5);
      await page.click('#map .c[data-k="u505"]'); await page.waitForTimeout(500);
      const box = await page.evaluate(() => { const r = document.getElementById("unit").getBoundingClientRect(); return [r.top, innerHeight - r.bottom, document.documentElement.clientWidth - r.right].map(Math.round); });
      assert.deepEqual(box.slice(0, 2), phone ? [8, 0] : [0, 0], "full height: " + box); assert.ok(box[2] >= 0 && box[2] < 18, "at the right edge, beside the page's scrollbar: " + box); assert.equal(await page.isVisible('#map .c[data-k="u505"]'), true, "the map stays behind it");
      const nx = "#unit>.pu-top [data-dir='1']", pv = "#unit>.pu-top [data-dir='-1']";
      await film(page, "#unit"); await page.click(nx); assert.equal(await no(page), "506", "the next unit is there at once"); await cut(page, 1);
      await film(page, "#unit"); await page.click(pv); await cut(page, -1); assert.equal(await no(page), "505");
      for (let k = 0; k < 3; k++) await page.click(nx); assert.equal(await no(page), "508", "quick presses all count"); await page.waitForTimeout(400); assert.equal(await page.locator(".shGh").count(), 0);
      await openItem(page, 3); await page.waitForTimeout(500); await film(page, "#sheet"); await page.click("#shNext"); await cut(page, 1); await film(page, "#sheet"); await page.click("#shPrev"); await cut(page, -1);
      await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); await page.waitForTimeout(300);
      if (phone) {
        const cdp = await ctx.newCDPSession(page), t = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
        const drag = async (x, y, dx, dy, hold, mid) => { await t("touchStart", x, y); for (let k = 1; k < 9; k++) { await t("touchMove", x + dx * k / 8, y + dy * k / 8); await page.waitForTimeout(12); } if (hold) await page.waitForTimeout(250); const m = mid && await mid(); await t("touchEnd"); await page.waitForTimeout(450); return m; };
        const W = page.viewportSize().width, tops = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel + ">.cnt," + sel + ">.grp")].map((e) => Math.round(e.getBoundingClientRect().top)), sel);
        const peek = await drag(W - 60, 500, -W * 0.6, 4, false, () => tops("#unit>.shGh")); assert.equal(await no(page), "509"); assert.ok(peek.length > 3); (await tops("#unit")).forEach((y, k) => assert.ok(Math.abs(y - peek[k]) < 3, "the page beside is laid out as the page itself"));
        await drag(W - 60, 500, -40, 2, true); assert.equal(await no(page), "509", "a short pull changes nothing");
        await page.evaluate(() => document.getElementById("unit").scrollTo(0, 260)); await drag(W / 2, 300, 0, 160, true); assert.ok(await page.evaluate(() => document.body.classList.contains("uopen")), "scrolling back up is not a close");
        await page.evaluate(() => document.getElementById("unit").scrollTo(0, 0)); await drag(W / 2, 60, 0, 50, true); assert.equal(await page.evaluate(() => Math.round(document.getElementById("unit").getBoundingClientRect().top)), 8, "let go early, it goes back");
        await drag(W / 2, 60, 0, 320); assert.equal(await page.evaluate(() => document.body.classList.contains("uopen") || document.body.classList.contains("ubye")), false, "pulled down, it closes");
      }
      assert.deepEqual(errors, []); await ctx.close();
    }
  });

  // Owner's video 2026-12-24: on letting go, the item popup fell to the bottom and came up again, and the page beside had other colours.
  await check("letting go of a drag never replays the opening, and the page beside looks like the page it becomes", async () => {
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.emulateMedia({ reducedMotion: "no-preference", colorScheme: "dark" }); await fresh(page); await page.evaluate(() => pick("u503")); await page.waitForTimeout(500);
    const cdp = await ctx.newCDPSession(page), t = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }), W = page.viewportSize().width;
    const look = (q) => page.evaluate((q) => { const r = document.querySelector(q), R = r.getBoundingClientRect(), ghost = r.classList.contains("shGh"); return [getComputedStyle(r).backgroundColor, ...[...r.querySelectorAll("*")].filter((e) => (ghost || !e.closest(".shGh")) && !e.closest("svg") && e.getBoundingClientRect().width).map((e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return [e.tagName, c.backgroundColor, c.color, c.borderTopWidth, c.borderTopLeftRadius, c.fontSize, Math.round(b.left - R.left), Math.round(b.width), Math.round(b.height)].join(" "); })]; }, q);
    const drag = async (sel, x, y, dx, dy, beside) => { await t("touchStart", x, y); for (let k = 1; k < 9; k++) { await t("touchMove", x + dx * k / 8, y + dy * k / 8); await page.waitForTimeout(12); } await page.waitForTimeout(220); const g = beside && await look(sel + ">.shGh");
      await page.evaluate((sel) => { window.__t = []; const e = document.querySelector(sel), t0 = performance.now(); (function f() { __t.push(Math.round(e.getBoundingClientRect().top)); if (performance.now() - t0 < 550) requestAnimationFrame(f); })(); }, sel); await t("touchEnd"); await page.waitForTimeout(650);
      if (g) assert.deepEqual(g, await look(sel), "the page beside is the page it becomes"); return page.evaluate(() => [Math.min(...__t), Math.max(...__t), __t.at(-1)]); };
    assert.deepEqual(await drag("#unit", W - 60, 500, -W * 0.6, 3, true), [8, 8, 8]);
    await openItem(page, 3); await page.waitForTimeout(500); const y = await page.evaluate(() => Math.round(document.getElementById("sheet").getBoundingClientRect().top)), still = [y, y, y];
    assert.deepEqual(await drag("#sheet", W - 60, y + 130, -W * 0.6, 3, true), still, "next"); assert.deepEqual(await drag("#sheet", 60, y + 130, W * 0.6, 3, true), still, "previous"); assert.deepEqual(await drag("#sheet", W - 60, y + 130, -40, 2), still, "a short drag");
    const p = await drag("#sheet", W / 2, y + 14, 0, 40); assert.ok(p[1] <= y + 41 && p[2] === y, "a small pull goes back up: " + p);
    await page.evaluate(() => { closeSheet(); menuSheet(); }); await page.waitForTimeout(600); const m = await page.evaluate(() => Math.round(document.getElementById("sheet").getBoundingClientRect().top)), q = await drag("#sheet", W / 2, m + 14, 0, 40); assert.ok(q[1] <= m + 41 && q[2] === m, "any other drawer too: " + q);
    assert.deepEqual(errors, []); await ctx.close();
  });

  // The same cause as the owner's second video: the menu was closed before its page opened, so the map flashed and a new drawer came up.
  await check("from the menu to a page the drawer stays where it is, and the phone's back goes one page up", async () => {
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.emulateMedia({ reducedMotion: "no-preference" }); await fresh(page); await page.click("#menu"); await page.waitForTimeout(500);
    const top = await page.evaluate(() => { window.__t = []; window.__a = []; addEventListener("animationstart", (e) => { if (e.target.id === "sheet" || e.target.id === "scrim") __a.push(e.animationName); }, true); (function f() { const e = document.getElementById("sheet"); __t.push(e.hidden ? -1 : Math.round(e.getBoundingClientRect().top)); requestAnimationFrame(f); })(); return Math.round(document.getElementById("sheet").getBoundingClientRect().top); });
    for (const m of ["m-log", "m-users", "m-cfg", "m-types"]) { await page.click("#" + m); await page.waitForSelector("#shB"); await page.waitForTimeout(400); await page.keyboard.press("Escape"); await page.waitForSelector("#m-log"); await page.waitForTimeout(150); }
    assert.deepEqual(await page.evaluate(() => [[...new Set(__t)], __a]), [[top], []]);
    await page.keyboard.press("Escape"); await page.waitForSelector("#sheet", { state: "hidden" }); assert.deepEqual(errors, []); await ctx.close();
  });

  await check("the photo viewer shows the photo beside while a finger drags", async () => {
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.emulateMedia({ reducedMotion: "no-preference" }); await fresh(page);
    await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 60; c.height = 80; const l = ["red", "green", "blue"].map((k) => { const g = c.getContext("2d"); g.fillStyle = k; g.fillRect(0, 0, 60, 80); return c.toDataURL(); }); lbOpen(l, 0); }); await page.waitForTimeout(300);
    const W = page.viewportSize().width, x = W / 2, n = () => page.textContent("#lbN"), at = () => page.evaluate(() => [...document.querySelectorAll("#lb .gsS")].map((e) => Math.round(e.getBoundingClientRect().left)).sort((p, q) => p - q));
    await page.mouse.move(x, 300); await page.mouse.down(); await page.mouse.move(x - 40, 300, { steps: 3 }); await page.mouse.move(x - 120, 302, { steps: 3 });
    const [a1, b1] = await at(); assert.ok(b1 > a1 + W - 20 && b1 < W, `the next one follows: ${a1} ${b1}`); await page.mouse.up(); await page.waitForTimeout(450); assert.equal(await n(), "2 / 3"); const rest = await at(); assert.ok(rest.length === 3 && rest[1] === 0 && rest[0] <= -W && rest[2] >= W, "one on screen, one waiting on each side: " + rest);
    await page.mouse.move(x, 300); await page.mouse.down(); await page.mouse.move(x + 30, 300, { steps: 3 }); await page.waitForTimeout(120); await page.mouse.up(); await page.waitForTimeout(400); assert.equal(await n(), "2 / 3"); assert.deepEqual(await at(), rest);
    // The last photo is the end: a pull past it gives a little and springs back, as in Google Photos.
    await page.keyboard.press("ArrowRight"); await page.waitForTimeout(450); assert.equal(await n(), "3 / 3"); assert.ok(await page.isDisabled("#lbF")); await page.mouse.move(x, 300); await page.mouse.down(); await page.mouse.move(x - 150, 300, { steps: 5 }); const p = (await at()).at(-1); assert.ok(p < 0 && p > -80, "held back: " + p); await page.mouse.up(); await page.waitForTimeout(450); assert.equal(await n(), "3 / 3"); assert.equal((await at()).at(-1), 0);
    assert.deepEqual(errors, []); await ctx.close();
  });

  // Owner 2026-12-25: "การเลื่อนรูป … แบบ gallery ทั่วไป", "เลือกรูปแนบแล้ว อันต่อไปมีติ๊กค้าง", "กดอะไรก็รีเซ็ตตำแหน่ง".
  await check("item popup: photos slide with the finger, a pick never follows to the next item, and a press keeps the place", async () => {
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.emulateMedia({ reducedMotion: "no-preference" }); await openUnit(page, "526"); const cdp = await page.context().newCDPSession(page);
    await page.evaluate(() => ibvOpen("u526")); await page.setInputFiles("#ibvAddG", ["a", "b", "c", "d"].map((n) => ({ ...PNG, name: n + ".png" }))); await page.waitForFunction(() => document.querySelectorAll("#ibvU .ibvS button").length === 4 && !Object.values(INBOX).some((v) => v.ph.startsWith("l-"))).catch(() => {});
    await page.locator("#unit .it[data-i]").first().click(); await page.waitForSelector("#sheet .ibvPk"); await page.waitForTimeout(500);
    const no = async () => +/(\d+)\//.exec(await page.textContent("#sheet .ibvC"))[1], ends = () => page.evaluate(() => Promise.all(document.querySelector("#sheet .gsT").getAnimations().map((a) => a.finished.catch(() => {})))), ticks = () => page.evaluate(() => [...document.querySelectorAll("#sheet>:not(.shGh) .ibvPk .on, #sheet>:not(.shGh) .ibvPk .dn, #sheet .ibvTk.on")].filter((e) => !e.closest(".shGh")).length);
    const flick = async (d) => { const r = await page.locator("#sheet .ibvImg").boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); for (let k = 1; k <= 4; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + d * k / 4, y, id: 1 }] }); const v = await page.evaluate(() => { const b = document.querySelector("#sheet .ibvImg").getBoundingClientRect().left; return [...document.querySelectorAll("#sheet .gsS")].map((e) => Math.round(e.getBoundingClientRect().left - b)).sort((p, q) => p - q); }); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return v; };
    const W = await page.$eval("#sheet .ibvImg", (e) => e.clientWidth); for (let k = 0; k < 4 && await no() > 1; k++) { await flick(150); await page.waitForTimeout(450); } assert.equal(await no(), 1);
    const held = await flick(-160); assert.ok(held.some((v) => v < -80) && held.some((v) => v > 0 && v < W - 80), "both photos move with the finger: " + held); await ends(); assert.equal(await no(), 2); assert.equal(await page.locator("#lb").count(), 0, "a swipe opens nothing");
    await page.click("#sheet .ibvPk [data-ibpk='1']"); assert.equal(await ticks(), 2); await page.click("#sheet [data-ibgo]"); await page.click("#shNext"); await page.waitForTimeout(700);
    assert.equal(await page.locator("dialog.ask[open]").count(), 0, "a photo on its way is not unsaved work"); assert.equal(await ticks(), 0, "the next item starts with nothing ticked"); await page.waitForTimeout(600); assert.equal(await ticks(), 0);
    await page.click("#sheet .ibvPk [data-ibpk='2']"); await page.click("#shNext"); await page.waitForSelector("dialog.ask[open]"); await page.waitForTimeout(300); assert.ok(await page.isVisible("dialog.ask[open]"), "the tap that asks is not its answer"); await page.click("dialog.ask[open] .y"); await page.waitForSelector("dialog.ask", { state: "detached" }); await page.waitForTimeout(500); assert.equal(await ticks(), 0);
    await page.$eval("#sheet", (e) => { e.scrollTop = 160; }); const y = await page.$eval("#sheet", (e) => e.scrollTop); assert.ok(y > 60, "the popup scrolls: " + y);
    for (const st of ["1", "w"]) { await page.$eval(`#sheet .stbtns [data-st="${st}"]`, (e) => e.click()); await page.waitForSelector(`#sheet .stbtns [data-st="${st}"][aria-pressed=true]`); await page.waitForTimeout(400); assert.equal(await page.$eval("#sheet", (e) => e.scrollTop), y, "the place is kept after " + st); }
    assert.deepEqual(errors, []); await ctx.close();
  });

  // Owner 2026-12-25 "แก้ไขพวก drop down ไม่เข้ากับเวป": every <select> opens the site's own list; the element stays, so the code that reads it does too.
  await check("a dropdown opens the site's own list: a drawer on a phone, a list under the field on a computer; back closes only the list", async () => {
    for (const phone of [true, false]) {
      const { page, errors, ctx } = await login(ALICE, phone ? { phone: true } : {}); await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1366, height: 800 }); if (phone) await page.evaluate(() => setView("item")); else await page.click("#fBtn"); const s = phone ? page.locator("select:visible").first() : page.locator("#fTeam"); await s.waitFor();
      const was = await s.inputValue(), n = await s.locator("option").count(); await s.evaluate((e) => { window.__c = 0; e.addEventListener("change", () => { __c++; }); }); phone ? await s.tap() : await s.click(); await page.waitForSelector(`dialog.gsP.${phone ? "dr" : "an"}[open]`);
      assert.equal(await page.locator("dialog.gsP [role=option]").count(), n); assert.equal(await page.locator("dialog.gsP [aria-selected=true]").count(), 1); if (phone) await page.waitForTimeout(350);
      const b = await page.locator("dialog.gsP").boundingBox(), v = page.viewportSize(); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width + 1 && b.y + b.height <= v.height + 1, "inside the screen " + JSON.stringify(b));
      phone ? await page.goBack() : await page.keyboard.press("Escape"); await page.waitForSelector("dialog.gsP", { state: "detached" }); assert.equal(await s.inputValue(), was); assert.ok(await s.isVisible(), "the page stays"); await page.waitForTimeout(150);
      phone ? await s.tap() : await s.click(); await page.waitForSelector("dialog.gsP[open]"); await page.waitForTimeout(300); const o = page.locator("dialog.gsP [role=option]:not([aria-selected=true]):not([aria-disabled=true])").first(), t = (await o.innerText()).trim().split("\n")[0]; await o.click(); await page.waitForSelector("dialog.gsP", { state: "detached" });
      assert.equal(await page.evaluate(() => __c), 1, "one change event"); assert.ok((await s.evaluate((e) => e.selectedOptions[0].text)).includes(t.slice(0, 6)), t); assert.deepEqual(errors, []); await ctx.close();
    }
  });

  await check("outstanding: passing an item slides the rows under it up, though the save draws the list twice", async () => {
    for (const [n, u] of [[1, "527"], [2, "528"], [3, "529"]]) await A("PUT", "/api/doc/issues/isl" + n, { k: "u" + u, u, i: 0, st: "open", t: "เลื่อน " + n, team: "", tr: "pl", due: "2026-01-0" + n, ph: [], ph2: [], by: "x", at: Date.now() });
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.emulateMedia({ reducedMotion: "no-preference" }); await page.evaluate(() => setView("fix")); await page.waitForSelector("#fixList [data-fdone] >> nth=1"); await page.waitForTimeout(400);
    const next = await page.evaluate(() => { const e = document.querySelectorAll("#fixList .fxi")[1]; window.__m = 0; const t0 = performance.now(); (function f() { const n = document.querySelector(`#fixList [data-iss="${e.dataset.iss}"]`); if (n?.getAnimations().some((a) => a.currentTime > 60)) __m++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); })(); return e.dataset.iss; });
    await page.locator("#fixList [data-fdone]").first().click(); await page.waitForFunction((id) => document.querySelector("#fixList .fxi")?.dataset.iss === id, next); await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => __m) > 0, "the slide runs on"); for (const n of [1, 2, 3]) await A("DELETE", "/api/doc/issues/isl" + n); assert.deepEqual(errors, []); await ctx.close();
  });

  // Owner 2026-12-31 "เอาแบบ A": the look moves, but what is on screen is right from the first frame.
  await check("look A: a status fills on through the redraws of its save, counts are right at once, a finished unit gets its light once, and the floating bar covers no card", async () => {
    await A("PUT", "/api/doc/r2/u541", { b: "1".repeat(4) + "w" + "1".repeat(24), e: {}, c: false, d: "", by: "x", at: Date.now() });
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.emulateMedia({ reducedMotion: "no-preference" }); await toFloor(page, 5);
    await page.click('#map .c[data-k="u541"]'); await page.waitForSelector("#unit .it"); await page.waitForTimeout(500);
    const left = () => page.locator("#unit button.it:not(.st-1)").count(), next = async () => { await page.evaluate(() => { const it = document.querySelector("#unit button.it:not(.st-1)"); it.scrollIntoView({ block: "center" }); it.click(); }); await page.waitForSelector('#sheet .stbtns [data-st="1"]'); await page.waitForTimeout(600); };
    // items other checks added to the list are finished first, so that one is left
    for (let k = await left(); k > 1; k--) { await next(); await page.click('#sheet .stbtns [data-st="1"]'); await page.waitForTimeout(400); await page.click("#shX"); await page.waitForTimeout(900); assert.equal(await left(), k - 1); }
    await next();
    await page.evaluate(() => { window.__fill = 0; window.__left = 0; window.__shine = new Set(); window.__roll = new Set(); const t0 = performance.now(); (function f() { const b = document.querySelector('#sheet .stbtns [aria-pressed="true"][data-st="1"]'); if (b) { if (b.getAnimations({ subtree: true }).some((a) => a.effect.pseudoElement === "::before" && a.currentTime > 60)) __fill++; } for (const e of document.querySelectorAll(".fxShine")) __shine.add(e); for (const e of document.querySelectorAll("#unit .cnt [data-cf='1'] [data-fxn]")) __roll.add(e.textContent); if (performance.now() - t0 < 9000) requestAnimationFrame(f); })(); });
    await page.click('#sheet .stbtns [data-st="1"]'); await page.waitForSelector('#sheet .stbtns [data-st="1"][aria-pressed="true"]');
    await page.waitForTimeout(500); assert.ok(await page.evaluate(() => __fill) > 1, "the fill runs on");
    await page.click("#shX"); await page.waitForTimeout(900);
    const [n, roll] = await page.evaluate(() => [document.querySelectorAll("#unit button.it.st-1").length, [...__roll]]); assert.deepEqual(roll, [String(n)], "the count itself is right while it rolls");
    await page.locator("#unit .pu-top button").last().click(); await page.waitForSelector('#map .c.ok[data-k="u541"]'); await page.waitForTimeout(2400);
    assert.deepEqual(await page.evaluate(() => [__shine.size, document.querySelectorAll(".fxShine,[data-fxn]").length]), [1, 0], "one light, and nothing left behind");
    const gap = await page.evaluate(async () => { scrollTo(0, 1e6); await new Promise((r) => setTimeout(r, 300)); return document.getElementById("nav").getBoundingClientRect().top - document.querySelector("#map .c:last-child").getBoundingClientRect().bottom; }); assert.ok(gap >= 0, "the last cards clear the bar: " + gap);
    assert.deepEqual(errors, []); await ctx.close();
  });

  // Owner 2026-12-25 "พวกคำแนะนำ … มันต้องทับไป แต่ถ้าเป็นคำใหม่ ก็เพิ่มไป".
  await check("a suggestion writes over what was typed for it, also misspelt and in the edit form, and is added after other words", async () => {
    const { page, errors, ctx } = await login(ALICE, { phone: true }), put = (n, t) => A("PUT", "/api/doc/issues/itp" + n, { k: "u530", u: "530", i: 1, st: "note", t, team: "", tr: "pl", due: "", ph: [], ph2: [], by: "alice", at: Date.now() - n * 1000 });
    await A("PUT", "/api/doc/r2/u530", { b: "-".repeat(29), e: {}, c: false, d: "", by: "x", at: Date.now() });
    await put(1, "ฝาครอบหลุดง่าย"); await put(2, "ฝาครอบหลุดง่าย"); await put(3, "ฝา ครอบหลุดงาย"); await put(4, "จุกยางหาย"); await openUnit(page, "530"); await openItem(page, 1); await page.waitForSelector("#sheet .jt2 .qtc");
    const v = () => page.inputValue("#cmT"), tap = (t) => page.locator("#sheet>form .jt2 .qtc", { hasText: t }).first().click(), same = await page.$$eval("#sheet>form .jt2 .qtl", (l) => l.map((e) => e.textContent).filter((t) => /^ฝา ?ครอบ/.test(t))); assert.deepEqual(same, ["ฝาครอบหลุดง่าย"], "spellings of one note are one suggestion");
    for (const [typed, want] of [["ฝาคร", "ฝาครอบหลุดง่าย"], ["ฝาครอบหลุดง่าว", "ฝาครอบหลุดง่าย"], ["ข้อความของฉัน", "ข้อความของฉัน, ฝาครอบหลุดง่าย"], ["ข้อความของฉัน, ฝาครอบ", "ข้อความของฉัน, ฝาครอบหลุดง่าย"]]) { await page.fill("#cmT", typed); await tap("ฝาครอบหลุดง่าย"); assert.equal(await v(), want, typed); }
    await tap("จุกยางหาย"); assert.equal(await v(), "ข้อความของฉัน, ฝาครอบหลุดง่าย, จุกยางหาย", "a second suggestion is added"); await page.fill("#cmT", "");
    await page.evaluate(() => editSheet("itp1")); await page.waitForSelector("#edF .qtc"); const ed = (t) => page.locator("#edF .qtc", { hasText: t }).first().click();
    assert.equal(await page.locator("#edF .qtc.on").innerText(), "ฝาครอบหลุดง่าย", "what is there is marked"); await ed("ฝาครอบหลุดง่าย"); assert.equal(await page.inputValue("#edT"), "", "and a tap takes it out"); await ed("ฝาครอบหลุดง่าย"); assert.equal(await page.inputValue("#edT"), "ฝาครอบหลุดง่าย"); await page.fill("#edT", "จุกยางห"); await ed("จุกยางหาย"); assert.equal(await page.inputValue("#edT"), "จุกยางหาย");
    for (const n of [1, 2, 3, 4]) await A("DELETE", "/api/doc/issues/itp" + n); assert.deepEqual(errors, []); await ctx.close();
  });

  // Owner 2026-12-25 "if we used copy from other room its cant add photo and comment on the same status".
  await check("after copying a unit, words and a photo go in by a tap on the status that is already on, and a reopened app shows them while they still wait to be sent", async () => {
    const st = (u, b) => A("PUT", "/api/doc/r2/u" + u, { b, e: {}, c: false, d: "", by: "x", at: Date.now() }); await st("531", "-".repeat(29)); await st("532", "1w".repeat(15).slice(0, 29));
    const { page, errors, ctx } = await login(ALICE, { phone: true }); await page.evaluate(() => localStorage.setItem("cpU", "u532")); await openUnit(page, "531"); await page.click("#cpB"); await page.click("#cpGo"); await page.waitForSelector("#sheet", { state: "hidden" });
    const hist = () => page.$eval("#sheet .cmL", (e) => [e.children.length, e.querySelectorAll("img").length, /เพิ่มหลังคัดลอก/.test(e.textContent)]); let slow = 0; await page.route("**/api/doc/**", async (r) => { if (slow && r.request().method() !== "GET") await new Promise((x) => setTimeout(x, slow)); await r.continue().catch(() => {}); });
    for (const i of [0, 1]) { await openItem(page, i); const b = i ? "w" : "1"; await page.waitForSelector(`#sheet .stbtns [data-st="${b}"][aria-pressed=true]`); slow = i ? 700 : 0; await page.fill("#cmT", "เพิ่มหลังคัดลอก"); await page.setInputFiles("#cmP", [PNG]); await page.waitForSelector('#sheet [data-phg="cmP"] .pht:not(.add) img'); await page.click(`#sheet .stbtns [data-st="${b}"]`);
      await page.waitForFunction(() => document.querySelector("#cmT")?.value === "" && /เพิ่มหลังคัดลอก/.test(document.querySelector("#sheet .cmL")?.textContent)); assert.deepEqual(await hist(), [1, 1, true], "on the copied status' own line"); await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); }
    // One long outbox: ten more changes at 0.7 s each; the app is opened again before it is empty.
    await page.evaluate(() => { for (let n = 0; n < 10; n++) db0(n); function db0(n) { qPush({ t: "d", c: "issues", id: "iwt" + n, m: "PUT", base: 0, x: { k: "u531", u: "531", i: 5, st: "note", t: "รอส่ง " + n, team: "", tr: "pl", due: "", ph: [], ph2: [], by: "alice", at: Date.now() + n }, fn: null }); }
      // The outbox is on the phone before the app closes: this read waits for the ten writes. A reload in the same moment cut the last ones off (1 of 12 on a busy machine).
      return new Promise((ok) => { indexedDB.open("gs-off", 1).onsuccess = (e) => { const d = e.target.result; d.transaction("kv").objectStore("kv").get("q").onsuccess = (g) => { d.close(); ok(g.target.result.length); }; }; }); });
    await page.reload(); await page.waitForFunction(() => document.querySelector("#map .fl")); const t0 = Date.now(); await openUnit(page, "531"); await openItem(page, 5); await page.waitForFunction(() => /รอส่ง 9/.test(document.querySelector("#sheet .cmL")?.textContent), null, { timeout: 3000 }); assert.ok(Date.now() - t0 < 4000);
    slow = 0; for (let n = 0; n < 80 && !(await docs("issues")).some((x) => x.id === "iwt9"); n++) await page.waitForTimeout(200); assert.ok((await docs("issues")).some((x) => x.id === "iwt9"), "and they are all sent");
    for (const x of (await docs("issues")).filter((x) => x.data?.k === "u531")) await A("DELETE", "/api/doc/issues/" + x.id); await st("531", "-".repeat(29)); assert.deepEqual(errors, []); await ctx.close();
  });

  // Owner 2026-12-25 "เวลาเลือกแล้วไม่ต้องปรับตำแหน่งของรูป ใน gallery และเวลากลับมาอีกรอบ ไม่ต้องล้างรูปออก ในการคัด".
  await check("sorting photos: a pick moves nothing, and used photos keep their place on the next visit, in the strip and in the grid", async () => {
    const u = "533", N = 14; for (let n = 0; n < N; n++) { const ph = (await A("POST", "/api/upload?stage=1", new Uint8Array(PNG.buffer), { "content-type": "image/png" })).body.id; assert.equal((await A("PUT", "/api/doc/inbox/wk" + n, { k: "u" + u, u, f: 5, ph, at: 1e12 + n, by: "alice" })).status, 200); }
    for (const phone of [true, false]) {
      const { page, errors, ctx } = await login(ALICE, { phone }), a = phone ? 6 : 4;
      const look = () => page.evaluate(() => ({ at: [...document.querySelectorAll("#sheet>.ibvAt [data-ibpk]")].map((e) => Math.round(e.getBoundingClientRect().left)), big: [...document.querySelectorAll(".ibvC")].filter((e) => e.offsetHeight && !e.closest(".shGh")).map((e) => e.textContent).join() }));
      const marks = () => page.$$eval("#sheet>.ibvAt [data-ibpk]", (l) => l.map((e) => (e.matches(".dn,.us") ? "u" : "-")).join(""));
      const visit = async () => { await page.evaluate(() => { pick("u533"); ibvOpen("u533"); }); await page.waitForFunction((n) => document.querySelectorAll(".ibvS button").length === n, N); await openItem(page, 3); await page.waitForTimeout(450); };
      await visit(); if (phone) { // Owner 2026-12-25 "เวลาคัดรูป ขยายให้เต็มได้เลย": the whole width, right under the top of the drawer; Escape closes the photo menu first.
        assert.deepEqual(await page.evaluate(() => { const r = document.querySelector("#sheet .ibvSh .ibvImg").getBoundingClientRect(), i = document.querySelector("#sheet .ibvSh .gsS>img"); return [r.left, r.width === innerWidth, r.top < 12, r.height > innerHeight * 0.4, getComputedStyle(i).objectFit]; }), [0, true, true, true, "cover"]);
        await page.click("#sheet .ibvMn"); await page.waitForSelector("#sheet .ibvMenu"); await page.keyboard.press("Escape"); await page.waitForSelector("#sheet .ibvMenu", { state: "detached" }); assert.equal(await page.isVisible("#sheet .stbtns"), true); }
      await page.evaluate(() => { document.querySelector("#sheet>.ibvAt>.ibvPk").scrollLeft = 260; }); await page.waitForTimeout(100);
      const l0 = await look(); for (const j of [a, a + 1]) { await page.locator(`#sheet>.ibvAt [data-ibpk="${j}"]`).dispatchEvent("click"); await page.waitForSelector(`#sheet>.ibvAt [data-ibpk="${j}"].on`); await page.waitForTimeout(350); assert.deepEqual(await look(), l0, "a pick moves nothing"); }
      await page.click('#sheet .stbtns [data-st="1"]'); await page.waitForFunction((j) => document.querySelector(`#sheet>.ibvAt [data-ibpk="${j}"].dn`), a + 1); await page.waitForTimeout(400); assert.deepEqual(await look(), l0, "nor does the save"); const m = await marks(); assert.equal(m.length, N); assert.ok(m[a] === "u" && m[a + 1] === "u");
      for (let n = 0; n < 60 && (await docs("inbox")).some((d) => d.id === "wk" + (a + 1)); n++) await page.waitForTimeout(100);
      // Opened again: everything is asked anew, and the used ones are still where they were.
      await page.reload(); await page.waitForFunction(() => document.querySelector("#map .fl")); await visit(); assert.equal(await marks(), m, "the same places after a reload"); assert.match(await page.textContent("#sheet>.ibvAt .ibvAh"), new RegExp("รูปรอคัด " + (N - m.split("u").length + 1)));
      await page.click("#sheet .ibvAll"); await page.waitForSelector("#rgW .rgC"); assert.equal(await page.$$eval("#rgW .rgC", (l) => l.map((e) => (e.querySelector(".rgTg").textContent.trim() ? "u" : "-")).join("")), m, "the grid has the same order"); assert.deepEqual(errors, []); await ctx.close();
    }
    for (const x of (await docs("issues")).filter((x) => x.data?.k === "u533")) await A("DELETE", "/api/doc/issues/" + x.id); for (const x of (await docs("inbox")).filter((x) => x.data?.k === "u533")) await A("DELETE", "/api/doc/inbox/" + x.id); await A("DELETE", "/api/doc/r2/u533");
    assert.equal((await A("GET", "/api/walk?k=u533")).body.rows.length, N); assert.equal((await A("GET", "/api/walk?k=")).status, 400);
  });

  // Owner 2026-12-25 "ใส่ icon ให้ด้วย", "สไลด์ ชั้น หรือ คำแนะนำ ใช้เมาส์เลื่อนไม่ได้".
  await check("the site's own list has an icon per contractor, and a mouse slides the rows with the wheel or by pulling, without pressing what is under it", async () => {
    for (let n = 0; n < 8; n++) await A("PUT", "/api/doc/issues/iwh" + n, { k: "u534", u: "534", i: 3, st: "note", t: "คำทดสอบเลื่อน " + n, team: "", tr: "pl", due: "", ph: [], ph2: [], by: "alice", at: Date.now() - n }); const { page, errors, ctx } = await login(ALICE); await openUnit(page, "534"); await openItem(page, 3); await page.click('#sheet .stbtns [data-st="x"]'); await page.waitForSelector("#cmTr"); await page.waitForTimeout(500);
    await page.click("#cmTr"); await page.waitForSelector("dialog.gsP"); assert.deepEqual(await page.$$eval("dialog.gsP [role=option]", (l) => [l.length > 10, l.every((b) => b.querySelector(".gsPi svg use")), l.some((b) => /\p{Extended_Pictographic}/u.test(b.textContent))]), [true, true, false]); assert.equal(new Set(await page.$$eval("dialog.gsP .gsPi use", (l) => l.map((e) => e.getAttribute("href")))).size, await page.locator("dialog.gsP [role=option]").count(), "each its own"); await page.keyboard.press("Escape"); await page.waitForSelector("dialog.gsP", { state: "detached" });
    const row = page.locator("#ntF .jt2"), X = () => row.evaluate((e) => e.scrollLeft), r = await row.boundingBox(), y = r.y + 20, x = r.x + r.width / 2; assert.ok(await row.evaluate((e) => e.scrollWidth - e.clientWidth) > 200);
    await page.mouse.move(x, y - 1); await page.mouse.move(x, y); await page.waitForTimeout(300); await page.mouse.wheel(0, 120); await page.waitForFunction(() => document.querySelector("#ntF .jt2").scrollLeft === 120);
    await page.mouse.down(); await page.mouse.move(x - 40, y, { steps: 3 }); await page.mouse.move(x - 80, y, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(150); assert.equal(await X(), 200); assert.equal(await page.inputValue("#cmT"), "", "nothing was pressed");
    await page.mouse.click(x, y); await page.waitForFunction(() => document.querySelector("#cmT").value !== ""); await page.fill("#cmT", "");
    for (const d of (await docs("issues")).filter((d) => d.data?.k === "u534")) await A("DELETE", "/api/doc/issues/" + d.id); await A("DELETE", "/api/doc/r2/u534"); assert.deepEqual(errors, []); await ctx.close();
  });

  await check("every other drawer has the same head: it stays while the rest scrolls, a pull of it closes, and unsaved words ask first", async () => {
    const { page, errors, ctx } = await login(ALICE, { phone: true }), cdp = await page.context().newCDPSession(page), t = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 120, y, id: 1 }] });
    const still = () => page.evaluate(() => Promise.all(document.querySelector("#sheet").getAnimations().map((a) => a.finished.catch(() => {})))), top = () => page.$eval("#sheet>.uh", (e) => Math.round(e.getBoundingClientRect().top - e.parentNode.getBoundingClientRect().top));
    const pull = async (d) => { const r = await page.locator("#sheet>.uh").boundingBox(), y = r.y + 40; await t("touchStart", y); for (let n = 1; n <= 5; n++) { await t("touchMove", y + d * n / 5); await page.waitForTimeout(50); } const v = await page.$eval("#sheet", (e) => [e.style.transform, e.style.height]); await t("touchEnd"); return v; };
    await openUnit(page, "524");
    for (const f of ["menuSheet", "printSheet", "crewSheet", "typesSheet", "metaSheet", "grpSheet", "exportSheet", "shipSheet", "searchSheet"]) {
      await page.evaluate((f) => window[f](), f); await page.waitForSelector("#sheet.hdS>.uh:first-child #shX"); await still();
      const g = await page.$eval("#sheet", (e) => { const s = getComputedStyle(e, "::before"), h = e.querySelector(".uh"); return [s.width, s.display, getComputedStyle(h).borderBottomWidth, h.offsetWidth === e.clientWidth, e.scrollWidth <= e.clientWidth]; }); assert.deepEqual(g, ["42px", "block", "1px", true, true], f);
      const a = await top(); await page.$eval("#sheet", (e) => { e.scrollTop = 200; }); assert.equal(await top(), a, f + " head stays");
      // A short pull springs back, a pull up does nothing, a long one closes even though the page is scrolled.
      if (f === "menuSheet") { assert.ok(await page.$eval("#sheet", (e) => e.scrollTop) > 100); assert.match((await pull(50))[0], /translateY/); await page.waitForFunction(() => { const e = document.querySelector("#sheet"); return !e.hidden && !e.style.transform && !e.classList.contains("snap"); }); assert.deepEqual(await pull(-80), ["", ""]); assert.ok(await page.isVisible("#sheet")); }
      await pull(260); await page.waitForSelector("#sheet", { state: "hidden" }); await page.waitForTimeout(260); assert.equal(await page.$eval("#sheet", (e) => e.style.transform), ""); assert.ok(await page.isVisible("#unit .pu-top"), f + ": the unit stays");
    }
    await page.evaluate(() => unitSheet("note")); await still(); await page.fill("#cmT", "ยังไม่ได้บันทึก"); await pull(260); await page.click("dialog.ask[open] .n"); assert.equal(await page.inputValue("#cmT"), "ยังไม่ได้บันทึก"); await page.waitForFunction(() => !document.querySelector("#sheet").style.transform); await pull(260); await page.click("dialog.ask[open] .y"); await page.waitForSelector("#sheet", { state: "hidden" });
    assert.deepEqual(errors, []); await ctx.close();
  });

  await check("item popup: a low drawer with its head, undo of a status, words near what is typed, and the item beside comes in with a sideways drag", async () => {
    const u = "524", put = async (k, v) => assert.equal((await A("PUT", "/api/doc/" + k, v)).status, 200); await put("r2/u524", { b: "-".repeat(29), e: {}, c: false, d: "", by: "x", at: Date.now() });
    const { page, errors, ctx } = await login(ALICE, { phone: true }), cdp = await page.context().newCDPSession(page), H = () => page.$eval("#sheet", (e) => Math.round(e.offsetHeight)), I = () => page.getAttribute("#sheet", "data-i"), vh = await page.evaluate(() => innerHeight);
    const t = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    const drag = async (dx, dy, mid) => { const r = await page.locator("#sheet>.uh").boundingBox(), x = dx > 0 ? 90 : 280, y = r.y + 40; await t("touchStart", x, y); for (let n = 1; n <= 5; n++) { await t("touchMove", x + dx * n / 5, y + dy * n / 5); await page.waitForTimeout(60); } const m = mid && await page.evaluate(mid); await t("touchEnd"); await page.waitForTimeout(450); return m; };
    const recs = async (i) => (await docs("issues")).filter((x) => x.data.k === "u" + u && String(x.data.i) === i), stat = async (i) => (await docs("r2")).find((x) => x.id === "u" + u).data.b[i], till = async (f, m) => { for (let n = 0; n < 60 && !await f(); n++) await page.waitForTimeout(150); assert.ok(await f(), m); };
    await openUnit(page, u); await openItem(page, 24); await page.$eval("#sheet", (e) => Promise.all(e.getAnimations().map((x) => x.finished)));
    // Low enough for a thumb, every status and Save on screen; its head pulls it up, and down again.
    const h0 = await H(); assert.ok(h0 <= Math.max(490, vh * .6) + 1, h0 + " of " + vh); assert.ok(await page.$$eval("#sheet .stbtns button,#ntF .pri", (l) => l.every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.width > 60; }))); assert.equal(await page.isDisabled("#ntF .pri"), true);
    await drag(0, -90); assert.ok(await H() > h0 + 80, "pulled up"); await drag(0, 90); assert.ok(Math.abs(await H() - h0) <= 1, "back down, still open"); assert.ok(await page.isVisible("#sheet"));
    // The neighbour is beside it while the finger is down; a short drag lets go, a long one lands on it.
    const beside = () => { const g = document.querySelector("#sheet .shGh"), r = g?.getBoundingClientRect(); return g && [g.querySelector(".shm").textContent, Math.round(r.left), Math.round(r.right), document.querySelectorAll("#cmT").length, document.querySelector("#scrim").getBoundingClientRect().bottom - document.querySelector("#sheet").getBoundingClientRect().top]; };
    const whole = () => page.$eval("#scrim", (e) => !e.className.includes("cut") && Math.round(e.getBoundingClientRect().bottom) === innerHeight);
    const m = await drag(-60, 0, beside); assert.equal(await I(), "24"); assert.equal(await page.locator(".shGh").count(), 0); assert.ok(m[1] > 200 && m[1] < 390, JSON.stringify(m)); assert.equal(m[3], 1); assert.ok(m[4] >= 0 && m[4] < 1, "the blur ends at the popup while it slides: " + m[4]); assert.ok(await whole(), "and covers the page again after");
    await page.waitForTimeout(100); await drag(-160, 0); const nx = await I(); assert.notEqual(nx, "24"); assert.equal((await page.textContent("#sheet .shm")), m[0], "it was the item that came in"); assert.equal(await page.locator("#shB").count(), 0);
    const p = await drag(160, 0, beside); assert.equal(await I(), "24"); assert.ok(p[2] > 0 && p[2] < 200, JSON.stringify(p));
    // A long page is as wide as a short one: the scroll bar takes no room on a phone, in the item, the room or the map (owner 2026-12-24 "มันกระตุกตรง scrolling bar").
    assert.deepEqual(await page.evaluate(() => { const e = document.querySelector("#sheet"), d = e.appendChild(document.createElement("div")); d.style.height = "2000px"; const w = [e.scrollHeight > e.clientHeight, e.offsetWidth - e.clientWidth, document.querySelector("#unit").offsetWidth - document.querySelector("#unit").clientWidth, innerWidth - document.documentElement.clientWidth]; d.remove(); return w; }), [true, 0, 0, 0]);
    // The keyboard comes up: the head, the whole note box and its save button stay in what is left to see (owner 2026-12-24 "keyboard ฝั่ง cs เปิดไม่สุด"). An iPhone does not make
    // the page shorter: it only covers it, and moves what is seen.
    { const size = page.viewportSize(), seen = (top, h) => page.waitForFunction(([t, h]) => { const r = (q) => document.querySelector(q).getBoundingClientRect(), f = r("#ntF"), s = r("#ntF .jf button.pri"), u = r("#sheet>.uh"); return document.documentElement.classList.contains("kb") && u.top >= t && f.top >= u.bottom - 1 && s.bottom <= t + h && document.activeElement.id === "cmT"; }, [top, h]);
      const gone = () => page.waitForFunction(() => !document.documentElement.classList.contains("kb"));
      await page.evaluate(() => document.querySelector("#cmT").focus()); await page.setViewportSize({ width: size.width, height: 370 }); await seen(0, 370); assert.ok(!await page.locator("#nav").isVisible()); await page.setViewportSize(size); await gone();
      const cover = (h, t) => page.evaluate(([h, t]) => { for (const [k, v] of [["height", h], ["offsetTop", t]]) if (v === null) delete visualViewport[k]; else Object.defineProperty(visualViewport, k, { configurable: true, get: () => v }); visualViewport.dispatchEvent(new Event("resize")); }, [h, t]);
      await cover(370, 90); await seen(90, 370); await cover(null, null); await gone(); await page.evaluate(() => { document.activeElement.blur(); document.querySelector("#sheet").classList.remove("up"); document.querySelector("#sheet").scrollTop = 0; }); }
    // A photo in the item that comes in is the one its copy had loaded: it does not blink as the swipe lands (owner 2026-12-24 "เวลาปัดแล้วui กระตุก").
    { const ph = (await A("POST", "/api/upload", new Uint8Array(PNG.buffer), { "content-type": "image/png" })).body.id; await A("PUT", "/api/doc/issues/iswph", { k: "u524", u: "524", i: +nx, st: "open", t: "มีรูป", ph: [ph], ph2: [], by: "alice", at: Date.now() });
      await page.waitForTimeout(700);
      await drag(-160, 0, async () => { const g = document.querySelector("#sheet .shGh"); for (let n = 0; n < 60 && !g.querySelector("img.ok"); n++) await new Promise((r) => setTimeout(r, 30)); for (const e of g.querySelectorAll("img.ok")) e._seen = 1; }); assert.equal(await I(), nx);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#sheet .cmL img")].map((e) => !!e._seen && e.complete)), [true], "the same picture"); await drag(160, 0); assert.equal(await I(), "24"); await A("DELETE", "/api/doc/issues/iswph"); await page.waitForTimeout(400); }
    // A second finger lands while the first pulls: the drawer lets go and keeps its place and its motion.
    { const r = await page.locator("#sheet>.uh").boundingBox(), y = r.y + 40, two = (y1) => cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: y1, id: 1 }, { x: 90, y: y1 + 60, id: 2 }] });
      await t("touchStart", 200, y); await t("touchMove", 200, y + 30); await t("touchMove", 200, y + 60); await two(y + 60); await t("touchEnd"); await page.waitForFunction(() => { const e = document.querySelector("#sheet"); return !e.hidden && !e.classList.contains("drag") && !e.style.transform; }); assert.equal(await I(), "24"); }
    // Done, taken back; a defect, taken back: the status and its record both go.
    for (const c of ["1", "x", "w"]) { await page.click(`#sheet [data-st="${c}"]`); await page.waitForSelector(`#sheet [data-st="${c}"][aria-pressed="true"]`); await till(async () => (await recs("24")).length === 1 && await stat(24) === c, "saved " + c); assert.match(await page.textContent("#sheet .jok"), /บันทึกแล้ว/);
      await page.click("[data-lsun]"); await page.waitForSelector('#sheet [data-st="-"][aria-pressed="true"]'); await till(async () => !(await recs("24")).length && await stat(24) === "-", "taken back " + c); assert.equal(await page.locator("[data-lsun]").count(), 0); }
    // Two statuses in a row: the undo gives back the one before with its open fix. Words saved after it: no undo.
    await page.click('#sheet [data-st="x"]'); await page.waitForSelector('#sheet [data-st="x"][aria-pressed="true"]'); assert.notEqual(await page.evaluate(() => document.activeElement.id), "cmT", "no keyboard over the statuses"); await page.fill("#cmT", "ฝาครอบแตก"); await page.click("#ntF .pri"); await page.waitForFunction(() => cmT.value === "" && !document.querySelector("#ntF.busy")); assert.equal(await page.locator("[data-lsun]").count(), 0);
    await page.click('#sheet [data-st="1"]'); await page.waitForSelector("[data-lsun]"); await till(async () => (await recs("24")).some((r) => r.data.st === "closed")); await page.click("[data-lsun]"); await page.waitForSelector('#sheet [data-st="x"][aria-pressed="true"]');
    await till(async () => { const l = await recs("24"); return l.length === 1 && l[0].data.st === "open" && l[0].data.t === "ฝาครอบแตก" && await stat(24) === "x"; }, "the fix is open again");
    // Suggestions fit the item; what is typed brings the near one first, and a tap finishes the word.
    const row = () => page.$$eval("#ntF .qtc:not([hidden]) .qtl", (l) => l.map((e) => e.textContent)), l0 = await row(); assert.ok(l0.includes("ฝาครอบแตก") && l0.includes("เสียงดัง") && !l0.includes("ของยังไม่มา"), l0.join());
    await page.fill("#cmT", "มุมซ้าย\nเสีย"); await page.waitForFunction(() => document.querySelector("#ntF .qtc .qtl").textContent === "เสียงดัง"); await page.click("#ntF .qtc"); assert.equal(await page.inputValue("#cmT"), "มุมซ้าย\nเสียงดัง"); assert.equal(await page.getAttribute('#ntF .qtc[data-qt="เสียงดัง"]', "aria-pressed"), "true");
    await page.click('#ntF .qtc[data-qt="เสียงดัง"]'); assert.equal(await page.inputValue("#cmT"), "มุมซ้าย"); assert.ok(await H() > h0 + 80, "typing opens it taller");
    // Unsaved words: a swipe asks first.
    await drag(-160, 0); await page.click("dialog.ask[open] .n"); assert.equal(await I(), "24"); assert.equal(await page.inputValue("#cmT"), "มุมซ้าย"); await page.fill("#cmT", "");
    for (const r of await recs("24")) await A("DELETE", "/api/doc/issues/" + r.id); await A("DELETE", "/api/doc/r2/u524"); assert.deepEqual(errors, []); await ctx?.close?.();
  });

  await check("photos chosen for one item never make the next items ask, the question names what is waiting, and a suggestion goes in where it was tapped", async () => {
    const u = "521", ids = [0, 1, 2].map((n) => `pk${n}`), up = async () => (await A("POST", "/api/upload?stage=1", new Uint8Array(PNG.buffer), { "content-type": "image/png" })).body.id;
    for (const id of ids) assert.equal((await A("PUT", "/api/doc/inbox/" + id, { k: "u" + u, u, f: 5, ph: await up(), at: 1e12, by: "alice" })).status, 200);
    for (const phone of [true, false]) {
      const { page, errors, ctx } = await login(ALICE, { phone }), at = () => page.getAttribute("#sheet", "data-i"), asks = () => page.locator("dialog.ask").count();
      const next = async () => { const i = await at(); await page.click("#shNext"); await page.waitForFunction((i) => document.querySelector("#sheet").dataset.i !== i, i); await page.waitForTimeout(350); };
      await page.evaluate(() => { pick("u521"); ibvOpen("u521"); }); await page.waitForFunction(() => document.querySelectorAll(".ibvS button").length === 3);
      if (phone) { const r = await page.evaluate(() => { const b = document.querySelector("#unit .cmp .ibvImg").getBoundingClientRect(), o = [...document.querySelectorAll("#unit .cmp :is(.ibvC,.ibvMn)")].map((e) => e.getBoundingClientRect()); return [b.height, ...o.map((q) => q.top - b.top), ...o.map((q) => b.bottom - q.bottom)]; }); assert.ok(r[0] === 44 && r.slice(1).every((v) => v >= -1), "the strip's words fit its line: " + r); await page.waitForFunction(() => !document.querySelector("#unit").getAnimations().length); const free = await page.evaluate(() => { const u = document.querySelector("#unit"), out = []; for (const y of [0, 150, 260, 500]) { u.scrollTop = y; for (const b of document.querySelectorAll("#unit>.pu-top button")) { const q = b.getBoundingClientRect(); if (q.width && !b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2))) out.push(y + " " + (b.id || b.dataset.dir || b.className)); } } u.scrollTop = 0; return out; }); assert.deepEqual(free, [], "nothing lies over the unit's close and next buttons"); }
      await openItem(page, 21); await page.click("#sheet .ibvPk [data-ibpk]"); await page.waitForSelector("#sheet .ibvPk .on"); const i0 = await at();
      await page.click("#shNext"); await page.waitForSelector("dialog.ask"); assert.match(await page.textContent("dialog.ask"), /รูปที่เลือกไว้ 1 รูป/, "says what is waiting"); assert.equal(await at(), i0);
      await page.click("dialog.ask .n"); await page.waitForSelector("dialog.ask", { state: "detached" }); assert.equal(await page.locator("#sheet .ibvPk .on").count(), 1, "kept after No");
      await page.waitForTimeout(450); await page.click("#shNext"); await page.click("dialog.ask .y"); await page.waitForFunction((i) => document.querySelector("#sheet").dataset.i !== i, i0); await page.waitForTimeout(350);
      await next(); await next(); assert.equal(await asks(), 0, "no question on the items after it");
      /* suggestions: typing sorts the row, a tap leaves every word where it is */
      await page.evaluate(() => itemSheet(2)); await page.waitForSelector("#sheet .jt2 .qtc"); await page.fill("#cmT", ""); await page.locator("#cmT").pressSequentially("น้ำ"); await page.waitForTimeout(100);
      const row = () => page.$$eval("#sheet>form .jt2 .qtc:not([hidden])", (l) => l.map((e) => e.querySelector(".qtl").textContent)), before = await row(); assert.ok(before.length > 1, "two suggestions or more: " + before);
      await page.locator("#sheet>form .jt2 .qtc:not([hidden])").nth(1).click(); assert.equal(await page.inputValue("#cmT"), before[1], "the word tapped"); assert.deepEqual(await row(), before, "the row stays");
      await page.locator("#sheet>form .jt2 .qtc:not([hidden])").nth(1).click(); assert.equal(await page.inputValue("#cmT"), "", "a second tap takes it out"); assert.deepEqual(await row(), before);
      await page.click("#shX"); await page.waitForSelector("#sheet", { state: "hidden" }); assert.equal(await asks(), 0, "nothing left to ask"); assert.deepEqual(errors, []); await ctx?.close?.();
    }
    for (const id of ids) await A("DELETE", "/api/doc/inbox/" + id);
  });

  await check("room check: likely photos stand out and none is picked, and leaving after real checking names what is missing", async () => {
    const put = async (k, v) => assert.equal((await A("PUT", "/api/doc/" + k, v)).status, 200), u = "520";
    for (let n = 0; n < 12; n++) await put(`inbox/lk${n}`, { k: "u" + u, u, f: 5, ph: (await A("POST", "/api/upload?stage=1", new Uint8Array(PNG.buffer), { "content-type": "image/png" })).body.id, at: 1e12 + n * 5000, by: "alice" });
    for (const phone of [true, false]) {
      await put("r2/u520", { b: "-".repeat(29), e: {}, c: false, d: "", by: "x", at: Date.now() });
      const { page, errors, ctx } = await login(ALICE, { phone }), closed = () => page.waitForSelector("#sheet", { state: "hidden" }), out = () => page.waitForFunction(() => !document.body.classList.contains("uopen"));
      const left = () => page.$$eval("#unit button.it[data-i]", (l) => l.filter((e) => /ยังไม่ตรวจ/.test(e.textContent)).length), top = () => page.evaluate(() => scrollTo(0, 0)), shut = async () => { await page.click("#shX"); await closed(); await page.waitForTimeout(300); await top(); };
      const next = async () => { const i = await page.getAttribute("#sheet", "data-i"); await page.click("#shNext"); await page.waitForFunction((i) => document.querySelector("#sheet").dataset.i !== i, i); }, done = async () => { await page.click('#sheet [data-st="1"]'); await page.waitForSelector('#sheet [data-st="1"][aria-pressed="true"]'); };
      await page.evaluate(() => pick("u520")); await page.waitForSelector('#unit button.it[data-i="21"]'); assert.ok(await left() > 20);
      await openItem(page, 21); assert.equal(await page.locator("#sheet .ibvPk .lk").count(), 5, "five likely photos"); assert.equal(await page.locator("#sheet .ibvPk .on").count(), 0, "none is picked");
      await page.click("#sheet .ibvPk .lk"); await page.click('#sheet [data-st="1"]'); await page.waitForSelector("#sheet .ibvPk .dn"); await page.waitForFunction((n) => document.querySelectorAll("#sheet .cmL > *").length === n && document.querySelector("#sheet .cmL > *").querySelectorAll(".ph img").length === 1, phone ? 1 : 2, { timeout: 8000 }); /* one record with the photo; the second round also sees the first */
      await next(); await shut(); await page.click("#back"); await out(); assert.equal(await page.locator("dialog.ask").count(), 0, "one item changed: no question");
      await page.evaluate(() => pick("u520")); await page.waitForSelector('#unit button.it[data-i="21"]'); await openItem(page, 21); for (let n = 0; n < 2; n++) { await next(); await done(); }
      await shut(); const n = await left(); if (phone) await page.goBack(); else await page.click("#back");
      await page.waitForSelector("dialog.ask"); assert.match(await page.textContent("dialog.ask h2"), new RegExp(`520 .*${n} `)); await page.click("dialog.ask .n"); await page.waitForSelector("#sheet #shT"); assert.ok(await page.isVisible("#unit .pu-top"), "stays in the unit");
      await shut(); await page.click("#back"); await page.click("dialog.ask .y"); await out();
      await page.evaluate(() => pick("u520")); await page.waitForSelector("#unit .pu-top"); await page.waitForTimeout(700); await top(); await page.click("#back"); await out(); assert.equal(await page.locator("dialog.ask").count(), 0, "only looking: no question");
      /* the last item checked: nothing left to ask about */
      await page.evaluate(() => pick("u520")); await page.waitForSelector('#unit button.it[data-i="21"]');
      const all = await page.$$eval("#unit button.it[data-i]", (l) => l.filter((e) => /ยังไม่ตรวจ/.test(e.textContent)).map((e) => e.dataset.i)), num = (i) => /^\d+$/.test(i), e = Object.fromEntries(all.slice(1).filter((i) => !num(i)).map((i) => [i, "1"]));
      let bb = "1".repeat(29); if (num(all[0])) bb = bb.slice(0, +all[0]) + "-" + bb.slice(+all[0] + 1); await put("r2/u520", { b: bb, e, c: false, d: "", by: "x", at: Date.now() });
      await page.waitForFunction(() => [...document.querySelectorAll("#unit button.it[data-i]")].filter((e) => /ยังไม่ตรวจ/.test(e.textContent)).length === 1, null, { timeout: 20000 });
      await openItem(page, all[0]);
      await done(); await page.click("#shX"); await closed(); await page.waitForTimeout(300); await top(); await page.click("#back"); await out(); assert.equal(await page.locator("dialog.ask").count(), 0);
      await page.reload(); await page.waitForFunction(() => document.querySelector("#map .fl"), null, { timeout: 30000 }); await page.evaluate(() => pick("u520")); await openItem(page, 21);
      const walk = await page.$$eval("#sheet .ibvAt [data-ibpk] img", (l) => l.map((e) => decodeURIComponent(e.src.split("/").pop()))); const when = new Map([...(await docs("inbox")).filter((x) => x.data?.k === "u520").map((x) => [x.data.ph, x.data.at]), ...(await A("GET", "/api/walk?k=u520")).body.rows.map((x) => [x[1], x[2]])]), ats = walk.map((x) => when.get(x)); assert.ok(ats.every(Boolean)); assert.deepEqual(ats, [...ats].sort((x, y) => x - y), "the walk keeps its order after a reload"); assert.ok(walk.length >= 11);
      assert.deepEqual(errors, []); await ctx?.close?.();
    }
    for (let n = 0; n < 12; n++) await A("DELETE", `/api/doc/inbox/lk${n}`); await A("DELETE", "/api/doc/r2/u520");
  });

  await check("AI reads a unit's photos: answers with a %, confirmed one by one or by area, undone, and nothing is entered by itself", async () => {
    const F = [2701, 2702, 2703, 2704, 2705], K = "u2710", K2 = "u2711", now = Date.now(), pic = await a.page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 64; c.height = 48; c.getContext("2d").fillRect(0, 0, 9, 9); const b = await new Promise((r) => c.toBlob(r, "image/jpeg")); return [...new Uint8Array(await b.arrayBuffer())]; });
    // The five rooms before it agree on items 0-19 (done, to fix or not installed) and not on the rest.
    for (const [n, u] of F.entries()) await A("PUT", "/api/doc/r2/u" + u, { b: [...Array(29).keys()].map((j) => j < 20 ? "1wxw"[j % 4] : "1wxw1"[(j + n) % 5]).join(""), e: {}, c: false, d: "", by: "x", at: now - n * 6e4 });
    await A("PUT", "/api/doc/issues/aiw", { k: "u2701", u: "2701", i: 2, st: "open", t: "บานพับหลวม", ph: [], by: "x", at: now });
    for (const k of [K, K2]) { await A("PUT", "/api/doc/r2/" + k, { b: "-".repeat(28) + "1", e: {}, c: false, d: "", by: "x", at: now - 9e7 }); for (let n = 0; n < 3; n++) await A("PUT", `/api/doc/inbox/ai${k}${n}`, { k, u: k.slice(1), f: 27, ph: (await A("POST", "/api/upload?stage=1", new Uint8Array([...pic, n, +k.slice(-1)]), { "content-type": "image/jpeg" })).body.id, at: now + n, up: now, by: "x" }); }
    for (const k of [K, K2]) await A("PUT", "/api/doc/inbox/aix" + k, { k, u: k.slice(1), f: 27, ph: (await A("POST", "/api/upload", new Uint8Array([...pic, 9, 9, +k.slice(-1)]), { "content-type": "image/jpeg" })).body.id, at: now + 5, up: now, by: "x", x: 1, xby: "x", xat: now });
    // The stand-in says what the rooms beside it say (or, without them, that nothing is installed).
    const rec = async (k) => (await docs("issues")).filter((d) => d.data?.k === k).map((d) => ({ id: d.id, ...d.data })), bits = async (k) => (await docs("r2")).find((d) => d.id === k).data.b;
    ai.seen = []; ai.answer = (x) => { const h = (/last rooms: ([1xw ]+)/.exec(x.rest)?.[1] || "").trim().split(" "), c = h[0] || "w"; return c === "x" ? ["x", [2, 1], "ขอบบิ่น <b>"] : [c, [1], ""]; };
    for (const phone of [true, false]) {
      const k = phone ? K : K2, { ctx, page, errors } = phone ? { ...b, ctx: null } : await login(ALICE); page.setDefaultTimeout(8000); if (phone) await fresh(page);
      const row = (i) => page.locator(`#sheet .aiI[data-ak="r:${i}"]`), n = (s) => page.locator("#sheet " + s).count(), quiet = () => page.waitForFunction(() => !document.querySelector("#sheet .aiI.aiWt,#sheet .aiM .spn") && document.querySelector("#sheet .aiI.open"));
      await openUnit(page, k.slice(1)); await page.waitForFunction(() => !document.querySelector("#unit").getAnimations().length); assert.equal(await rec(k).then((l) => l.length), 0);
      ai.wait = 600; await page.click("#unit [data-aigo]"); await page.waitForSelector("#sheet .aiI.aiWt"); await quiet(); ai.wait = 0;
      { const free = await page.locator("#unit button.it.st-0").count(); assert.ok(free >= 20); assert.equal(await n(".aiI"), free, "only the items nobody had checked"); } assert.equal(await bits(k), "-".repeat(28) + "1", "nothing entered by reading"); assert.match(await page.textContent("#sheet h2"), /3/);
      assert.ok(ai.seen.some((q) => q.items.some((x) => /words used: บานพับหลวม/.test(x.rest))), "the team's words go along");
      assert.match(await row(1).locator(".aiP").innerText(), /^99%$/); assert.match(await row(0).locator(".aiP").innerText(), /^94%$/); assert.match(await row(2).innerText(), /ขอบบิ่น <b>/); assert.match(await row(24).innerText(), /ให้คนดู/);
      assert.equal(await page.evaluate(() => { const s = document.querySelector("#sheet"); return s.scrollWidth - s.clientWidth; }), 0);
      // An area's button: its sure answers, never "done", never the orange ones.
      const sec = page.locator("#sheet .aiZ", { has: page.locator('[data-ak="r:1"]') }), want = await sec.locator(".aiI").evaluateAll((l) => l.filter((e) => !e.matches(".see") && !/เสร็จ/.test(e.querySelector("b").textContent)).map((e) => +e.dataset.ak.slice(2)));
      assert.match(await sec.locator("[data-aiall]").innerText(), new RegExp(" " + want.length + " ")); await sec.locator("[data-aiall]").click(); await page.waitForFunction((l) => l.every((i) => document.querySelector(`#sheet .aiI.done[data-ak="r:${i}"]`)), want);
      assert.equal(await n(".aiI.done"), want.length); const L = await until(async () => { const l = await rec(k); return l.length === want.length && l.every((v) => v.ph.length === (v.i === 2 || v.st === "open" ? 2 : 1)) && l; }); assert.ok(L, "each has its record and its photos");
      const x2 = L.find((v) => v.st === "open"), w1 = L.find((v) => v.i === 1); assert.equal(x2.t, "ขอบบิ่น <b>"); assert.deepEqual([w1.st, w1.ev, w1.t], ["note", "w", ""]); const bt = await bits(k); assert.ok(want.every((i) => bt[i] === "1wxw"[i % 4])); assert.equal([...bt].filter((c) => c !== "-").length, want.length + 1);
      // A later teammate's status is never overwritten; one tap on ✓ confirms, a second takes it back with its record.
      await row(0).locator(".aiK").click(); await row(0).locator('.aiK[aria-pressed="true"]').waitFor(); assert.ok(await until(async () => (await bits(k))[0] === "1" && (await rec(k)).some((v) => v.i === 0 && v.ev === "1" && v.ph.length === 1)));
      await row(0).locator(".aiK").click(); await row(0).locator('.aiK[aria-pressed="false"]').waitFor(); assert.ok(await until(async () => (await bits(k))[0] === "-" && !(await rec(k)).some((v) => v.i === 0)), "undone");
      const see = () => page.$$eval("#sheet .aiI.see", (l) => +l.map((e) => e.dataset.ak.slice(2)).find((i) => /^\d+$/.test(i))), oi = await see(); await row(oi).locator(".aiN").click(); await row(oi).locator("textarea").fill("แก้คำเอง"); await row(oi).locator('[data-aist2="x"]').click(); await row(oi).locator('.aiK[aria-pressed="true"]').waitFor();
      assert.ok(await until(async () => (await bits(k))[oi] === "x" && (await rec(k)).some((v) => v.i === oi && v.st === "open" && v.t === "แก้คำเอง")), "corrected by hand");
      // An open row takes other photos: one of the unit's, dropped or picked, and one from the gallery; a row without a photo says so and opens too.
      { const op = await see(), R = row(op), was = await R.locator(".aiPk, .ibvPk button.on").count(); await R.locator(".aiN").click(); await R.locator(".ibvPk button").first().waitFor(); const on = () => R.locator(".ibvPk button.on").count(), had = await on(); assert.ok(had >= 1 && was === 0); assert.ok(await R.locator("[data-aipk]").count() >= 3);
        await R.locator("textarea").fill("รูปเอง"); for (let j = had; j > 0; j--) await R.locator(".ibvPk button.on").first().click(); assert.equal(await on(), 0); assert.equal(await R.locator(".aiTa").count(), 1, "no photo left: an add button, not an empty box");
        await R.locator("[data-aipk]").nth(2).click(); assert.equal(await on(), 1); assert.equal(await R.locator("textarea").inputValue(), "รูปเอง", "the words stay"); assert.equal(await R.locator("img[src*='/api/']").evaluateAll(async (l) => { await Promise.all(l.map((i) => (i.loading = "eager", i.decode().catch(() => {})))); return l.filter((i) => !i.naturalWidth).length; }), 0, "no broken photo");
        // "All" is the unit's whole gallery, extra photos too: picks go both ways, closing it comes back to the row, and an extra photo that is used leaves the extras.
        const xt = "aix" + k; assert.equal(await R.locator(".aiAll").innerText().then((t) => +t.match(/\d+/)[0]), await R.locator("[data-aipk]").count()); await R.locator(".aiAll").click(); await page.waitForSelector("#rgW .rgG"); assert.equal(await page.locator("#rgW .rgC.on").count(), 1, "the row's pick is on"); assert.equal(await page.locator("#rgW .rgDl").count(), 0, "picks made beforehand are not offered for deletion"); assert.match(await page.locator("#rgW .rgC", { has: page.locator(`[data-rgk="b:${xt}"]`) }).innerText(), /รูปเพิ่มเติม/);
        await page.click(`#rgW [data-rgk="b:${xt}"]`); if (phone) await page.goBack(); else await page.keyboard.press("Escape"); await page.waitForSelector("#rgW", { state: "detached" }); assert.ok(await page.isVisible("#sheet.aiS")); assert.equal(await on(), 2); assert.ok(await R.locator(`[data-aipk="${xt}"].on`).count()); assert.equal(await R.locator("textarea").inputValue(), "รูปเอง");
        const [fc] = await Promise.all([page.waitForEvent("filechooser"), R.locator(".pht.add", { has: page.locator("#aiP") }).click()]); await fc.setFiles({ name: "g.jpg", mimeType: "image/jpeg", buffer: Buffer.from([...pic, 7, 7, phone ? 1 : 2]) }); await R.locator(".pht:not(.add)").waitFor();
        await page.evaluate(() => aiDraw()); assert.equal(await R.locator(".pht:not(.add)").count(), 1, "a redraw keeps it"); await R.locator('[data-aist2="x"]').click(); await R.locator('.aiK[aria-pressed="true"]').waitFor();
        assert.ok(await until(async () => (await rec(k)).some((v) => v.i === op && v.st === "open" && v.t === "รูปเอง" && v.ph.length === 3 && v.ph.every((f) => !f.startsWith("l-")))), "all three photos are on the record"); assert.ok(await until(async () => !(await docs("inbox")).some((d) => d.id === xt && !d.del)), "no longer an extra photo"); await page.waitForFunction((i) => /3/.test(document.querySelector(`#sheet .aiI[data-ak="r:${i}"] .aiT i`)?.textContent), op); }
      // "Not checked" leaves the item alone; a done row opens its item and ‹ comes back here.
      const o2 = await see(); await row(o2).locator(".aiN").click(); await row(o2).locator('[data-aist2="-"]').click(); await page.waitForSelector(`#sheet .aiI.aiSp[data-ak="r:${o2}"]`); assert.equal((await bits(k))[o2], "-");
      await row(1).locator(".aiN").click(); await page.waitForSelector("#ntF"); await page.click("#shB"); await page.waitForSelector("#sheet.aiS .aiI"); await row(2).locator(".aiT").click(); await page.waitForSelector("#lb"); await page.keyboard.press("Escape"); await page.waitForSelector("#lb", { state: "detached" }); assert.ok(await page.isVisible("#sheet.aiS"));
      const mate = await bits(k), free = [...mate].findIndex((c) => c === "-"); await A("PUT", "/api/doc/r2/" + k, { b: mate.slice(0, free) + "w" + mate.slice(free + 1), e: {}, c: false, d: "", by: "mate", at: Date.now() }); await page.waitForSelector(`#sheet .aiI.done[data-ak="r:${free}"] .aiK:disabled`);
      if (phone) await page.goBack(); else await page.keyboard.press("Escape"); await page.waitForSelector("#sheet", { state: "hidden" }); assert.ok(await page.isVisible("#unit .pu-top")); assert.match(await page.textContent("#unit .aiBar"), /รอยืนยัน/);
      // A failure says so and leaves the answers there are.
      ai.next = [{ status: 401, type: "authentication_error" }]; await A("PUT", `/api/doc/inbox/ainew${k}`, { k, u: k.slice(1), f: 27, ph: (await A("POST", "/api/upload?stage=1", new Uint8Array(pic), { "content-type": "image/jpeg" })).body.id, at: now + 9, up: Date.now(), by: "x" });
      await page.click("#unit .aiBar"); await page.click("#sheet [data-aiagain]"); await page.waitForFunction(() => /คีย์/.test(document.querySelector("#sheet .aiM")?.textContent)); assert.ok(await n(".aiI.open") > 0); ai.next = [];
      if (phone) { assert.equal(await page.locator("#sheet .aiR").count(), 0, "one unit, no strip"); } else { await page.click("#shX"); }
      assert.deepEqual(errors, []); if (phone) await page.click("#shX"); await ctx?.close();
    }
    // Two units with answers: the strip changes the unit, and the page behind follows.
    { const { page } = b; await page.click("#unit .aiBar"); await page.waitForSelector("#sheet .aiR"); assert.ok(await page.evaluate(() => document.querySelector("#sheet .aiZ").offsetWidth > innerWidth * 0.8), "rows take the whole width with the strip too"); await page.click(`#sheet [data-airoom="${K2}"]`); await page.waitForFunction(() => /2711/.test(document.querySelector("#sheet h2").textContent)); await page.click("#shX"); await page.waitForFunction(() => /2711/.test(document.querySelector("#unit .un").textContent)); }
    ai.answer = () => ["w", [1], ""]; for (const u of F) await A("DELETE", "/api/doc/r2/u" + u); for (const k of [K, K2]) { await A("DELETE", "/api/doc/r2/" + k); for (const v of await rec(k)) await A("DELETE", "/api/doc/issues/" + v.id); } await A("DELETE", "/api/doc/issues/aiw");
    for (const d of (await docs("inbox")).filter((d) => [K, K2].includes(d.data?.k))) await A("DELETE", "/api/doc/inbox/" + d.id); await fresh(b.page);
  });

  for (const [n, x] of [["alice", a], ["bob", b]]) assert.deepEqual(x.errors, [], n + " console errors");
}, { ai: true });
