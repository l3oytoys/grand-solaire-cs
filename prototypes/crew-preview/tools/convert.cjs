const fs=require('node:fs'), {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const app=fs.readFileSync('gs.html','utf8'),data=JSON.parse(fs.readFileSync('data.json')),seed=JSON.parse(fs.readFileSync('seed.json'))
const itemCols=app.split('\n').find(l=>l.trim().startsWith('const itemCols='))
const code=app.replace('start();\n}\n</script>',`
 ${itemCols}
 window.gsReady=()=>SYNCED&&U.length>0&&Object.keys(live).length>0
 window.snap=()=>{
 const cols=itemCols(U)
 const results={},units=[],counts={x:0,'1':0,'0':0,'-':0,n:0}
 const names=cols.map(({h,i})=>{const area=GALL().find(g=>g[3]===itemGrp(i))?.[0];return area&&!h.includes(' · ')?h+' · '+area:h})
 let mismatches=0
 for(const u of U){
  const id='r'+units.length
  const s=st(u),applicable=allItems(s.ty),labels=new Set(applicable.map(String))
  const vals=cols.map(({i})=>!tyOk(i,s.ty)?'n':sOf(s,i)==='w'?'0':sOf(s,i))
  const total=vals.filter(v=>v!=='n').length
  if(total!==applicable.length||cols.filter(({i})=>tyOk(i,s.ty)).some(({i})=>!labels.has(String(i)))||vals.filter(v=>v==='1').length!==applicable.filter(i=>sOf(s,i)==='1').length)mismatches++
  vals.forEach(v=>counts[v]++)
  results[id]=vals.join('')
  units.push([id,u.f,u.type,u.u,stName(curStage(u).s),issOf(u.k).filter(([,v])=>v.st==='open').length])
 }
 const roomKeys=U.map(u=>u.k); const issues=U.flatMap((u,k)=>issOf(u.k).filter(([,v])=>v.st==='open').map(([job,v])=>[k,cols.findIndex(x=>String(x.i)===String(v.i)),v.tr||trOf(v.i),v.at,String(v.i),job]))
 return {units,names,results,issues,roomKeys,tr:cols.map(x=>trOf(x.i)),mismatches,counts,keys:cols.map(x=>x.i),hidden:GONE.length,live:Object.keys(live).length}
 }
 start();
}
</script>`)
assert(code!==app)
const b=await chromium.launch({executablePath:'/usr/bin/chromium',env:{HOME:process.env.HOME,PATH:process.env.PATH}})
try{
const p=await b.newPage({serviceWorkers:'block'})
p.on('pageerror',e=>console.log('local app error',e.name,e.message.slice(0,95)))
await p.routeWebSocket(/.*/,ws=>ws.close())
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.hostname!=='gs.invalid'||r.request().method()!=='GET')return r.abort()
 switch(u.pathname){
 case '/':return r.fulfill({contentType:'text/html;charset=utf-8',body:code})
 case '/api/me':return r.fulfill({json:{id:'preview',name:'Preview',ro:true}})
 case '/units.json':return r.fulfill({json:seed})
 case '/api/sync':return r.fulfill({json:data})
 default:return r.abort()
 }
})
await p.goto('https://gs.invalid/')
await p.waitForFunction(()=>window.gsReady?.(),null,{timeout:10000})
const {mismatches,counts,keys,hidden,live,...snap}=await p.evaluate(()=>window.snap())
const {names,units,results}=snap
console.log({mismatches,counts,hidden,live,displayed:units.length,floors:new Set(units.map(u=>u[1])).size,open:units.reduce((a,u)=>a+u[5],0),columns:keys.length,unique:new Set(names).size})
const fl=units.filter(u=>u[1]===12)
console.log('floor12',fl.length,'open',fl.reduce((a,u)=>a+u[5],0))
names.forEach((name,i)=>{if(name.includes('กระเบื้อง')||keys[i]===6)console.log(i+1,name,[...'10x-n'].map(c=>fl.filter(u=>results[u[0]][i]===c).length))})
console.log('duplicates',names.filter((n,i)=>i!==names.indexOf(n)).slice(0,10))
assert.equal(mismatches,0)
assert.equal(units.reduce((a,u)=>a+u[5],0),data.docs.filter(d=>d.col==='issues').length)
assert.equal(units.length,new Set(units.map(x=>x[3])).size)
snap.at=data.now;snap.keys=keys.map(String)
fs.writeFileSync('snapshot.json',JSON.stringify(snap))
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
