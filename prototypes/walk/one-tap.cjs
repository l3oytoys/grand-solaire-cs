const {chromium}=require('playwright'),assert=require('node:assert/strict')
const html = require('node:fs').readFileSync(__dirname+'/template.html','utf8')
const sample=[[ [43,'DEMO','4301','0--'] ],[1,2,3].map(n=>'อ่างล้างหน้า · ห้องน้ำ '+n),['pl','pl','pl']]
;(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});try{
const url='http://localhost:3198/walk/?zones=1&room=4301&work=อ่างล้างหน้า'
for(const w of [390,320,1366]){
let p=await b.newPage({viewport:{width:w,height:844},isMobile:true,hasTouch:true});p.setDefaultTimeout(2200)
let errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
const tap=a=>p.locator('[data-a="'+a+'"]').first().tap(),count=()=>p.locator('.already').count()
await p.route('**/*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html.replace('/*DATA*/',JSON.stringify(sample))}))
await p.goto(url);await p.evaluate(()=>document.fonts.ready);
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
await tap('zfinish:0:1');assert.equal(await count(),1);assert.equal(await p.locator('dialog[open]').count(),0);await tap('undo');assert.equal(await count(),0)
await tap('zall:0');assert.equal(await count(),3);await tap('undo');assert.equal(await count(),0)
if(w===390){
await tap('znote');await p.fill('#comment','ประกอบแล้ว');await tap('qsavenote');assert.equal(await count(),0);await p.waitForTimeout(200)
await tap('zproblem');await tap('zchoose:0');await tap('zchoose:2');await tap('qwhy:4');await p.waitForTimeout(200);await tap('zall:0');assert.equal(await count(),2)
await tap('job:0:1');assert.match(await p.innerText('dialog'),/ประกอบแล้ว/);await tap('close')
}
assert.deepEqual(errors,[]);console.log(w,'PASS')
await p.close()
}
}finally{await b.close()}})()
