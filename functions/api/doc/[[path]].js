import { json, check, LOCKED } from "../_shared.js";
// Every write is also appended to the audit table (never updated or deleted) so there is a full history.
// "who" is the display name of the signed-in user (the router passes the session's user in).
const audit = (env, k, op, data, at, by) => env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) VALUES (?,?,?,?,?,?)").bind(k.col, k.id, op, data, at, by);
const MAX = 20000;
async function body(request) {
  const t = await request.text();
  if (t.length > MAX) throw new Error("too large");
  const v = JSON.parse(t);
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("bad body");
  return v;
}
export async function onRequestPut({ request, env, params, user }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  let v; try { v = await body(request); } catch (e) { return json({ error: e.message }, 400); }
  const at = Date.now(), s = JSON.stringify(v);
  if (LOCKED.has(k.col)) {
    const r = await env.DB.prepare("INSERT OR IGNORE INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0)").bind(k.col, k.id, s, at).run();
    if (!r.meta.changes) return json({ error: "locked" }, 409);
    await audit(env, k, "add", s, at, user.name).run();
    return json({ ok: true, at });
  }
  // Optional x-base: the doc's `at` this edit is based on (0 = no live doc). Write only if it is still current, else 409 with the current doc.
  const hb = request.headers.get("x-base");
  if (hb !== null) {
    const base = Number(hb);
    if (hb === "" || !Number.isSafeInteger(base) || base < 0) return json({ error: "bad base" }, 400);
    const [w] = await env.DB.batch([
      env.DB.prepare("INSERT INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=excluded.at, del=0 WHERE docs.at=? OR (?=0 AND docs.del=1)").bind(k.col, k.id, s, at, base, base),
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT ?,?,?,?,?,? WHERE changes() > 0").bind(k.col, k.id, "set", s, at, user.name)]);
    if (w.meta.changes) return json({ ok: true, at });
    const cur = await env.DB.prepare("SELECT data,at,del FROM docs WHERE col=? AND id=?").bind(k.col, k.id).first();
    return json({ error: "stale", at: cur ? cur.at : 0, data: cur && !cur.del ? JSON.parse(cur.data) : null }, 409);
  }
  await env.DB.batch([
    env.DB.prepare("INSERT INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=excluded.at, del=0").bind(k.col, k.id, s, at),
    audit(env, k, "set", s, at, user.name)]);
  return json({ ok: true, at });
}
export async function onRequestPatch({ request, env, params, user }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  if (LOCKED.has(k.col)) return json({ error: "locked" }, 409);
  let v; try { v = await body(request); } catch (e) { return json({ error: e.message }, 400); }
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col=? AND id=? AND del=0").bind(k.col, k.id).first();
  if (!row) return json({ error: "not found" }, 404);
  const merged = { ...JSON.parse(row.data), ...v };
  const s = JSON.stringify(merged); if (s.length > MAX) return json({ error: "too large" }, 400);
  const at = Date.now();
  await env.DB.batch([env.DB.prepare("UPDATE docs SET data=?, at=? WHERE col=? AND id=?").bind(s, at, k.col, k.id), audit(env, k, "edit", s, at, user.name)]);
  return json({ ok: true, at, data: merged });
}
export async function onRequestDelete({ request, env, params, user }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  if (LOCKED.has(k.col)) return json({ error: "locked" }, 409);
  const at = Date.now();
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col=? AND id=? AND del=0").bind(k.col, k.id).first();
  if (!row) return json({ ok: true, at });
  await env.DB.batch([env.DB.prepare("UPDATE docs SET data='{}', del=1, at=? WHERE col=? AND id=?").bind(at, k.col, k.id), audit(env, k, "delete", row.data, at, user.name)]);
  return json({ ok: true, at });
}
