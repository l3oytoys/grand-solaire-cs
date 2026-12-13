const H = { "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" };
export async function onRequestGet({ request, env, params }) {
  const id = decodeURIComponent(params.id || "");
  if (/^t_[A-Za-z0-9_-]{10,200}(\.[A-Za-z0-9_-]{10,200})?$/.test(id) && env.TG_BOT_TOKEN) {
    const u = new URL(request.url), wantThumb = u.searchParams.has("t") || u.searchParams.get("s") === "t";
    const parts = id.slice(2).split(".");
    const fileId = (wantThumb && parts[1]) ? parts[1] : parts[0];
    const cache = caches.default, key = new Request(new URL("/api/blob/t_" + fileId, request.url).toString());
    const hit = await cache.match(key); if (hit) return hit;
    const g = await (await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(fileId)}`)).json().catch(() => ({}));
    if (!g.ok) return new Response("not found", { status: 404 });
    const f = await fetch(`https://api.telegram.org/file/bot${env.TG_BOT_TOKEN}/${g.result.file_path}`);
    if (!f.ok) return new Response("not found", { status: 404 });
    const res = new Response(f.body, { headers: { ...H, "content-type": "image/jpeg" } });
    await cache.put(key, res.clone()).catch(() => {});
    return res;
  }
  if (!/^p[0-9a-z]{6,40}$/.test(id)) return new Response("not found", { status: 404 });
  const o = await env.PHOTOS.get(id);
  if (!o) return new Response("not found", { status: 404 });
  return new Response(o.body, { headers: { ...H, "content-type": o.httpMetadata?.contentType || "image/jpeg" } });
}
