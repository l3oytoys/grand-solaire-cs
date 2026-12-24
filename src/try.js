// Room check trial (owner 2026-12-24 "ขอเสมือนจริงหน่อย ลองดึงมาสักห้อง 2 ห้อง เอาแค่ข้อมูลมา"): /try is the live app page with two parts added,
// so the trial always looks like the app of the day and public/index.html stays untouched.
// try-shim.txt runs first and keeps everything in the browser; try-app.txt adds design 1 inside the app's script.
import shim from "../public/try-shim.txt";
import app from "../public/try-app.txt";

const CSS = `<style>
#tryB{display:flex;align-items:center;gap:6px;padding:8px 12px;background:var(--ink);color:var(--bg);font-size:13px}
#tryB .tryT{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.3}#tryB small{font-size:11.5px;opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tryB button{flex:none;min-height:40px;padding:0 11px;border-radius:10px;border:1px solid color-mix(in srgb,var(--bg) 35%,transparent);background:none;color:inherit;font-size:13px;font-weight:600}
#tryB button[aria-pressed=true]{background:var(--bg);color:var(--ink)}
.ibvPk.aim [data-ibpk]:not(.lk):not(.cu):not(.on):not(.dn) img,.ibvS.aim button:not(.lk):not(.on):not(.pk):not(.dn) img{opacity:.25}
.ibvPk.aim .lk:not(.cu) img,#ibv .ibvS.aim .lk:not(.on) img{opacity:1}
@media(hover:hover){.ibvPk.aim [data-ibpk]:not(.lk):not(.cu):hover img,.ibvS.aim button:not(.lk):not(.on):hover img{opacity:.8}}
@media(min-width:901px){body #ibv{height:calc(100dvh - var(--tp) - 86px)}body .side{max-height:calc(100dvh - var(--tp) - 78px)}}
.tryNx{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:14px 0 4px;padding:8px 14px;border-radius:12px;border:0;background:var(--ink);color:var(--bg);text-align:left}
.tryNx span{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}.tryNx small{font-size:12px;opacity:.8;font-weight:500}.tryNx b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tryNx .ic{width:20px;height:20px;flex:none}
.tryNx.ok{background:var(--s1);color:#fff}
</style>`;

// [text in the app page, what it becomes]; each must stand there exactly once.
export const PATCHES = [
  ["<head>", "<head>" + shim],
  ["</head>", CSS + "</head>"],
  ["ibvSet();const strip=ibvAtHTML(i);", "ibvSet();tryAim(i);const strip=ibvAtHTML(i);"],
  ["${P(STB[k])}</button>`).join(\"\")}</div>${strip}\n", "${P(STB[k])}</button>`).join(\"\")}</div>${strip}${tryNx(i)}\n"],
  ["sh.dataset.i=i;sh._sig=itemSig(i);{const at=sh.querySelector(\".ibvAt\");if(at)at._h=strip}", "sh.dataset.i=i;sh._sig=itemSig(i);{const at=sh.querySelector(\".ibvAt\");if(at)at._h=strip}tryShow();"],
  ["!n?T(\"แตะรูปที่จะแนบข้อนี้\",\"Tap the photos for this item\")", "!n?tryLk(i)?T(\"รูปที่สว่าง น่าจะเป็นข้อนี้\",\"Bright = likely\"):T(\"แตะรูปที่จะแนบข้อนี้\",\"Tap the photos for this item\")"],
  ["<div class=\"ibvPk\">", "<div class=\"ibvPk${tryLk(i)?\" aim\":\"\"}\">"],
  ["${ibvOn()&&j===IBV.i?\" cu\":\"\"}", "${ibvOn()&&j===IBV.i?\" cu\":\"\"}${tryLk(i,j)?\" lk\":\"\"}"],
  ["<div class=\"ibvS\">", "<div class=\"ibvS${tryLk(it)?\" aim\":\"\"}\">"],
  ["class=\"${j===i?\"on\":\"\"}${me?\" dn\":no?\" pk\":x.length?\" used\":\"\"}\"", "class=\"${j===i?\"on\":\"\"}${me?\" dn\":no?\" pk\":x.length?\" used\":\"\"}${tryLk(it,j)?\" lk\":\"\"}\""],
  ["for(const v of Object.values(ISS)){if(String(v.i===-1?-1:baseOf(v.i))!==b)continue;", "for(const v of[...Object.values(ISS),...tryWords()]){if(String(v.i===-1?-1:baseOf(v.i))!==b)continue;"],
  ["if(t.id===\"back\"){if(history.state?.u)history.back();else unpick();return}", "if(t.id===\"back\"){tryLeave(tryBack);return}"],
  ["if(t.dataset.k){if($(\"sheet\").hidden)pick(t.dataset.k);else mayClose(()=>{closeSheet();pick(t.dataset.k)});return}", "if(t.dataset.k){const go=()=>{if($(\"sheet\").hidden)pick(t.dataset.k);else mayClose(()=>{closeSheet();pick(t.dataset.k)})};if(t.dataset.k===sel)go();else tryLeave(go);return}"],
  ["if(document.body.classList.contains(\"uopen\"))unpick();else if(view!==\"map\")setView(VBACK||\"map\");gBack()", "if(document.body.classList.contains(\"uopen\")){if(!tryLeave(unpick))history.pushState({u:1},\"\")}else if(view!==\"map\")setView(VBACK||\"map\");gBack()"],
  ["\nstart();\n}\n</script>", "\n" + app + "start();\n}\n</script>"],
];
export function tryHtml(html) {
  for (const [a, b] of PATCHES) {
    if (html.split(a).length !== 2) throw new Error("trial page: the app page changed near " + JSON.stringify(a.slice(0, 60)));
    html = html.replace(a, () => b);
  }
  return html;
}
