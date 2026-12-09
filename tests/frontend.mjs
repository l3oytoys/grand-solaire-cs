// UI regression checks, driven in Chromium with the iPhone 13 profile. Run by `npm test`.
import assert from "node:assert/strict";
import { suite, check, ALICE, BOB } from "./harness.mjs";
// A 40x30 red PNG, inline so the test needs no image file (the repo ignores *.png).
const PNG = { name: "red.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAKUlEQVR4nO3NoQ0AAAwCMP5/ensBh2lS31wysVnFYrFYLBaLxWKxWFx5Pp2rjeB5c/4AAAAASUVORK5CYII=", "base64") };

suite("frontend: phone UI", async ({ session, login }) => {
  const A = await session(ALICE);
  const docs = async (col) => (await A("GET", "/api/sync?since=0")).body.docs.filter((d) => d.col === col);
  const fresh = async (page) => { await page.reload(); await page.waitForFunction(() => document.querySelector("#map .fl"), null, { timeout: 30000 }); };
  const openUnit = async (page, u) => { if (await page.isVisible("#back")) await page.click("#back"); await page.fill("#fQ", ""); await page.fill("#fQ", u); await page.waitForSelector("#unit .pu-top"); };
  const openItem = async (page, i) => { await page.click(`#unit button.it[data-i="${i}"]`); await page.waitForSelector("#sheet #shT"); };
  const a = await login(ALICE, { phone: true }), b = await login(BOB, { phone: true });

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
    await fresh(page); await openUnit(page, "508"); await page.click("#csAdd"); await page.waitForSelector("#csF");
    const text = "buyer signed handover form " + Date.now();
    await page.fill("#csT", text);
    let first = true;
    await page.route("**/api/doc/cs_log/*", async (route) => {
      if (!first) return route.continue();
      first = false; await route.fetch(); await route.abort("connectionreset"); // the server saved it, the phone never heard back
    });
    await page.click("#csF button.pri");
    await page.waitForFunction(() => /ไม่สำเร็จ|Not saved/.test(document.getElementById("csMsg")?.textContent));
    await page.click("#csF button.pri");
    await page.waitForSelector("#sheet", { state: "hidden" });
    await page.unroute("**/api/doc/cs_log/*");
    assert.equal((await docs("cs_log")).filter((d) => d.data.t === text).length, 1);
  });

  for (const [n, x] of [["alice", a], ["bob", b]]) assert.deepEqual(x.errors, [], n + " console errors");
});
