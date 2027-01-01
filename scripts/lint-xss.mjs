// Fails when public/index.html puts text people can type into HTML without esc(). Run with `npm run lint:xss`.
// It reads the app's script, finds every template literal that builds HTML (its text has a tag), and checks each ${...}
// directly inside it: if the expression reads a user-typed value (names, notes, unit fields, contractor and category
// names) outside esc(), it fails. A template handed to esc(...) as a whole is already safe.
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

// Values people can type: contractor, category and item names, display names, unit fields, defect and CS-step fields.
const USER = /\btrName\(|\biName\(|\bnm\(|\bnameOf\(|\bP\((?!ST\b|STB\b|RES\b|IST\b)|\b[a-z]\w*\??\.(t|u|type|fu|sqm|hn|team|cs|sale|view|sm|rnd|r|st|due|fn|name|was|th|en|label|gname)\b(?!\s*\()|\]\??\.(type|fu|sqm|hn|team|cs|sale|view|sm|u)\b/;
const TAG = /<\/?[a-z][a-z0-9]*[\s>/]/i;
const WRAP = /\b\b(n|esc|hl|tx|xe|encodeURIComponent|fmtD|fmtY|fmt|teamPill|trPill|stPill|sPill|photos|tColor|sColor|tyDot|tyColor|tyTag|tyVars|mtDD|countOf|faceC|picIn)\(/;
// Removes what cannot leak user text: string literals, calls that escape or format, comparisons and lengths.
function strip(e) {
  let s = e.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  for (let k = s.search(WRAP); k >= 0; k = s.search(WRAP)) {
    let d = 0, j = s.indexOf("(", k);
    for (; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")" && --d === 0) break; }
    s = s.slice(0, k) + "0" + s.slice(j + 1);
  }
  return s.replace(/\([^()]*\)\s*(===|!==)/g, "0===").replace(/[\w.$?[\]]+\s*(===|!==|<=|>=|<|>)\s*[\w.$?[\]"]+/g, "0").replace(/[\w.$[\]]+(&&|\?(?![.?]))/g, "0$1").replace(/[\w.$?[\]]+\.length\b/g, "0").replace(/\.(includes|some|every|has)\([^)]*\)/g, "");
}

// A small JS scanner: strings, comments, regex literals, and nested template literals with their ${...} parts.
function scan(code) {
  const out = [];
  let i = 0, prev = "", cur = null;
  const regexOK = () => !prev || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /^(return|typeof|case|in|of)$/.test(prev);
  function template(inEsc, call) {
    const t = { parts: [], text: "", inEsc, parent: cur, call };
    const up = cur; cur = t;
    i++;
    while (i < code.length && code[i] !== "`") {
      if (code[i] === "\\") { t.text += code.slice(i, i + 2); i += 2; continue; }
      if (code[i] === "$" && code[i + 1] === "{") { const s = (i += 2); expr("}", inEsc); t.parts.push({ at: s, e: code.slice(s, i) }); i++; continue; }
      t.text += code[i++];
    }
    i++; prev = "`"; out.push(t); cur = up;
  }
  function expr(close, inEsc) {
    let depth = 0;
    const calls = [];
    while (i < code.length) {
      const c = code[i];
      if (!depth && c === close) return;
      if (c === '"' || c === "'") { i++; while (i < code.length && code[i] !== c) i += code[i] === "\\" ? 2 : 1; i++; prev = c; continue; }
      if (c === "`") { const call = calls.at(-1)?.depth === depth ? calls.at(-1).name : null; template(inEsc || call === "esc", call); continue; }
      if (c === "/" && code[i + 1] === "/") { while (i < code.length && code[i] !== "\n") i++; continue; }
      if (c === "/" && code[i + 1] === "*") { i = code.indexOf("*/", i + 2) + 2; continue; }
      if (c === "/" && regexOK()) { i++; let cls = false; while (i < code.length && (code[i] !== "/" || cls)) { if (code[i] === "\\") i++; else if (code[i] === "[") cls = true; else if (code[i] === "]") cls = false; i++; } i++; while (/[a-z]/.test(code[i])) i++; prev = "/x"; continue; }
      if ("([{".includes(c)) { depth++; if (c === "(") calls.push({ name: /^\w+$/.test(prev) ? prev : "", depth }); }
      else if (")]}".includes(c)) { if (c === ")" && calls.at(-1)?.depth === depth) calls.pop(); depth--; }
      if (!/\s/.test(c)) prev = /\w/.test(c) && /^\w+$/.test(prev) && /\w/.test(code[i - 1]) ? prev + c : c;
      i++;
    }
  }
  expr("\u0000", false);
  return out;
}

// Proven safe although they look like user fields: r is a floor's counts in the dashboard and summary tables.
const ALLOW = new Set(["r.r"]);
// A template builds HTML if its text has a tag, or if it sits inside one that does (e.g. ${x?` ${v.rnd}`:""}) and is not
// an argument of a function (which decides what to do with it), T() excepted, since T() returns its argument.
const html = (t) => !!t && (t.html ??= TAG.test(t.text) || ((!t.call || t.call === "T") && html(t.parent)));
const bad = [];
// The browser's own boxes show the site's address and look foreign (owner 2026-12-23): ask with gsAsk (public/profile.txt).
for (const f of ["index.html", "crew.html", "liff.html", "login.html", "profile.txt"]) for (const m of readFileSync(new URL("../public/" + f, import.meta.url), "utf8").matchAll(/(?<![\w.$])(?:window\.)?(confirm|alert|prompt)\(/g)) bad.push(`public/${f}: ${m[1]}() is the browser's box; use gsAsk()`);
for (const m of src.matchAll(/<script>([^]*?)<\/script>/g)) {
  const base = m.index + "<script>".length;
  for (const t of scan(m[1])) {
    if (t.inEsc || !html(t)) continue;
    for (const p of t.parts) {
      if (p.e.includes("`") || ALLOW.has(p.e.trim())) continue; // a nested template is checked on its own
      if (USER.test(strip(p.e))) bad.push(`public/index.html:${src.slice(0, base + p.at).split("\n").length}: \${${p.e.trim().slice(0, 100)}} puts user-typed text into HTML; wrap it in esc()`);
    }
  }
}
// Sinks the scanner cannot see, because the text is built apart from the HTML it ends up in. Each was an XSS once.
const RULES = [
  [/cRow\([^)]*?T\(`[^`]*\$\{(?!esc\()/, "a cRow() label is HTML: esc() the values in it"],
  [/data-trun="\$\{(?!esc\()/, "data-trun takes a saved contractor key: esc() it"],
  [/\$\{u\.(sqm|fu)(\}|\|\|)(?!\s\$\{T\("ตร\.ม\.","sqm"\)\}`:"",u\.view\|\|"")/, "unit size and furniture reach print HTML: esc() them (infoLine escapes its whole list)"],
];
src.split("\n").forEach((l, n) => { for (const [re, why] of RULES) if (re.test(l)) bad.push(`public/index.html:${n + 1}: ${why}`); });
// issOf() reads a per-unit index of ISS that only issSet/issDrop/issAll keep current: any other write would leave it stale.
const OWN = /issSet=\(id,v\)=>\{const o=ISS\[id\];ISS\[id\]=v;|issDrop=id=>\{const o=ISS\[id\];delete ISS\[id\];|issAll=n=>\{ISS=n;|let BASE=\[\].*?,ISS=\{\},/g;
src.split("\n").forEach((l, n) => { if (/\bISS\[[^\]]*\]\s*=(?!=)|\bdelete ISS\b|(^|[^\w.])ISS\s*=(?!=)/.test(l.replace(OWN, ""))) bad.push(`public/index.html:${n + 1}: change ISS only through issSet/issDrop/issAll, or issOf() reads a stale index`); });
if (bad.length) { console.error(bad.join("\n") + `\n${bad.length} problem(s).`); process.exit(1); }
console.log("lint:xss ok");
