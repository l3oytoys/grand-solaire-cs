// Server-side CPU of the /api/sync body build, current (parse + stringify) vs splice the stored JSON text. usage: node srvbench.mjs sync.json
import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).docs.map(d => ({ col: d.col, id: d.id, at: d.at, del: d.del ? 1 : 0, data: JSON.stringify(d.data) }));
const cur = () => JSON.stringify({ now: 1, docs: rows.map(r => ({ col: r.col, id: r.id, del: !!r.del, at: r.at, data: r.del ? null : JSON.parse(r.data) })) });
const splice = () => '{"now":1,"docs":[' + rows.map(r => `{"col":${JSON.stringify(r.col)},"id":${JSON.stringify(r.id)},"del":${!!r.del},"at":${r.at},"data":${r.del ? "null" : r.data}}`).join(",") + "]}";
if (cur() !== splice()) throw new Error("outputs differ");
for (const [n, f] of [["current", cur], ["splice", splice], ["current", cur], ["splice", splice]]) { for (let i = 0; i < 20; i++) f(); const t = []; for (let i = 0; i < 15; i++) { const s = performance.now(); f(); t.push(performance.now() - s); } t.sort((a, b) => a - b); console.log(n, "median", t[7].toFixed(1), "ms range", t[0].toFixed(1), "-", t[14].toFixed(1), "rows", rows.length, "bytes", f().length); }
