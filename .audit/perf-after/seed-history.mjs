// Extra checklist taps: each tap rewrites the whole r2 doc and appends one audit row, as save() does.
// usage: node seed-history.mjs <base-url> <user> <pw> <units.json> <taps>
import fs from "node:fs";
const [BASE, USER, PW, UNITS, TAPS] = process.argv.slice(2);
const key = u => "u" + u.replace(/[^0-9A-Za-z]+/g, "-");
const cookie = (await fetch(BASE + "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: USER, pw: PW }) })).headers.get("set-cookie").split(";")[0];
const units = JSON.parse(fs.readFileSync(UNITS, "utf8"));
let i = 0, errors = 0; const n = +TAPS;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < n) { const j = i++, u = units[j % units.length];
  const b = Array.from({ length: 29 }, (_, x) => "1x-fw"[(x * 7 + j) % 5]).join("");
  const r = await fetch(BASE + "/api/doc/r2/" + key(u[0]), { method: "PUT", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ b, e: {}, c: false, d: "", by: "Kob", at: Date.now() }) });
  if (!r.ok) errors++; } }));
console.log(JSON.stringify({ taps: n, errors }));
