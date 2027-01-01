# Quick check (seconds): the page scripts parse, and the XSS lint passes. Run it after every edit of public/*.html.
cd "$(git rev-parse --show-toplevel)" || exit 1
node -e '
const fs=require("fs"),vm=require("vm");let bad=0;
for(const f of ["index","crew","liff","login"]){const s=fs.readFileSync(`public/${f}.html`,"utf8");
  for(const m of s.matchAll(/<script(?![^>]*(?:src|type="application))[^>]*>([\s\S]*?)<\/script>/g))
    try{new vm.Script(m[1],{filename:`public/${f}.html`,lineOffset:s.slice(0,m.index).split("\n").length-1})}catch(e){bad=1;console.log(e.stack.split("\n").slice(0,4).map(x=>x.slice(0,300)).join("\n"))}}
process.exit(bad)' && node scripts/lint-xss.mjs
