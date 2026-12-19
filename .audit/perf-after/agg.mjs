// usage: agg.mjs <tag> <tree>:<port>...  prints median [min-max] (n) of every numeric leaf per tree
import fs from "node:fs";
const [tag, ...tps] = process.argv.slice(2), dir = new URL("./results/", import.meta.url).pathname;
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const out = {};
for (const tp of tps) {
  const t = tp.split(":")[0], vals = {};
  for (const f of fs.readdirSync(dir).filter(f => f.startsWith(`${tag}-${t}-`) && f.endsWith(".json"))) {
    const txt = fs.readFileSync(dir + f, "utf8"); if (!txt.trim()) continue;
    const walk = (o, p) => { for (const [k, v] of Object.entries(o)) { if (/Detail|byUrl|warmUrl/.test(k)) continue; if (Array.isArray(v) && v.every(x => typeof x === "number")) (vals[p + k] ??= []).push(...v); else if (typeof v === "number") (vals[p + k] ??= []).push(v); else if (v && typeof v === "object" && !Array.isArray(v)) walk(v, p + k + "."); } };
    walk(JSON.parse(txt).result, "");
  }
  for (const [k, a] of Object.entries(vals)) (out[k] ??= {})[t] = `${Math.round(med(a))} [${Math.round(Math.min(...a))}-${Math.round(Math.max(...a))}] n=${a.length}`;
}
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(18), tps.map(tp => (v[tp.split(":")[0]] || "-").padEnd(28)).join(""));
