// People management in the crew web (owner 2026-12-21 "ระบบจัดการบุคคลเอาใส่ให้ แอดมินด้วย แล้วไปเอาจาก cs ออกได้"):
// a crew app admin (crew doc adm) sees every contractor, their teams and the join requests, and changes them as the CS
// "ทีมช่าง" sheet did. Every write goes through the doc handlers, so it is audited the same way, under the admin's name.
import { faceBook, photosOf } from "./faces.js";
import { json } from "./_shared.js";
import { onRequestPatch, onRequestDelete, onRequestPut } from "./doc/[[path]].js";
import { catalog, floorList } from "./crew.js";

const str = (v) => typeof v === "string" ? v : "";
const name = (v) => { const n = str(v).trim(); return n && n.length <= 40 && !/[\x00-\x1f]/.test(n) ? n : ""; };
const FL = /^\d+(-\d+)?(,\d+(-\d+)?)*$/;
const read = async (env, col, id) => { const r = await env.DB.prepare("SELECT data,at FROM docs WHERE col=? AND id=? AND del=0").bind(col, id).first(); return r ? { d: JSON.parse(r.data), at: r.at } : null; };
const doc = (handler, env, who, col, id, body, at) => handler({ env, user: { who }, params: { path: [col, id] },
  request: new Request("https://x/api/doc", { method: "POST", headers: at == null ? {} : { "x-base": String(at) }, body: body == null ? undefined : JSON.stringify(body) }) });
// Only the fields the people screen shows; never LINE ids of others' chats or anything about customers.
// photo: see faces.js (owner 2026-12-22 "จัดการช่างยังไม่มีรูป").
const out = ([id, m], pics = new Map()) => ({ photo: pics.get("crew:" + id) || "", id, n: str(m.n), role: m.role === "lead" ? "lead" : "", fl: str(m.fl), tm: str(m.tm), tms: Array.isArray(m.tms) ? m.tms.map(String) : [], ro: Array.isArray(m.ro) ? m.ro.map(String) : [], all: m.all ? 1 : 0, adm: !!m.adm, ok: !!m.ok, web: !!m.web, at: +m.at || 0 });

