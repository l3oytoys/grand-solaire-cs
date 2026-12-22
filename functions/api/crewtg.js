// Contractor join requests in Telegram. A new request goes, with one button per team and a decline button, to the
// admins' own Telegram chats (an admin links theirs from the crew web); with none linked yet it goes to the photo group.
// In those chats an admin also adds, moves or takes a contractor out of a team: the buttons under an approved
// contractor, or "ทีม" typed to the bot for the list of contractors.
// Telegram calls back /api/tghook, which checks the secret Telegram was given when the hook was set.
import { json } from "./_shared.js";
import { tgChat } from "./tg.js";

const tg = (env, m, b) => fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => null);
const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const secret = (env) => hex("crew-hook:" + env.TG_BOT_TOKEN).then((h) => h.slice(0, 48));
const cfg = async (env, id) => { const r = await env.DB.prepare("SELECT data FROM docs WHERE col='_config' AND id=?").bind(id).first(); try { return r ? JSON.parse(r.data) : null; } catch { return null; } };
const setCfg = (env, id, d) => env.DB.prepare("INSERT OR REPLACE INTO docs (col,id,data,at,del) VALUES ('_config',?,?,?,1)").bind(id, JSON.stringify(d), Date.now()).run();
const admins = async (env) => (await cfg(env, "tgadm"))?.chats || [];
const teamList = async (env) => { const s = await env.DB.prepare("SELECT data FROM docs WHERE col='settings' AND id='crews' AND del=0").first(); const l = s ? JSON.parse(s.data).list : []; return (Array.isArray(l) ? l : []).filter((t) => t && t.k); };
const teamsOf = (m, list) => [...new Set([m.tm, ...(Array.isArray(m.tms) ? m.tms : [])].filter(Boolean).map(String))].filter((k) => list.some((t) => t.k === k));
const nameOf = (f) => [f?.first_name, f?.last_name].filter(Boolean).join(" ").slice(0, 60) || "Telegram";
// The bot's menu (the "Menu" button in Telegram), shown only in the admins' linked chats.
const MENU = [{ command: "pending", description: "คำขอเข้าแอปช่างที่รออนุมัติ" }, { command: "team", description: "จัดการทีมช่าง: เพิ่ม ย้าย เอาออก" }, { command: "help", description: "วิธีใช้" }];
const HELP = "เมนู (ปุ่ม Menu ข้างช่องพิมพ์)\n/pending คำขอที่รออนุมัติ\n/team รายชื่อช่าง แตะชื่อเพื่อเพิ่ม ย้าย หรือเอาออกจากทีม\nคำขอใหม่จะส่งมาที่แชทนี้เอง กดปุ่มทีมเพื่ออนุมัติ";
const HOOK = 2; // bump when allowed_updates changes, so the hook is set again

// The hook is set once per URL. If the bot already sends its updates somewhere else, it is left alone and the message
// only links to the crew web.
async function hook(env, origin) {
  const url = origin + "/api/tghook", saved = await cfg(env, "tghook");
  if (saved?.url === url && saved.v === HOOK) return saved.ok;
  const info = await tg(env, "getWebhookInfo", {}), cur = info?.result?.url || "";
  let ok = false;
  if (!cur || cur === url) ok = !!(await tg(env, "setWebhook", { url, secret_token: await secret(env), allowed_updates: ["callback_query", "message"] }))?.ok;
  await setCfg(env, "tghook", { url, ok, v: HOOK });
  return ok;
}

