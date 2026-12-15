// Telegram photo destination: runs the upload handler in Node against a fake Telegram API and a small in-memory stand-in for D1.
import assert from "node:assert/strict";
import { onRequestPost as upload, onPromote, onUnstage } from "../functions/api/upload.js";
import { step } from "./harness.mjs";

// Just enough of D1 for tg.js: the _config/tg row.
function fakeDB() {
  const rows = new Map();
  return {
    rows,
    prepare(sql) {
      let args = [];
      const st = {
        bind: (...a) => { args = a; return st; },
        first: async () => sql.startsWith("SELECT data FROM docs") ? rows.get("tg") ?? null : null,
        run: async () => { if (sql.startsWith("INSERT OR REPLACE INTO docs")) rows.set("tg", { data: args[0] }); return { meta: { changes: 1 } }; },
      };
      return st;
    },
  };
}
// Fake Telegram: getUpdates returns `updates`; sendPhoto to `dead` answers like an upgraded group.
function fakeTelegram({ updates = [], dead = null, moved = null } = {}) {
  const sent = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes("/getUpdates")) return Response.json({ ok: true, result: updates });
    if (u.includes("/sendPhoto")) {
      const chat = init.body.get("chat_id"); sent.push(chat);
      if (chat === dead) return Response.json({ ok: false, error_code: 400, description: "Bad Request: group chat was upgraded to a supergroup chat", parameters: { migrate_to_chat_id: Number(moved) } }, { status: 400 });
      return Response.json({ ok: true, result: { photo: [{ file_id: "small" }, { file_id: "BIGFILEID_" + chat.replace("-", "m") }] } });
    }
    throw new Error("unexpected fetch " + u);
  };
  return sent;
}
const r2 = () => { const put = []; return { put, PHOTOS: { put: async (id) => put.push(id) } }; };
const post = (env) => upload({ request: new Request("https://x/api/upload?cap=t", { method: "POST", headers: { "content-type": "image/png" }, body: new Uint8Array([1, 2, 3]) }), env });
const savedChat = (db) => db.rows.get("tg") && JSON.parse(db.rows.get("tg").data).chat;

