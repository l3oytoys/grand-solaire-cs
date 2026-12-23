import { json } from "./_shared.js";
// Whose picture stands beside a name, in CS, the crew web and the LINE app alike (owner 2026-12-23 "avatar ไม่แสดงในหลายๆที่").
// A person's picture is the one they uploaded, else the one they uploaded under the same login in the other app, else their
// LINE picture. Owners are "cs:<login>" and "crew:<member id>". It is looked up when shown, never stored with a record.
export const LINE_PIC = /^https:\/\/profile\.line-scdn\.net\/[\w./-]+$/;
const hash = (s) => { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
// The crew apps get this key instead of the owner: it says who is who without giving out LINE ids or CS logins.
export const faceKey = (owner) => hash("face:" + owner);

// src: owner → {up: the owner whose upload it is} or {url}. v changes when any picture does.
export async function faceBook(env) {
  const [ups, crew, acc, users, was] = (await env.DB.batch([
    env.DB.prepare("SELECT owner,length(photo)||substr(photo,-24,12) s FROM profile_photos ORDER BY owner"),
    env.DB.prepare("SELECT id,json_extract(data,'$.pic') pic FROM docs WHERE col='crew' AND del=0 ORDER BY id"),
    env.DB.prepare("SELECT login,member FROM crew_accounts ORDER BY login"),
    env.DB.prepare("SELECT id,name FROM users ORDER BY id"),
    env.DB.prepare("SELECT id,json_extract(data,'$.was') name FROM audit WHERE col='users' AND op='edit' ORDER BY n DESC")])).map((r) => r.results || []);
  const sig = new Map(ups.map((r) => [r.owner, r.s])), src = new Map(ups.map((r) => [r.owner, { up: r.owner }]));
  const line = new Map(crew.filter((r) => LINE_PIC.test(r.pic || "")).map((r) => ["crew:" + r.id, { url: r.pic }]));
  for (const { login, member } of acc) {
    const c = "cs:" + login, w = "crew:" + member;
    if (!sig.has(c) && sig.has(w)) src.set(c, { up: w });
    else if (!sig.has(w) && sig.has(c)) src.set(w, { up: c });
    else if (!sig.has(c) && line.has(w)) src.set(c, line.get(w));
  }
  for (const [o, x] of line) if (!src.has(o)) src.set(o, x);
  // CS records are signed with the display name, which its owner can change: names in use come first, then earlier ones.
  const taken = new Set(users.map((r) => r.id));
  for (const { id, name } of [...users, ...was]) if (name && !taken.has(name)) { taken.add(name); const x = src.get("cs:" + id); if (x) src.set("cs:" + name, x); }
  return { src, v: hash(JSON.stringify([...src].map(([o, x]) => [o, x.url || x.up + sig.get(x.up)]))) };
}
// The pictures of some owners (all without a list), as owner → data URL or LINE URL.
export async function photosOf(env, book, owners = [...book.src.keys()]) {
  const need = [...new Set(owners.map((o) => book.src.get(o)?.up).filter(Boolean))];
  const rows = need.length ? (await env.DB.prepare("SELECT owner,photo FROM profile_photos WHERE owner IN (SELECT value FROM json_each(?))").bind(JSON.stringify(need)).all()).results || [] : [];
  const up = new Map(rows.map((r) => [r.owner, r.photo])), out = new Map();
  for (const o of owners) { const x = book.src.get(o), p = x && (x.url || up.get(x.up)); if (p) out.set(o, p); }
  return out;
}
// GET faces?v=: every picture at once. The page asks again only when v changes, so the browser may keep the answer.
export async function faces(request, env, key = (o) => o) {
  const book = await faceBook(env), p = {};
  for (const [o, x] of await photosOf(env, book)) p[key(o)] = x;
  const r = json({ v: book.v, p });
  if (new URL(request.url).searchParams.get("v") === book.v) r.headers.set("cache-control", "private, max-age=2592000, immutable");
  return r;
}
