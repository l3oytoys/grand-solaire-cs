// Seed a local Grand Solaire CS instance with production-like volume, through the HTTP API only.
// usage: node seed.mjs <base-url> <user> <pw> <units.json> <photo-dir>
// Shapes copied from public/index.html: save() (r2), submitIssue()/cmNote() (issues), saveCs() (cs_log).
import fs from "node:fs";
const [BASE, USER, PW, UNITS, PHDIR] = process.argv.slice(2);
const N = 29; // ITEMS.length (units.json bits are 29 chars)
let seed = 1; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = a => a[Math.floor(rnd() * a.length)];
const key = u => "u" + u.replace(/[^0-9A-Za-z]+/g, "-");

const lr = await fetch(BASE + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: USER, pw: PW }) });
const cookie = lr.headers.get("set-cookie").split(";")[0];
let errors = 0, reqs = 0;
async function call(m, path, body, type = "application/json") {
  reqs++;
  const r = await fetch(BASE + path, { method: m, headers: { cookie, "content-type": type }, body: type === "application/json" ? JSON.stringify(body) : body });
  if (!r.ok) { errors++; return null; }
  return r.json();
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); })); }

// 1. photos into local R2 (as the app's upload does when there is no Telegram token)
const files = fs.readdirSync(PHDIR).filter(f => f.endsWith(".jpg"));
const photoIds = [];
await pool(files, 4, async f => { const r = await call("POST", "/api/upload?cap=seed", fs.readFileSync(PHDIR + "/" + f), "image/jpeg"); if (r) photoIds.push(r.id); });

const units = JSON.parse(fs.readFileSync(UNITS, "utf8"));
const people = ["Kob", "Nok", "Ploy", "Bee", "Tan", "Mint"];
const now = Date.now(), day = 864e5;
const chars = ["1", "1", "1", "1", "x", "f", "w", "-"];

// 2. r2: one checklist doc per unit for ~90% of units, then 2 more saves on a third of them (history in audit)
const r2Units = units.filter(() => rnd() < 0.9);
const r2doc = () => ({ b: Array.from({ length: N }, () => pick(chars)).join(""), e: {}, c: rnd() < 0.3, d: rnd() < 0.3 ? "2026-11-" + (10 + Math.floor(rnd() * 19)) : "", by: pick(people), at: now - Math.floor(rnd() * 30 * day) });
await pool(r2Units, 8, u => call("PUT", "/api/doc/r2/" + key(u[0]), r2doc()));
await pool(r2Units.filter(() => rnd() < 0.33).flatMap(u => [u, u]), 8, u => call("PUT", "/api/doc/r2/" + key(u[0]), r2doc()));

// 3. issues: ~3500, 0-4 photo ids each, some with fix photos (ph2)
const sts = ["open", "open", "open", "fixed", "note"];
const issues = Array.from({ length: 3500 }, (_, j) => { const u = pick(units), nph = Math.floor(rnd() * 5);
  return ["i" + (now - j * 1000).toString(36) + j.toString(36), { k: key(u[0]), u: u[0], i: Math.floor(rnd() * N), st: pick(sts), t: "รอยร้าวที่ผนังข้างหน้าต่าง ต้องฉาบใหม่และทาสีทับ".slice(0, 10 + Math.floor(rnd() * 30)), team: u[5] || "", tr: pick(["pa", "el", "pl", "ot"]), due: rnd() < 0.4 ? "2026-12-" + (10 + Math.floor(rnd() * 20)) : "", ph: Array.from({ length: nph }, () => pick(photoIds)), ph2: rnd() < 0.2 ? [pick(photoIds)] : [], by: pick(people), at: now - Math.floor(rnd() * 30 * day) }]; });
await pool(issues, 8, ([id, d]) => call("PUT", "/api/doc/issues/" + id, d));

// 4. cs_log: ~400 stage entries
const stg = ["insp", "con", "cdone", "ready", "cust"];
const logs = Array.from({ length: 400 }, (_, j) => { const u = pick(units), s = pick(stg);
  return ["l" + (now - j * 997).toString(36) + j.toString(36), { k: key(u[0]), u: u[0], s, d: "2026-11-" + (10 + Math.floor(rnd() * 19)), t: rnd() < 0.5 ? "ok" : "", ph: rnd() < 0.5 ? [pick(photoIds)] : [], by: pick(people), at: now - Math.floor(rnd() * 30 * day), ...(s === "cust" ? { r: 1, res: "ok" } : {}) }]; });
await pool(logs, 8, ([id, d]) => call("PUT", "/api/doc/cs_log/" + id, d));

console.log(JSON.stringify({ photos: photoIds.length, r2: r2Units.length, issues: issues.length, cs_log: logs.length, requests: reqs, errors }));
fs.writeFileSync(new URL("./photo-ids.json", import.meta.url), JSON.stringify(photoIds));