export async function people(request, env, units, me, who, poke) {
  const crews = await read(env, "settings", "crews"), teams = Array.isArray(crews?.d?.list) ? crews.d.list : [], keys = new Set(teams.map((t) => String(t.k)));
  if (request.method === "GET") {
    const [mem, acc, pho, items, floors] = await Promise.all([
      env.DB.prepare("SELECT id,data,at FROM docs WHERE col='crew' AND del=0").all(),
      env.DB.prepare("SELECT login,member,must FROM crew_accounts a JOIN docs d ON d.col='crew' AND d.id=a.member AND d.del=0 ORDER BY login").all(),
      faceBook(env).then((b) => photosOf(env, b)),
      catalog(env), floorList(env, units)]);
    const members = mem.results.map((r) => [r.id, JSON.parse(r.data), r.at]).filter(([, m]) => m && typeof m === "object").map((x) => ({ ...out(x, pho), rev: x[2] }));
    return json({ me, at: crews?.at ?? 0, teams: teams.map((t) => ({ k: String(t.k), n: str(t.n), items: (t.items || []).map(String), trs: Array.isArray(t.trs) ? t.trs.map(String) : [] })), members, accounts: acc.results, items, floors });
  }
  const b = (await request.json().catch(() => null)) || {}, id = str(b.id);
  const done = (r) => { if (r.ok) poke(); return r.ok ? json({ ok: true }) : r; };
  // at: the version the page was drawn from; two admins saving over each other get 409 instead of losing one's change.
  const stale = (now) => b.at != null && Number(b.at) !== now;
  if (b.op === "teams" || b.op === "teamdel") { if (stale(crews?.at ?? 0)) return json({ error: "changed" }, 409); }
  if (b.op === "teams") {
    // The whole list, as CS saves it; a team keeps any field this screen does not show.
    const known = new Set((await catalog(env)).map((x) => x.i));
    if (!Array.isArray(b.list) || b.list.length > 60) return json({ error: "input" }, 400);
    const seen = new Set(), list = [];
    for (const t of b.list) {
      const k = str(t?.k), n = name(t?.n), its = Array.isArray(t?.items) ? t.items.map(String) : [], trs = Array.isArray(t?.trs) ? t.trs.map(String) : [];
      if (!/^[\w-]{1,40}$/.test(k) || seen.has(k) || !n || its.length > 600 || its.some((i) => !known.has(i) && !teams.some((o) => o.k === k && (o.items || []).map(String).includes(i))) || trs.some((x) => !["el", "pl", "ac"].includes(x))) return json({ error: "input" }, 400);
      seen.add(k);
      list.push({ ...(teams.find((o) => String(o.k) === k) || {}), k, n, items: [...new Set(its)], trs: [...new Set(trs)] });
    }
    if (teams.some((t) => !seen.has(String(t.k)))) return json({ error: "input" }, 400);
    return done(await doc(onRequestPut, env, who, "settings", "crews", { ...(crews?.d || {}), list }, crews?.at ?? 0));
  }
  // Removing a team (owner 2026-12-22 "ทีมลบได้เพิ่มได้"): never the last one, and never while an approved contractor is in it,
  // who would lose the app. An admin works in every team, so their own list does not count. Saved work stays as it is.
  if (b.op === "teamdel") {
    const k = str(b.k);
    if (!keys.has(k)) return json({ error: "missing" }, 404);
    if (teams.length < 2) return json({ error: "last" }, 400);
    const mem = (await env.DB.prepare("SELECT id,data FROM docs WHERE col='crew' AND del=0").all()).results.map((r) => out([r.id, JSON.parse(r.data)]));
    const inIt = mem.filter((m) => m.ok && !m.adm && [m.tm, ...m.tms].includes(k)).map((m) => m.n);
    if (inIt.length) return json({ error: "members", names: inIt }, 400);
    return done(await doc(onRequestPut, env, who, "settings", "crews", { ...crews.d, list: teams.filter((t) => String(t.k) !== k) }, crews.at));
  }
  if (!/^[\w-]{2,60}$/.test(id)) return json({ error: "input" }, 400);
  const cur = await read(env, "crew", id);
  if (!cur) return json({ error: "missing" }, 404);
  if (stale(cur.at)) return json({ error: "changed" }, 409);
  // An admin cannot lock themselves out: no removing their own admin right or their own entry here.
  if (b.op === "del") return id === me ? json({ error: "self" }, 400) : done(await doc(onRequestDelete, env, who, "crew", id));
  if (b.op === "ok") {
    const tm = str(b.tm), patch = tm ? { tm, tms: [tm], ro: [], ok: true } : { ok: true };
    if (!keys.has(tm || str(cur.d.tm))) return json({ error: "team" }, 400);
    return done(await doc(onRequestPatch, env, who, "crew", id, patch, cur.at));
  }
  if (b.op === "save") {
    const n = name(b.n), fl = str(b.fl), tms = Array.isArray(b.tms) ? [...new Set(b.tms.map(String))] : [], ro = Array.isArray(b.ro) ? [...new Set(b.ro.map(String))] : [];
    const role = b.role === "lead" ? "lead" : "", all = b.all ? 1 : 0, adm = !!b.adm;
    if (!n || (fl && !FL.test(fl)) || tms.some((k) => !keys.has(k)) || ro.some((k) => !tms.includes(k))) return json({ error: "input" }, 400);
    if (id === me && !adm) return json({ error: "self" }, 400);
    if (!adm && !all && !tms.length) return json({ error: "team" }, 400);
    if (!adm && role !== "lead" && !tms.some((k) => !ro.includes(k))) return json({ error: "team" }, 400);
    return done(await doc(onRequestPatch, env, who, "crew", id, { n, role, fl, tm: tms[0] || "", tms, ro, all, adm, rt: null }, cur.at));
  }
  return json({ error: "input" }, 400);
}
// A contractor's own name, changed by themself: the same audited write as an admin's edit.
export async function renameMember(env, id, value, who, poke) {
  const n = name(value);
  if (!n) return json({ error: "input" }, 400);
  const r = await doc(onRequestPatch, env, who, "crew", id, { n });
  if (r.ok) poke();
  return r.ok ? json({ ok: true, name: n }) : r;
}
