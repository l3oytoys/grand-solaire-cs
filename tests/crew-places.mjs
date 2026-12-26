// One job in several places of a room (owner 2026-12-25 "ให้มันเป็นรายการเดียวไม่แยกห้องค่อยแสดงห้องเอา"): a contractor put both doors of a room into the
// bathroom's door, because the job list had "ประตู" once per area. Now it is one job, and its page has a row per place.
import assert from "node:assert/strict";
import { ALICE, answer } from "./harness.mjs";
export async function crewPlaces({ session, browser, base }) {
  const A = await session(ALICE), now = Date.now(), J = { "content-type": "application/json" }, put = async (p, d) => assert.ok([200, 201].includes((await A("PUT", "/api/doc/" + p, d)).status), p);
  const docs = async () => (await A("GET", "/api/sync?since=0")).body.docs, made = [], add = async (p, d) => { await put(p, d); made.push(p) };
  for (const d of await docs()) if (d.col === "issues" && ["u812", "u816", "u817"].includes(d.data?.k)) await A("DELETE", "/api/doc/issues/" + d.id);
  await add("settings/groups", { list: [{ k: "gpbed", th: "ห้องนอน", en: "Bedroom" }, { k: "gpliv", th: "ห้องนั่งเล่น", en: "Living room" }], rep: ["gpbed"] });
  await add("items_extra/cpdb", { g: "0", th: "ประตู", en: "Door", tr: "do", at: now }); await add("items_extra/cpdr", { g: "gpbed", th: "ประตู", en: "Door", tr: "do", at: now + 1 }); await add("items_extra/cpac", { g: "gpliv", th: "แอร์", en: "Air con", tr: "ac", at: now + 2 });
  await add("settings/crews", { list: [{ k: "plc", n: "ทีมทดสอบหลายที่", items: ["0", "cpdb", "cpdr", "cpac"] }] });
  for (const [u, e] of [["u812", {}], ["u816", { cpdb: "1", cpdr: "1" }], ["u817", { cpdb: "1", cpdr: "w" }]]) await add("r2/" + u, { b: "-".repeat(29), e, c: false, d: "", at: now });
  assert.equal((await A("POST", "/api/crew-accounts", { login: "plctest", name: "ช่างทดสอบหลายที่", tm: "plc", pw: "temp-pass-1x" }, J)).status, 200);
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), errors = []; p.on("pageerror", (e) => errors.push(e.message)); p.setDefaultTimeout(8000);
  await p.goto(base + "/crew"); await p.fill("#login", "plctest"); await p.fill("#pass", "temp-pass-1x"); await p.click("#entry button[type=submit]");
  await p.fill("#newpass", "new-plc-test"); await p.fill("#repeat", "new-plc-test"); await p.click("#entry button[type=submit]"); await p.waitForSelector(".v2 main h1");
  const act = (a, r = "") => `${r}[data-act="${a}"]`, S = "#sheet>.inside ", sent = () => p.waitForFunction(() => !Q.length && !qBusy && !busy, null, { timeout: 12000 }), r2 = async (u) => { await sent(); return (await docs()).find((d) => d.col === "r2" && d.id === u).data.e };
  const settle = () => p.waitForFunction(() => performance.now() - OPENAT > 420 && !sheet.getAnimations({ subtree: true }).some((a) => a.playState === "running" && a.effect.getTiming().iterations !== Infinity)), tap = async (a, r = S) => { await settle(); await p.click(act(a, r)) };
  const set = async (u, i, v, r = S) => { await tap(`jset:${u}:${i}:${v}`, r); await p.waitForSelector(`${r}${act(`jset:${u}:${i}:${v}`)}.on:not(.wait)`) }, shut = async () => { await tap("close", "#sheet .handle "); await p.waitForFunction(() => !sheet.open) };
  const rows = (r = S) => p.$$eval(r + ".ptr", (l) => l.map((e) => [e.querySelector("b").textContent, e.querySelector(".on:not(.nm)")?.dataset.act.split(":")[3] || "", e.classList.contains("act")].join("|"))), notes = (i) => p.evaluate((i) => (NOTES.get("u812|" + i) || []).map((v) => [codeOf(v), bodyOf(v.t), v.ph.length].join("|")), i), row = (u) => p.innerText(`#rapid-${u} .plsum`).then((t) => t.replace(/\s+/g, " ").trim());

  // One entry a name, with its areas; a word from any of them finds it.
  await p.click(act("v2:floor")); await p.evaluate(() => { setF2(8); render() }); await p.click(act("jobpick")); await p.waitForSelector("#sheet .picks");
  const doors = p.locator("#sheet .picks button", { hasText: "ประตู" }); assert.equal(await doors.count(), 1, "ประตู is one job"); assert.match(await doors.innerText(), /ห้องน้ำ · ห้องนอน|ห้องนอน · ห้องน้ำ/);
  await p.fill("#pkq", "ห้องนอน"); assert.ok(await doors.isVisible()); await doors.click(); await p.waitForSelector("#rapid-u812");
  // A row a room: what is left by name, what is done as a count.
  assert.equal(await p.locator("#rapid-u812 button").count(), 1); assert.match(await row("u816"), /^เสร็จ ทั้ง 2 ที่$/); assert.match(await row("u817"), /^ยังไม่ติดตั้ง ห้องนอน เสร็จ 1\/2 ที่$/);

  // Each place saves on its own, on one tap.
  await p.click("#rapid-u812 button"); await p.waitForSelector(S + ".ptr"); const names = (await rows()).map((r) => r.split("|")[0]).sort(); assert.deepEqual(names, ["ห้องนอน", "ห้องน้ำ"]);
  assert.deepEqual(await p.$$eval(S + ".jf input[type=file]", (l) => l.map((e) => (e.getAttribute("capture") || "-") + e.multiple)), ["environmentfalse", "-true"], "the camera and the gallery are both there");
  await set("u812", "cpdb", "1"); await set("u812", "cpdr", "p"); let e = await r2("u812"); assert.deepEqual([e.cpdb, e.cpdr], ["1", "x"]); assert.match(await p.innerText(S + ".plh b"), /1\/2/);
  assert.match(await p.innerText(S + ".dkh"), /ห้องนอน “ติดปัญหา”[\s\S]*บันทึกแล้ว/, "the box says whose note it takes");
  // The words typed for one place stay with it while another is picked, and go to it alone.
  const box = S + "textarea"; await p.fill(box, "บานพับหลวม"); await tap("jpick:u812:cpdb"); assert.equal(await p.inputValue(box), ""); assert.match(await p.innerText(S + ".dkh"), /ห้องน้ำ “เสร็จ”/); assert.equal(await p.locator(S + ".ptr >> text=ยังไม่บันทึก").count(), 1);
  assert.ok((await rows()).some((r) => r === "ห้องน้ำ|1|true"), "picking a place by its name changes no status"); assert.equal(await p.locator(S + act("jsave:u812:cpdb")).isVisible(), false);
  const pic = { name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAKUlEQVR4nO3NoQ0AAAwCMP5/ensBh2lS31wysVnFYrFYLBaLxWKxWFx5Pp2rjeB5c/4AAAAASUVORK5CYII=", "base64") };
  await p.setInputFiles(S + ".jf input[multiple]", [pic, pic]); await p.waitForFunction(() => document.querySelectorAll("#sheet>.inside .dk .thumb").length === 2); await tap("jsave:u812:cpdb"); await sent();
  assert.deepEqual(await notes("cpdb"), ["1||2"], "the photos join the bathroom's done"); assert.deepEqual(await notes("cpdr"), ["p||0"]); await p.waitForFunction(() => /2/.test(document.querySelector('#sheet>.inside [data-act="jpick:u812:cpdb"] u')?.textContent));
  // Left unsaved: the list says so, and the job opens again on that place.
  await shut(); assert.match(await p.innerText("#rapid-u812"), /ยังไม่บันทึก/); await p.click("#rapid-u812 button"); await p.waitForSelector(S + ".ptr"); assert.equal(await p.inputValue(box), "บานพับหลวม"); await tap("jsave:u812:cpdr"); await sent();
  assert.ok((await notes("cpdr")).some((n) => n.includes("บานพับหลวม"))); assert.ok(!(await notes("cpdb")).some((n) => n.includes("บานพับหลวม")));
  // The history is of every place, each note under its place's name; editing one comes back here.
  const h = await p.$$eval(S + ".hc", (l) => l.map((e) => e.querySelector(".plhc").textContent + (e.innerText.includes("บานพับหลวม") ? "*" : ""))); assert.ok(h.includes("ห้องนอน*") && h.includes("ห้องน้ำ"), h.join());
  await settle(); await p.locator(S + ".hc", { hasText: "บานพับหลวม" }).locator('[data-act^="edit:"]').first().click(); await p.fill("#t", "บานพับหลวม 2 ตัว"); await p.click('#sheet [data-act="send"]'); await p.waitForSelector(S + ".ptr"); await p.waitForSelector(S + ".hc >> text=บานพับหลวม 2 ตัว");
  // ‹ › go room by room here, and job by job from a room: the door comes once.
  await tap("jstep:1", "#sheet .jnav "); assert.equal(await p.evaluate(() => focus), "u813"); await tap("jstep:-1", "#sheet .jnav "); assert.equal(await p.evaluate(() => focus), "u812"); await shut();
  await p.evaluate(() => room2("u817")); await p.waitForSelector("#sheet .rhead"); await tap("job:cpdr", "#sheet "); await p.waitForSelector(S + ".ptr"); assert.ok((await rows()).includes("ห้องนอน|w|true"), "it opens on the place that was tapped");
  assert.equal(await p.evaluate(() => { const l = jobList("u817"); return l.length + "/" + new Set(l.map((x) => jobKey(x.split(":")[1]))).size }), "3/3"); await p.keyboard.press("Escape"); await p.waitForSelector("#sheet .rhead"); await p.keyboard.press("Escape"); await p.waitForFunction(() => !sheet.open);
  // Several rooms at once: the question says it is every place of the room.
  await p.click(act("ms2")); await p.click(act("jroom:u817")); const said = await answer(p, () => p.click(act("ms2go"))); assert.match(said, /ทุกที่ในห้อง: .*ห้องนอน/); await p.waitForSelector(".msbar", { state: "detached" }); await sent(); assert.equal(await row("u817").then((t) => /กำลังติดตั้ง ห้องนอน/.test(t)), true, await row("u817"));
  // Search has it once, too.
  await p.click(act("find", ".tools ")); await p.fill("#q2", "ประตู"); assert.equal(await p.locator('#found [data-act^="jobfind:"]').count(), 1); await p.evaluate(() => close(sheet));

  // A computer: a card a room, the same table in the panel, 1-4 for the picked place.
  await p.setViewportSize({ width: 1366, height: 800 }); await p.waitForSelector(".pcb"); assert.equal(await p.locator('.pcb [data-act^="rowopen:u812:"]').count(), 1); await p.click('.pcb [data-act^="rowopen:u812:"]'); await p.waitForSelector(".pcp .ptr");
  await p.click(act("jpick:u812:cpdr", ".pcp ")); await p.keyboard.press("Digit2"); await p.waitForSelector(".pcp " + act("jset:u812:cpdr:g") + ".on:not(.wait)"); assert.equal(await p.textContent(".pct h2"), "812"); assert.ok((await rows(".pcp ")).some((r) => r === "ห้องน้ำ|1|false"));
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector(".pcp").scrollWidth <= document.querySelector(".pcp").clientWidth)); await sent();
  // In English no Thai is left, and a phone 320 px wide has every button inside.
  await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => localStorage.setItem("gsCrewLang", "en")); await p.reload(); await p.waitForSelector("#rapid-u816 button"); assert.doesNotMatch(await p.innerText("main .rapid"), /[\u0e00-\u0e7f]/); await p.click("#rapid-u816 button"); await p.waitForSelector(S + ".ptr"); await settle();
  assert.doesNotMatch(await p.innerText(S), /[\u0e00-\u0e7f]/); assert.ok(await p.$$eval(S + ".ptr button," + S + ".jf>*", (l) => l.every((e) => { const r = e.getBoundingClientRect(); return !r.width || r.left >= 0 && r.right <= innerWidth })));
  assert.deepEqual(errors, []); await p.close(); for (const d of made) await A("DELETE", "/api/doc/" + d);
}
