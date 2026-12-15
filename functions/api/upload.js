import { json } from "./_shared.js";
import { tgChat, saveTgChat } from "./tg.js";
const OK = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"]);
export async function onRequestPost({ request, env, user }) {
  const type = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (!OK.has(type)) return json({ error: "images only" }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 8 * 1024 * 1024) return json({ error: "size" }, 413);
  const rawCap = (new URL(request.url).searchParams.get("cap") || "").trim().slice(0, 600);
  const who = user ? (user.name && user.name !== user.id ? `${user.name} (${user.id})` : (user.name || user.id || "")) : "";
  const bkk = new Date(Date.now() + 7 * 3600000);
  const ts = `${bkk.getUTCDate()}/${bkk.getUTCMonth() + 1}/${bkk.getUTCFullYear() + 543} ${String(bkk.getUTCHours()).padStart(2, "0")}:${String(bkk.getUTCMinutes()).padStart(2, "0")}`;
  const cap = [rawCap, who ? `📷 โดย: ${who} · ${ts}` : ""].filter(Boolean).join("\n").slice(0, 1000);
  const chat = env.TG_BOT_TOKEN ? await tgChat(env) : null;
  if (chat) {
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
      return json({ error: "telegram upload failed" + (d?.description ? ": " + String(d.description).slice(0, 200) : "") }, d?.error_code === 429 ? 429 : 502);
    }
    // The id names the full photo and, after the dot, Telegram's own small copy (320 px) for the photo grids.
    const big = sizes[sizes.length - 1].file_id, small = (sizes.find((z) => Math.max(z.width || 0, z.height || 0) >= 320) || sizes[0]).file_id;
    return json({ id: "t_" + big + (small && small !== big ? "." + small : "") });
  }
  const id = "p" + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  await env.PHOTOS.put(id, buf, { httpMetadata: { contentType: type } });
  return json({ id });
}
// Telegram rate-limits bursts (429 with retry_after): wait and resend instead of failing.
async function sendPhoto(env, chat, buf, type, cap) {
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
