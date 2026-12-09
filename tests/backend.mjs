// API-level regression checks for the doc write rules and the audit trail. Run by `npm test`.
import assert from "node:assert/strict";
import { suite, check, ALICE, BOB, who } from "./harness.mjs";

suite("backend: doc writes and audit", async ({ session }) => {
  const A = await session(ALICE), B = await session(BOB);
  const audit = async (id) => (await A("GET", "/api/audit?after=0")).body.rows.filter((r) => r.id === id);
  const doc = async (col, id) => (await A("GET", "/api/sync?since=0")).body.docs.find((d) => d.col === col && d.id === id);

  await check("PATCH after DELETE is 404 and leaves no edit row after the delete", async () => {
    const id = "pd" + Date.now();
    assert.equal((await A("PUT", `/api/doc/issues/${id}`, { st: "open", t: "x" })).status, 200);
    assert.equal((await A("DELETE", `/api/doc/issues/${id}`)).status, 200);
    assert.equal((await B("PATCH", `/api/doc/issues/${id}`, { t: "late edit" })).status, 404);
    assert.equal((await B("PATCH", `/api/doc/issues/nosuch${id}`, { t: "late edit" })).status, 404);
    assert.deepEqual((await audit(id)).map((r) => r.op), ["set", "delete"]);
  });

  await check("PATCH racing DELETE: never an edit row after the delete, and the doc stays deleted", async () => {
    for (let n = 0; n < 15; n++) {
      const id = "pr" + n + "x" + Date.now();
      await A("PUT", `/api/doc/issues/${id}`, { st: "open", t: "x" });
      const [p] = await Promise.all([B("PATCH", `/api/doc/issues/${id}`, { t: "edit " + n }), A("DELETE", `/api/doc/issues/${id}`)]);
      const ops = (await audit(id)).map((r) => r.op);
      assert.equal(ops.at(-1), "delete", `run ${n}: ${ops} (patch ${p.status})`);
      assert.equal(ops.length, p.status === 200 ? 3 : 2, `run ${n}: ${ops} (patch ${p.status})`);
      assert.equal((await doc("issues", id)), undefined);
    }
  });

  await check("four PATCHes of different keys at once all land (server merges on the newest copy)", async () => {
    for (let n = 0; n < 15; n++) {
      const id = "pk" + n + "x" + Date.now();
      await A("PUT", `/api/doc/issues/${id}`, { st: "open" });
      await Promise.all([1, 2, 3, 4].map((x) => (x % 2 ? A : B)("PATCH", `/api/doc/issues/${id}`, { ["k" + x]: x })));
      const d = (await doc("issues", id)).data;
      assert.deepEqual([d.k1, d.k2, d.k3, d.k4], [1, 2, 3, 4], `run ${n}`);
    }
  });

  await check("a PATCH from a stale copy (x-base) is 409 with the current doc, and writes no audit row", async () => {
    const id = "ps" + Date.now();
    const at0 = (await A("PUT", `/api/doc/issues/${id}`, { st: "open", ph2: [] }, { "x-base": "0" })).body.at;
    const bob = await B("PATCH", `/api/doc/issues/${id}`, { ph2: ["p_after_bob"] }, { "x-base": String(at0) });
    assert.equal(bob.status, 200);
    const alice = await A("PATCH", `/api/doc/issues/${id}`, { ph2: ["p_after_alice"] }, { "x-base": String(at0) });
    assert.equal(alice.status, 409);
    assert.deepEqual([alice.body.error, alice.body.at, alice.body.data.ph2], ["stale", bob.body.at, ["p_after_bob"]]);
    assert.deepEqual((await audit(id)).map((r) => r.op), ["set", "edit"]);
    assert.equal((await A("PUT", `/api/doc/issues/${id}`, { st: "x" }, { "x-base": String(at0) })).status, 409, "PUT from the stale copy");
    assert.equal((await A("PUT", `/api/doc/issues/${id}`, { st: "x" }, { "x-base": "0" })).status, 409, "PUT that thinks the doc is new");
    assert.equal((await A("PATCH", `/api/doc/issues/${id}`, { a: 1 }, { "x-base": "x" })).status, 400);
  });

  await check("a cs_log PUT sent twice (retry after a lost answer) is 200 both times and stores one record with one audit row", async () => {
    const id = "lretry" + Date.now(), body = { k: "u508", s: "cust", t: "buyer signed", ph: [], at: 1 };
    const r1 = await A("PUT", `/api/doc/cs_log/${id}`, body), r2 = await A("PUT", `/api/doc/cs_log/${id}`, body);
    assert.deepEqual([r1.status, r2.status, r2.body.at], [200, 200, r1.body.at]);
    assert.equal((await A("PUT", `/api/doc/cs_log/${id}`, { ...body, t: "changed" })).status, 409, "a different body is still refused");
    assert.deepEqual((await audit(id)).map((r) => r.op), ["add"]);
  });

  await check("audit who is `name (id)`, so a rename does not hide which account wrote", async () => {
    assert.equal((await A("PUT", "/api/users/bob", { name: ALICE.name })).status, 200);
    const id = "wh" + Date.now();
    await B("PUT", `/api/doc/issues/${id}`, { st: "open" });
    assert.equal((await audit(id))[0].who, `${ALICE.name} (bob)`);
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name })).status, 200);
    assert.equal((await audit("bob")).at(-1).who, who(ALICE));
  });
});
