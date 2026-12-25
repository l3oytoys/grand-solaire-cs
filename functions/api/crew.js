// The contractor app (LINE LIFF, /liff): a contractor signs in with LINE, an admin approves them into a team, and they
// see only their team's checklist items: unit number, floor, type and status, never customer data.
// "Installed" sets the item to done (r2) and adds a status note (issues) carrying `crew`, which the CS app shows as NEW.
import { LINE_PIC, faceBook, faceKey, faces, photosOf } from "./faces.js";
import { json } from "./_shared.js";
import { onRequestPost as upload } from "./upload.js";
import { onRequestGet as blob } from "./blob/[id].js";
import { onRequestGet as thumb } from "./thumb/[id].js";
import { tgJoin } from "./crewtg.js";
import { onRequestPost as translate } from "./translate.js";

const N = 29, EMPTY = "-".repeat(N);
const ID = /^[0-9A-Za-z_-]{1,64}$/;

// A LINE access token is verified against the LINE Login channel (the one office-v2's LIFF apps live in), then the
// profile is read with it. Tests set CREW_TEST=1 and send "test:<userId>:<name>" instead.
// A verified token is remembered for 10 minutes: in this isolate, and in the data centre's cache (keyed by its hash) for other isolates.
const SEEN = new Map();
const tokKey = async (tok) => "https://crew-auth.invalid/" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok)))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function lineUser(request, env) {
  let tok = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  // A browser cannot set headers on a WebSocket, so the live socket sends the token as a subprotocol "t.<base64url>".
  if (!tok) { const sp = (request.headers.get("sec-websocket-protocol") || "").split(",").map((x) => x.trim()).find((x) => x.startsWith("t.")); if (sp) try { tok = atob(sp.slice(2).replace(/-/g, "+").replace(/_/g, "/")); } catch {} }
  if (!tok || tok.length > 2000) return null;
  if (env.CREW_TEST === "1" && tok.startsWith("test:")) { const [, id, name] = tok.split(":"); return ID.test(id || "") ? { id, name: name || id, pic: "" } : null; }
  const hit = SEEN.get(tok); if (hit && hit.exp > Date.now()) return hit.u;
  const ck = await tokKey(tok), cached = await caches.default.match(ck).then((r) => r ? r.json() : null).catch(() => null);
  if (cached?.id) { SEEN.set(tok, { u: cached, exp: Date.now() + 5 * 60000 }); return cached; }
  // Both LINE calls at once; the profile is used only if the token belongs to our channel.
  const [v, p] = await Promise.all([
    fetch("https://api.line.me/oauth2/v2.1/verify?access_token=" + encodeURIComponent(tok)).then((r) => r.ok ? r.json() : null).catch(() => null),
    fetch("https://api.line.me/v2/profile", { headers: { authorization: "Bearer " + tok } }).then((r) => r.ok ? r.json() : null).catch(() => null)]);
  if (!v || !env.LINE_LOGIN_CHANNEL || String(v.client_id) !== String(env.LINE_LOGIN_CHANNEL) || !(v.expires_in > 0)) return null;
  if (!p || !ID.test(p.userId || "")) return null;
  const u = { id: p.userId, name: String(p.displayName || "").trim().slice(0, 60) || "LINE", pic: /^https:\/\//.test(p.pictureUrl || "") ? String(p.pictureUrl).slice(0, 400) : "" };
  if (SEEN.size > 500) SEEN.clear();
  SEEN.set(tok, { u, exp: Date.now() + 5 * 60000 });
  await caches.default.put(ck, new Response(JSON.stringify(u), { headers: { "content-type": "application/json", "cache-control": "max-age=600" } })).catch(() => {});
  return u;
}

// "D1 DB is overloaded" (seen live 2026-12-25) refuses a statement before it runs, so it is safe to try again. Without this a
// save made of several writes stopped half way.
async function again(f) { for (let n = 1; ; n++) try { return await f(); } catch (e) { if (n > 3 || !/overloaded/i.test(e?.message)) throw e; await new Promise((r) => setTimeout(r, 250 * n + Math.random() * 250)); } }
const get = async (env, col, id) => { const r = await again(() => env.DB.prepare("SELECT data,at,del FROM docs WHERE col=? AND id=?").bind(col, id).first()); return r && !r.del ? { d: JSON.parse(r.data), at: r.at } : null; };
const all = async (env, col) => (await env.DB.prepare("SELECT id,data FROM docs WHERE col=? AND del=0").bind(col).all()).results.map((r) => [r.id, JSON.parse(r.data)]);
// Writes only if the doc is still at `base` (0 = no live doc), with its audit row, like PUT /api/doc with x-base. Returns the new at, or 0.
async function put(env, col, id, data, base, who) {
  const s = JSON.stringify(data), at = Date.now();
  const [w] = await again(() => env.DB.batch([
    env.DB.prepare("INSERT INTO docs (col,id,data,at,del) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=MAX(excluded.at, docs.at+1), del=0 WHERE docs.at=? OR (?=0 AND docs.del=1) RETURNING at").bind(col, id, s, at, base, base),
    env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT ?,?,?,?,?,? WHERE changes() > 0").bind(col, id, "set", s, at, who)]));
  return w.meta.changes ? w.results[0].at : 0;
}

// Match key() and rebuild() in CS, including spaces around combined room numbers.
const key = (u) => "u" + String(u).replace(/[^0-9A-Za-z]+/g, "-");
const collator = new Intl.Collator(undefined, { numeric: true });
function roomOrder(a,b) {
  const rank = u => /S$/i.test(u.u) ? (u.type.toUpperCase()==="S-A" ? -1 : 1) : 0;
  return a.f-b.f || (parseInt(a.u,10)||0)-(parseInt(b.u,10)||0) || rank(a)-rank(b) || collator.compare(a.u,b.u);
}
// The unit list as the CS app builds it (units.json, then units_extra and unit_meta), cut down to number, floor, type and the seed statuses.
// Rebuilt at most once a minute per isolate: units.json is large and unit changes are rare.
let UL = null;
async function unitList(env, unitsText, sig = "") {
  if (UL && UL.exp > Date.now() && (!sig || UL.sig === sig)) return UL.v;
  const v = await unitList0(env, unitsText); UL = { v, sig, exp: Date.now() + 60000 }; return v;
}
async function unitList0(env, unitsText) {
  const raw = JSON.parse(unitsText), extra = Object.fromEntries(await all(env, "units_extra")), meta = Object.fromEntries(await all(env, "unit_meta"));
  const out = new Map();
  for (const a of raw) { const k = key(a[0]); out.set(k, { k, u: String(a[0]), f: a[1], type: a[3] || "", team: a[5] || "", fu: /BR$/.test(a[15] || ""), s0: typeof a[7] === "string" && a[7].length === N ? a[7].replace(/0/g, "w") : EMPTY }); }
  for (const [k, x] of Object.entries(extra)) if (!out.has(k) && x && x.u) out.set(k, { k, u: String(x.u), f: x.f, type: x.type || "", team: x.team || "", s0: EMPTY, added: true });
  for (const u of out.values()) {
    const m = meta[u.k], x = extra[u.k];
    if (x && Array.isArray(x.of) && typeof x.u === "string" && x.u) u.u = x.u.slice(0,30);
    if (m && typeof m.fu === "string") u.fu = /BR$/.test(m.fu);
    if (u.added && x?.fu) u.fu = /BR$/.test(x.fu);
    if (m && typeof m.type === "string") u.type = m.type;
    if (m && typeof m.team === "string") u.team = m.team;
    if (u.added && x && typeof x.type === "string" && x.type) u.type = x.type;
    if (/^\d+-S$/.test(u.u)) u.u = u.u.replace("-S", "S");
    if (m && m.gone) out.delete(u.k);
  }
  return new Map([...out].sort((a,b)=>roomOrder(a[1],b[1])));
}
// Categories as the CS app has them (GROUPS, GALL, itemGrp, countOf, tyOk in index.html; keep in step): each item
// belongs to a category, and a category such as the bathroom repeats per unit type (item "cabx~2" = Bathroom 2).
const GROUPS = [["ห้องน้ำ", "Bathroom", [0, 1, 2, 3, 4, 5, 16]], ["ผนังและฝ้า", "Walls and ceiling", [6, 7, 8, 9, 10]], ["ประตูและหน้าต่าง", "Doors and windows", [11, 12, 13, 14, 15, 17]], ["ไฟฟ้าและแอร์", "Electrical and AC", [18, 19, 20]], ["ครัว", "Kitchen", [21, 22, 23, 24, 25, 26, 28]], ["บิลท์อิน", "Built-in", [27]], ["อื่นๆ", "Other", []]];
// Built-in item names (ITEMS in index.html; keep in step). The CS app can rename one in settings/groups.inames.
const ITEMS_EN = ["Basin", "Toilet seat", "Shower", "Bidet sprayer", "Water heater", "Mirror", "Tiles", "Plaster", "Skim", "Paint", "Ceiling", "Doors external", "Doors internal", "Slide door", "Windows", "Glass balcony", "Glass shower", "Balcony door", "AC", "Socket / switch", "Electric", "Base cabinet", "Wall cabinet", "Hob", "Hood", "Kitchen sink", "Kitchen tap", "Wardrobe / cabinet", "Kitchen marble"];
const ITEMS = ["อ่างล้างหน้า", "โถสุขภัณฑ์", "ฝักบัว", "สายฉีดชำระ", "เครื่องทำน้ำอุ่น", "กระจกเงา", "กระเบื้อง", "ฉาบปูน", "สกิม", "ทาสี", "ฝ้าเพดาน", "ประตูหน้าห้อง", "ประตูภายใน", "ประตูบานเลื่อน", "หน้าต่าง", "ราวกระจกระเบียง", "ฉากกั้นอาบน้ำ", "ประตูระเบียง", "แอร์", "ปลั๊ก / สวิตช์", "ระบบไฟฟ้า", "ตู้ครัว", "ตู้แขวน", "เตา", "เครื่องดูดควัน", "ซิงค์ล้างจาน", "ก๊อกครัว", "ตู้เสื้อผ้า / ตู้", "หินท็อปครัว"];
// en: the English name (falls back to the Thai one), for the contractor app's English mode.
const itemName = (i, cust, gset, en) => { if (/^\d+$/.test(i)) { const o = (gset.inames || {})[i]; return (Array.isArray(o) && o[en ? 1 : 0]) || (en ? ITEMS_EN : ITEMS)[+i] || "#" + i; } return (en ? cust[i]?.en || cust[i]?.th : cust[i]?.th || cust[i]?.en) || "#" + i; };
// Default trade of each built-in item (DEFTR in index.html; keep in step); settings/trades.map overrides, a custom item has tr.
const DEFTR = ["pl", "pl", "pl", "pl", "el", "al", "ti", "ti", "ti", "pa", "ce", "do", "do", "al", "al", "al", "al", "al", "ac", "el", "el", "fu", "fu", "el", "el", "pl", "pl", "fu", "st"];
// A systems team (electrical, plumbing, AC…) names trades (team.trs) and gets every visible item of those trades, in
// every category, besides the items picked one by one; an item added later in the CS app joins by its trade.
// The trades with their names, as CS shows them (TRADES in index.html; keep in step): settings/trades renames, adds and hides.
const TRADES = [["el", "ไฟฟ้า", "Electrical"], ["ac", "แอร์", "AC"], ["pl", "ประปา/สุขภัณฑ์", "Plumbing"], ["ti", "ปูน/กระเบื้อง", "Tiling/plaster"], ["pa", "สี", "Painting"], ["ce", "ฝ้า", "Ceiling"], ["do", "ประตู/ไม้", "Doors"], ["al", "อลูมิเนียม/กระจก", "Aluminium/glass"], ["fu", "เฟอร์นิเจอร์/บิลท์อิน", "Built-in/kitchen"], ["st", "หิน", "Stone"], ["ot", "อื่นๆ", "Other"]];
function tradeList(d) {
  const nm = (t) => Array.isArray(d?.names?.[t[0]]) ? [t[0], ...d.names[t[0]].slice(0, 2).map(String)] : t, hide = Array.isArray(d?.hide) ? d.hide : [];
  const extra = (Array.isArray(d?.extra) ? d.extra : []).filter((t) => t && /^x[0-9a-z]{1,20}$/.test(t.k) && typeof t.th === "string" && t.th.trim()).map((t) => [t.k, t.th.slice(0, 30), String(t.en || t.th).slice(0, 30)]);
  return [...TRADES.slice(0, -1).filter((t) => !hide.includes(t[0])).map(nm), ...extra, nm(TRADES.at(-1))];
}
const tradeOf = (map, cust, i) => map[i] || (/^\d+$/.test(i) ? DEFTR[+i] : cust[i]?.tr) || "ot";
async function tradeItems(env, trs) {
  const [tr, hid, gs, ty, ex] = await Promise.all([get(env, "settings", "trades"), get(env, "settings", "hidden"), get(env, "settings", "groups"), get(env, "settings", "typeitems"), all(env, "items_extra")]);
  const map = tr?.d?.map || {}, hidden = new Set((hid?.d?.ids || []).map(String)), cust = Object.fromEntries(ex), C = cats(gs?.d || {}, ty?.d || {}, cust);
  const want = new Set(trs), trOf = (i) => tradeOf(map, cust, i);
  return [...DEFTR.map((_, i) => String(i)), ...ex.map(([id]) => id)].filter((i) => want.has(trOf(i)) && !hidden.has(i) && C.on(C.grp(i)));
}
const MAXREP = 9;
function cats(gset, tyi, cust) {
  const names = gset.names || {}, nm = (k, th, en) => Array.isArray(names[k]) ? names[k] : [th, en], last = String(GROUPS.length - 1);
  const all = [...GROUPS.slice(0, -1).map((g, i) => [String(i), ...nm(String(i), g[0], g[1])]), ...(Array.isArray(gset.list) ? gset.list : []).map((x) => [x.k, ...nm(x.k, x.th, x.en)]), [last, ...nm(last, GROUPS.at(-1)[0], GROUPS.at(-1)[1])]];
  const hg = Array.isArray(gset.hideg) ? gset.hideg : [], shown = all.filter((g) => !hg.includes(g[0])), ord = Array.isArray(gset.order) ? gset.order : [];
  const has = (k) => all.some((g) => g[0] === k), oth = shown.some((g) => g[0] === last) ? last : shown.at(-1)?.[0] ?? last;
  const grp = (i) => { const m = (gset.move || {})[i]; if (m && has(m)) return m; if (/^\d+$/.test(i)) { const gi = GROUPS.findIndex((g) => g[2].includes(+i)); return String(gi < 0 ? GROUPS.length - 1 : gi); } const g = String(cust[i]?.g ?? ""); return has(g) ? g : oth; };
  const isRep = (k) => Array.isArray(gset.rep) ? gset.rep.includes(k) : /ห้องนอน|bedroom/i.test((shown.find((g) => g[0] === k) || []).slice(1).join(" "));
  const bedN = (ty) => { const m = /(\d)\s*B/i.exec(ty || ""); return m ? Math.max(1, Math.min(6, +m[1])) : 1; }, studio = (ty) => /^(S\b|S-|STUDIO)/i.test(ty || "");
  const count = (gk, ty, fu) => { if (gk === "gfurn") return fu ? 1 : 0; const c = tyi.cnt?.[ty]?.[gk]; if (Number.isInteger(c)) return Math.min(c, MAXREP); return isRep(gk) ? (studio(ty) ? 0 : bedN(ty)) : 1; };
  const hide = tyi.hide || {}, only = tyi.only || {};
  const okType = (i, ty) => !(hide[ty] || []).map(String).includes(i) && (!Array.isArray(only[i]) || !only[i].length || only[i].includes(ty));
  const name = (k, en) => (all.find((g) => g[0] === k) || [])[en ? 2 : 1] || "", pos = (k) => { const o = ord.indexOf(k), ix = shown.findIndex((g) => g[0] === k); return o >= 0 ? o : 1000 + (ix < 0 ? 999 : ix); };
  // Items in CS's order: category, then as arranged in it (gset.iord), then built-in items by number and added ones by age.
  const io = gset.iord || {}, at = (i) => { const o = io[grp(i)], x = Array.isArray(o) ? o.map(String).indexOf(i) : -1; return x < 0 ? 1e6 : x; }, age = (i) => /^\d+$/.test(i) ? +i : 1e3 + (+cust[i]?.at || 0);
  const sorted = (a) => [...a].sort((p, q) => pos(grp(p)) - pos(grp(q)) || at(p) - at(q) || age(p) - age(q));
  // The ids of one team item in a unit: "i", "i~2", … as many as its category has in this type.
  const ids = (i, u) => { if (!okType(i, u.type)) return []; const n = count(grp(i), u.type, u.fu); return Array.from({ length: n }, (_, r) => r ? `${i}~${r + 1}` : i); };
  // One unit type's ids in CS's unit-page order (owner 2026-12-21 "เรียงตาม cs แต่ละห้อง"): sections by the type's own order
  // (tyi.ord, as CS saves it from the drag or move up/down), else category order; items in a category as CS arranged them (gset.iord).
  const order = (ty, fu, team) => {
    const t = String(ty || "").replace(/#F$/, ""), secs = [];
    for (const g of [...shown].sort((a, b) => pos(a[0]) - pos(b[0]))) {
      const n = count(g[0], ty, fu), its = team.filter((i) => grp(i) === g[0]);
      for (let k = 1; k <= n; k++) secs.push([k > 1 ? `${g[0]}~${k}` : g[0], its.map((i) => k > 1 ? `${i}~${k}` : i)]);
    }
    const to = Array.isArray(tyi.ord?.[t]) ? tyi.ord[t] : [];
    return secs.map((s, x) => [s, to.includes(s[0]) ? to.indexOf(s[0]) : 1000 + x]).sort((a, b) => a[1] - b[1]).flatMap((a) => a[0][1]);
  };
  return { grp, name, sorted, ids, order, on: (k) => shown.some((g) => g[0] === k) };
}
// CS stores built-in item IDs as numbers. Crew API clients use strings, including "0".
// Repeated slots ("0~2") and custom IDs must keep their exact keys.
const csItem = (i) => /^\d+$/.test(String(i)) && +i < N ? +i : i;
const baseId = (i) => String(i).replace(/~\d+$/, "");
const code = (c) => c === "1" ? "1" : c === "x" || c === "f" ? "x" : c === "w" ? "w" : "-";
const statusOf = (doc, u, i) => /^\d+$/.test(i) ? code((doc ? String(doc.b || "") : u.s0)[+i]) : code(doc?.e?.[i]);

async function teamOf(env, member) {
  const s = await get(env, "settings", "crews"), list = Array.isArray(s?.d?.list) ? s.d.list : [];
  return { list, team: member ? list.find((t) => t && t.k === member.tm) || null : null };
}

// Everything the app needs on open: who I am, my membership, the teams I may ask to join.
async function me(env, u) {
  const m = await get(env, "crew", u.id), { list } = await teamOf(env, m?.d);
  return json({ me: u, member: m ? { tm: m.d.tm, ok: !!m.d.ok } : null, teams: list.map((t) => ({ k: t.k, n: t.n })) });
}

// A contractor only asks; the admin picks the team when approving (in the CS app, or with a button in Telegram).
async function join(request, env, u, wait) {
  const b = await request.json().catch(() => ({})), { list } = await teamOf(env, null), tm = b.tm ? String(b.tm) : "";
  if (tm && !list.some((t) => t.k === tm)) return json({ error: "team" }, 400);
  const cur = await get(env, "crew", u.id);
  if (cur) return json({ member: { tm: cur.d.tm, ok: !!cur.d.ok } });
  await put(env, "crew", u.id, { n: u.name, pic: u.pic, tm, ok: false, at: Date.now() }, 0, `${u.name} (LINE)`);
  wait(tgJoin(env, new URL(request.url).origin, u.id, u, list.map((t) => ({ k: t.k, n: t.n }))).catch(() => {}));
  return json({ member: { tm, ok: false } });
}

// An approved member, their team and its items; null when not approved. Both docs are read at once. For photos and
// plans (`quick`) an approved member is remembered for 30 s in this isolate, so a screen of photos does not read them
// once per photo; data and saves always read them, so removing a member takes effect at once.
// A contractor can be in several teams: `tm` is the first, `tms` all of them (older docs have only `tm`). The app names
// the team it works in with the x-crew-tm header; a team the member is not in falls back to their first team.
const MB = new Map();
// Floors per person (handoff "ดูชั้นไหน", 2026-12-20): fl "5-12,20" limits the rooms; empty means every floor.
// The CS app only saves well-formed text; anything unreadable here gives no floors rather than all of them.
export const floorsOf = (m) => {
  const s = String(m?.fl ?? "").trim(); if (!s) return null;
  return s.split(",").map((p) => /^(\d+)(?:-(\d+))?$/.exec(p.replace(/\s+/g, ""))).filter(Boolean).map((x) => [+x[1], +(x[2] ?? x[1])].sort((a, b) => a - b));
};
const onFloor = (mb, f) => !mb.fl || mb.fl.some(([a, b]) => +f >= a && +f <= b);
// Work per person and team (owner 2026-12-20, the GPT team page): tms are the teams a person has, ro those of them they
// may only view, and all (หัวหน้างาน by default) lets them view every team. They save work only in a team they have
// and that is not in ro; an app admin (adm) saves in every team. The label (role "lead") is shown to CS admins only.
const roOf = (m) => new Set(Array.isArray(m.ro) ? m.ro.map(String) : []);
const teamsOf = (m) => [...new Set([m.tm, ...(Array.isArray(m.tms) ? m.tms : [])].filter(Boolean).map(String))];
async function member(env, u, quick, want) {
  let hit = quick && MB.get(u.id);
  if (!hit || hit.exp <= Date.now()) {
    const [m, s] = await Promise.all([get(env, "crew", u.id), get(env, "settings", "crews")]);
    if (!m?.d?.ok) return null;
    const list = (Array.isArray(s?.d?.list) ? s.d.list : []).filter((t) => t && t.k), own = teamsOf(m.d), ro = roOf(m.d);
    const does = (k) => !!m.d.adm || (own.includes(k) && !ro.has(k));
    // Teams the person works in come first, so the app opens on one of them; then the ones they only view.
    const seen = m.d.adm || m.d.all ? list : own.map((k) => list.find((t) => t.k === k)).filter(Boolean);
    const mine = [...seen.filter((t) => does(t.k)), ...seen.filter((t) => !does(t.k))];
    hit = { m: m.d, teams: mine, w: new Set(mine.filter((t) => does(t.k)).map((t) => t.k)), exp: Date.now() + 30000 };
    if (MB.size > 500) MB.clear();
    MB.set(u.id, hit);
  }
  // An app admin with several teams also gets "ทุกทีม": every team's items at once (owner 2026-12-19, admins saw one team at a time).
  const all = hit.m.adm && hit.teams.length > 1 ? { k: "*", n: "ทุกทีม", items: [...new Set(hit.teams.flatMap((t) => (t.items || []).map(String)))], trs: [...new Set(hit.teams.flatMap((t) => Array.isArray(t.trs) ? t.trs : []))] } : null;
  const team = (want === "*" && all) || hit.teams.find((t) => t.k === want) || hit.teams[0];
  if (!team) return null;
  const items = (team.items || []).map(String), trs = Array.isArray(team.trs) ? team.trs.map(String) : [];
  if (trs.length && !quick) for (const i of await tradeItems(env, trs)) if (!items.includes(i)) items.push(i);
  return { m: hit.m, adm: !!hit.m.adm, can: { w: team.k === "*" || hit.w.has(team.k) ? 1 : 0 }, fl: floorsOf(hit.m), team, teams: all ? [all, ...hit.teams] : hit.teams, items };
}

// Every visible item in CS's order (category order, then as arranged in the category), with its category name, for
// the crew web's people management (adding an item to a team, or every item of a trade: tr).
export async function catalog(env) {
  const [hid, gs, ty, ex, tr] = await Promise.all([get(env, "settings", "hidden"), get(env, "settings", "groups"), get(env, "settings", "typeitems"), all(env, "items_extra"), get(env, "settings", "trades")]);
  const g = gs?.d || {}, hidden = new Set((hid?.d?.ids || []).map(String)), cust = Object.fromEntries(ex), C = cats(g, ty?.d || {}, cust);
  const ids = [...DEFTR.map((_, i) => String(i)), ...ex.map(([id]) => id)].filter((i) => !hidden.has(i) && C.on(C.grp(i)));
  return C.sorted(ids).map((i) => ({ i, n: itemName(i, cust, g), ne: itemName(i, cust, g, true), g: C.name(C.grp(i)), ge: C.name(C.grp(i), true), tr: tradeOf(tr?.d?.map || {}, cust, i) }));
}
export const floorList = async (env, unitsText) => [...new Set([...(await unitList(env, unitsText)).values()].map((u) => u.f))].sort((a, b) => a - b);

// Whether this person's open team has a room's item.
const owns = (mb, i) => mb.items.includes(baseId(String(i)));

// The app keeps the last answer on the phone and opens from it at once; then it asks only for what changed (owner 2026-12-24
// "โหลดหน้าแรกแอพช่าง ช้าเกิน": the whole answer had grown to 7 MB for ทุกทีม). `ask` (the web, ?v=2) = { since, key } of the kept answer.
// key names everything that shapes the answer besides rooms' statuses and notes; when it differs the whole answer goes out.
// `at` goes back 15 s because a save stamps its time before it lands (same overlap as /api/sync). Raise FMT when the answer's form changes.
const FMT = 1, OVERLAP = 15000;
const hash = (t) => { let h = 2166136261, g = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = Math.imul(h ^ c, 16777619); g = Math.imul(g, 33) ^ c; } return (h >>> 0).toString(36) + (g >>> 0).toString(36); };
async function data(env, u, unitsText, mb, ask = null) {
  const now = Date.now(), users = env.DB.prepare("SELECT id, name FROM users").all();
  // CS staff display names, so a contractor sees who checked (id and name only).
  const names = async () => Object.fromEntries(((await users).results || []).map((x) => [x.id, x.name || x.id]));
  if (!ask) { const { ids, gone, ...d } = await build(env, u, unitsText, mb, names); return json({ ...d, units: d.units.map(({ c, ...x }) => ({ ...x, st: Object.fromEntries(ids[x.o].map((i, n) => [i, c[n]])) })) }); }
  // sig: every setting, added item or room and room detail, by number and time of save, so any change of one makes another key.
  const [nm, sg] = await Promise.all([names(), env.DB.prepare("SELECT COUNT(*) n, SUM(at) s FROM docs WHERE col IN ('settings','items_extra','units_extra','unit_meta') AND NOT (col='settings' AND id IN ('crews','mirror'))").first()]), sig = sg.n + "." + sg.s;
  const key = hash(JSON.stringify([FMT, sig, u.id, mb.team.k, mb.items, mb.fl, mb.adm, mb.can, nm])), since = ask.key === key ? ask.since : 0;
  const d = await build(env, u, unitsText, mb, async () => nm, since, sig);
  const head = { v: 2, at: now - OVERLAP, key, me: d.me, pv: d.pv, adm: d.adm, can: d.can, team: d.team, teams: d.teams, live: d.live };
  // Rooms and notes as short rows: a room's statuses are one text, a letter for each of its type's ids (ids[o]).
  const row = (v) => [v.id, v.k, v.i, v.st, v.t, v.ph, v.at, v.by, v.a, (v.me ? 1 : 0) + (v.can ? 2 : 0) + (v.ed ? 4 : 0), v.tr, ...(v.cs === undefined ? [] : [v.cs])], iss = d.iss.map(row);
  if (since) return json({ ...head, since, units: d.units.map((x) => [x.k, x.c.join("")]), iss, gone: d.gone });
  return json({ ...head, items: d.items, trades: d.trades, plans: d.plans, ids: d.ids, units: d.units.map((x) => [x.k, x.u, x.f, x.ty, x.s, x.o, x.c.join("")]), iss });
}
// since: only the rooms and notes saved after that time (gone: the ids of notes deleted or no longer this team's); sig: the state of the settings, for the unit list.
async function build(env, u, unitsText, mb, staff, since = 0, sig = "") {
  const anyB = mb.items.some((i) => /^\d+$/.test(i)), safe = mb.items.filter((i) => /^[\w-]{1,64}$/.test(i));
  // Every id a team item can have: the custom item itself, and the repeats (i~2…) of any item, which live in r2.e.
  const cust = [...safe.filter((i) => !/^\d+$/.test(i)), ...safe.flatMap((i) => Array.from({ length: MAXREP - 1 }, (_, r) => `${i}~${r + 2}`))], allIds = [...new Set([...mb.items, ...cust.filter((i) => i.includes("~"))])];
  // "+col": the few newest come by the index on `at`.
  const [units, items, r2rows, issAll, tyiDoc, plansDoc, gsetDoc, trDoc, names] = await Promise.all([
    unitList(env, unitsText, sig),
    env.DB.prepare("SELECT id,data FROM docs WHERE col='items_extra' AND del=0 AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(mb.items)).all(),
    // Only each room's statuses (b, e), and only the team's items' notes: the rest of the history never leaves D1.
    env.DB.prepare(`SELECT id,${anyB ? "json_extract(data,'$.b')" : "''"} b,${cust.length ? "json_extract(data,'$.e')" : "NULL"} e, del FROM docs WHERE ${since ? "+col='r2' AND at>?" : "col='r2' AND del=0 AND ?=0"}`).bind(since).raw(),
    // One pass over the notes whatever the number of items: lists of 90 ids read them all once per list. A changed note comes in any case, so one that left the team is told.
    env.DB.prepare(since ? "SELECT id,data FROM docs WHERE +col='issues' AND at>?" : "SELECT id,data FROM docs WHERE col='issues' AND del=0 AND CAST(json_extract(data,'$.i') AS TEXT) IN (SELECT value FROM json_each(?))").bind(since || JSON.stringify(allIds)).all(),
    get(env, "settings", "typeitems"), since ? null : get(env, "settings", "plans"), get(env, "settings", "groups"), get(env, "settings", "trades"), staff()]);
  const its0 = Object.fromEntries((items.results || []).map((r) => [r.id, JSON.parse(r.data)])), issRows = issAll.results || [];
  // Each row is [id, b, e]: only the statuses of the team's items go on to the phone.
  const ce = new Set(cust), r2 = Object.fromEntries(r2rows.map(([id, b, e, del]) => { if (del) return [id, null]; let o = {}; try { o = e ? JSON.parse(e) : {}; } catch {} return [id, { b: b || "", e: Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([i]) => ce.has(i))) }]; }));
  const C = cats(gsetDoc?.d || {}, tyiDoc?.d || {}, its0);
  // Items in CS's order, each with its category name (owner 2026-12-22: the job list follows CS, not the team's own order).
  const team = C.sorted(mb.items.map(String)), its = team.map((i) => ({ i, n: itemName(String(i), its0, gsetDoc?.d || {}), ne: itemName(String(i), its0, gsetDoc?.d || {}, true), g: C.name(C.grp(i)), ge: C.name(C.grp(i), true), tr: tradeOf(trDoc?.d?.map || {}, its0, i) }));
  // Rooms of one type and furnishing ("o") have the same ids. ord: CS's order of them, since an object's number keys come out in number order.
  const list = [], ord = {}, ids = {}, keys = new Set();
  for (const x of units.values()) {
    if (!onFloor(mb, x.f)) continue;
    const o = `${x.type}|${x.fu ? 1 : 0}`;
    if (!ids[o]) { const all = its.flatMap((it) => C.ids(it.i, x)), has = new Set(all), first = all.length ? C.order(x.type, x.fu, team) : []; if (all.length) ord[o] = first; const at = new Set(first); ids[o] = [...first.filter((i) => has.has(i)), ...all.filter((i) => !at.has(i))]; }
    if (!ids[o].length) continue;
    keys.add(x.k); if (since && !(x.k in r2)) continue;
    list.push({ k: x.k, u: x.u, f: x.f, ty: x.type, s: x.team, o, c: ids[o].map((id) => statusOf(r2[x.k], x, id)) });
  }
  // tr: the contractor CS picked on the ticket. A crew ticket only copies its item's own trade, so the item's (with CS's map) counts there.
  const iss = issRows.map((r) => [r.id, JSON.parse(r.data)]).filter(([, v]) => v && keys.has(v.k) && owns(mb, v.i)).map(([id, v]) => ({ ...issOut(id, v, u, mb.adm, mb.can.w), tr: v.crew && v.tr === (its0[baseId(v.i)]?.tr || "") ? "" : String(v.tr || ""), ...(v.crew ? {} : { cs: names[v.by] || String(v.by || "CS") }) }));
  const plans = plansDoc?.d || {}, mine = new Set(iss.map((v) => v.id));
  const { live, photo, own, pv } = await working(env, units, mb, "crew:"+u.id);
  return { me: { ...u, avatar: photo, own, a: faceKey("crew:" + u.id) }, pv, adm: mb.adm, can: mb.can, team: { k: mb.team.k, n: mb.team.n }, teams: mb.teams.map((t) => ({ k: t.k, n: t.n })), items: its, trades: tradeList(trDoc?.d), units: list, ids, ord, iss, plans, live, gone: since ? issRows.filter((r) => !mine.has(r.id)).map((r) => r.id) : [] };
}

// Who is working now (owner 2026-12-21, "กำลังทำงาน" from saved work, no app ping, no GPS): everyone, CS or contractor,
// who saved a room status or a note in the last 15 minutes, with that room. Recent docs come by the docs_at index, then
// their audit rows by audit_id. Only rooms on this person's floors, and only a display name: who is "name (login)".
const LIVE_MS = 15 * 60000;
export async function saveAvatar(request,env,owner,poke) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({error:"json"},415);
  if (Number(request.headers.get("content-length"))>22000) return json({error:"size"},413);
  const photo = (await request.json().catch(()=>null))?.photo;
  if (typeof photo !== "string" || photo.length>21000 ||
      (photo && (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo) ||
      (photo.length-23)%4!==0 || !atob(photo.slice(23)).endsWith("\xff\xd9")))) return json({error:"jpeg"},400);
  if (photo) await env.DB.prepare("INSERT OR REPLACE INTO profile_photos(owner,photo) VALUES(?,?)").bind(owner,photo).run();
  else await env.DB.prepare("DELETE FROM profile_photos WHERE owner=?").bind(owner).run();
  poke();
  return json({ok:true});
}
export async function csPeople(env, unitsText, user) {
  return json(await working(env,await unitList(env,unitsText),null,"cs:"+user.id));
}
// CROSS JOIN keeps docs outside: left to choose, SQLite read the whole audit table on every call (36,000 rows, 95% of all reads).
async function working(env, units, mb, self) {
  const since = Date.now() - LIVE_MS;
  const rows = (await env.DB.prepare(`SELECT a.who,a.at,a.col,
    CASE WHEN a.col='r2' THEN a.id ELSE json_extract(a.data,'$.k') END k,
    CASE WHEN a.col='issues' AND json_extract(a.data,'$.by')=a.who THEN json_extract(a.data,'$.crew.id') END member
    FROM docs d INDEXED BY docs_at CROSS JOIN audit a ON a.col=d.col AND a.id=d.id
    WHERE d.at>?1 AND d.col IN ('r2','issues') AND a.at>?1 AND a.who LIKE '%(%)'
    ORDER BY a.at DESC,a.n DESC`).bind(since).all()).results || [];
  // An edit of a note signed another way (another team, a new name, LINE and web) names no member: the name finds them, if only one has it.
  const byName = new Map();
  for (const c of (await env.DB.prepare("SELECT id,json_extract(data,'$.n') n FROM docs WHERE col='crew' AND del=0").all()).results || []) byName.set(c.n, byName.has(c.n) ? "" : c.id);
  // One login in both apps is one person: only their latest room shows (owner 2026-12-24 "บุคคลขึ้น 2 อัน ต้องเอาแต่ล่าสุด").
  const both = new Map(((await env.DB.prepare("SELECT login,member FROM crew_accounts WHERE login IN (SELECT id FROM users)").all()).results || []).map((x) => ["crew:" + x.member, "cs:" + x.login]));
  const out = new Map(), seen = new Set();
  for (const r of rows) {
    const m = /^(.*\S)\s*\(([^()]*)\)$/.exec(r.who), x = units.get(String(r.k||""));
    if (!m || !x || (mb && !onFloor(mb,x.f))) continue;
    const cs = !/^(Web|LINE) /.test(m[2]);
    // Each contractor status has a companion issue. Ignore the duplicate r2 write.
    if (!cs && r.col==="r2") continue;
    const id = r.member || byName.get(m[1].trim()), key = cs ? "cs:"+m[2] : id ? "crew:"+id : "editor:"+m[1].trim();
    const one = both.get(key) || key;
    if (!seen.has(one) && seen.add(one)) out.set(key, { n:m[1].trim().slice(0,40),cs,u:x.u,k:x.k,f:x.f,at:r.at });
  }
  const book = await faceBook(env), pics = await photosOf(env, book, [self, ...out.keys()]);
  for (const [owner, x] of out) { x.a = mb ? faceKey(owner) : owner; if (pics.has(owner)) x.photo = pics.get(owner); }
  // own: the picture is this account's upload, so it can be removed here.
  return { live: [...out.values()], photo: pics.get(self) || "", own: book.src.get(self)?.up === self, pv: book.v };
}

// can: this user may edit or delete it (their own entry, or any contractor's entry for an app admin).
const issOut = (id, v, u, adm, w = 1) => ({ id, k: v.k, u: v.u, i: String(v.i), st: v.st, t: String(v.t || "").slice(0, 500), ph: [...(v.ph || []), ...(v.ph2 || [])].slice(0, 12), at: v.at, by: v.crew ? v.crew.n : "CS", a: faceKey(v.crew ? "crew:" + v.crew.id : "cs:" + v.by), me: v.crew?.id === u.id, can: !!w && (v.crew?.id === u.id || (!!adm && !!v.crew)), ed: !!v.edited });
// Photo ids a contractor may attach: freshly uploaded ones, or ones the note already has. At most 8.
const photoIds = (l, keep) => Array.isArray(l) ? [...new Set(l.filter((x) => typeof x === "string" && (keep.includes(x) || /^(t_[A-Za-z0-9_.-]{10,420}|p[0-9a-z]{6,40})$/.test(x))))].slice(0, 8) : [];
// POST {k, i, v: "1" (installed) | "p" (problem) | "n" (note: text or photos, status unchanged) | "g" (installing: assembled, not finished;
// CS status unchanged, also on a point to fix, owner 2026-12-22), t, ph}: v "1" sets the item done;
// from "1" with v "w" | "g" takes back a done someone else or CS set (any contractor of the team, owner 2026-12-24);
// each adds a note the CS app shows as NEW.
const STATUS = /^(สถานะ: |แจ้งปัญหา)/;
const GOING = "สถานะ: กำลังติดตั้ง";
async function setItem(request, env, u, unitsText, mb) {
  const b = await request.json().catch(() => ({}));
  const i = String(b.i ?? ""), v = ["1", "p", "n", "g", "w"].includes(b.v) ? (b.v === "p" && String(b.t||"").split("\n")[0].trim() === "ยังไม่ติดตั้ง" ? "w" : b.v) : "", t = String(b.t || "").trim().slice(0, 500);
  const ph = photoIds(b.ph, []);
  if (!v || (v === "n" && !t && !ph.length) || !owns(mb, i)) return json({ error: "bad" }, 400);
  const x = (await unitList(env, unitsText)).get(String(b.k || ""));
  if (!x || !onFloor(mb, x.f)) return json({ error: "unit" }, 404);
  // cid: an id the phone made for a job saved offline. Sent again after the signal returns, it answers the first save
  // instead of making a second note.
  let cid = /^[0-9a-z]{10,30}$/.test(String(b.cid || "")) ? String(b.cid) : "";
  if (cid) {
    const ex = await get(env, "issues", "i" + cid);
    if (ex && ex.d?.crew?.id === u.id && ex.d.k === x.k) return json({ ok: true, id: "i" + cid, iss: issOut("i" + cid, ex.d, u), st: null, dup: true });
    if (ex) cid = "";
    // A note its writer has deleted since: a late resend must not bring it back or change the point again.
    else if (await deletedBy(env, "i" + cid, u.id)) return json({ ok: true, id: "i" + cid, iss: null, st: null, dup: true });
  }
  if (i.includes("~") || b.quick === true) {
    const [g, ty, c] = await Promise.all([get(env, "settings", "groups"), get(env, "settings", "typeitems"), get(env, "items_extra", baseId(i))]);
    const catalog = cats(g?.d || {}, ty?.d || {}, { [baseId(i)]: c?.d });
    if (!catalog.ids(baseId(i), x).includes(i)) return b.quick === true ? json({ error: "changed" }, 412) : json({ error: "bad" }, 400);
  }
  // quick: chosen before now (several rooms at once, or a save that waited for a signal). It only applies while the point
  // is still open for it; a fix or a done from someone else in the meantime is left alone.
  if (b.quick === true && (v === "g" || v === "w")) {
    if ((await openTickets(env, x.k, i)).length || !["w", "-"].includes(statusOf((await get(env, "r2", x.k))?.d, x, i))) return json({ error: "changed" }, 412);
  }
  const who = `${u.name} (${u.web ? "Web" : "LINE"} ${mb.team.n})`, now = Date.now(), itemsP = get(env, "items_extra", baseId(i));
  let changed = null, back = [], last = null;
  // What the point said before, so taking this save back within ten minutes puts it back to not checked (see fixNote).
  const room = v === "n" ? null : (await get(env, "r2", x.k))?.d, over = b.from === "1" && (v === "w" || v === "g");
  // mine: this same save took the done away and then failed before its note was written; now it carries on from there.
  const mine = over && !!cid && room?.cid === cid, before = v === "n" ? "" : mine ? "1" : statusOf(room, x, i);
  const und = before === "1" && (over || v === "p");
  if (und) { last = (await pointNotes(env, x.k, i)).filter((n) => n.d.ev).at(-1); if (last?.d.ev !== "1") last = null; }
  if (v === "1") {
    // A queued floor tap must not close a fix opened while the phone was offline.
    if (b.quick === true && (await openTickets(env, x.k, i)).length) return json({ error: "changed" }, 412);
    const result = await setR2(env, x.k, i, b.quick === true ? "quick" : null, "1", who, now, x.s0, cid);
    if (result === "changed") return json({ error: "changed" }, 412);
    if (!result) return json({ error: "busy" }, 503);
    changed = "1";
  } else if (over) {
    if (before !== "1" || !mine && !await setR2(env, x.k, i, "1", "w", who, now, "", cid)) return json({ error: "changed" }, 412);
    // The fixes that done had closed are open again, as when its writer takes it back.
    if (last) back = await reopen(env, last.d, last.id, who);
    changed = (await openTickets(env, x.k, i)).length && await setR2(env, x.k, i, "w", "x", who, now) ? "x" : "w";
  } else if (v === "w" && await setR2(env, x.k, i, "-", "w", who, now, x.s0)) changed = "w";
  const items = await itemsP, id = cid ? "i" + cid : "i" + now.toString(36) + crypto.randomUUID().replace(/-/g, "").slice(0, 4);
  const note = { k: x.k, u: x.u, i: csItem(i), st: "note", t: v === "n" ? t : (v === "1" ? "สถานะ: เสร็จ" : v === "g" ? GOING : v === "w" ? "สถานะ: ยังไม่ติดตั้ง" : "แจ้งปัญหา") + (t ? "\n" + t : ""), team: x.team, tr: items?.d?.tr || "", due: "", ph, ph2: [], by: who, at: now, crew: { id: u.id, n: u.name, pic: u.pic, tm: mb.team.k, tn: mb.team.n } };
  if (before === "-" && u.web) note.was = "-"; // the LINE page deletes an entry and says "back to not installed"
  // und: this note took a done away (that done's note, or true for one set in CS without a note); deleting it gives the
  // done back. back: the fixes that opened again with it.
  if (und) { note.und = last?.id || true; if (back.length) note.back = back; }
  if (v === "1") { note.ev = "1"; const { closed } = b.quick === true ? { closed: [] } : await closeOpen(env, x.k, i, who, now); if (closed.length) note.closed = closed; }
  if (v === "p") {
    if (!await report(env, x, id, note, 0, who, now)) return json({ error: "busy" }, 409);
    changed = "x";
  } else if (!await put(env, "issues", id, note, 0, who)) return json({ error: "busy" }, 409);
  // The app updates itself from this answer instead of loading everything again.
  return json({ ok: true, id, iss: issOut(id, note, u), st: changed, closed: note.closed || [], reopened: back });
}

// A problem is its own fix ticket, with the original photos/author. Repeated reports
// stay in history on the same open ticket. Commit the checklist and report together.
// The room revision serialises two simultaneous reporters. Check the note revision too.
async function report(env, x, id, note, base, who, now) {
  const db = env.DB, i = String(note.i);
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await get(env, "r2", x.k), d = r?.d || { b: x.s0, e: {}, c: false, d: "" };
    const b = d.b || x.s0, built = /^\d+$/.test(i);
    if (built && (b.length !== N || +i >= N)) return false;
    const next = built ? { ...d, b: b.slice(0,+i)+"x"+b.slice(+i+1) } : { ...d, e: { ...d.e, [i]: "x" } };
    const existing = (await openTickets(env, x.k, i)).filter(t => t.id !== id);
    note.st = existing.length ? "note" : "open";
    if (note.st === "open") note.crewFix = true; else delete note.crewFix;
    const room = JSON.stringify({ ...next, at: now, by: who }), body = JSON.stringify(note);
    const at = Math.max(Date.now(), (r?.at || 0)+1, base+1);
    const audit = (col, key) => db.prepare("INSERT INTO audit(col,id,op,data,at,who) SELECT col,id,'set',data,at,? FROM docs WHERE changes()>0 AND col=? AND id=?").bind(who,col,key);
    const [w] = await again(() => db.batch([
      db.prepare("INSERT INTO docs(col,id,data,at,del) SELECT 'issues',?,?,?,0 WHERE COALESCE((SELECT at FROM docs WHERE col='r2' AND id=? AND del=0),0)=? ON CONFLICT(col,id) DO UPDATE SET data=excluded.data,at=excluded.at WHERE docs.del=0 AND docs.at=?").bind(id,body,at,x.k,r?.at||0,base),
      audit("issues",id),
      db.prepare("INSERT INTO docs(col,id,data,at,del) SELECT 'r2',?,?,?,0 WHERE changes()>0 ON CONFLICT(col,id) DO UPDATE SET data=excluded.data,at=max(excluded.at,docs.at+1),del=0").bind(x.k,room,at),
      audit("r2",x.k)
    ]));
    if (w.meta.changes) return true;
  }
  return false;
}
// Every live note on one point, oldest first. ev marks the ones that set the status (a crew done, or a CS status).
async function pointNotes(env, k, i) {
  const rows = (await again(() => env.DB.prepare("SELECT id,data,at FROM docs WHERE col='issues' AND del=0 AND json_extract(data,'$.k')=? AND CAST(json_extract(data,'$.i') AS TEXT)=?").bind(k, String(csItem(i))).all())).results || [];
  return rows.map((r) => ({ id: r.id, base: r.at, d: JSON.parse(r.data) })).sort((a, b) => a.d.at - b.d.at);
}
// When a problem was reported: a note switched to a problem later keeps its own time in at.
const since = (d) => d.pat || d.at;
const isProblem = (t) => {
  const b = String(t || "").replace(/^แจ้งปัญหา\n?/, "");
  return /^แจ้งปัญหา/.test(String(t || "")) && b.split("\n")[0].trim() !== "ยังไม่ติดตั้ง" && !(b.trim() && b.split(/[,\n]/).map((x) => x.trim()).filter(Boolean).every((x) => /^(รอติดตั้ง|ยังไม่ติดตั้ง|ประกอบ.*เรียบร้อย)$/.test(x)));
};
// A retracted problem only removes its own flag. If someone else reported the same problem while it was open, their note
// becomes the ticket and the point stays to fix; a different open job wins too.
async function retract(env, v, id, who, now, reopened) {
  if (!v.crewFix || v.st !== "open" || (await openTickets(env, v.k, v.i)).length) return null;
  const notes = await pointNotes(env, v.k, v.i), last = notes.filter((n) => n.d.ev).at(-1)?.d.at || 0;
  for (const n of notes) if (n.id !== id && n.d.crew && n.d.st === "note" && isProblem(n.d.t) && n.d.at > last && (n.d.crewFix || n.d.at >= since(v))
    && await put(env, "issues", n.id, { ...n.d, st: "open", crewFix: true }, n.base, who)) { reopened.push(n.id); return "x"; }
  return await setR2(env, v.k, v.i, "x", "w", who, now) ? "w" : null;
}
// Use the same storage as statusOf and CS. Only the 29 original items use b.
// Custom items and every repeated room (including "0~2") live in e.
// cid: the save this write belongs to. The room keeps it, so the same save sent again finds its own write instead of
// taking it for someone else's change (it answered 412 and the phone dropped the note and photos).
async function setR2(env, k, i, from, to, who, now, seed, cid = "") {
  const bi = /^\d+$/.test(i) ? Number(i) : -1;
  if (bi >= N) return false;
  for (let n = 0; n < 5; n++) {
    const r = await get(env, "r2", k);
    if (!r && !seed) return false;
    const d = r ? r.d : { b: seed, e: {}, c: false, d: "" };
    const e = d.e && typeof d.e === "object" ? d.e : {};
    const b = d.b || seed;
    if (bi >= 0 && (typeof b !== "string" || b.length !== N)) return false;
    const current = bi >= 0 ? b[bi] : (e[i] || "-");
    if (cid && d.cid === cid && current === to) return true;
    if (from === "quick") {
      if (!["w", "-"].includes(code(current))) return "changed";
    } else if (from !== null && current !== from) return false;
    const next = bi >= 0 ? { ...d, b: b.slice(0, bi) + to + b.slice(bi + 1) }
                         : { ...d, e: { ...e, [i]: to } };
    if (await put(env, "r2", k, { ...next, by: who, at: now, ...(cid ? { cid } : {}) }, r ? r.at : 0, who)) return true;
  }
  return false;
}
// Owner 2026-12-21 "ปิดใบงานเองเลย": a contractor's done closes the point's open CS fix tickets, as CS does when it marks
// the item done (st closed, cb, cat). The note keeps their ids, so deleting it or switching it back to a problem reopens them.
async function openTickets(env, k, i) {
  return (await again(() => env.DB.prepare("SELECT id,data,at FROM docs WHERE col='issues' AND del=0 AND json_extract(data,'$.k')=? AND CAST(json_extract(data,'$.i') AS TEXT)=? AND json_extract(data,'$.st') IN ('open','fixed')").bind(k, String(csItem(i))).all())).results || [];
}
// until: only tickets reported by then (an old note edited to done does not close a newer problem); left counts the others.
async function closeOpen(env, k, i, who, now, skip, until = Infinity) {
  const closed = []; let left = 0;
  for (const r of await openTickets(env, k, i)) {
    const d = JSON.parse(r.data);
    if (r.id === skip) continue;
    if (since(d) > until) { left++; continue; }
    if (await put(env, "issues", r.id, { ...d, st: "closed", cb: who, cat: now }, r.at, who)) closed.push(r.id);
  }
  return { closed, left };
}
// A done (v) that goes away gives back the tickets it closed, unless a later status still stands: a later crew done takes
// them over, so deleting that one gives them back. A crew problem never comes back beside another open ticket: it waits
// as a note (crewFix kept) and retract() can make it the ticket again.
async function reopen(env, v, id, who) {
  const ids = Array.isArray(v.closed) ? v.closed : [];
  if (!ids.length) return [];
  const later = (await pointNotes(env, v.k, v.i)).filter((n) => n.id !== id && (n.d.ev || n.d.und && !isProblem(n.d.t)) && n.d.at > v.at).at(-1);
  if (later) {
    if (later.d.crew && later.d.ev) await put(env, "issues", later.id, { ...later.d, closed: [...new Set([...(later.d.closed || []), ...ids])] }, later.base, who);
    return [];
  }
  const back = []; let open = (await openTickets(env, v.k, v.i)).length;
  for (const x of ids) {
    const r = await get(env, "issues", x);
    if (r?.d?.st !== "closed") continue;
    const { cb, cat, ...d } = r.d, wait = d.crew && open;
    if (await put(env, "issues", x, { ...d, st: wait ? "note" : "open", ...(d.crew ? { crewFix: true } : {}) }, r.at, who) && !wait) { back.push(x); open++; }
  }
  return back;
}
// After an "installed" note stops saying so (deleted, or switched), the point follows what still stands: to fix with a
// ticket open, done if the last status left says done, else not installed.
async function undone(env, v, id, who, now) {
  if ((await openTickets(env, v.k, v.i)).length) return await setR2(env, v.k, v.i, "1", "x", who, now) ? "x" : null;
  const last = (await pointNotes(env, v.k, v.i)).filter((n) => n.id !== id && (n.d.ev || n.d.und)).at(-1);
  return last?.d.ev !== "1" && await setR2(env, v.k, v.i, "1", "w", who, now) ? "w" : null;
}
// Whether this contractor deleted the note: the deleted row keeps nothing, its audit row keeps the note.
async function deletedBy(env, id, uid) {
  const r = await env.DB.prepare("SELECT (SELECT data FROM audit WHERE col='issues' AND id=docs.id AND op='delete' ORDER BY n DESC LIMIT 1) data FROM docs WHERE col='issues' AND id=? AND del=1").bind(id).first();
  try { return JSON.parse(r?.data || "null")?.crew?.id === uid; } catch { return false; }
}

