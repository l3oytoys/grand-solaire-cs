// Gives every seeded photo the thumbnail a new upload gets: the same canvas resize and JPEG settings as shrink() in public/index.html
// (long edge 240 px, quality 0.7), made in Chromium and stored with PUT /api/thumb/<id>. usage: node seed-thumbs.mjs <base>
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2];
const cookie = (await fetch(BASE + "/api/login", { method: "POST", body: JSON.stringify({ id: "admin", pw: "pw123456" }) })).headers.get("set-cookie").split(";")[0];
const ids = [...new Set((await (await fetch(BASE + "/api/sync?since=0", { headers: { cookie } })).json()).docs.flatMap(d => [...(d.data?.ph || []), ...(d.data?.ph2 || [])]))];
const b = await chromium.launch(), ctx = await b.newContext(); await ctx.addCookies([{ name: "gs_s", value: cookie.split("=")[1], url: BASE }]);
const p = await ctx.newPage(); await p.goto(BASE + "/favicon.png");
let ok = 0, bytes = 0, errors = 0;
for (const id of ids) {
  const r = await p.evaluate(async id => { const bl = await (await fetch("/api/blob/" + id)).blob(), bm = await createImageBitmap(bl), s = Math.min(1, 240 / Math.max(bm.width, bm.height)), cv = document.createElement("canvas"); cv.width = Math.round(bm.width * s); cv.height = Math.round(bm.height * s); cv.getContext("2d").drawImage(bm, 0, 0, cv.width, cv.height);
    const t = await new Promise(r => cv.toBlob(r, "image/jpeg", .7)); const x = await fetch("/api/thumb/" + id, { method: "PUT", headers: { "content-type": "image/jpeg" }, body: t }); return [x.status, t.size]; }, id);
  if (r[0] === 200) { ok++; bytes += r[1]; } else errors++;
}
console.log(JSON.stringify({ thumbs: ok, errors, avgBytes: Math.round(bytes / ok) }));
await b.close();