// What a request or a contractor looks like in the chat, with its buttons.
function view(id, m, list, origin) {
  if (!m.ok) return {
    text: `ช่างขอเข้าแอปช่าง (LINE)\n${m.n}\nกดทีมเพื่ออนุมัติ`,
    kb: [...list.map((t) => [{ text: "อนุมัติเข้า " + t.n, callback_data: `cj|${id}|${t.k}` }]), [{ text: "ปฏิเสธ", callback_data: `cx|${id}` }], [{ text: "เปิดเว็บช่าง", url: crewUrl(origin) }]],
  };
  const mine = teamsOf(m, list), tn = (k) => list.find((t) => t.k === k)?.n || k;
  return {
    text: `${m.n}\nทีม: ${mine.map(tn).join(", ") || (m.all ? "ดูทุกทีม" : "ไม่มีทีม")}${m.adm ? "\nแอดมินแอปช่าง (เห็นทุกทีม)" : ""}`,
    kb: [...list.map((t) => mine.includes(t.k)
      ? (mine.length > 1 ? [{ text: "ออกจาก " + t.n, callback_data: `cr|${id}|${t.k}` }] : null)
      : [{ text: "+ เพิ่มเข้า " + t.n, callback_data: `ca|${id}|${t.k}` }, { text: "ย้ายไป " + t.n, callback_data: `cv|${id}|${t.k}` }]).filter(Boolean),
    [{ text: "เสร็จ", callback_data: `cd|${id}` }]],
  };
}
const send = (env, chat, v) => tg(env, "sendMessage", { chat_id: chat, text: v.text, reply_markup: { inline_keyboard: v.kb } });

export async function tgJoin(env, origin, id, u, teams) {
  if (!env.TG_BOT_TOKEN) return;
  const own = (await admins(env)).map((c) => c.id), chats = own.length ? own : [await tgChat(env)].filter(Boolean);
  if (!chats.length) return;
  const live = await hook(env, origin).catch(() => false), m = { n: u.name, ok: false };
  const v = live ? view(id, m, teams, origin) : { text: `ช่างขอเข้าแอปช่าง (LINE)\n${u.name}\nอนุมัติในเว็บช่าง: เมนู > จัดการช่าง > รออนุมัติ`, kb: [[{ text: "เปิดเว็บช่าง", url: crewUrl(origin) }]] };
  await Promise.all(chats.map((c) => send(env, c, v)));
}

// The bot's webhook belongs to the CS address (crew-site does not serve /api/tghook), links for people go to the crew web.
const csOrigin = (o) => o.replace("//gs-crew.", "//cs.");
const crewUrl = (o) => o.replace("//cs.aehome.", "//gs-crew.aehome.") + "/crew";

// The crew web (crew app admins): which Telegram chats get the requests, and a one-time link that adds the admin's own chat.
export async function tgAdm(request, env, p) {
  const m = request.method;
  if (p === "/api/tgadm" && m === "GET") {
    const name = env.TG_BOT_TOKEN ? (await tg(env, "getMe", {}).catch(() => null))?.result?.username || "" : "";
    return json({ chats: (await admins(env)).map((c) => ({ id: c.id, n: c.n })), bot: !!env.TG_BOT_TOKEN, name });
  }
  if (p === "/api/tgadm/link" && m === "POST") {
    if (!env.TG_BOT_TOKEN) return json({ error: "no bot" }, 400);
    const me = await tg(env, "getMe", {}), bot = me?.result?.username;
    if (!bot) return json({ error: "bot" }, 502);
    if (!await hook(env, csOrigin(new URL(request.url).origin)).catch(() => false)) return json({ error: "hook" }, 409);
    const code = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await setCfg(env, "tglink", { code, exp: Date.now() + 15 * 60000 });
    return json({ url: `https://t.me/${bot}?start=${code}` });
  }
  if (p.startsWith("/api/tgadm/") && m === "DELETE") {
    const id = decodeURIComponent(p.slice(11));
    await setCfg(env, "tgadm", { chats: (await admins(env)).filter((c) => String(c.id) !== id) });
    await tg(env, "deleteMyCommands", { scope: { type: "chat", chat_id: id } });
    return json({ ok: true });
  }
  return json({ error: "not found" }, 404);
}