// POST {id, t, v, ph} changes one note: its text, its photos (ph: the full new list), and with v "1" | "p" | "g" its status (installed, installing, or back to a problem/log
// entry: the room's item turns not installed again without deleting the entry). {id, del: true} deletes it.
// Only the contractor who wrote it may, or an app admin (adm) for any contractor's note.
async function fixNote(request, env, u, mb, unitsText) {
  const b = await request.json().catch(() => ({})), id = String(b.id || "");
  if (!/^i[0-9a-z]{4,40}$/.test(id)) return json({ error: "bad" }, 400);
  const cur = await get(env, "issues", id), v = cur?.d;
  if (!v || !v.crew || (v.crew.id !== u.id && !mb.adm)) return json({ error: "not yours" }, 403);
  if (!mb.adm && !owns(mb, v.i)) return json({ error: "team" }, 403);
  if (mb.fl && !onFloor(mb, (await unitList(env, unitsText)).get(v.k)?.f)) return json({ error: "floor" }, 403);
  const who = `${u.name} (${u.web ? "Web" : "LINE"} ${mb.adm ? "admin" : mb.team.n})`, now = Date.now();
  if (b.del) {
    // A done goes in this order: the fixes and the point first, the note last. Stopped half way, the same request finishes
    // it; with the note gone first, the point stayed done for good.
    const early = v.ev === "1" ? await reopen(env, v, id, who) : null, eSt = early && await undone(env, v, id, who, now);
    const [w] = await again(() => env.DB.batch([
      env.DB.prepare("UPDATE docs SET data='{}', del=1, at=MAX(?, at+1) WHERE col='issues' AND id=? AND at=? AND del=0").bind(now, id, cur.at),
      env.DB.prepare("INSERT INTO audit (col,id,op,data,at,who) SELECT 'issues',?,'delete',?,?,? WHERE changes() > 0").bind(id, JSON.stringify(v), now, who)]));
    if (!w.meta.changes) return json({ error: "busy" }, 409);
    const reopened = early || await reopen(env, v, id, who);
    let st = early ? eSt : await retract(env, v, id, who, now, reopened);
    // It had taken a done away and nothing changed the point since: the done stands again, with the fixes it had closed.
    if (v.und && (v.und === true || (await get(env, "issues", v.und))?.d.ev === "1") && !(await pointNotes(env, v.k, v.i)).some((n) => n.d.at > v.at && (n.d.ev || STATUS.test(n.d.t || "")))) {
      const closed = [];
      for (const t of await openTickets(env, v.k, v.i)) if ((v.back || []).includes(t.id) && await put(env, "issues", t.id, { ...JSON.parse(t.data), st: "closed", cb: who, cat: now }, t.at, who)) closed.push(t.id);
      if (!(await openTickets(env, v.k, v.i)).length && (await setR2(env, v.k, String(v.i), "w", "1", who, now) || await setR2(env, v.k, String(v.i), "x", "1", who, now))) st = "1";
      return json({ ok: true, st, reopened, closed });
    }
    // An undo of a save on a point nobody had checked leaves no trace: back to not checked, unless another status note stands.
    if (v.was === "-" && now - v.at < 600000 && (st === "w" || !st && v.t.startsWith("สถานะ: ยังไม่ติดตั้ง"))
      && !(await pointNotes(env, v.k, v.i)).some((n) => n.d.ev || STATUS.test(n.d.t || "")) && await setR2(env, v.k, String(v.i), "w", "-", who, now)) st = "-";
    return json({ ok: true, st, reopened });
  }
  const HEAD = /^(สถานะ: เสร็จ|สถานะ: กำลังติดตั้ง|สถานะ: ยังไม่ติดตั้ง|แจ้งปัญหา)/, head0 = HEAD.exec(String(v.t || ""))?.[1] || "";
  // The status head is ours to write; a page that sends it back inside the text must not double it.
  let t = String(b.t || "").trim().slice(0, 500);
  if (head0 && t.startsWith("สถานะ: ")) t = t.replace(HEAD, "").trim();
  const head = head0 && { 1: "สถานะ: เสร็จ", p: "แจ้งปัญหา", w:"สถานะ: ยังไม่ติดตั้ง", g: GOING }[b.v] || head0, flip = head !== head0;
  const ph = Array.isArray(b.ph) ? photoIds(b.ph, [...(v.ph || []), ...(v.ph2 || [])]).filter((x) => !(v.ph2 || []).includes(x)) : v.ph || [];
  if (!head && !t && !ph.length && !(v.ph2 || []).length) return json({ error: "bad" }, 400);
  // A status saves on tap and its text or photos follow (owner 2026-12-22). Finishing that save is not an edit; its time
  // moves on so CS still sees it as new.
  const fresh = head0 && v.crew.id === u.id && !(v.ph || []).length && now - v.at < 600000 && [head0, head0 + "\nยังไม่ติดตั้ง"].includes(v.t);
  const nv = { ...v, i: csItem(v.i), t: head ? head + (t ? "\n" + t : "") : t, ph, ...(fresh ? { at: now } : { edited: now }) };
  let closed = [], reopened = [], left = 0;
  if (flip && head === "แจ้งปัญหา") {
    const x = (await unitList(env, unitsText)).get(v.k);
    if (!x) return json({error:"unit"},404);
    delete nv.ev; delete nv.closed; nv.pat = now;
    reopened = await reopen(env, v, id, who);
    if (!await report(env,x,id,nv,cur.at,who,now)) return json({error:"busy"},409);
    return json({ok:true, iss:issOut(id,nv,u,mb.adm), st:"x",closed,reopened});
  }
  if (flip && v.crewFix) { nv.st="note"; delete nv.crewFix; delete nv.cb; delete nv.cat; delete nv.pat; }
  if (flip) { if (head === "สถานะ: เสร็จ") { nv.ev = "1"; delete nv.und; delete nv.back; ({ closed, left } = await closeOpen(env, v.k, v.i, who, now, id, since(v))); if (closed.length) nv.closed = closed; } else { delete nv.ev; delete nv.closed; } }
  let st = null;
  // The point before the note: stopped in between, the same edit still counts as a switch and sets it. left: a newer problem
  // is open, so this edit changes the history only.
  if (flip && head === "สถานะ: เสร็จ" && !left && await setR2(env, v.k, v.i, null, "1", who, now, (await unitList(env, unitsText)).get(v.k)?.s0)) st = "1";
  if (!await put(env, "issues", id, nv, cur.at, who)) { if (closed.length) await reopen(env, { ...nv, closed }, id, who); if (st) await undone(env, v, id, who, now); return json({ error: "busy" }, 409); }
  if (flip && head === "สถานะ: เสร็จ") {}
  else if (flip && head0 === "สถานะ: เสร็จ") { reopened = await reopen(env, v, id, who); st = await undone(env, v, id, who, now); }
  else if (flip && v.crewFix) st = await retract(env, v, id, who, now, reopened);
  else if (flip && b.v==="w") {
    const x=(await unitList(env,unitsText)).get(v.k);
    if (x && await setR2(env,v.k,v.i,"-","w",who,now,x.s0)) st="w";
  }
  return json({ ok: true, iss: issOut(id, nv, u, mb.adm), st, closed, reopened, kept: left > 0 });
}

