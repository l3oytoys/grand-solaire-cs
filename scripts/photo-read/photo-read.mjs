// Reads a unit's waiting photos without the API: a person or Claude looks at them, this tool does the rest. How to: wiki/photo-reading.md
//   node scripts/photo-read/photo-read.mjs wait                 units with photos waiting
//   node scripts/photo-read/photo-read.mjs pull 125 126         photos, numbered sheets and a brief per unit, into .photo-read/ (never committed)
//   node scripts/photo-read/photo-read.mjs push 125 [--live]    .photo-read/125.answers.json -> proposals to confirm in the app; without --live it only checks
//   node scripts/photo-read/photo-read.mjs learn [--save]       what people kept or changed of the answers so far; --save writes it to knowledge.json
// Proposals only (docs, col airead). Statuses (r2) and notes (issues) are never written here.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../.."), out = path.join(root, ".photo-read"), KN = path.join(here, "knowledge.json");
const env = { ...process.env, CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN || "dummy-token-replaced-by-proxy", CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID || "9f67c976ec62a2488dc371d23bb80d5f" };
const wr = (a, o = {}) => execFileSync("npx", ["wrangler", ...a], { cwd: root, env, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"], ...o });
const sql = (q) => JSON.parse(wr(["d1", "execute", "gs-room-ready", "--remote", "--json", "--command", q]).toString())[0].results;
const know = () => JSON.parse(readFileSync(KN, "utf8"));
const units = (l) => l.map((x) => { if (!/^\d{3,4}$/.test(x)) throw new Error("not a unit number: " + x); return x; });
const WORD = { 1: "เสร็จ", x: "ต้องแก้ไข", w: "ยังไม่ติดตั้ง", 0: "มองไม่ชัด" };

export const stOf = (s, i) => (/^\d+$/.test(i) ? s.b?.[+i] : s.e?.[i]) || "-";
// The answers as the app stores them. ans: {item: [status, [photo numbers], reason]}; every fault stops the unit.
// old: the unit's answers so far. They stay, for what is still open and for the photos of what was confirmed; a new answer replaces its own.
export function proposal(k, ans, state, inbox, now, old) {
  const L = [...inbox].sort((a, b) => a.at - b.at), a = {}, bad = [];
  for (const [i, v] of Object.entries(ans)) {
    const [c, ph = [], t = ""] = Array.isArray(v) ? v : [];
    if (!"1xw0".includes(c) || String(c).length !== 1) { bad.push(`${i}: status ${c}`); continue; }
    if (stOf(state, i) !== "-") continue; // checked by someone since: their status stands
    if (!Array.isArray(ph) || ph.length > 2 || ph.some((n) => !L[n - 1])) { bad.push(`${i}: photo ${ph}`); continue; }
    if (typeof t !== "string" || t.length > 120) { bad.push(`${i}: reason`); continue; }
    a[i] = [c, ph.map((n) => L[n - 1].id), "x0".includes(c) ? t.trim() : ""];
  }
  if (bad.length) throw new Error(`${k}: ${bad.join(", ")}`);
  if (!L.length || !Object.keys(a).length) throw new Error(`${k}: nothing to propose`);
  return { k, u: L[0].u, f: L[0].f, st: "ok", t0: now, n: L.length, ph: [...new Map([...(old?.ph || []), ...L.map((x) => [x.id, x.ph])])], q: Object.keys(a).length, by: "Claude", a: { ...old?.a, ...a }, ms: 0 };
}
// Per item: how many answers the unit has a status for now, and the ones that status differs from. "Not clear" is no answer.
// An answer entered without a second look counts as unchanged, so only the changes teach something.
export function compare(reads, states) {
  const R = {};
  for (const r of reads) for (const [i, [c]] of Object.entries(r.a || {})) {
    const s = stOf(states[r.k] || {}, i); if (c === "0" || !"1xw".includes(s)) continue;
    const o = (R[i] ??= { seen: 0, changed: [] }); o.seen++; if (s !== c) o.changed.push([r.u, c, s]);
  }
  return R;
}
const inboxOf = (l) => sql(`SELECT id, json_extract(data,'$.k') k, json_extract(data,'$.u') u, json_extract(data,'$.f') f, json_extract(data,'$.ph') ph, json_extract(data,'$.at') at FROM docs WHERE col='inbox' AND del=0 AND json_extract(data,'$.x') IS NULL AND json_extract(data,'$.k') IN (${l.map((x) => `'u${x}'`)}) ORDER BY json_extract(data,'$.at')`);
const states = (where) => Object.fromEntries(sql(`SELECT id, data FROM docs WHERE col='r2' AND del=0 AND ${where}`).map((r) => [r.id, JSON.parse(r.data)]));

async function pull(l) {
  mkdirSync(out, { recursive: true }); const box = inboxOf(l), K = know(), { chromium } = createRequire(import.meta.url)("playwright");
  const id = process.env.CS_USER, pw = process.env.CS_PASS, site = "https://cs.aehome.workers.dev"; let cookie = "";
  if (id && pw) { const r = await fetch(site + "/api/login", { method: "POST", headers: { "user-agent": "curl/8.5.0" }, body: JSON.stringify({ id, pw }) }); if (!r.ok) throw new Error("login " + r.status); cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "); }
  const b = await chromium.launch();
  for (const u of l) {
    const L = box.filter((x) => x.k === "u" + u); let got = 0; if (!L.length) { console.log(u, "no photo waiting"); continue; }
    for (const [n, x] of L.entries()) {
      const f = path.join(out, `${u}-${String(n + 1).padStart(2, "0")}.jpg`); if (existsSync(f)) { got++; continue; }
      if (/^p[0-9a-z]+$/.test(x.ph)) { try { wr(["r2", "object", "get", "gs-room-ready-photos/" + x.ph, "--remote", "--file", f]); got++; } catch { console.log(u, n + 1, "not in R2"); } }
      else if (cookie) { const r = await fetch(`${site}/api/blob/${encodeURIComponent(x.ph)}`, { headers: { cookie, "user-agent": "curl/8.5.0" } }); if (r.ok) { writeFileSync(f, Buffer.from(await r.arrayBuffer())); got++; } else console.log(u, n + 1, r.status); }
      else console.log(u, n + 1, "is in Telegram: needs CS_USER and CS_PASS");
    }
    const has = L.map((_, n) => `${u}-${String(n + 1).padStart(2, "0")}.jpg`).filter((f) => existsSync(path.join(out, f)));
    for (let j = 0; j < has.length; j += 6) { const p = await b.newPage({ viewport: { width: 1980, height: 1500 } }), html = path.join(out, "sheet.html"); writeFileSync(html, `<body style="margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font:700 40px sans-serif">${has.slice(j, j + 6).map((f) => `<div style="position:relative;height:740px"><img src="${f}" style="width:100%;height:100%;object-fit:contain"><b style="position:absolute;left:0;top:0;background:#000;color:#fff;padding:0 12px">${+f.slice(-6, -4)}</b></div>`).join("")}`); await p.goto(pathToFileURL(html).href, { waitUntil: "load" }); await p.screenshot({ path: path.join(out, `${u}-sheet${j / 6 + 1}.jpg`), quality: 85 }); await p.close(); }
    const f = Number(L[0].f), S = states(`id GLOB 'u${f}[0-9][0-9]'`), me = S["u" + u] || {}, done = (s) => [...(s.b || "")].filter((c) => "1xw".includes(c)).length + Object.values(s.e || {}).filter((c) => "1xw".includes(c)).length;
    const near = Object.entries(S).filter(([k, s]) => k !== "u" + u && done(s) >= 36).sort((a, z) => (z[1].at || 0) - (a[1].at || 0)).slice(0, 5);
    const free = Object.keys(K).filter((i) => stOf(me, i) === "-");
    writeFileSync(path.join(out, u + ".brief.md"), `# ${u}: ${L.length} photos, ${free.length} items to answer\nRooms beside it: ${near.map(([k]) => k.slice(1)).join(" ")}\n\n${free.map((i) => { const k = K[i]; return `- \`${i}\` ${k.a} · ${k.n} | ${near.map(([, s]) => stOf(s, i)).join("")} | ${k.tip}${k.words.length ? ` | ${k.words.join(" / ")}` : ""}${k.read.changed ? ` | people changed ${k.read.changed}/${k.read.seen}` : ""}`; }).join("\n")}\n`);
    console.log(u, `${got}/${L.length} photos, brief: .photo-read/${u}.brief.md, answers go to .photo-read/${u}.answers.json`);
  }
  await b.close();
}
function push(l, live) {
  const box = inboxOf(l), S = states(`id IN (${l.map((x) => `'u${x}'`)})`), now = Date.now(), rows = [], old = Object.fromEntries(sql(`SELECT id, data FROM docs WHERE col='airead' AND del=0 AND id IN (${l.map((x) => `'u${x}'`)})`).map((r) => [r.id, JSON.parse(r.data)]));
  for (const u of l) { const p = proposal("u" + u, JSON.parse(readFileSync(path.join(out, u + ".answers.json"), "utf8")), S["u" + u] || {}, box.filter((x) => x.k === "u" + u), now, old["u" + u]), n = {}; for (const [c] of Object.values(p.a)) n[WORD[c]] = (n[WORD[c]] || 0) + 1; console.log(u, p.q, "new answers; in all", n); rows.push(p); }
  if (!live) { console.log("checked only; add --live to send"); return; }
  const f = path.join(out, "push.sql"); writeFileSync(f, rows.map((p) => `INSERT INTO docs (col,id,data,at,del) VALUES ('airead','${p.k}','${JSON.stringify(p).replace(/'/g, "''")}',${now},0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, at=MAX(excluded.at,docs.at+1), del=0;`).join("\n"));
  wr(["d1", "execute", "gs-room-ready", "--remote", "--file", f, "--yes"]); console.log("sent: the units show \"รอยืนยัน\" in the app");
}
function learn(save) {
  const R = compare(sql("SELECT data FROM docs WHERE col='airead' AND del=0").map((r) => JSON.parse(r.data)), states("id IN (SELECT id FROM docs WHERE col='airead' AND del=0)")), K = know(); let seen = 0, ch = 0;
  for (const [i, r] of Object.entries(R)) { seen += r.seen; ch += r.changed.length; for (const [u, c, s] of r.changed) console.log(`${u} ${K[i]?.a || ""} · ${K[i]?.n || i}: ${WORD[c]} -> ${WORD[s]}`); if (K[i]) K[i].read = { seen: r.seen, changed: r.changed.length }; }
  console.log(`changed ${ch} of ${seen}`); if (save) { writeFileSync(KN, `{\n${Object.entries(K).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`); console.log("saved to knowledge.json; add what the changes teach to its tips"); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...r] = process.argv.slice(2), flag = (f) => r.includes(f), l = units(r.filter((x) => !x.startsWith("--")));
  if (cmd === "wait") for (const x of sql("SELECT json_extract(data,'$.u') u, count(*) n FROM docs WHERE col='inbox' AND del=0 AND json_extract(data,'$.x') IS NULL GROUP BY 1 ORDER BY 1")) console.log(x.u, x.n);
  else if (cmd === "pull" && l.length) await pull(l); else if (cmd === "push" && l.length) push(l, flag("--live")); else if (cmd === "learn") learn(flag("--save"));
  else { console.log("wait | pull <units> | push <units> [--live] | learn [--save]"); process.exitCode = 1; }
}
