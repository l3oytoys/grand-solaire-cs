import { json } from "../_shared.js";
import { onRequestGet as full, TG, tgFile } from "../blob/[id].js";
// Small copies (about 240 px) of photos for the photo grids. One is stored next to its photo in R2 as th/<photo id>.
// A photo without one (uploaded before thumbnails existed, or its thumbnail upload failed) is served full size instead.
const ID = /^p[0-9a-z]{6,40}$/;
// Photos in Telegram carry their small copy in the id (t_<full>.<small>); Cloudflare stores nothing for them.
const H = { "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-type": "image/jpeg" };
export async function onRequestGet({ request, env, params }) {
  const id = params.id || "";
  if (TG.test(id) && env.TG_BOT_TOKEN) return tgFile(request, env, id.slice(2).split(".").pop());
  if (!ID.test(id)) return new Response("not found", { status: 404 });
  const o = await env.PHOTOS.get("th/" + id);
  return o ? new Response(o.body, { headers: H }) : full({ request, env, params });
}
// Written once, right after its photo uploads, and never replaced, so nobody can swap the picture shown for another person's photo.
export async function onRequestPut({ request, env, params }) {
  const id = params.id || "";
  if (TG.test(id)) return json({ ok: true });
  if (!ID.test(id)) return json({ error: "bad id" }, 400);
  if ((request.headers.get("content-type") || "").split(";")[0].trim() !== "image/jpeg") return json({ error: "jpeg only" }, 415);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > 200 * 1024) return json({ error: "size" }, 413);
  if (!(await env.PHOTOS.head(id))) return json({ error: "no such photo" }, 404);
  if (await env.PHOTOS.head("th/" + id)) return json({ error: "exists" }, 409);
  await env.PHOTOS.put("th/" + id, buf, { httpMetadata: { contentType: "image/jpeg" } });
  return json({ ok: true });
}
