// Contractor join requests in Telegram: a new request posts to the photo group with one button per team and a decline
// button; pressing one approves the contractor into that team (or declines) without opening the CS app.
// Telegram calls back /api/tghook, which checks the secret Telegram was given when the hook was set.
import { json } from "./_shared.js";
import { tgChat } from "./tg.js";

const tg = (env, m, b) => fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => null);
const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const secret = (env) => hex("crew-hook:" + env.TG_BOT_TOKEN).then((h) => h.slice(0, 48));

// The hook is set once per URL. If the bot already sends its updates somewhere else, it is left alone and the message
// only links to the CS app.
async function hook(env, origin) {
  const url = origin + "/api/tghook", row = await env.DB.prepare("SELECT data FROM docs WHERE col='_config' AND id='tghook'").first();
  const saved = row ? JSON.parse(row.data) : null;
  if (saved?.url === url) return saved.ok;
  const info = await tg(env, "getWebhookInfo", {}), cur = info?.result?.url || "";
  let ok = false;
  if (!cur || cur === url) ok = !!(await tg(env, "setWebhook", { url, secret_token: await secret(env), allowed_updates: ["callback_query"] }))?.ok;
  await env.DB.prepare("INSERT OR REPLACE INTO docs (col,id,data,at,del) VALUES ('_config','tghook',?,?,1)").bind(JSON.stringify({ url, ok }), Date.now()).run();
  return ok;
}

export async function tgJoin(env, origin, id, u, teams) {
  if (!env.TG_BOT_TOKEN) return;
  const chat = await tgChat(env); if (!chat) return;
  const live = await hook(env, origin).catch(() => false);
  const kb = live ? [...teams.map((t) => [{ text: "✓ อนุมัติเข้า " + t.n, callback_data: `cj|${id}|${t.k}` }]), [{ text: "✗ ปฏิเสธ", callback_data: `cx|${id}` }]] : [];
  kb.push([{ text: "เปิดในเว็บ CS", url: origin + "/" }]);
  await tg(env, "sendMessage", { chat_id: chat, text: `🛠️ ช่างขอเข้าแอปช่าง (LINE)\n${u.name}\n${live ? "กดทีมเพื่ออนุมัติ" : "อนุมัติในเว็บ CS: เมนู > ทีมช่าง LINE"}`, reply_markup: { inline_keyboard: kb } });
}

// Telegram's button presses. Only presses in our own group count, and each is recorded in the audit with the Telegram name.
export async function tgHook(request, env, poke) {
  if (!env.TG_BOT_TOKEN || request.headers.get("x-telegram-bot-api-secret-token") !== await secret(env)) return json({ error: "no" }, 403);
  const q = (await request.json().catch(() => ({}))).callback_query;
  if (!q?.data || !q.message) return json({ ok: true });
  const chat = await tgChat(env), by = `${[q.from?.first_name, q.from?.last_name].filter(Boolean).join(" ").slice(0, 60) || "Telegram"} (Telegram)`;
  const answer = (text) => tg(env, "answerCallbackQuery", { callback_query_id: q.id, text });
  if (String(q.message.chat?.id) !== String(chat)) { await answer("กลุ่มนี้อนุมัติไม่ได้"); return json({ ok: true }); }
  const [op, id, tm] = q.data.split("|"), row = await env.DB.prepare("SELECT data,at FROM docs WHERE col='crew' AND id=? AND del=0").bind(id || "").first();
  const done = (text) => Promise.all([tg(env, "editMessageText", { chat_id: q.message.chat.id, message_id: q.message.message_id, text }), answer(text.split("\n")[0])]);
  if (!row) { await done("คำขอนี้ไม่มีแล้ว (อนุมัติหรือลบไปแล้ว)"); return json({ ok: true }); }
  const m = JSON.parse(row.data), at = Date.now();
  if (op === "cj") {
    const s = await env.DB.prepare("SELECT data FROM docs WHERE col='settings' AND id='crews' AND del=0").first(), team = (s ? JSON.parse(s.data).list || [] : []).find((t) => t && t.k === tm);
    if (!team) { await answer("ไม่พบทีมนี้"); return json({ ok: true }); }
    const d = JSON.stringify({ ...m, tm, ok: true });
    const [w] = await env.DB.batch([
      env.DB.prepare("UPDATE docs SET data=?, at=MAX(?, at+1) WHERE col='crew' AND id=? AND at=? AND del=0").bind(d, at, id, row.at),
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT 'crew',?,'set',?,?,? WHERE changes() > 0").bind(id, d, at, by)]);
    if (!w.meta.changes) { await answer("ลองกดอีกครั้ง"); return json({ ok: true }); }
    await done(`✓ อนุมัติ ${m.n} เข้า ${team.n}\nโดย ${by}`);
  } else if (op === "cx") {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT col,id,'delete',data,?,? FROM docs WHERE col='crew' AND id=? AND del=0").bind(at, by, id),
      env.DB.prepare("UPDATE docs SET data='{}', del=1, at=MAX(?, at+1) WHERE col='crew' AND id=? AND del=0").bind(at, id)]);
    await done(`✗ ปฏิเสธ ${m.n}\nโดย ${by}`);
  }
  poke();
  return json({ ok: true });
}
