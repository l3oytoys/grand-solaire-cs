// Shared test setup: a fresh local database with two users (alice is admin), `wrangler dev --local` on a free port, and Chromium.
// Needs Playwright installed globally (require("playwright")); it never downloads anything.
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
export const pw = createRequire(import.meta.url)("playwright");

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ALICE = { id: "alice", name: "Alice ทดสอบ", pw: "alice-secret-1" }, BOB = { id: "bob", name: "Bob Tester", pw: "bob-secret-2" };
export const who = (u) => `${u.name} (${u.id})`;
export const step = (m) => console.log("- " + m);
// A named check. With KEEP_GOING=1 a failure is printed and the run goes on (to see every check fail on old code); the suite still fails.
let failed = 0;
// ONLY=<text>|<text> runs just the checks whose name contains one of them (for working on one check; never for a full run).
export async function check(name, fn) {
  if (process.env.ONLY && !process.env.ONLY.split("|").some((o) => name.includes(o))) return;
  step(name);
  try { await fn(); } catch (e) { if (!process.env.KEEP_GOING) throw e; failed++; console.log("  FAILED: " + String(e.message).split("\n")[0] + " at " + (/tests\/[\w-]+\.mjs:\d+/.exec(e.stack || "")?.[0] || "?") + " " + (/waiting for .*/.exec(String(e.message))?.[0] || "").slice(0, 120)); }
}
// Does act(), waits for the app's question box (public/profile.txt gsAsk), answers it and returns its words.
// reply: true, false, or the text to type.
export async function answer(page, act, reply = true) {
  const box = page.locator("dialog.ask[open]"), done = act(); await box.waitFor({ timeout: 8000 }); const said = await box.innerText();
  if (typeof reply === "string") await box.locator("input").fill(reply);
  await box.locator(reply === false ? ".askB .n" : ".askB .y").click(); await box.waitFor({ state: "detached" }); await done; return said;
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const run = (cmd, args, input) => {
  const r = spawnSync(cmd, args, { cwd: root, input, encoding: "utf8" });
  assert.equal(r.status, 0, `${cmd} ${args.join(" ")} failed:\n${r.stdout}\n${r.stderr}`);
  return r;
};
const freePort = () => new Promise((res) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => res(port)); }); });

// Runs body(ctx) against a fresh worker and cleans up. Exit code 0 on success, 1 with the stack on failure.
export async function suite(name, body) {
  const tmp = mkdtempSync(join(tmpdir(), "gs-test-")), persist = join(tmp, "state");
  let dev, browser, code = 0;
  try {
    console.log(name);
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--file=schema.sql"]);
    run("node", ["scripts/add-user.mjs", ALICE.id, ALICE.name, "--admin", "--local", "--persist-to", persist], ALICE.pw + "\n");
    run("node", ["scripts/add-user.mjs", BOB.id, BOB.name, "--local", "--persist-to", persist], BOB.pw + "\n");
    // add-user makes each user choose a new password at first sign-in; the test users skip that (tests/frontend.mjs covers it)
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--command", "DELETE FROM pwreset"]);
    const port = await freePort(), base = `http://localhost:${port}`;
    dev = spawn("npx", ["wrangler", "dev", "--local", "--port", String(port), "--persist-to", persist, "--var", "CREW_TEST:1"], { cwd: root, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    let log = "";
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error("wrangler dev did not start:\n" + log)), 90000);
      const on = (d) => { log += d; if (log.includes("Ready on")) { clearTimeout(t); res(); } };
      dev.stdout.on("data", on); dev.stderr.on("data", on);
      dev.on("exit", () => rej(new Error("wrangler dev exited:\n" + log)));
    });
    // Playwright hides scroll bars by itself; a bar that took room on phones went unseen for weeks because of it.
    browser = await pw.chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
    // A signed-in fetch for API-level checks: call(method, path, body, headers) -> { status, body }
    const session = async (u) => {
      const r = await fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id: u.id, pw: u.pw }) });
      assert.equal(r.status, 200, "login " + u.id);
      const cookie = r.headers.get("set-cookie").split(";")[0];
      return async (m, p, b, h = {}) => { const x = await fetch(base + p, { method: m, headers: { cookie, ...h }, body: b == null ? undefined : b instanceof Uint8Array ? b : JSON.stringify(b) }); return { status: x.status, headers: x.headers, body: await x.json().catch(() => null) }; };
    };
    // Signs in through the login page. phone: the iPhone 13 profile (Chromium engine). Collects page errors in .errors.
    const login = async (u, { phone = false } = {}) => {
      const opts = phone ? { ...pw.devices["iPhone 13"] } : { viewport: { width: 1100, height: 900 } };
      delete opts.defaultBrowserType;
      // The team works on Bangkok time; the fix-date counts mix server Bangkok dates with the browser's day.
      opts.timezoneId = "Asia/Bangkok";
      const ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await page.goto(base + "/");
      await page.fill("#id", u.id); await page.fill("#pw", u.pw); await page.click("button[type=submit]");
      await page.waitForFunction(() => document.querySelector("#map .fl"), null, { timeout: 30000 });
      return { ctx, page, errors };
    };
    await body({ base, persist, browser, session, login });
    if (failed) throw new Error(failed + " check(s) failed");
    console.log("PASS");
  } catch (e) {
    console.error("FAIL\n" + (e && e.stack || e)); code = 1;
  } finally {
    await browser?.close().catch(() => {});
    if (dev?.pid) try { process.kill(-dev.pid, "SIGKILL"); } catch {}
    rmSync(tmp, { recursive: true, force: true });
  }
  process.exit(code);
}