// Messages to the bot: "/start <code>" from the crew web link adds that private chat and sets its menu; in an admin chat
// /team (or "ทีม") lists the contractors, /pending only those waiting, /help explains. Anything else, and every message from a chat that is not an admin's, is ignored.
async function message(env, msg, origin) {
  const chat = msg.chat, text = String(msg.text || "").trim();
  if (chat?.type !== "private") return;
  const st = /^\/start\s+(\w+)$/.exec(text);
  if (st) {
    const link = await cfg(env, "tglink");
    if (!link || link.code !== st[1] || link.exp < Date.now()) { await send(env, chat.id, { text: "ลิงก์นี้ใช้ไม่ได้แล้ว ขอลิงก์ใหม่ในเว็บช่าง: เมนู > จัดการช่าง > รออนุมัติ", kb: [] }); return; }
    const list = (await admins(env)).filter((c) => String(c.id) !== String(chat.id));
    await setCfg(env, "tgadm", { chats: [...list, { id: String(chat.id), n: nameOf(msg.from) }] });
    await setCfg(env, "tglink", {});
    await Promise.all([tg(env, "setMyCommands", { commands: MENU, scope: { type: "chat", chat_id: chat.id } }), tg(env, "setChatMenuButton", { chat_id: chat.id, menu_button: { type: "commands" } })]);
    await send(env, chat.id, { text: "ตั้งแล้ว\n" + HELP, kb: [] });
    return;
  }
  if (!(await admins(env)).some((c) => String(c.id) === String(chat.id))) return;
  const cmd = /^\/?([^\s@]+)(@\w+)?$/.exec(text)?.[1].toLowerCase() || "";
  if (cmd === "help" || cmd === "start" || cmd === "เมนู") { await send(env, chat.id, { text: HELP, kb: [] }); return; }
  const pend = cmd === "pending" || cmd === "รออนุมัติ";
  if (pend || ["ทีม", "team", "teams"].includes(cmd)) {
    const r = await env.DB.prepare("SELECT id, data FROM docs WHERE col='crew' AND del=0").all(), rows = (r.results || []).map((x) => [x.id, JSON.parse(x.data)]).filter(([, m]) => m && m.n && (!pend || !m.ok));
    const list = await teamList(env), tn = (m) => m.ok ? teamsOf(m, list).map((k) => list.find((t) => t.k === k).n).join(", ") || (m.all ? "ดูทุกทีม" : "ไม่มีทีม") : "รออนุมัติ";
    rows.sort((a, b) => (a[1].ok === b[1].ok ? 0 : a[1].ok ? 1 : -1) || String(a[1].n).localeCompare(String(b[1].n)));
    await send(env, chat.id, { text: rows.length ? (pend ? "คำขอที่รออนุมัติ แตะชื่อเพื่ออนุมัติ" : "เลือกช่างเพื่อจัดการทีม") : pend ? "ไม่มีคำขอรออนุมัติ" : "ยังไม่มีช่างในแอป", kb: rows.slice(0, 90).map(([id, m]) => [{ text: `${m.n} · ${tn(m)}`.slice(0, 60), callback_data: `cm|${id}` }]) });
  }
}

