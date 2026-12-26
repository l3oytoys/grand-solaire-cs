import { json } from "./_shared.js";
// Document numbers, issued by the server so two phones never print the same one: <prefix>-<Buddhist-era year>-<0001...>.
// One counter per doc type and year (docseq), bumped in the same batch that records the number (docno) and its audit row.
// Reprint rule: the same type, sheet (ref) and content (hash) always get the number already issued for them; any change
// of content gets a new number. ref names the sheet: "<unit key>|R<round>" (inspection) or "<contractor>|<floor or *>" (job sheet).
// The prefix is admin-editable in settings/cfg ("pins" / "pjob"); invalid or missing means the default.
const TYPES = { ins: "GS-INS", job: "GS-JOB" };
const REF = /^[\w|*.-]{1,64}$/, HASH = /^[0-9a-z]{1,40}$/, KEY = /^[\w-]{1,64}$/;
export async function onRequestPost({ request, env, user }) {
  let b; try { b = JSON.parse(await request.text()); } catch { return json({ error: "bad body" }, 400); }
  const type = b?.type, list = b?.list;
  if (!TYPES[type] || !Array.isArray(list) || !list.length || list.length > 80) return json({ error: "bad body" }, 400);
  if (!list.every((x) => x && REF.test(x.ref) && HASH.test(x.hash) && (x.k == null || KEY.test(x.k)) && (x.u == null || (typeof x.u === "string" && x.u.length <= 30)))) return json({ error: "bad item" }, 400);
  let prefix = TYPES[type];
  const cfg = await env.DB.prepare("SELECT data FROM docs WHERE col='settings' AND id='cfg' AND del=0").first();
  try { const p = JSON.parse(cfg?.data || "{}")["p" + type]; if (typeof p === "string" && /^[A-Za-z0-9-]{1,20}$/.test(p)) prefix = p; } catch {}
  const at = Date.now(), year = new Date(at + 7 * 36e5).getUTCFullYear() + 543, nos = [];
  for (const x of list) {
    const info = JSON.stringify({ type, ref: x.ref, hash: x.hash, ...(x.k ? { k: x.k } : {}), ...(x.u ? { u: x.u } : {}) });
    const r = await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO docseq (type,year,n) VALUES (?,?,0)").bind(type, year),
      env.DB.prepare("UPDATE docseq SET n=n+1 WHERE type=? AND year=? AND NOT EXISTS (SELECT 1 FROM docno WHERE type=? AND ref=? AND hash=?)").bind(type, year, type, x.ref, x.hash),
      env.DB.prepare("INSERT INTO docno (no,type,ref,hash,at,who) SELECT ? || '-' || ? || '-' || printf('%04d', n),?,?,?,?,? FROM docseq WHERE type=? AND year=? AND changes() > 0").bind(prefix, String(year), type, x.ref, x.hash, at, user.who, type, year),
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT 'docno',no,'issue',?,?,? FROM docno WHERE type=? AND ref=? AND hash=? AND changes() > 0").bind(info, at, user.who, type, x.ref, x.hash),
      env.DB.prepare("SELECT no FROM docno WHERE type=? AND ref=? AND hash=?").bind(type, x.ref, x.hash)]);
    nos.push(r[4].results[0].no);
  }
  return json({ nos });
}
