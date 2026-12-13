// End-to-end smoke test: starts `wrangler dev --local` on a free port with a fresh database, then drives the real UI in Chromium.
// Run with `npm test`. Needs Playwright installed globally (require("playwright")); it never downloads anything.
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(join(tmpdir(), "gs-smoke-")), persist = join(tmp, "state");
const ALICE = { id: "alice", name: "Alice ทดสอบ", pw: "alice-secret-1" }, BOB = { id: "bob", name: "Bob Tester", pw: "bob-secret-2" };
let dev, browser, base;

const step = (m) => console.log("- " + m);
const run = (cmd, args, input) => {
  const r = spawnSync(cmd, args, { cwd: root, input, encoding: "utf8" });
  assert.equal(r.status, 0, `${cmd} ${args.join(" ")} failed:\n${r.stdout}\n${r.stderr}`);
};
const freePort = () => new Promise((res) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => res(port)); }); });
async function startWorker() {
  const port = await freePort();
  base = `http://localhost:${port}`;
  dev = spawn("npx", ["wrangler", "dev", "--local", "--port", String(port), "--persist-to", persist], { cwd: root, detached: true, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("wrangler dev did not start:\n" + log)), 90000);
    const on = (d) => { log += d; if (log.includes("Ready on")) { clearTimeout(t); res(); } };
    dev.stdout.on("data", on); dev.stderr.on("data", on);
    dev.on("exit", () => rej(new Error("wrangler dev exited:\n" + log)));
  });
}
const login = async (u) => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } }), page = await ctx.newPage();
  await page.goto(base + "/");
  await page.fill("#id", u.id); await page.fill("#pw", u.pw); await page.click("button[type=submit]");
  await page.waitForFunction((n) => document.getElementById("who")?.textContent.includes(n), u.name, { timeout: 20000 });
  return { ctx, page };
};

async function main() {
  step("fresh local database, two users (alice is admin)");
  run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--file=schema.sql"]);
  run("node", ["scripts/add-user.mjs", ALICE.id, ALICE.name, "--admin", "--local", "--persist-to", persist], ALICE.pw + "\n");
  run("node", ["scripts/add-user.mjs", BOB.id, BOB.name, "--local", "--persist-to", persist], BOB.pw + "\n");
  await startWorker();
  browser = await chromium.launch();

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
    await page.fill("#fQ", unit);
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

  step("audit rows carry each user's display name");
  const audit = (await (await a.ctx.request.get(base + "/api/audit?after=0")).json()).rows.filter((r) => r.col === "r2");
  assert.deepEqual([...new Set(audit.map((r) => r.who))].sort(), [ALICE.name, BOB.name].sort());
  assert.equal(audit.every((r) => r.who !== ALICE.id && r.who !== BOB.id), true);

  step("/ and /units.json return ETag and 304 Not Modified on repeat fetch");
  for (const p of ["/", "/units.json"]) {
    const r1 = await a.ctx.request.get(base + p), etag = r1.headers()["etag"];
    assert.ok(etag, `ETag on ${p}`);
    assert.equal((await a.ctx.request.get(base + p, { headers: { "if-none-match": etag } })).status(), 304, `304 on ${p}`);
  }

  step("saving a defect with photos closes the sheet immediately while uploads run in the background");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFklEQVR4nGP4z8AARg///4EYAwUAAIPQA/2FuZ1QAAAAAElFTkSuQmCC", "base64");
  await a.page.route("**/api/upload*", async (route) => { await new Promise((r) => setTimeout(r, 600)); await route.continue(); });
  await a.page.click(`#unit button.it[data-i="${open[2]}"]`);
  await a.page.waitForSelector('#sheet button[data-st="x"]');
  await a.page.click('#sheet button[data-st="x"]');
  await a.page.fill("#cmT", "ฉาบผนังต้องแก้ 2 จุด");
  await a.page.setInputFiles("#cmP", [{ name: "a.png", mimeType: "image/png", buffer: png }, { name: "b.png", mimeType: "image/png", buffer: png }]);
  await a.page.click('#ntF button[type="submit"]');
  assert.equal(await a.page.$eval("#sheet", (el) => el.hidden), true, "sheet closes without waiting for photo uploads");
  let issDoc;
  for (let n = 0; n < 80; n++) {
    issDoc = (await (await a.ctx.request.get(base + "/api/sync")).json()).docs.find((x) => x.col === "issues" && x.data?.t === "ฉาบผนังต้องแก้ 2 จุด");
    if (issDoc && issDoc.data.ph?.length === 2 && issDoc.data.ph.every((p) => !p.startsWith("q_"))) break;
    await new Promise((r) => setTimeout(r, 150));
  }
  assert.equal(issDoc?.data?.ph?.length, 2, "both photos uploaded in background and linked to defect");
  await a.page.unroute("**/api/upload*");

  step("alice disables bob in the users panel; bob's next API call is 401 and he lands on the login page");
  await a.page.click("#menu"); await a.page.click("#m-users");
  await a.page.waitForSelector(`[data-u="${BOB.id}"]`);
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
  console.log("PASS");
}

main().then(() => 0, (e) => { console.error("FAIL\n" + (e && e.stack || e)); return 1; }).then(async (code) => {
  await browser?.close().catch(() => {});
  if (dev?.pid) try { process.kill(-dev.pid, "SIGKILL"); } catch {}
  rmSync(tmp, { recursive: true, force: true });
  process.exit(code);
});
