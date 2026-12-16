import { json } from "./_shared.js";
import { tgChat, saveTgChat } from "./tg.js";
const OK = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"]);
export async function onRequestPost({ request, env, user }) {
  const type = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (!OK.has(type)) return json({ error: "images only" }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 8 * 1024 * 1024) return json({ error: "size" }, 413);
  const q = new URL(request.url).searchParams, rawCap = (q.get("cap") || "").trim().slice(0, 600);
  const who = user ? (user.name && user.name !== user.id ? `${user.name} (${user.id})` : (user.name || user.id || "")) : "";
  const cap = [rawCap, who ? `โดย: ${who}` : ""].filter(Boolean).join("\n").slice(0, 1000);
  // Inbox photos wait in R2 and go to Telegram once, with the caption of the record they end up in (see promote).
  if (q.get("stage") === "1") {
    const id = "p" + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    await env.PHOTOS.put(id, buf, { httpMetadata: { contentType: type }, customMetadata: { stage: "1", who } });
    return json({ id });
  }
  // A phone that timed out sends the same photo again with the same key: answer with the first upload instead of posting twice.
  const key = /^[0-9a-z]{6,24}$/.test(q.get("lid") || "") ? "up/" + q.get("lid") : null;
  if (key) { const got = await doneUpload(env, key); if (got) return json({ id: got }); }
  const chat = env.TG_BOT_TOKEN ? await tgChat(env) : null;
  if (chat) {
    const id = await toTelegram(env, chat, buf, type, cap);
    if (id.error) return json({ error: id.error }, id.status);
    if (key) await env.PHOTOS.put(key, id.id).catch(() => {});
    return json({ id: id.id });
  }
  const id = "p" + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  await env.PHOTOS.put(id, buf, { httpMetadata: { contentType: type } });
  return json({ id });
}
async function doneUpload(env, key) { const o = await env.PHOTOS.get(key).catch(() => null); return o ? (await o.text()) || null : null; }
async function toTelegram(env, chat, buf, type, cap) {
  let d = await sendPhoto(env, chat, buf, type, cap);
    // The group became a supergroup and has a new id: remember it and send again.
    const moved = d?.parameters?.migrate_to_chat_id;
    if (!d.ok && moved) {
      if (!env.TG_CHAT_ID) await saveTgChat(env, String(moved));
      d = await sendPhoto(env, String(moved), buf, type, cap);
    }
    const sizes = d?.result?.photo;
    if (!d.ok || !sizes?.length) {
      console.error("telegram sendPhoto", d?.error_code, d?.description);
      return { error: "telegram upload failed" + (d?.description ? ": " + String(d.description).slice(0, 200) : ""), status: d?.error_code === 429 ? 429 : 502 };
    }
    // The id names the full photo and, after the dot, Telegram's own small copy (320 px) for the photo grids.
    const big = sizes[sizes.length - 1].file_id, small = (sizes.find((z) => Math.max(z.width || 0, z.height || 0) >= 320) || sizes[0]).file_id;
    return { id: "t_" + big + (small && small !== big ? "." + small : "") };
}
const STAGED = /^p[0-9a-z]{6,40}$/;
// POST /api/promote {id, cap}: a staged inbox photo goes to Telegram (once) and leaves R2. Asking again returns the same id.
export async function onPromote({ request, env, user }) {
  const b = await request.json().catch(() => ({}));
  const id = String(b.id || ""), cap0 = String(b.cap || "").slice(0, 600);
  if (!STAGED.test(id)) return json({ error: "bad id" }, 400);
  const done = await doneUpload(env, "pm/" + id);
  if (done) return json({ id: done });
  const o = await env.PHOTOS.get(id);
  if (!o) return json({ error: "not found" }, 404);
  if (o.customMetadata?.stage !== "1") return json({ id });
  const chat = env.TG_BOT_TOKEN ? await tgChat(env) : null;
  // No Telegram group: the photo stays in R2 for good, no longer marked staged, so a later clean-up cannot remove it.
  if (!chat) { await env.PHOTOS.put(id, await o.arrayBuffer(), { httpMetadata: o.httpMetadata }); return json({ id }); }
  const who = o.customMetadata?.who || (user ? user.name || user.id : "");
  const cap = [cap0, who ? `โดย: ${who}` : ""].filter(Boolean).join("\n").slice(0, 1000);
  const r = await toTelegram(env, chat, await o.arrayBuffer(), o.httpMetadata?.contentType || "image/jpeg", cap);
  if (r.error) return json({ error: r.error }, r.status);
  await env.PHOTOS.put("pm/" + id, r.id);
  await env.PHOTOS.delete([id, "th/" + id]);
  return json({ id: r.id });
}
// DELETE /api/stage/<id>: a staged photo thrown away before it was used. Photos already kept (not staged) are never removed here.
export async function onUnstage({ env, id }) {
  if (!STAGED.test(id)) return json({ error: "bad id" }, 400);
  const h = await env.PHOTOS.head(id);
  if (h && h.customMetadata?.stage === "1") await env.PHOTOS.delete([id, "th/" + id]);
  return json({ ok: true });
}
// Captions go to Telegram as plain text (owner: no emoji), whatever the page sent.
export const plainCap = (s) => String(s).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}\u{1F1E6}-\u{1F1FF}]/gu, "").split("\n").map((l) => l.replace(/\s{2,}/g, " ").trim()).filter(Boolean).join("\n");
// Telegram rate-limits bursts (429 with retry_after): wait and resend instead of failing.
async function sendPhoto(env, chat, buf, type, cap) {
  cap = plainCap(cap || "");
  let d = {};
  for (let n = 0; n < 6; n++) {
    const fd = new FormData();
    fd.append("chat_id", chat);
    if (cap) fd.append("caption", cap);
    fd.append("photo", new Blob([buf], { type }), "photo.jpg");
    const r = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendPhoto`, { method: "POST", body: fd });
    d = await r.json().catch(() => ({}));
    if (d.ok || r.status !== 429) break;
    const wait = Math.min(Number(d?.parameters?.retry_after) || 2, 30);
    await new Promise(res => setTimeout(res, wait * 1000 + 300));
  }
  return d;
}
