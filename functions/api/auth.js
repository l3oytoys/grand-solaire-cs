import { json } from "./_shared.js";
// Login: PBKDF2 password hashes, session cookies, lockout. The hashing half is also imported by scripts/add-user.mjs.
export const ID_RE = /^[a-z0-9._-]{2,32}$/;
export const PW_MIN = 6, PW_MAX = 200;
const ITER = 100000; // the Workers maximum
const COOKIE = "gs_s", SESSION_MS = 60 * 864e5, LOCK_AFTER = 5, LOCK_MS = 15 * 60e3;
const enc = new TextEncoder();
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = (u8) => [...u8].map(b => b.toString(16).padStart(2, "0")).join("");
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}
export async function hashPassword(pw) {
  const salt = rand(16);
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await derive(pw, salt, ITER))}`;
}
export async function verifyPassword(pw, stored) {
  const [alg, iter, salt, hash] = String(stored).split("$");
  if (alg !== "pbkdf2" || !(iter > 0 && iter <= ITER) || !salt || !hash) return false;
  const want = unb64(hash), got = await derive(pw, unb64(salt), +iter);
  let diff = want.length ^ got.length;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ (want[i] ?? 0);
  return diff === 0;
}
// Checked for an unknown login id so that it costs the same as a wrong password.
const NOBODY = `pbkdf2$${ITER}$${b64(new Uint8Array(16))}$${b64(new Uint8Array(32))}`;
const sha256 = async (s) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));
const cookieOf = (request) => (request.headers.get("cookie") || "").split(";").map(c => c.trim().split("=")).find(([k]) => k === COOKIE)?.[1] || "";
const setCookie = (v, age) => `${COOKIE}=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;

// The signed-in user for this request, or null: session row exists, is unexpired, and its user is not off.
// `must` is true while the user has to choose a new password (a pwreset row); the router then allows only /api/me and /api/password.
// `who` is what the audit table records: the display name plus the login id, because names can be renamed or shared.
export async function authenticate(request, env) {
  const t = cookieOf(request); if (!t) return null;
  const h = await sha256(t);
  const r = await env.DB.prepare("SELECT u.id, u.name, u.admin, u.ro, EXISTS(SELECT 1 FROM pwreset p WHERE p.id = u.id) AS must FROM sessions s JOIN users u ON u.id = s.user WHERE s.h = ? AND s.exp > ? AND u.off = 0").bind(h, Date.now()).first();
  return r ? { id: r.id, name: r.name, who: `${r.name} (${r.id})`, admin: !!r.admin, ro: !r.admin && !!r.ro, must: !!r.must, h } : null;
}

// Counts the attempt before checking the password, so a burst of parallel guesses cannot get past the limit.
// Returns "ok", "bad" or "locked". Callers answer "locked" exactly like "bad", so the answer never shows which login ids exist.
async function tryPassword(env, u, pw) {
  const now = Date.now();
  if (!u) { await verifyPassword(pw, NOBODY); return "bad"; }
  if (u.lock > now) return "locked";
  // Only the first of a burst clears the lock that ran out, or each parallel guess would start the count again.
  if (u.lock) await env.DB.prepare("UPDATE users SET fails = 0, lock = 0 WHERE id = ? AND lock = ?").bind(u.id, u.lock).run();
  const n = (await env.DB.prepare("UPDATE users SET fails = fails + 1 WHERE id = ? RETURNING fails").bind(u.id).first()).fails;
  if (n > LOCK_AFTER) return "locked";
  if (await verifyPassword(pw, u.pw)) { await env.DB.prepare("UPDATE users SET fails = 0, lock = 0 WHERE id = ?").bind(u.id).run(); return "ok"; }
  if (n >= LOCK_AFTER) await env.DB.prepare("UPDATE users SET lock = ? WHERE id = ?").bind(now + LOCK_MS, u.id).run();
  return "bad";
}
// User-management history goes in the same audit table as data changes (col "users"). Never includes a password or hash.
export const auditUser = (env, id, op, data, at, who) => env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) VALUES ('users',?,?,?,?,?)").bind(id, op, JSON.stringify(data), at, who);
const body = async (request) => { try { const v = await request.json(); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
const str = (v) => typeof v === "string" ? v : "";

export async function login(request, env) {
  const b = await body(request), id = str(b.id).trim().toLowerCase(), pw = str(b.pw);
  const u = ID_RE.test(id) && pw.length <= PW_MAX ? await env.DB.prepare("SELECT id, pw, off, lock FROM users WHERE id = ?").bind(id).first() : null;
  if (await tryPassword(env, u, pw) !== "ok" || u.off) return json({ error: "invalid" }, 401);
  const token = hex(rand(32)), now = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions (h, user, exp) VALUES (?, ?, ?)").bind(await sha256(token), u.id, now + SESSION_MS),
    env.DB.prepare("DELETE FROM sessions WHERE exp < ?").bind(now)]);
  const res = json({ ok: true });
  res.headers.set("set-cookie", setCookie(token, SESSION_MS / 1000));
  return res;
}
export async function logout(request, env) {
  const t = cookieOf(request);
  if (t) await env.DB.prepare("DELETE FROM sessions WHERE h = ?").bind(await sha256(t)).run();
  const res = json({ ok: true });
  res.headers.set("set-cookie", setCookie("", 0));
  return res;
}
// ai: the photo reader has its key (functions/api/airead.js), so the page may offer it.
export const me = ({ user, ai }) => json({ id: user.id, name: user.name, admin: user.admin, ro: user.ro, must: user.must, ai: !!ai });
// A person renames themself; the audit row is the one an admin's rename writes.
export async function changeName({ request, env, user }) {
  const name = str((await body(request)).name).trim();
  if (!name || name.length > 40 || /[\u0000-\u001f]/.test(name)) return json({ error: "bad name" }, 400);
  if (name !== user.name) await env.DB.batch([
    env.DB.prepare("UPDATE users SET name = ? WHERE id = ?").bind(name, user.id),
    auditUser(env, user.id, "edit", { name, was: user.name, did: ["rename"] }, Date.now(), user.who)]);
  return json({ ok: true, name });
}
export async function changePassword({ request, env, user }) {
  const b = await body(request), old = str(b.old), nw = str(b.new);
  if (nw.length < PW_MIN || nw.length > PW_MAX) return json({ error: "short" }, 400);
  if (nw === old) return json({ error: "same" }, 400);
  const u = await env.DB.prepare("SELECT id, pw, off, lock FROM users WHERE id = ?").bind(user.id).first();
  if (await tryPassword(env, u, old.slice(0, PW_MAX)) !== "ok") return json({ error: "invalid" }, 403);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET pw = ? WHERE id = ?").bind(await hashPassword(nw), user.id),
    auditUser(env, user.id, "edit", { name: user.name, did: ["password"] }, now, user.who),
    env.DB.prepare("DELETE FROM sessions WHERE user = ? AND h != ?").bind(user.id, user.h),
    env.DB.prepare("DELETE FROM pwreset WHERE id = ?").bind(user.id)]);
  return json({ ok: true });
}
