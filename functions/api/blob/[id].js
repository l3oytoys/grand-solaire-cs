// Photos are private: the browser may keep them (they never change) but shared caches may not. Only the copy put in
// caches.default for Telegram files says public, and that cache is read inside the Worker after the sign-in check.
const H = { "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff" };
export const TG = /^t_[A-Za-z0-9_-]{10,200}(\.[A-Za-z0-9_-]{10,200})?$/;
// A Telegram file, kept in caches.default (read only here, after the sign-in check) so it is fetched from Telegram once per data centre.
export async function tgFile(request, env, fid) {
  const cache = caches.default, key = new Request(new URL("/api/tgfile/" + fid, request.url).toString());
  const hit = await cache.match(key); if (hit) return new Response(hit.body, { headers: { ...H, "content-type": "image/jpeg" } });
  const g = await (await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(fid)}`)).json().catch(() => ({}));
  if (!g.ok) return new Response("not found", { status: 404 });
  const f = await fetch(`https://api.telegram.org/file/bot${env.TG_BOT_TOKEN}/${g.result.file_path}`);
  if (!f.ok) return new Response("not found", { status: 404 });
  const res = new Response(f.body, { headers: { ...H, "content-type": "image/jpeg" } });
  await cache.put(key, new Response(res.clone().body, { headers: { ...H, "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } })).catch(() => {});
  return res;
}
export async function onRequestGet({ request, env, params }) {
  const id = params.id || "";
  if (TG.test(id) && env.TG_BOT_TOKEN) return tgFile(request, env, id.slice(2).split(".")[0]);
  if (!/^p[0-9a-z]{6,40}$/.test(id)) return new Response("not found", { status: 404 });
  const o = await env.PHOTOS.get(id);
  if (!o) return new Response("not found", { status: 404 });
  return new Response(o.body, { headers: { ...H, "content-type": o.httpMetadata?.contentType || "image/jpeg" } });
}
