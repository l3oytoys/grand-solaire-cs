import { json, check, LOCKED } from "../_shared.js";
// Every write is also appended to the audit table (never updated or deleted) so there is a full history.
// "who" is `<display name> (<login id>)` of the signed-in user (authenticate builds it), so a rename or a shared name cannot hide who did it.
// Each audit insert runs in the same batch as its write and only if that write changed a row, so the history never shows a write that did not happen.
const audited = (env, k, op, data, at, who) => env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT ?,?,?,?,?,? WHERE changes() > 0").bind(k.col, k.id, op, data, at, who);
const MAX = 20000;
async function body(request) {
  const t = await request.text();
  if (t.length > MAX) throw new Error("too large");
  const v = JSON.parse(t);
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("bad body");
  return v;
}
// x-base: the doc's `at` this edit is based on (0 = no live doc). null when the header is absent, NaN when it is malformed.
function base(request) {
  const hb = request.headers.get("x-base");
  if (hb === null) return null;
  const b = Number(hb);
  return hb !== "" && Number.isSafeInteger(b) && b >= 0 ? b : NaN;
}
const current = (env, k) => env.DB.prepare("SELECT data,at,del FROM docs WHERE col=? AND id=?").bind(k.col, k.id).first();
const stale = (cur) => json({ error: "stale", at: cur?.at || 0, data: !cur || cur.del ? null : JSON.parse(cur.data) }, 409);

export async function onRequestPut({ request, env, params, user }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  let v; try { v = await body(request); } catch (e) { return json({ error: e.message }, 400); }
  const at = Date.now(), s = JSON.stringify(v);
  if (LOCKED.has(k.col)) {
    // A void is its own add-only record, id "v-<entry id>", that strikes out one entry of the same unit. The entry itself is never
    // changed, so the lock holds; the id makes one void per entry, and a void cannot be voided.
    const isVoid = v.s === "void" || k.id.startsWith("v-");
    if (isVoid) {
      const t = typeof v.v === "string" && k.id === "v-" + v.v ? await current(env, { col: k.col, id: v.v }) : null, td = t && !t.del ? JSON.parse(t.data) : null;
      if (v.s !== "void" || !td || td.s === "void" || td.k !== v.k) return json({ error: "bad void" }, 400);
    }
    const [w] = await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0)").bind(k.col, k.id, s, at),
      audited(env, k, isVoid ? "void" : "add", s, at, user.who)]);
    if (w.meta.changes) return json({ ok: true, at });
    // A retry of a save whose answer was lost sends the same data again: that is the same record, not a change.
    const cur = await current(env, k);
    return cur && cur.data === s ? json({ ok: true, at: cur.at }) : json({ error: "locked" }, 409);
  }
  const b = base(request);
  if (Number.isNaN(b)) return json({ error: "bad base" }, 400);
  if (b !== null) {
    // Write only if the doc is still the version the client based this edit on, else 409 with the current doc.
    // The new `at` is always above the old one, so two writes in one millisecond still get different versions.
    const [w] = await env.DB.batch([
      env.DB.prepare("INSERT INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=MAX(excluded.at, docs.at+1), del=0 WHERE docs.at=? OR (?=0 AND docs.del=1) RETURNING at").bind(k.col, k.id, s, at, b, b),
      audited(env, k, "set", s, at, user.who)]);
    if (w.meta.changes) return json({ ok: true, at: w.results[0].at });
    return stale(await current(env, k));
  }
  // No x-base (an app version from before every write sent one): last write wins.
  const [w] = await env.DB.batch([
    env.DB.prepare("INSERT INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=MAX(excluded.at, docs.at+1), del=0 RETURNING at").bind(k.col, k.id, s, at),
    audited(env, k, "set", s, at, user.who)]);
  return json({ ok: true, at: w.results[0].at });
}
// Merges the body into the live doc. With x-base, only if the doc is still that version (else 409 with the current doc).
// Without it, the merge is retried on the newest copy. A deleted or missing doc is 404 and never gets an "edit" row.
export async function onRequestPatch({ request, env, params, user }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  if (LOCKED.has(k.col)) return json({ error: "locked" }, 409);
  let v; try { v = await body(request); } catch (e) { return json({ error: e.message }, 400); }
  const b = base(request);
  if (Number.isNaN(b)) return json({ error: "bad base" }, 400);
  for (let n = 0; n < 5; n++) {
    const row = await current(env, k);
    if (!row || row.del) return json({ error: "not found" }, 404);
    if (b !== null && row.at !== b) return stale(row);
    const merged = { ...JSON.parse(row.data), ...v };
    const s = JSON.stringify(merged); if (s.length > MAX) return json({ error: "too large" }, 400);
    const at = Math.max(Date.now(), row.at + 1);
    const [w] = await env.DB.batch([
      env.DB.prepare("UPDATE docs SET data=?, at=? WHERE col=? AND id=? AND del=0 AND at=?").bind(s, at, k.col, k.id, row.at),
      audited(env, k, "edit", s, at, user.who)]);
    if (w.meta.changes) return json({ ok: true, at, data: merged });
  }
  return json({ error: "busy" }, 503);
}
// The audit row copies the doc as it was, read inside the same batch as the delete, so it always matches what was deleted.
export async function onRequestDelete({ request, env, params, user }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  if (LOCKED.has(k.col)) return json({ error: "locked" }, 409);
  const at = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT col,id,'delete',data,?,? FROM docs WHERE col=? AND id=? AND del=0").bind(at, user.who, k.col, k.id),
    env.DB.prepare("UPDATE docs SET data='{}', del=1, at=MAX(?, at+1) WHERE col=? AND id=? AND del=0").bind(at, k.col, k.id)]);
  const row = await current(env, k);
  return json({ ok: true, at: row?.at || at });
}
