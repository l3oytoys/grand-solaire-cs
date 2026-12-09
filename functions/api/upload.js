import { json } from "./_shared.js";
import { tgChat } from "./tg.js";
const OK = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"]);
export async function onRequestPost({ request, env }) {
  const type = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (!OK.has(type)) return json({ error: "images only" }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 8 * 1024 * 1024) return json({ error: "size" }, 413);
  const cap = (new URL(request.url).searchParams.get("cap") || "").slice(0, 200);
  if (env.TG_BOT_TOKEN) {
    const chat = await tgChat(env);
    if (!chat) return json({ error: "telegram chat not found: add the bot to the group and send a message there" }, 503);
    // Telegram rate-limits bursts (429 with retry_after): wait and resend instead of failing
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
    const sizes = d?.result?.photo;
    if (!d.ok || !sizes?.length) return json({ error: "telegram upload failed" }, d?.error_code === 429 ? 429 : 502);
    return json({ id: "t_" + sizes[sizes.length - 1].file_id });
  }
  const id = "p" + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  await env.PHOTOS.put(id, buf, { httpMetadata: { contentType: type } });
  return json({ id });
}
