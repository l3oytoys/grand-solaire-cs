// Telegram photo destination: runs the upload handler in Node against a fake Telegram API and a small in-memory stand-in for D1.
import assert from "node:assert/strict";
import { onRequestPost as upload, onPromote, onUnstage } from "../functions/api/upload.js";
import { step } from "./harness.mjs";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tgJoin, tgHook, tgAdm } from "../functions/api/crewtg.js";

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
  assert.equal(gotCap, "ห้อง 433S (ชั้น 4 · S-A)\nหมวด: ห้องน้ำ 1\nงานต้องแก้ไข · กระเบื้อง\n#ห้อง433S #ชั้น4 #ห้องน้ำ1\nโดย: บอย (boy)", "plain text, no emoji");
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
// Contractor join requests (functions/api/crewtg.js) against the real schema in SQLite, shaped like D1.
function sqliteD1() {
  const db = new DatabaseSync(":memory:"); db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const prepare = (sql) => { let args = []; const st = { bind: (...a) => { args = a; return st; }, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }; return st; };
  return { db, prepare, batch: async (sts) => { const out = []; for (const st of sts) out.push(await st.run()); return out; } };
}
step("join requests go to an admin's own Telegram chat once linked (not the photo group), and the buttons approve, add, move and take out of teams");
{
  const DB = sqliteD1(), calls = [], env = { TG_BOT_TOKEN: "x", TG_CHAT_ID: "-500", DB };
  globalThis.fetch = async (url, init) => {
    const m = String(url).split("/").pop(), b = JSON.parse(init.body); calls.push({ m, b });
    if (m === "getWebhookInfo") return Response.json({ ok: true, result: { url: "" } });
    if (m === "getMe") return Response.json({ ok: true, result: { username: "gsbot" } });
    return Response.json({ ok: true, result: {} });
  };
  const sent = () => calls.filter((c) => c.m === "sendMessage"), last = (m) => calls.filter((c) => c.m === m).at(-1)?.b, buttons = (b) => b.reply_markup.inline_keyboard.flat();
  DB.prepare("INSERT INTO docs VALUES ('settings','crews',?,1,0)").bind(JSON.stringify({ list: [{ k: "a", n: "ทีมเอ" }, { k: "b", n: "ทีมบี" }] })).run();
  DB.prepare("INSERT INTO docs VALUES ('crew','U1',?,1,0)").bind(JSON.stringify({ n: "ช่างหนึ่ง", tm: "", ok: false })).run();
  const teams = [{ k: "a", n: "ทีมเอ" }, { k: "b", n: "ทีมบี" }], o = "https://cs.test", sec = createHash("sha256").update("crew-hook:x").digest("hex").slice(0, 48);
  const hook = (u) => tgHook(new Request(o + "/api/tghook", { method: "POST", headers: { "x-telegram-bot-api-secret-token": sec }, body: JSON.stringify(u) }), env, () => {});
  const msg = (chat, text) => hook({ message: { chat: { id: chat, type: "private" }, from: { first_name: "Ann" }, text } });
  const press = (chat, data) => hook({ callback_query: { id: "q", data, from: { first_name: "Ann" }, message: { chat: { id: chat }, message_id: 1 } } });
  const crew = () => JSON.parse(DB.db.prepare("SELECT data FROM docs WHERE col='crew' AND id='U1'").get().data);
  const adm = (p, m = "GET") => tgAdm(new Request(o + p, { method: m }), env, p).then((r) => r.json());

  await tgJoin(env, o, "U1", { name: "ช่างหนึ่ง" }, teams);
  assert.deepEqual(sent().map((c) => c.b.chat_id), ["-500"], "with no admin chat linked, the request goes to the photo group");
  const { url } = await adm("/api/tgadm/link", "POST"), code = url.split("start=")[1];
  assert.match(url, /^https:\/\/t\.me\/gsbot\?start=\w+$/);
  assert.ok(last("setWebhook").allowed_updates.includes("message"), "the hook now receives messages too");
  await msg(888, "/start wrong");
  assert.deepEqual((await adm("/api/tgadm")).chats, [], "a wrong code links nothing");
  await msg(777, "/start " + code);
  assert.deepEqual((await adm("/api/tgadm")).chats, [{ id: "777", n: "Ann" }]);
  assert.deepEqual([last("setMyCommands").scope, last("setMyCommands").commands.map((c) => c.command)], [{ type: "chat", chat_id: 777 }, ["pending", "team", "help"]], "the admin's chat gets the bot menu");
  await msg(888, "/start " + code);
  assert.equal((await adm("/api/tgadm")).chats.length, 1, "the link works once");
  assert.equal((await adm("/api/tgadm")).name, "gsbot", "the crew web names the bot");
  // Asked from the crew web's own address, the bot still answers to CS: its webhook must not move.
  const before = DB.db.prepare("SELECT data FROM docs WHERE col='_config' AND id='tghook'").get().data, CO = "https://cs.aehome.workers.dev";
  DB.db.prepare("DELETE FROM docs WHERE col='_config' AND id='tghook'").run();
  await tgAdm(new Request("https://gs-crew.aehome.workers.dev/api/crew-web/tgadm/link", { method: "POST" }), env, "/api/tgadm/link");
  assert.equal(last("setWebhook").url, CO + "/api/tghook");
  DB.db.prepare("UPDATE docs SET data=? WHERE col='_config' AND id='tghook'").run(before);
  calls.length = 0;
  await tgJoin(env, o, "U1", { name: "ช่างหนึ่ง" }, teams);
  assert.deepEqual(sent().map((c) => c.b.chat_id), ["777"], "the request goes only to the admin's own chat");
  assert.ok(buttons(sent()[0].b).some((x) => x.callback_data === "cj|U1|a"));
  await msg(777, "/pending");
  assert.ok(buttons(last("sendMessage")).some((x) => x.callback_data === "cm|U1"), "/pending lists the waiting request");
  await press(888, "cj|U1|a");
  assert.equal(crew().ok, false, "a stranger's chat cannot approve");
  await press(777, "cj|U1|a");
  assert.deepEqual([crew().ok, crew().tm, crew().tms], [true, "a", ["a"]]);
  assert.equal(DB.db.prepare("SELECT who FROM audit WHERE id='U1'").get().who, "Ann (Telegram)");
  assert.ok(buttons(last("editMessageText")).some((x) => x.text === "+ เพิ่มเข้า ทีมบี"), "after approval the message offers the other teams");
  await press(777, "ca|U1|b"); assert.deepEqual(crew().tms, ["a", "b"], "add");
  await press(777, "cr|U1|a"); assert.deepEqual([crew().tm, crew().tms], ["b", ["b"]], "leave one of two teams");
  await press(777, "cr|U1|b"); assert.deepEqual(crew().tms, ["b"], "the last team stays");
  await press(777, "cv|U1|a"); assert.deepEqual([crew().tm, crew().tms], ["a", ["a"]], "move");
  await msg(777, "/pending");
  assert.match(last("sendMessage").text, /ไม่มีคำขอรออนุมัติ/, "nothing waits once approved");
  await msg(777, "/team");
  assert.ok(buttons(last("sendMessage")).some((x) => x.callback_data === "cm|U1"), "typing ทีม lists the contractors");
  calls.length = 0; await msg(888, "ทีม"); assert.equal(sent().length, 0, "a stranger gets no list");
  await adm("/api/tgadm/777", "DELETE");
  assert.deepEqual(last("deleteMyCommands").scope, { type: "chat", chat_id: "777" }, "the menu goes with the chat");
  assert.deepEqual((await adm("/api/tgadm")).chats, []);
}
console.log("PASS");
