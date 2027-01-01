// All the photos the page lists, as one ZIP, streamed while the photos are fetched (nothing is held in memory).
// The page posts a form (field m = {n: zip name, f: [[photo id, file name], ...]}) so the browser downloads the answer itself.
// Stored, not compressed: photos are JPEGs already. Each entry's sizes and CRC follow its data (flag bit 3).
import { onRequestGet as blob } from "./blob/[id].js";

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (c, b) => { for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return c; };
const le = (...parts) => { const n = parts.reduce((s, [, w]) => s + w, 0), b = new Uint8Array(n), v = new DataView(b.buffer); let o = 0; for (const [x, w] of parts) { w === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x >>> 0, true); o += w; } return b; };
const clean = (s, max) => String(s || "").replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

export async function onRequestPost({ request, env, ctx }) {
  let m;
  try { m = JSON.parse((await request.formData()).get("m")); } catch { return new Response("bad request", { status: 400 }); }
  const files = (Array.isArray(m?.f) ? m.f : []).filter((x) => Array.isArray(x) && typeof x[0] === "string" && x[0].length <= 420).slice(0, 1000);
  if (!files.length) return new Response("no photos", { status: 400 });
  const zipName = (clean(m.n, 80) || "photos") + ".zip";
  const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder();
  const d = new Date(Date.now() + 7 * 3600e3), time = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1), date = ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  const run = async () => {
    const central = [], used = new Set();
    let off = 0;
    for (let j = 0; j < files.length; j++) {
      const [id, n] = files[j];
      const r = await blob({ request, env, params: { id } }).catch(() => null);
      if (!r?.ok) { await r?.body?.cancel(); continue; }
      const ext = (r.headers.get("content-type") || "").includes("png") ? ".png" : ".jpg";
      let base = clean(n, 120) || String(j + 1).padStart(3, "0"), name = base + ext;
      for (let k = 2; used.has(name); k++) name = `${base} (${k})${ext}`;
      used.add(name);
      const nb = enc.encode(name), start = off;
      const head = le([0x04034b50, 4], [20, 2], [0x0808, 2], [0, 2], [time, 2], [date, 2], [0, 4], [0, 4], [0, 4], [nb.length, 2], [0, 2]);
      await w.write(head); await w.write(nb); off += head.length + nb.length;
      let crc = 0xffffffff, size = 0;
      for await (const chunk of r.body) { const b = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk); crc = crc32(crc, b); size += b.length; await w.write(b); }
      crc = (crc ^ 0xffffffff) >>> 0; off += size;
      const desc = le([0x08074b50, 4], [crc, 4], [size, 4], [size, 4]);
      await w.write(desc); off += desc.length;
      central.push([le([0x02014b50, 4], [20, 2], [20, 2], [0x0808, 2], [0, 2], [time, 2], [date, 2], [crc, 4], [size, 4], [size, 4], [nb.length, 2], [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [start, 4]), nb]);
    }
    let cd = 0;
    for (const [h, nb] of central) { await w.write(h); await w.write(nb); cd += h.length + nb.length; }
    await w.write(le([0x06054b50, 4], [0, 2], [0, 2], [central.length, 2], [central.length, 2], [cd, 4], [off, 4], [0, 2]));
    await w.close();
  };
  const p = run().catch((e) => { console.error("zip", e && e.stack || e); return w.abort(e); });
  ctx?.waitUntil(p);
  return new Response(readable, { headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="photos.zip"; filename*=UTF-8''${encodeURIComponent(zipName)}`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
