import { json } from "./_shared.js";
import { ID_RE, PW_MIN, PW_MAX, hashPassword, auditUser } from "./auth.js";
const mustChange = (env, id) => env.DB.prepare("INSERT OR IGNORE INTO pwreset (id) VALUES (?)").bind(id);
// Admin only (the router checks). Accounts are made here or with scripts/add-user.mjs, never by signing up.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare("SELECT id, name, admin, ro, off, lock, at FROM users ORDER BY id").all();
  const now = Date.now();
  return json({ users: results.map(r => ({ id: r.id, name: r.name, admin: !!r.admin, ro: !r.admin && !!r.ro, off: !!r.off, locked: r.lock > now, at: r.at })) });
}
// Create or update. Turning a user off, or giving them a new password, signs them out everywhere.
// A new account or a password set by an admin must be changed by its owner at the next sign-in (pwreset row).
export async function onRequestPut({ request, env, params, user }) {
  const id = params.id;
  if (!ID_RE.test(id)) return json({ error: "bad id" }, 400);
  let b; try { b = await request.json(); } catch { b = null; }
  if (!b || typeof b !== "object") return json({ error: "bad body" }, 400);
  const name = (typeof b.name === "string" ? b.name : "").trim(), pw = typeof b.pw === "string" ? b.pw : "";
  const admin = b.admin ? 1 : 0, off = b.off ? 1 : 0, ro = !admin && b.ro ? 1 : 0;
  if (!name || name.length > 40 || /[\u0000-\u001f]/.test(name)) return json({ error: "bad name" }, 400);
  if (b.pw != null && (pw.length < PW_MIN || pw.length > PW_MAX)) return json({ error: "short" }, 400);
  if (id === user.id && (off || !admin || ro)) return json({ error: "self" }, 400);
  const row = await env.DB.prepare("SELECT id, name, admin, ro, off FROM users WHERE id = ?").bind(id).first();
  const now = Date.now(), state = { name, admin: !!admin, ro: !!ro, off: !!off };
  if (!row) {
    if (b.pw == null) return json({ error: "short" }, 400);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id, name, pw, admin, ro, off, at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, name, await hashPassword(pw), admin, ro, off, now),
      auditUser(env, id, "add", { ...state, did: ["add"] }, now, user.who),
      mustChange(env, id)]);
    return json({ ok: true, created: true });
  }
  const did = [];
  if (row.name !== name) did.push("rename");
  if (!!row.admin !== !!admin) did.push(admin ? "admin" : "unadmin");
  if (!!row.ro !== !!ro) did.push(ro ? "ro" : "unro");
  if (!!row.off !== !!off) did.push(off ? "off" : "on");
  if (b.pw != null) did.push("reset");
  const st = did.length ? [auditUser(env, id, "edit", { ...state, was: row.name, did }, now, user.who)] : [];
  if (b.pw != null) st.push(env.DB.prepare("UPDATE users SET name = ?, admin = ?, ro = ?, off = ?, pw = ?, fails = 0, lock = 0 WHERE id = ?").bind(name, admin, ro, off, await hashPassword(pw), id), mustChange(env, id));
  else st.push(env.DB.prepare("UPDATE users SET name = ?, admin = ?, ro = ?, off = ? WHERE id = ?").bind(name, admin, ro, off, id));
  if (off || b.pw != null) st.push(env.DB.prepare("DELETE FROM sessions WHERE user = ?").bind(id));
  await env.DB.batch(st);
  return json({ ok: true });
}