console.log("telegram: photo destination");
step("a group that was upgraded to a supergroup: the new id is saved and the photo is sent again");
{
  const DB = fakeDB(); DB.rows.set("tg", { data: JSON.stringify({ chat: "-100", type: "group" }) });
  const sent = fakeTelegram({ dead: "-100", moved: "-1009999" }), { PHOTOS } = r2();
  const res = await post({ TG_BOT_TOKEN: "x", DB, PHOTOS });
  assert.equal(res.status, 200);
  assert.deepEqual(sent, ["-100", "-1009999"]);
  assert.equal(savedChat(DB), "-1009999");
  assert.match((await res.json()).id, /^t_BIGFILEID_m1009999\.small$/);
}
step("a Telegram error returns Telegram's description");
{
  const DB = fakeDB(); DB.rows.set("tg", { data: JSON.stringify({ chat: "-100", type: "group" }) });
  fakeTelegram({ dead: "-100", moved: "-100" });
  const res = await post({ TG_BOT_TOKEN: "x", DB, PHOTOS: r2().PHOTOS });
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /upgraded to a supergroup/);
}
step("discovery ignores private chats; with no group the photo goes to R2");
{
  const DB = fakeDB(), sent = fakeTelegram({ updates: [{ message: { chat: { id: 555, type: "private" } } }] }), store = r2();
  const res = await post({ TG_BOT_TOKEN: "x", DB, PHOTOS: store.PHOTOS });
  assert.equal(res.status, 200);
  assert.deepEqual(sent, []);
  assert.equal(savedChat(DB), undefined);
  assert.match((await res.json()).id, /^p[0-9a-z]+$/);
  assert.equal(store.put.length, 1);
}
step("a private chat saved by the old version is not used either");
{
  const DB = fakeDB(); DB.rows.set("tg", { data: JSON.stringify({ chat: "555", type: "private" }) });
  const sent = fakeTelegram({ updates: [{ message: { chat: { id: -42, type: "group" } } }, { message: { chat: { id: 555, type: "private" } } }] });
  const res = await post({ TG_BOT_TOKEN: "x", DB, PHOTOS: r2().PHOTOS });
  assert.equal(res.status, 200);
  assert.deepEqual(sent, ["-42"]);
  assert.equal(savedChat(DB), "-42");
}
step("with no group, Telegram is asked again only after a minute");
{
  const DB = fakeDB(); let asked = 0; fakeTelegram();
  const f = globalThis.fetch; globalThis.fetch = async (u, i) => { if (String(u).includes("/getUpdates")) asked++; return f(u, i); };
  for (let n = 0; n < 3; n++) assert.equal((await post({ TG_BOT_TOKEN: "x", DB, PHOTOS: r2().PHOTOS })).status, 200);
  assert.equal(asked, 1);
}
step("caption carries unit details and appends who uploaded the photo for search");
{
  const DB = fakeDB(); DB.rows.set("tg", { data: JSON.stringify({ chat: "-100", type: "group" }) });
  let gotCap = "";
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("/sendPhoto")) {
      gotCap = init.body.get("caption") || "";
      return Response.json({ ok: true, result: { photo: [{ file_id: "s" }, { file_id: "BIG" }] } });
    }
    throw new Error("unexpected " + url);
  };
  const capIn = "🏠 ห้อง 433S (ชั้น 4 · S-A)\n📂 หมวด: ห้องน้ำ 1\n📌 งานต้องแก้ไข · กระเบื้อง\n#ห้อง433S #ชั้น4 #ห้องน้ำ1";
  const res = await upload({
    request: new Request("https://x/api/upload?cap=" + encodeURIComponent(capIn), { method: "POST", headers: { "content-type": "image/jpeg" }, body: new Uint8Array([255, 216, 255]) }),
    env: { TG_BOT_TOKEN: "x", DB, PHOTOS: r2().PHOTOS },
    user: { id: "boy", name: "บอย" },
  });
  assert.equal(res.status, 200);
  assert.match(gotCap, /ห้อง 433S/);
  assert.match(gotCap, /หมวด: ห้องน้ำ 1/);
  assert.match(gotCap, /#ห้อง433S #ชั้น4 #ห้องน้ำ1/);
  assert.equal(gotCap.split("\n").at(-1), "📷 โดย: บอย (boy)");
}
// A fuller R2 stand-in: get/head/delete and custom metadata.
function bucket() {
  const m = new Map();
  const obj = (v) => v && { customMetadata: v.meta, httpMetadata: v.http, text: async () => new TextDecoder().decode(v.body), arrayBuffer: async () => v.body };
  return { m, put: async (k, body, o = {}) => { m.set(k, { body: typeof body === "string" ? new TextEncoder().encode(body) : new Uint8Array(body), meta: o.customMetadata, http: o.httpMetadata }); },
    get: async (k) => obj(m.get(k)), head: async (k) => obj(m.get(k)), delete: async (ks) => { for (const k of [].concat(ks)) m.delete(k); } };
}
step("an inbox photo waits in R2, goes to Telegram once when it is used, and a thrown-away one is removed");
{
  const DB = fakeDB(); DB.rows.set("tg", { data: JSON.stringify({ chat: "-100", type: "supergroup" }) });
  const sent = fakeTelegram(), PHOTOS = bucket(), env = { TG_BOT_TOKEN: "x", DB, PHOTOS }, user = { id: "boy", name: "บอย" };
  const up = async () => (await (await upload({ request: new Request("https://x/api/upload?stage=1&cap=t", { method: "POST", headers: { "content-type": "image/jpeg" }, body: new Uint8Array([9]) }), env, user })).json()).id;
  const a = await up(), b = await up();
  assert.equal(sent.length, 0, "staging sends nothing to Telegram");
  assert.ok(PHOTOS.m.has(a) && PHOTOS.m.get(a).meta.stage === "1");
  const pro = async (id) => (await onPromote({ request: new Request("https://x/api/promote", { method: "POST", body: JSON.stringify({ id, cap: "🏠 ห้อง 911" }) }), env, user })).json();
  const p1 = await pro(a), p2 = await pro(a);
  assert.match(p1.id, /^t_/); assert.equal(p2.id, p1.id, "asking again gives the same Telegram photo");
  assert.equal(sent.length, 1, "sent to Telegram once");
  assert.equal(PHOTOS.m.has(a), false, "the staged copy leaves R2");
  await PHOTOS.put("pkept000001", new Uint8Array([1]));
  await onUnstage({ env, id: "pkept000001" }); await onUnstage({ env, id: b });
  assert.equal(PHOTOS.m.has("pkept000001"), true, "a kept photo is never removed as staged");
  assert.equal(PHOTOS.m.has(b), false, "a thrown-away staged photo is removed");
}
step("a phone that retries an upload with the same key gets the first photo back, not a second Telegram post");
{
  const DB = fakeDB(); DB.rows.set("tg", { data: JSON.stringify({ chat: "-100", type: "supergroup" }) });
  const sent = fakeTelegram(), env = { TG_BOT_TOKEN: "x", DB, PHOTOS: bucket() };
  const go = async () => (await (await upload({ request: new Request("https://x/api/upload?lid=abc123def&cap=t", { method: "POST", headers: { "content-type": "image/jpeg" }, body: new Uint8Array([9]) }), env })).json()).id;
  const x = await go(), y = await go();
  assert.equal(x, y); assert.equal(sent.length, 1);
}
console.log("PASS");
