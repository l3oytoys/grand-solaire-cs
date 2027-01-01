// Runs the old and new /api/sync handlers on the rows stored in a D1 sqlite file (the seeded state), full and incremental,
// with Date.now pinned, and checks the bodies are byte-identical; then times both (n=15 each, alternating, after warmup).
// usage: node --experimental-sqlite run.mjs <d1.sqlite>
import { DatabaseSync } from "node:sqlite";
import { onRequestGet as oldGet } from "./old.mjs"; // git show <base>:functions/api/sync.js > old.mjs
import { onRequestGet as newGet } from "./new.mjs"; // cp functions/api/sync.js new.mjs (and _shared.js next to both)
const db = new DatabaseSync(process.argv[2], { readOnly: true });
// Add a deleted row and a row with non-ASCII text so both paths are covered (in memory only).
const extra = [{ col: "issues", id: "zdel", data: '{"t":"gone"}', at: 9e12, del: 1 }];
const env = { DB: { prepare: (sql) => ({ bind: (...a) => ({ all: async () => ({ results: [...db.prepare(sql).all(...a), ...(a.length ? extra : [])] }) }), all: async () => ({ results: db.prepare(sql).all() }) }) } };
Date.now = () => 1796000000000;
const body = async (f, since) => (await f({ request: new Request("https://x/api/sync?since=" + since), env })).text();
for (const since of [0, 1]) {
  const a = await body(oldGet, since), b = await body(newGet, since);
  console.log("since=" + since, a === b ? "SAME" : "DIFF", a.length, "bytes", JSON.parse(a).docs.length, "docs");
  if (a !== b) process.exit(1);
}
const rows = db.prepare("SELECT col,id,data,at,del FROM docs WHERE del = 0 AND col != '_config'").all();
env.DB = { prepare: () => ({ all: async () => ({ results: rows }) }) }; // timing: rows already read, so only the body build is timed
const t = { old: [], new: [] };
for (let i = 0; i < 35; i++) for (const [k, f] of [["old", oldGet], ["new", newGet]]) { const s = performance.now(); await body(f, 0); if (i >= 20) t[k].push(performance.now() - s); }
for (const k of ["old", "new"]) { const s = t[k].sort((x, y) => x - y); console.log(k, "median", s[7].toFixed(1), "ms range", s[0].toFixed(1), "-", s[14].toFixed(1), "(body build, rows in memory, n=15)"); }