// Telegram's updates. Button presses count only in an admin's chat or our photo group, and each change is recorded in
// the audit with the Telegram name.
export async function tgHook(request, env, poke) {
  if (!env.TG_BOT_TOKEN || request.headers.get("x-telegram-bot-api-secret-token") !== await secret(env)) return json({ error: "no" }, 403);
  const up = await request.json().catch(() => ({})), origin = new URL(request.url).origin;
  if (up.message) { await message(env, up.message, origin); return json({ ok: true }); }
  const q = up.callback_query;
  if (!q?.data || !q.message) return json({ ok: true });
  const from = String(q.message.chat?.id), by = `${nameOf(q.from)} (Telegram)`;
  const answer = (text) => tg(env, "answerCallbackQuery", { callback_query_id: q.id, text });
  if (!(await admins(env)).some((c) => String(c.id) === from) && from !== String(await tgChat(env))) { await answer("แชทนี้จัดการช่างไม่ได้"); return json({ ok: true }); }
  const [op, id, tm] = q.data.split("|"), row = await env.DB.prepare("SELECT data,at FROM docs WHERE col='crew' AND id=? AND del=0").bind(id || "").first();
  const edit = (v) => tg(env, "editMessageText", { chat_id: q.message.chat.id, message_id: q.message.message_id, text: v.text, reply_markup: { inline_keyboard: v.kb } });
  if (!row) { await Promise.all([edit({ text: "ช่างคนนี้ไม่อยู่ในแอปแล้ว (ปฏิเสธหรือเอาออกแล้ว)", kb: [] }), answer("ไม่มีช่างคนนี้แล้ว")]); return json({ ok: true }); }
  const m = JSON.parse(row.data), list = await teamList(env), team = list.find((t) => t.k === tm), mine = teamsOf(m, list);
  const save = async (d, note) => {
    const at = Date.now(), s = JSON.stringify(d);
    const [w] = await env.DB.batch([
      env.DB.prepare("UPDATE docs SET data=?, at=MAX(?, at+1) WHERE col='crew' AND id=? AND at=? AND del=0").bind(s, at, id, row.at),
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT 'crew',?,'set',?,?,? WHERE changes() > 0").bind(id, s, at, by)]);
    if (!w.meta.changes) { await answer("ลองกดอีกครั้ง"); return; }
    await Promise.all([edit(view(id, d, list, origin)), answer(note)]);
    poke();
  };
  if (op === "cm") { await Promise.all([send(env, from, view(id, m, list, origin)), answer("")]); return json({ ok: true }); }
  if (op === "cd") { const v = view(id, m, list, origin); await Promise.all([edit({ text: v.text, kb: [] }), answer("")]); return json({ ok: true }); }
  if (op === "cx") {
    if (m.ok) { await Promise.all([edit(view(id, m, list, origin)), answer("อนุมัติไปแล้ว")]); return json({ ok: true }); }
    await env.DB.batch([
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT col,id,'delete',data,?,? FROM docs WHERE col='crew' AND id=? AND del=0").bind(Date.now(), by, id),
      env.DB.prepare("UPDATE docs SET data='{}', del=1, at=MAX(?, at+1) WHERE col='crew' AND id=? AND del=0").bind(Date.now(), id)]);
    await Promise.all([edit({ text: `ปฏิเสธ ${m.n}\nโดย ${by}`, kb: [] }), answer("ปฏิเสธแล้ว")]);
    poke();
    return json({ ok: true });
  }
  if (!team) { await answer("ไม่พบทีมนี้"); return json({ ok: true }); }
  if (op === "cj") {
    if (m.ok) { await Promise.all([edit(view(id, m, list, origin)), answer("อนุมัติไปแล้ว")]); return json({ ok: true }); }
    await save({ ...m, tm, tms: [tm], ro: [], ok: true }, `อนุมัติ ${m.n} เข้า ${team.n}`);
  } else if (!m.ok) await answer("ยังไม่ได้อนุมัติ");
  else if (op === "ca") await save({ ...m, tm: mine[0] || tm, tms: [...new Set([...mine, tm])], ro: (Array.isArray(m.ro) ? m.ro : []).filter((k) => k !== tm) }, `เพิ่มเข้า ${team.n}`);
  else if (op === "cv") await save({ ...m, tm, tms: [tm], ro: [] }, `ย้ายไป ${team.n}`);
  else if (op === "cr") {
    const l = mine.filter((k) => k !== tm);
    if (!l.length) await answer("ต้องอยู่อย่างน้อย 1 ทีม");
    else await save({ ...m, tm: l.includes(m.tm) ? m.tm : l[0], tms: l }, `ออกจาก ${team.n}`);
  }
  return json({ ok: true });
}