// /api/crew/*: answers the contractor app. `poke` tells open CS pages to pull.
export async function crew(request, env, p, unitsText, poke, wait = () => {}, hub = null, webUser = null) {
  const u = webUser || await lineUser(request, env);
  if (!u) return json({ error: "line" }, 401);
  const m = request.method;
  // A save names the account it was written under, so work kept on a shared phone never goes out in someone else's name.
  const own = request.headers.get("x-crew-id");
  if (!u.web && m === "POST" && own && own !== u.id) return json({ error: "account" }, 401);
  if (p === "/api/crew/me" && m === "GET") return me(env, u);
  if (p === "/api/crew/join" && m === "POST") { const r = await join(request, env, u, wait); poke(); return r; }
  const mb = await member(env, u, !u.web && /^\/api\/crew\/(blob|plan)\//.test(p), request.headers.get("x-crew-tm") || "");
  if (!mb) return json({ error: "not approved" }, 403);
  if (u.web && m === "POST" && request.headers.get("x-crew-tm") !== mb.team.k) return json({ error: "team" }, 403);
  // Live updates: the same hub as the CS app; every saved change sends "sync" and the app pulls.
  if (p === "/api/crew/live") {
    if (request.headers.get("upgrade") !== "websocket" || !hub) return json({ error: "websocket only" }, 426);
    const r = await hub(request);
    return new Response(null, { status: 101, webSocket: r.webSocket, headers: { "sec-websocket-protocol": "crew" } });
  }
  if (p === "/api/crew/avatar" && m === "POST") return saveAvatar(request,env,"crew:"+u.id,poke);
  // Notes and suggestions in the reader's language (owner 2026-12-23); correcting a translation stays with CS.
  if (p === "/api/crew/tr" && m === "POST") return translate({ request, env, user: { ro: true } });
  if (p === "/api/crew/faces" && m === "GET") return faces(request, env, faceKey);
  if (p === "/api/crew/data" && m === "GET") {
    // LINE gives a new address when someone changes their picture and the old one stops working. "at" stays, so nobody editing this member gets a conflict.
    if (!u.web && LINE_PIC.test(u.pic) && mb.m.pic !== u.pic) wait(env.DB.prepare("UPDATE docs SET data=json_set(data,'$.pic',?) WHERE col='crew' AND id=? AND del=0").bind(u.pic, u.id).run().catch(() => {}));
    const q = new URL(request.url).searchParams;
    return data(env, u, unitsText, mb, u.web && q.get("v") === "2" ? { since: Math.max(0, parseInt(q.get("since") || "0", 10) || 0), key: q.get("key") || "" } : null);
  }
  if (m === "POST" && /^\/api\/crew\/(set|fix|photo)$/.test(p) && !mb.can.w) return json({ error: "view only" }, 403);
  if (p === "/api/crew/set" && m === "POST") { const r = await setItem(request, env, u, unitsText, mb); if (r.ok) poke(); return r; }
  if (p === "/api/crew/fix" && m === "POST") { const r = await fixNote(request, env, u, mb, unitsText); poke(); return r; }
  if (p === "/api/crew/photo" && m === "POST") return upload({ request, env, user: { id: u.web ? u.id : "LINE", name: `${u.name} · ${mb.team.n}` } });
  if (p.startsWith("/api/crew/blob/") && m === "GET") {
    const id = p.slice(15);
    if (u.web) {
      // Only serve attachments belonging to issues visible to this team.
      const refs = await env.DB.prepare(
        "SELECT json_extract(data,'$.k') k, json_extract(data,'$.i') i FROM docs WHERE col='issues' AND del=0 AND instr(data,?)>0 AND (EXISTS(SELECT 1 FROM json_each(docs.data,'$.ph') WHERE value=?) OR EXISTS(SELECT 1 FROM json_each(docs.data,'$.ph2') WHERE value=?))"
      ).bind(id,id,id).all();
      const U = mb.fl ? await unitList(env, unitsText) : null;
      if (!refs.results.some(r=>owns(mb, r.i) && (!U || onFloor(mb, U.get(r.k)?.f)))) return json({error:"photo"},404);
    }
    // s=1: the small copy, for the photo grids.
    return (new URL(request.url).searchParams.get("s") === "1" ? thumb : blob)({request,env,params:{id}});
  }
  if (p.startsWith("/api/crew/plan/") && m === "GET") {
    const k = p.slice(15); if (!/^[\w.-]+\.webp$/.test(k)) return new Response("Not found", { status: 404 });
    const o = await env.PHOTOS.get("plans/" + k);
    return o ? new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "image/webp", "cache-control": "private, max-age=86400" } }) : new Response("Not found", { status: 404 });
  }
  return new Response("Not found", { status: 404 });
}
