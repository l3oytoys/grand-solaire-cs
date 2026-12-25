// End-to-end smoke test: starts `wrangler dev --local` on a free port with a fresh database, then drives the real UI in Chromium.
// Run with `npm test`. Needs Playwright installed globally (require("playwright")); it never downloads anything.
import assert from "node:assert/strict";
import { suite, step, ALICE, BOB, who } from "./harness.mjs";
let browser, base;
const login = async (u) => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } }), page = await ctx.newPage();
  await page.goto(base + "/");
  await page.fill("#id", u.id); await page.fill("#pw", u.pw); await page.click("button[type=submit]");
  await page.waitForFunction((n) => document.getElementById("who")?.textContent.includes(n), u.name, { timeout: 20000 });
  return { ctx, page };
};

suite("smoke: fresh local database, two users (alice is admin)", async (t) => {
  ({ browser, base } = t);

  step("signed out: /api/sync and /units.json are 401, / is the login page");
  for (const p of ["/api/sync", "/units.json", "/api/audit", "/api/me"]) assert.equal((await fetch(base + p)).status, 401, p);
  const home = await fetch(base + "/");
  assert.equal(home.status, 200);
  assert.match(await home.text(), /id="f"[^]*id="pw"/, "login form");

  step("wrong password and unknown user are refused with the same answer and no cookie");
  const bad = await fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id: ALICE.id, pw: "nope-nope" }) });
  const nobody = await fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id: "nobody", pw: "nope-nope" }) });
  assert.deepEqual([bad.status, nobody.status], [401, 401]);
  assert.equal(await bad.text(), await nobody.text());
  assert.equal(bad.headers.get("set-cookie"), null);

  step("both users sign in through the login page, in separate browser contexts");
  const a = await login(ALICE), b = await login(BOB);

  step("both open the same unit and tick a different item at the same moment");
  const units = await (await a.ctx.request.get(base + "/units.json")).json();
  const unit = units.find((r) => r[5])[0];
  let held = 0, release;
  const gate = new Promise((r) => (release = r));
  for (const { page } of [a, b]) {
    await page.click("#srch"); await page.fill("#srQ", unit); await page.press("#srQ", "Enter");
    await page.waitForSelector("#unit button.it");
    // hold each user's first checklist save until both are on their way, so both are based on the same copy of the unit
    let first = true;
    await page.route("**/api/doc/r2/*", async (route) => {
      if (first && route.request().method() === "PUT") { first = false; if (++held === 2) release(); await gate; }
      await route.continue();
    });
  }
  const open = await a.page.$$eval("#unit button.it:not(.st-1)", (bs) => bs.slice(0, 3).map((x) => x.dataset.i));
  assert.equal(open.length, 3, "unit has three items not done yet");
  const openItem = async (page, i) => { await page.click(`#unit button.it[data-i="${i}"]`); await page.waitForSelector('#sheet button[data-st="1"]'); };
  await openItem(a.page, open[0]); await openItem(b.page, open[1]);
  const saved = (page) => page.waitForResponse((r) => r.url().includes("/api/doc/r2/") && r.request().method() === "PUT");
  const sent = Promise.all([saved(a.page), saved(b.page)]);
  await Promise.all([a.page.click('#sheet button[data-st="1"]'), b.page.click('#sheet button[data-st="1"]')]);
  await sent;
  // whoever lost the race has to pull the other tick and save again: wait until the server has both
  const r2doc = async () => (await (await a.ctx.request.get(base + "/api/sync")).json()).docs.find((x) => x.col === "r2");
  const both = (d) => d && d.data.b[open[0]] === "1" && d.data.b[open[1]] === "1";
  let doc;
  for (let n = 0; n < 100 && !both(doc = await r2doc()); n++) await new Promise((r) => setTimeout(r, 200));

  step("after a pull both ticks are in /api/sync and both screens show them");
  assert.deepEqual([doc.data.b[open[0]], doc.data.b[open[1]]], ["1", "1"]);
  for (const { page } of [a, b]) {
    await page.click("#shX");
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    for (const i of open.slice(0, 2)) await page.waitForSelector(`#unit button.it[data-i="${i}"].st-1`, { timeout: 20000 });
  }

  step("a defect with photos saves at once; the photos upload afterwards and the defect on the server names them");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFklEQVR4nGP4z8AARg///4EYAwUAAIPQA/2FuZ1QAAAAAElFTkSuQmCC", "base64");
  let letGo, ups = 0;
  const hold = new Promise((r) => (letGo = r));
  await a.page.route("**/api/upload*", async (route) => { ups++; await hold; await route.continue(); });
  await a.page.click(`#unit button.it[data-i="${open[2]}"]`);
  await a.page.click('#sheet button[data-st="x"]');
  await a.page.fill("#cmT", "ฉาบผนังต้องแก้ 2 จุด");
  await a.page.setInputFiles("#cmP", [{ name: "a.png", mimeType: "image/png", buffer: png }, { name: "b.png", mimeType: "image/png", buffer: png }]);
  await a.page.click('#ntF button.pri');
  await a.page.waitForSelector("#svT:not([hidden])", { timeout: 5000 });
  assert.equal(ups <= 1, true, "saved before the photos went up");
  letGo();
  let iss;
  for (let n = 0; n < 100; n++) {
    iss = (await (await a.ctx.request.get(base + "/api/sync")).json()).docs.find((x) => x.col === "issues" && x.data?.t === "ฉาบผนังต้องแก้ 2 จุด");
    if (iss?.data.ph?.length === 2 && iss.data.ph.every((x) => !x.startsWith("l-"))) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.equal(iss?.data.ph?.length, 2, "defect saved with both photos");
  assert.equal(iss.data.ph.some((x) => x.startsWith("l-")), false, "photo ids are the server's, not the phone's");
  await a.page.unroute("**/api/upload*");
  await a.page.click("#shX");

  step("audit rows carry each user's display name and login id");
  const audit = (await (await a.ctx.request.get(base + "/api/audit?after=0")).json()).rows.filter((r) => r.col === "r2");
  assert.deepEqual([...new Set(audit.map((r) => r.who))].sort(), [who(ALICE), who(BOB)].sort());

  step("alice disables bob in the users panel; bob's next API call is 401 and he lands on the login page");
  await a.page.click("#menu"); await a.page.click("#m-users");
  await a.page.waitForSelector(`[data-u="${BOB.id}"]`);
  await a.page.click(`[data-u="${BOB.id}"] .usH`);
  await a.page.click(`[data-u="${BOB.id}"] [data-ua=off]`); await a.page.click(`[data-u="${BOB.id}"] [data-ua=off]`);
  await a.page.waitForFunction((id) => document.querySelector(`[data-u="${id}"]`).textContent.includes("ปิดใช้งาน") && document.querySelector(`[data-u="${id}"] [data-ua=off]`).textContent.includes("เปิดใช้งาน"), BOB.id);
  await openItem(b.page, open[2]);
  const next = b.page.waitForResponse((r) => r.url().includes("/api/doc/"));
  await b.page.click('#sheet button[data-st="1"]');
  assert.equal((await next).status(), 401);
  await b.page.waitForSelector("#f #pw");
  assert.equal((await b.ctx.request.get(base + "/api/sync")).status(), 401);
  const refused = await fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id: BOB.id, pw: BOB.pw }) });
  assert.equal(refused.status, 401, "a disabled user cannot sign in again");

  step("user management is in the audit history, with no password hash, and the history screen describes it");
  const urows = (await (await a.ctx.request.get(base + "/api/audit?after=0")).json()).rows;
  assert.equal(urows.some((r) => r.data.includes("pbkdf2")), false, "no password hash in the audit log");
  const bobRows = urows.filter((r) => r.col === "users" && r.id === BOB.id).map((r) => ({ who: r.who, did: JSON.parse(r.data).did }));
  assert.deepEqual(bobRows, [{ who: "(command line)", did: ["script"] }, { who: who(ALICE), did: ["off"] }]);
  await a.page.click("#shX"); await a.page.click("#menu"); await a.page.click("#m-log");
  await a.page.waitForFunction((n) => document.querySelector("#lgL")?.textContent.includes("ปิดใช้งานผู้ใช้ " + n), BOB.name);

  step("adding a user and resetting a password show a generated temporary password that signs in and must be changed");
  await a.page.click("#shX"); await a.page.click("#menu"); await a.page.click("#m-users");
  await a.page.waitForSelector(`[data-u="${BOB.id}"]`);
  await a.page.click("#usAdd"); await a.page.fill("#usI", "carol"); await a.page.fill("#usN", "Carol");
  const pre = await a.page.inputValue("#usP");
  assert.match(pre, /^[a-z2-9]{8}$/, "the add form comes with a generated password");
  await a.page.click('#usF button[type="submit"]');
  await a.page.waitForFunction((p) => document.querySelector("#usPwV")?.textContent === p, pre);
  const signIn = async (pw) => fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id: "carol", pw }) });
  assert.equal((await signIn(pre)).status, 200, "the shown password signs in");
  await a.page.click('[data-u="carol"] [data-ua=pw]'); await a.page.click('[data-u="carol"] [data-ua=pw]');
  await a.page.waitForFunction((p) => document.querySelector("#usPwV") && document.querySelector("#usPwV").textContent !== p && document.querySelector("#usPw").textContent.includes("carol"), pre);
  const reset = await a.page.textContent("#usPwV");
  assert.equal((await signIn(pre)).status, 401, "the old temporary password stops working");
  const res = await signIn(reset);
  assert.equal(res.status, 200, "the new temporary password signs in");
  const me = await (await fetch(base + "/api/me", { headers: { cookie: res.headers.get("set-cookie").split(";")[0] } })).json();
  assert.equal(me.must, true, "the user must choose a new password");
  assert.equal(me.ro, false, "added with the default access: can edit");

  step("a new user can be added as view only, and the list says so");
  await a.page.click("#usAdd"); await a.page.fill("#usI", "dave"); await a.page.fill("#usN", "Dave"); await a.page.selectOption("#usRole", "ro");
  const pd = await a.page.inputValue("#usP");
  await a.page.click('#usF button[type="submit"]');
  await a.page.waitForSelector('[data-u="dave"]');
  assert.match(await a.page.textContent('[data-u="dave"] .usH'), /ดูอย่างเดียว|View only/);
  assert.match(await a.page.textContent('[data-u="dave"] .usH'), /dave/, "the row shows the sign-in ID");
  const rd = await fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id: "dave", pw: pd }) });
  const md = await (await fetch(base + "/api/me", { headers: { cookie: rd.headers.get("set-cookie").split(";")[0] } })).json();
  assert.equal(md.ro, true, "dave is view only"); assert.equal(md.ai, false, "no key on this server: the photo reader is off");

  step("a user's access can be changed in its row, and the search finds users by name or ID");
  await a.page.click('[data-u="dave"] [data-ua="role"][data-r="edit"]');
  await a.page.waitForFunction(() => /แก้ไขได้|Can edit/.test(document.querySelector('[data-u="dave"] .usRole')?.textContent));
  await a.page.fill("#usQ", "dav");
  await a.page.waitForFunction(() => document.querySelectorAll("#usL [data-u]").length === 1);
});
