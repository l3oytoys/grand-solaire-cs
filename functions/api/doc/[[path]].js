import { json, check, LOCKED } from "../_shared.js";
// Every write is also appended to the audit table (never updated or deleted) so there is a full history.
// "who" is the name the person typed in the app (sent as the x-by header).
const who = (request) => { try { return decodeURIComponent(request.headers.get("x-by") || "").slice(0, 40); } catch { return ""; } };
const audit = (env, k, op, data, at, by) => env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) VALUES (?,?,?,?,?,?)").bind(k.col, k.id, op, data, at, by);
const MAX = 20000;
async function body(request) {
  const t = await request.text();
  if (t.length > MAX) throw new Error("too large");
  const v = JSON.parse(t);
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("bad body");
  return v;
}
export async function onRequestPut({ request, env, params }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  let v; try { v = await body(request); } catch (e) { return json({ error: e.message }, 400); }
  const at = Date.now(), s = JSON.stringify(v);
  if (LOCKED.has(k.col)) {
    const r = await env.DB.prepare("INSERT OR IGNORE INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0)").bind(k.col, k.id, s, at).run();
    if (!r.meta.changes) return json({ error: "locked" }, 409);
    await audit(env, k, "add", s, at, who(request)).run();
    return json({ ok: true, at });
  }
  await env.DB.batch([
    env.DB.prepare("INSERT INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=excluded.at, del=0").bind(k.col, k.id, s, at),
    audit(env, k, "set", s, at, who(request))]);
  return json({ ok: true, at });
}
export async function onRequestPatch({ request, env, params }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  if (LOCKED.has(k.col)) return json({ error: "locked" }, 409);
  let v; try { v = await body(request); } catch (e) { return json({ error: e.message }, 400); }
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col=? AND id=? AND del=0").bind(k.col, k.id).first();
  if (!row) return json({ error: "not found" }, 404);
  const merged = { ...JSON.parse(row.data), ...v };
  const s = JSON.stringify(merged); if (s.length > MAX) return json({ error: "too large" }, 400);
  const at = Date.now();
  await env.DB.batch([env.DB.prepare("UPDATE docs SET data=?, at=? WHERE col=? AND id=?").bind(s, at, k.col, k.id), audit(env, k, "edit", s, at, who(request))]);
  return json({ ok: true, at });
}
export async function onRequestDelete({ request, env, params }) {
  const k = check(params); if (!k) return json({ error: "bad path" }, 400);
  if (LOCKED.has(k.col)) return json({ error: "locked" }, 409);
  const at = Date.now();
  const row = await env.DB.prepare("SELECT data FROM docs WHERE col=? AND id=? AND del=0").bind(k.col, k.id).first();
  if (!row) return json({ ok: true, at });
  await env.DB.batch([env.DB.prepare("UPDATE docs SET data='{}', del=1, at=? WHERE col=? AND id=?").bind(at, k.col, k.id), audit(env, k, "delete", row.data, at, who(request))]);
  return json({ ok: true, at });
}
