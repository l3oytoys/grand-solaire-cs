// API-level regression checks for the doc write rules, login lockout, caching and the user script. Run by `npm test`.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { sleep, suite, check, answer, run, root, ALICE, BOB, who } from "./harness.mjs";
import { crewSend } from "./crew-send.mjs";
import { crewLang } from "./crew-lang.mjs";
import { crewBugs } from "./crew-bugs.mjs";
import { crewPlaces } from "./crew-places.mjs";

suite("backend: doc writes, audit, login, caching, scripts", async ({ base, persist, session, browser, login, ai }) => {
  const A = await session(ALICE), B = await session(BOB);
  const audit = async (id) => (await A("GET", "/api/audit?after=0")).body.rows.filter((r) => r.id === id);
  // A crew page shows a save at once and sends it behind: read the server once the page has sent everything (offline it cannot).
  const docSent = (page) => async (col, id) => { const p = page(); if (p && !p.isClosed()) await p.waitForFunction(() => typeof Q === "undefined" || !navigator.onLine || (!Q.length && !qBusy), null, { timeout: 12000 }); return doc(col, id); };
  const doc = async (col, id) => (await A("GET", "/api/sync?since=0")).body.docs.find((d) => d.col === col && d.id === id);

  await check("browser crew: CS issues a temporary login, change before work, independent sessions, reset and revoke", async () => {
    const path="/api/crew-accounts", config={list:[{k:"plumb",n:"ประปา",items:["0"]}]};
    const b={login:"plumb-7",pw:"Temp-72516",name:"ช่างทดสอบ",tm:"plumb"};
    const create=(s,x)=>s("POST",path,x,{"content-type":"application/json"});
    await A("PUT","/api/doc/units_extra/u3808-3809",{u:"3808-3809",of:["u3808","u3809"],f:38});
    await A("PUT","/api/doc/settings/crews",config);
    assert.equal((await create(B,b)).status,403);
    assert.equal((await create(A,{...b,tm:"unknown"})).status,400);
    const a=await create(A,b),member=a.body.member;
    assert.equal(a.status,200);
    assert.equal((await create(A,b)).status,409);
    assert.deepEqual((await A("GET",path)).body.accounts,[{member,login:b.login,must:1}]);
    assert.equal((await A("GET","/api/crew-web/data")).status,401);
    let cookie="";
    const call=async(p,body,code,headers={})=>{
      const r=await fetch(base+"/api/crew-web/"+p,{method:body?"POST":"GET",headers:{"content-type":"application/json","x-crew-web":"1","x-crew-tm":"plumb","x-crew-id":member,cookie,...headers},body:body?JSON.stringify(body):undefined});
      const data=await r.json();assert.equal(r.status,code,p+" "+(data.error||""));
      if(r.headers.get("set-cookie"))cookie=r.headers.get("set-cookie").split(";")[0];
      return data;
    };
    await call("login",b,403,{origin:"https://outside.invalid"});
    assert.equal((await call("login",b,200)).must,true);
    const first=cookie;
    await call("data",null,403);await call("set",{k:"u801",i:"0",v:"1"},403);
    await call("password",{pw:b.pw},400);
    const pw="Only-for-test-23";
    await call("password",{pw},200);
    assert.notEqual(cookie,first);
    await call("data",null,401,{cookie:first});
    await call("data",null,401,{"x-crew-id":"different"});
    const work = await call("data",null,200);
    assert.deepEqual(work.items.map(x=>x.i),["0"]);
    assert.deepEqual(work.units.filter(u=>u.u.replace(/\s/g,"")==="3808-3809").map(u=>[u.k,u.u]),[["u3808-3809","3808-3809"]]);
    assert.equal((await fetch(base+"/api/sync",{headers:{cookie}})).status,401);
    await call("set",{k:"u801",i:"1",v:"1"},400);
    await call("set",{k:"u801",i:"0",v:"1"},403,{"x-crew-tm":"other"});
    await call("set",{k:"u801",i:"0",v:"1"},200);
    assert.equal((await doc("r2","u801")).data.b[0],"1");
    const prior=cookie;
    await call("logout",{},200);
    await call("data",null,401,{cookie:prior});await call("login",b,401);
    assert.equal((await call("login",{...b,pw},200)).must,false);
    assert.equal((await create(A,{...b,reset:true,member})).status,200);
    await call("data",null,401);await call("login",{...b,pw},401);
    assert.equal((await call("login",b,200)).must,true);
    await A("DELETE","/api/doc/crew/"+member);
    await call("session",null,401);
    await call("login",b,401);
    const d=JSON.stringify((await A("GET","/api/sync?since=0")).body);
    assert(!d.includes("pbkdf2$")&&!d.includes(b.pw)&&!d.includes(pw));
    await A("DELETE","/api/doc/settings/crews");
  });

  await check("crew web: the answer kept on the phone plus what changed is the whole answer", async () => {
    await A("PUT","/api/doc/settings/crews",{list:[{k:"k1",n:"ทีมหนึ่ง",items:["0","1"]},{k:"k2",n:"ทีมสอง",items:["2"]}]});
    const b={login:"crewkeep",name:"Keep Tester",tm:"k1",pw:"temp-pass-1x"},id=(await A("POST","/api/crew-accounts",b,{"content-type":"application/json"})).body.member;let cookie="";
    const W=async(path,body)=>{const r=await fetch(base+"/api/crew-web/"+path,{method:body?"POST":"GET",headers:{"content-type":"application/json","x-crew-web":"1","x-crew-id":id,"x-crew-tm":"k1",cookie},body:body?JSON.stringify(body):undefined});if(r.headers.get("set-cookie"))cookie=r.headers.get("set-cookie").split(";")[0];const j=await r.json();assert.equal(r.status,200,path+" "+j.error);return j};
    await W("login",{login:b.login,pw:b.pw});await W("password",{pw:"kept-pass-456"});
    await A("PUT","/api/doc/issues/ikeep1",{k:"u830",u:"830",i:0,st:"open",t:"ก่อน",ph:[],by:ALICE.id,at:Date.now()});
    const whole=()=>W("data?v=2"),since=d=>W(`data?v=2&since=${d.at}&key=${d.key}`),by=l=>[...l].sort((x,y)=>x[0]<y[0]?-1:1);
    // The rows say what the old form says (pages still open on it, and LINE, keep that form).
    const old=await W("data"),d=await whole();assert.equal(d.since,undefined);
    assert.deepEqual(d.units.map(([k,u,f,ty,s,o,c])=>({k,u,f,ty,s,o,st:Object.fromEntries(d.ids[o].map((i,n)=>[i,c[n]]))})),old.units);
    for(const [o,l] of Object.entries(d.ids))assert.deepEqual(l,old.ord[o].filter(i=>l.includes(i)),"CS's order");
    assert.deepEqual(by(d.iss).map(r=>[r[0],r[1],r[2],r[3],r[4],r[7],r[11]]),old.iss.map(v=>[v.id,v.k,v.i,v.st,v.t,v.by,v.cs]).sort((x,y)=>x[0]<y[0]?-1:1));
    // Each kind of change, taken into the first answer as the page does.
    const units=new Map(d.units.map(r=>[r[0],[...r]])),iss=new Map(d.iss.map(r=>[r[0],r]));let at=d;
    const same=async why=>{const c=await since(at),n=await whole();assert.ok(c.since,"only what changed: "+why);for(const [k,x] of c.units)units.get(k)[6]=x;for(const x of c.gone)iss.delete(x);for(const x of c.iss)iss.set(x[0],x);
      assert.deepEqual([by(units.values()),by(iss.values())],[by(n.units),by(n.iss)],why);at={...c,key:c.key};return c};
    await same("nothing");
    await A("PUT","/api/doc/r2/u830",{b:"x1"+"-".repeat(27),e:{},c:false,d:"",by:"x",at:Date.now()});assert.ok((await same("a room CS checked")).units.some(([k,x])=>k==="u830"&&x[d.ids[units.get(k)[5]].indexOf("0")]==="x"));
    await W("set",{k:"u831",i:"1",v:"1"});await same("our own save");
    await A("PATCH","/api/doc/issues/ikeep1",{t:"หลัง",at:Date.now()});await same("a note's words");assert.equal(iss.get("ikeep1")[4],"หลัง");
    await A("PATCH","/api/doc/issues/ikeep1",{i:2,at:Date.now()});await same("a note that went to another team's item");assert.ok(!iss.has("ikeep1"));
    await A("PATCH","/api/doc/issues/ikeep1",{i:0,at:Date.now()});await same("and back");await A("DELETE","/api/doc/issues/ikeep1");await same("a note taken away");assert.ok(!iss.has("ikeep1"));
    await A("DELETE","/api/doc/r2/u830");await same("a room's results taken away");
    // Whatever shapes the answer sends everything: a setting, the team's items, another key.
    await A("PUT","/api/doc/settings/typeitems",{hide:{}});assert.equal((await since(at)).since,undefined,"a setting changed");await A("DELETE","/api/doc/settings/typeitems");
    const n2=await whole();assert.equal((await W(`data?v=2&since=${Date.now()}&key=other`)).since,undefined);
    await A("PUT","/api/doc/settings/crews",{list:[{k:"k1",n:"ทีมหนึ่ง",items:["0"]}]});const n3=await since({...n2,at:Date.now()});assert.deepEqual([n3.since,n3.items.map(x=>x.i)],[undefined,["0"]],"the team's items changed");
    await A("DELETE","/api/doc/crew/"+id);await A("DELETE","/api/doc/settings/crews");await A("DELETE","/api/doc/r2/u831");
  });

  await check("browser crew: CS creates ID, mobile changes password, opens a room and saves, then signs out", async () => {
    const doc=docSent(()=>{try{return p}catch{return null}});// p is made further down
    await A("PUT","/api/doc/settings/crews",{list:[{k:"supply",n:"ทีมประปา",items:["0","1"]}]});
    await A("PUT","/api/doc/r2/u812",{b:"x1"+"-".repeat(27),e:{},c:false,d:"",by:"x",at:Date.now()});
    await A("PUT","/api/doc/issues/ifix812",{k:"u812",u:"812",i:0,st:"open",t:"ยาแนวไม่เรียบ",ph:[],by:"alice",at:Date.now()});
    const font=await fetch(base+"/fonts/dmsans.woff2");
    assert.deepEqual([font.status,font.headers.get("content-type")],[200,"font/woff2"]);
    assert.notEqual((await fetch(base+"/fonts/constructor")).status,200,"only listed fonts");
    // /crew installs as its own app: a manifest scoped to /crew, its icons, and the page links them (owner 2026-12-21).
    const mf=await fetch(base+"/crew.webmanifest");assert.equal(mf.headers.get("content-type"),"application/manifest+json");
    const mj=await mf.json();assert.deepEqual([mj.id,mj.start_url,mj.scope,mj.display,mj.short_name],["/crew","/crew","/crew","standalone","GS ช่าง"]);
    for(const i of [...mj.icons.map(x=>x.src),"/crew-touch.png"]){const r=await fetch(base+i);assert.equal(r.status,200,i);assert.equal(r.headers.get("content-type"),"image/png")}
    // The gesture bar of the installed app takes the manifest colour, so it follows the theme the page saved (owner 2026-12-22).
    for(const f of ["crew","cs"])for(const [ck,c] of [["","#f7f5f1"],["gsTone=light","#f7f5f1"],["a=1; gsTone=dark","#0f0f0e"]]){const r=await fetch(base+`/${f}.webmanifest`,{headers:{cookie:ck}}),j=await r.json();assert.deepEqual([j.theme_color,j.background_color,j.id],[c,c,f==="cs"?"/":"/crew"],f+" "+ck);assert.match(r.headers.get("cache-control"),/no-cache/)}
    const ch=await (await fetch(base+"/crew")).text();assert.ok(ch.includes('rel="manifest" href="/crew.webmanifest" crossorigin="use-credentials"')&&ch.includes('href="/crew-touch.png"'),"crew page links its manifest and icon");
    assert.ok(!(await (await fetch(base+"/")).text()).includes("crew.webmanifest"),"CS stays without the crew manifest");
    await A("PUT","/api/doc/crew/Uline1",{n:"Line One",tm:"supply",ok:true,at:Date.now()});
    // CS has no contractor admin any more (owner 2026-12-22): people, teams and web IDs live in the crew web.
    const admin=await login(ALICE,{phone:true}),cs=admin.page;
    cs.setDefaultTimeout(6500);
    await cs.click("#menu");await cs.waitForSelector("#m-users");
    assert.equal(await cs.locator("#m-crew").count(),0,"no contractor menu in CS");await cs.keyboard.press("Escape");
    const first="temp-pass-1x",json0={"content-type":"application/json"};
    assert.equal((await A("POST","/api/crew-accounts",{login:"crewtest",name:"ช่างทดสอบ",tm:"supply",pw:first},json0)).status,200);
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[],line=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(r.url().includes("line-scdn")||r.url().includes("api.line.me"))line.push(r.url())});
    p.setDefaultTimeout(6500);
    await p.goto(base+"/crew");
    await p.fill("#login","crewtest");await p.fill("#pass",first);await p.click("#entry button[type=submit]");
    await p.fill("#newpass","new-crew-test");await p.fill("#repeat","new-crew-test");await p.click("#entry button[type=submit]");
    // The rebuilt /crew (owner 2026-12-21 "ให้สร้างใหม่เลย"): its own page in the GPT Easy design, overview apart from the room list.
    // The only screens since owner 2026-12-22 took กลับหน้าเดิม out; a phone that had picked the old ones opens these too.
    await p.waitForSelector(".v2 main h1");assert.equal(await p.textContent('#dock .selected'),"สรุป","summary opens first");
    await p.evaluate(()=>localStorage.setItem("gsCrewUI","old"));await p.reload();await p.waitForSelector(".v2 main h1");
    await p.click('[data-act="menu"]');assert.equal(await p.locator('#sheet [data-act^="ui:"]').count(),0);await p.click('#sheet .handle [data-act="close"]');await p.waitForSelector("#sheet",{state:"hidden"});
    assert.match(await p.textContent(".kpi2 b.sx"),/^1$/,"summary counts the one room to fix");assert.ok(await p.locator('main h3:text-is("งานที่ต้องแก้มากที่สุด (ห้อง)")').count(),"fixes by job");
    // Summary (owner picked A 2026-12-22): each job × each floor in rooms; a tap opens the floors in place, a floor opens its plan.
    assert.equal(await p.locator(".sr").count(),2,"one row per job");assert.doesNotMatch(await p.textContent("main"),/จุด/,"rooms, never points");
    await p.click('[data-act="sumop:j1"]');await p.waitForSelector('.sr.on .sf');assert.match(await p.textContent('[data-act="sumop:j1"]'),/[1-9]\d*\/[\d,]+ ห้อง/,"rooms done of rooms with the job");
    const f8=await p.evaluate(()=>FLOORS.indexOf(8));assert.match(await p.textContent('[data-act="sumgo:1:8"]'),/^8\d/,"the floor with it shows a %");assert.equal(await p.locator('.sr.on .sf small:text-is("–")').count()>0,true,"a floor nobody checked shows a dash, not 0%");
    await p.click('[data-act="sumgo:1:8"]');assert.deepEqual(await p.evaluate(()=>[view2,F2,JOB]),["floor",8,"1"]);await p.click('[data-act="v2:sum"]');assert.equal(await p.locator('.sr.on[data-sr="j1"]').count(),1,"back on the summary the job is still open");
    await p.click('[data-act="sumby:fl"]');await p.click(`[data-act="sumop:f${f8}"]`);assert.equal(await p.locator(".sr.on .sf").count(),2,"the floor lists its jobs");await p.click('[data-act="sumby:job"]');await p.evaluate(()=>{JOB=""});
    // Print (owner 2026-12-21): one button in the header, then pick what. Pages go to #print.
    await p.evaluate(()=>{window.print=()=>{window.__pr=(window.__pr||0)+1}});
    const printed=async n=>{await p.waitForFunction(n=>window.__pr===n,n);return p.locator("#print")};
    // The report for management: from the summary, language before printing, whatever the web is in.
    assert.equal(await p.locator('main [data-act^="print"]').count(),0,"one print button, in the header");await p.click('.tools [data-act="print"]');await p.waitForSelector("#sheet .rpv .rp");assert.match(await p.textContent("#sheet .rpv"),/ผู้อนุมัติ/);await p.click('[data-act="repp:sign"]');await p.click('[data-act="repl:en"]');
    assert.doesNotMatch(await p.textContent("#sheet .rpv"),/Approved by/,"signatures can be left out");await p.click("#prGo");const rp=await printed(1);
    assert.equal(await rp.locator(".rp").count(),2,"overview, then jobs × floors");assert.match(await rp.locator(".rp").first().textContent(),/of all work is installed[\s\S]*Not checked/);await p.evaluate(()=>{window.__pr=0});
    // Every kind of print fits one sheet of A4 or Letter with wide margins (owner 2026-12-22 "แก้ให้ไม่ล้นกระดาษด้วย"), and the pages
    // stay up after print() returns: iPhone draws them later. The next tap puts the screen back.
    const fits=async()=>{assert.ok(await p.evaluate(()=>document.body.classList.contains("printing")),"pages stay for a printer that draws late");await p.emulateMedia({media:"print"});
      const over=await p.evaluate(()=>{const d=document.querySelector("#print");return [...d.children].map(x=>{const l=x.matches(".ls");d.style.width=(l?940:640)+"px";const h=x.getBoundingClientRect().height;d.style.width="";return [h,l?665:890]}).filter(([h,m])=>h<50||h>m+2)});await p.emulateMedia({media:null});assert.deepEqual(over,[],"a page is taller than its sheet")};await fits();
    await p.click('.tools [data-act="print"]');await p.click('[data-act="pk:room"]');await p.selectOption("#prF","8");
    await p.click('[data-act="pr:u816"]');await p.click('[data-act="pr:u812"]');await p.click("#prGo");let pr=await printed(1);
    assert.equal(await pr.locator(".pg").count(),2,"one page per picked room");
    assert.match(await pr.locator(".pg").first().textContent(),/รายงานห้อง[\s\S]*812[\s\S]*งานต้องแก้ \(1\)/,"the room with a fix lists it");
    assert.equal(await pr.locator(".pg").nth(1).locator("tbody tr:not(.g)").count(),2,"every team item of 816");
    await p.click('.tools [data-act="print"]');await p.click('[data-act="pk:floor"]');await p.click("#prGo");pr=await printed(2);await fits();
    const fr=await p.evaluate(()=>[...document.querySelectorAll("#print .pg.ls")].map(x=>[x.querySelectorAll("th.v").length,x.querySelectorAll("tbody tr").length]));
    assert.ok(fr.length>=1&&fr.every(([c])=>c===2)&&fr.reduce((n,[,r])=>n+r,0)>=10,"floor table: the team's 2 items across, every room down: "+JSON.stringify(fr));
    assert.match(await pr.locator(".pg.ls").first().textContent(),/✗/,"grey marks from the app");
    await p.click('.tools [data-act="print"]');await p.click('[data-act="pk:item"]');await p.selectOption("#prI","1");await p.click("#prG");await p.click("#prGo");pr=await printed(3);await fits();
    assert.match(await pr.locator(".pg").first().locator("h1").textContent(),/ใบตรวจตามรายการ/);
    assert.equal(await pr.locator(".pg .mk").count(),0,"no app status when grey is off");
    // Several rooms done at once: pick an item, then the rooms.
    await p.click('[data-act="v2:floor"]');await p.click('[data-act="f2:8"]');await p.click('[data-act="jobpick"]');await p.click('#sheet [data-act="job2:0"]');
    await p.click('[data-act="ms2"]');await p.click('[data-act="jroom:u816"]');await p.click('[data-act="jroom:u817"]');
    await answer(p, () => p.click('[data-act="ms2save"]'));await p.waitForSelector(".msbar",{state:"detached"});
    assert.equal((await doc("r2","u816")).data.b[0],"1");assert.equal((await doc("r2","u817")).data.b[0],"1");
    // One point with a note: room 812's fix, then the contractor changes the note.
    // The job's drawer (owner picked A 2026-12-22): a status saves on tap, then its note joins it; an edit comes back to the drawer.
    const J=(a,k,i,x="")=>`[data-act="${a}:${k}:${i}${x&&":"+x}"]`,settle=()=>p.waitForFunction(()=>performance.now()-OPENAT>420&&!sheet.getAnimations({subtree:true}).some(a=>a.playState==="running"&&a.effect.getTiming().iterations!==Infinity)), // a drawer still moving, or a second tap in the first 0.4 s, is no person's tap
      set=async(k,i,v,root="#sheet ")=>{await settle();await p.click(root+J("jset",k,i,v));await p.waitForSelector(`${root}${J("jset",k,i,v)}.on:not(.wait)`)},
      note=async(t,k,i,root="#sheet ")=>{await p.fill(root+".jc textarea",t);await p.click(root+J("jsave",k,i));await p.waitForFunction(()=>!DR.size&&!busy)},toRoom=async()=>{await p.click('#sheet .handle [data-act="close"]');await p.waitForSelector("#sheet .rhead")},
      hist=async key=>{const h=`#sheet [data-act="hist:${key}"]`;assert.equal(await p.getAttribute(h,"aria-expanded"),"true",key+": a job's history shows at once");await p.waitForSelector('#sheet [data-p="hist"] .hist2')};
    const note812=async()=>{await p.click('#sheet [data-act="job:0"]');await hist("u812|0");await p.locator('#sheet [data-act^="edit:"]').first().click()};
    await p.click('[data-act="job2:"]');
    // The floor's counts filter its rooms, and แปลนชั้น opens the floor's plan (owner 2026-12-24).
    {const want=await p.evaluate(()=>[floorUnits(F2).filter(u=>u.ids.some(i=>sOf(u,i)==="x")).length,floorUnits(F2).length]),n=()=>p.locator(".tiles>.tile2").count();assert.ok(want[0]&&want[0]<want[1]);assert.equal(await n(),want[1]);
      await p.click('[data-act="flf:x"]');await p.waitForSelector(".flN");assert.equal(await n(),want[0]);assert.equal(await p.getAttribute('.lgb [data-act="flf:x"]',"aria-pressed"),"true");await p.click('[data-act="flf:x"]');await p.waitForSelector(".flN",{state:"detached"});assert.equal(await n(),want[1]);
      await p.click('[data-act="planfloor"]');await p.waitForSelector("dialog[open] >> text=แปลนชั้น 8");await p.keyboard.press("Escape");await p.waitForFunction(()=>!document.querySelector("dialog[open]"))}
    await p.click('[data-act="room2:u812"]');await p.waitForSelector("#sheet .rhead");
    // The room as in CS (owner 2026-12-24): three equal chips a row, done/all per area, the ring in the bar and the team in its colour.
    {const o=await p.evaluate(()=>{const c=[...document.querySelectorAll("#sheet .chips")],u=BY.get("u812"),n=s=>[...document.querySelectorAll("#sheet .zone .between small")].reduce((a,e)=>a+ +e.textContent.match(/(\d+)\/(\d+)/)[s],0);return{cols:c.every(e=>getComputedStyle(e).gridTemplateColumns.split(" ").length===3),done:n(1),all:n(2),ids:u.ids.length,d1:u.ids.filter(i=>sOf(u,i)==="1").length,ring:!!document.querySelector("#sheet .handle>.ring"),cnt:[...document.querySelectorAll("#sheet .cnt4 button")].map(e=>e.dataset.act.slice(3)+parseInt(e.querySelector("b").textContent)).join(),want:["-","w","g","p","x","1"].map(s=>s+u.ids.filter(i=>(s==="p"?viewSt:sOf)(u,i)===s).length).join(),ty:document.querySelector("#sheet .rty")?.textContent===u.ty,side:document.querySelector("#sheet h2 .pill.side")?.textContent||"",s:u.s||""}});
      assert.ok(o.cols&&o.ring&&o.ty,JSON.stringify(o));assert.equal(o.cnt,o.want);assert.deepEqual([o.done,o.all,o.side],[o.d1,o.ids,o.s])}
    await p.click('#sheet [data-act="job:0"]');
    await hist("u812|0");for(const on of["false","true"]){await p.click('#sheet [data-act="hist:u812|0"]');assert.equal(await p.getAttribute('#sheet [data-act="hist:u812|0"]',"aria-expanded"),on);await p.waitForSelector('#sheet [data-p="hist"] .hist2',{state:on==="true"?"visible":"hidden"})}
    assert.equal(await p.locator('#sheet [data-p="hist"] .hc.sx').count(),1,"the open fix is a card in the history");assert.match(await p.locator("#sheet .hc.sx").textContent(),/CS.*ต้องแก้ไข/);assert.equal(await p.locator("#sheet .st4 button").count(),3,"a point to fix has no ยังไม่ติดตั้ง");
    await set("u812","0","1");await note("เปลี่ยนแล้ว","u812","0");assert.equal(await p.evaluate(()=>NOTES.get("u812|0").filter(v=>v.me).length),1,"the note joins the status it was written under");
    assert.equal(await p.evaluate(()=>NOTES.get("u812|0").find(v=>v.me).ed),false,"finishing a save is not an edit");
    await toRoom();await p.waitForSelector('#sheet .it2.s1[data-act="job:0"]');
    assert.equal((await doc("r2","u812")).data.b[0],"1");
    // Android shows only the gallery for a plain picture input (owner 2026-12-24 "ของช่างขาดเปิดกล้อง"): a camera button and a gallery button, in a job and in a note.
    const ways=s=>p.$$eval("#sheet "+s+" input[type=file]",l=>l.map(e=>(e.getAttribute("capture")||"-")+e.multiple).join()),onePic={name:"a.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAKUlEQVR4nO3NoQ0AAAwCMP5/ensBh2lS31wysVnFYrFYLBaLxWKxWFx5Pp2rjeB5c/4AAAAASUVORK5CYII=","base64")};
    await p.click('#sheet .it2[data-act="job:0"]');await p.waitForSelector("#sheet .jf");assert.equal(await ways(".jf"),"environmentfalse,-true");
    // On a phone the job is a low drawer from the bottom (owner 2026-12-24 "นิ้วโป้งควรถึงปุ่มกดสถานะง่ายๆ"); typing or a pull on the handle raises it.
    {const vh=p.viewportSize().height,top=q=>p.evaluate(q=>Math.round(document.querySelector(q).getBoundingClientRect().top),q),still=()=>p.waitForFunction(()=>!document.querySelector("#sheet").getAnimations({subtree:true}).some(a=>a.playState==="running"));
      await still();const low=await top("#sheet");assert.ok(low>vh*.2&&await top("#sheet .st4")>vh*.4,"statuses in the lower part: "+low);assert.equal(await p.locator("#sheet .inside.inR").count(),0,"not from the side");
      await p.focus("#sheet .jb textarea");await still();assert.ok(await top("#sheet")<low-20,"typing raises it")}
    // Suggestions are about this job only (owner 2026-12-24 "ดูคำแนะนำให้มันตรงกับสิ่งนั้นๆด้วย").
    {const t=await p.evaluate(()=>["","p","w"].map(s=>["0","1"].map(i=>tipsOf(i,s))));const [none,prob,wait]=t;
      assert.ok(none[0].includes("อ่างโยก")&&!none[0].some(x=>/ชักโครก|ประตู/.test(x)),none[0].join());assert.ok(prob[1].includes("โถโยก")&&prob[1].includes("ของยังไม่มา")&&!prob[1].some(x=>/อ่าง|ประตู/.test(x)),prob[1].join());assert.deepEqual(wait[1].slice(-4),["ของยังไม่มา","วัสดุไม่พอ","รอทีมอื่น","เข้าห้องไม่ได้"]);}await toRoom();
    // Typing brings the near ones to the front, and a tap finishes the word (owner 2026-12-24).
    await p.evaluate(()=>room2("u817"));await p.click('#sheet .it2[data-act="job:1"]');await settle();
    {const chips=()=>p.$$eval("#sheet .jt2 button",l=>l.map(e=>e.dataset.tip)),box="#sheet .jb textarea",first=async(q,want)=>{await p.fill(box,q);assert.equal((await chips())[0],want,q)},calm=await chips();
      await first("ฝารอง","ฝารองนั่งหลวม");await first("น้ำรัวที่ฐา","น้ำรั่วที่ฐาน");await first("ยาแนวหลุด, โยก","โถโยก");await p.click("#sheet .jt2 button");assert.equal(await p.inputValue(box),"ยาแนวหลุด, โถโยก");assert.equal((await chips())[0],"โถโยก","the row stays put after the tap");
      await first("หลังตู้ โยก","โถโยก");await p.click("#sheet .jt2 button");assert.equal(await p.inputValue(box),"หลังตู้, โถโยก");
      await p.fill(box,"ผมเขียนเอง");await p.click("#sheet .jt2 button >> nth=1");assert.match(await p.inputValue(box),/^ผมเขียนเอง, /,"own words stay");
      await p.fill(box,"");assert.deepEqual(await chips(),calm)}
    // The photo viewer (owner 2026-12-24): all photos of the job in one row; swipe, double tap, a tap to retry; down and back close only the photo.
    {await p.route("**/blob/pvt*",r=>r.fulfill(r.request().url().endsWith("pvt3")&&!r3++?{status:500,body:"{}"}:{contentType:"image/png",body:onePic.buffer}));let r3=0;
      await p.evaluate(()=>{const u=BY.get("u817"),mk=(id,at,ph,t)=>({id,k:u.k,u:u.u,i:"1",at:Date.now()-at,by:"ช่างทดสอบ",cl:1,t,ph});D.iss.push(mk("pv1",6e4,["pvt1","pvt2"],"แจ้งปัญหา\nน้ำซึม"),mk("pv2",9e6,["pvt3"],"สถานะ: เสร็จ"));index();room2(u.k);job2("1")});
      const n=()=>p.textContent("#photo .pvc small b"),up=t=>p.waitForFunction(t=>document.querySelector("#photo .pvc small b")?.textContent===t&&document.querySelector("#photo .gsS.on .pvi")?.className==="pvi",t),v=p.viewportSize(),x=v.width/2,y=v.height*.45,drag=async(dx,dy)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up()};
      await p.click('#sheet [data-act="photo:pv1:1"]');await up("2 / 3");assert.match(await p.textContent("#photo"),/817 › .*ช่างทดสอบ.*น้ำซึม/s);assert.equal(await p.locator("#photo .pvf button").count(),3);
      {await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-20,y,{steps:3});await p.mouse.move(x-50,y+2,{steps:3});const g=await p.evaluate(()=>{const c=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2},b=document.querySelector("#photo .pvs");return [c(b.querySelector(".on+.gsS,.gsS:not(.on)"))-c(b.querySelector(".on")),b.clientWidth]});assert.ok(Math.abs(Math.abs(g[0])-g[1]-16)<3,"the photo beside comes with the finger: "+g);
        await p.waitForTimeout(300);await p.mouse.move(x-10,y);await p.mouse.up();await p.waitForTimeout(400);assert.equal(await n(),"2 / 3")}
      await drag(130,4);await up("1 / 3");await drag(-130,4);await up("2 / 3");await drag(-130,4);await p.waitForTimeout(450);if(await p.locator("#photo .on .pvi.err").count())await p.mouse.click(x,y);await up("3 / 3");
      await p.mouse.dblclick(x,y);await p.waitForSelector("#photo.zoomed");await drag(-130,0);assert.equal(await n(),"3 / 3","a zoomed photo moves, it does not change");await p.mouse.dblclick(x,y);await p.waitForSelector("#photo:not(.zoomed)");
      await p.waitForTimeout(350);await drag(3,170);await p.waitForFunction(()=>!document.querySelector("#photo").open);assert.equal(await p.locator("#sheet .jb").count(),1,"the job stays open");
      await p.click('#sheet [data-act="photo:pv1:0"]');await up("1 / 3");await p.keyboard.press("Escape");await p.waitForFunction(()=>!document.querySelector("#photo").open);assert.equal(await p.locator("#sheet .jb").count(),1);
      await p.evaluate(()=>{D.iss=D.iss.filter(v=>!/^pv/.test(v.id));index()});await p.unroute("**/blob/pvt*")}
    // A sideways drag (owner 2026-12-24 "เวลาปัดซ้ายปัดขวาจะเห็นอันก่อน…อันถัดไปด้วย", "ช่างด้วยนะ"): the job or room beside comes in with the finger, lands or springs back.
    {const cdp=await p.context().newCDPSession(p),t=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1}]}),w=p.viewportSize().width;
      const drag=async(q,dx)=>{const r=await p.locator(q).first().boundingBox(),x=dx>0?r.x+60:r.x+Math.min(r.width,w)-60,y=r.y+r.height/2;await t("touchStart",x,y);for(let n=1;n<=5;n++){await t("touchMove",x+dx*n/5,y+2);await p.waitForTimeout(60)}
        const g=await p.evaluate(()=>{const g=sheet.querySelector(".shGh"),a=sheet.getBoundingClientRect(),r=g?.getBoundingClientRect();return g&&[g.querySelector("h2").textContent,r.left<a.right&&r.right>a.left,docked()||sheet.matches(".cut")&&Math.abs(parseFloat(getComputedStyle(sheet,"::backdrop").height)-a.top)<1]});if(g)assert.ok(g[2],"the blur ends at the drawer while it slides");await t("touchEnd");await p.waitForFunction(()=>!PEEK&&!sheet.querySelector(".shGh")&&[...sheet.children].every(e=>!e.style.translate));await p.waitForTimeout(80);return g};
      const at=()=>p.evaluate(()=>[focus,JI,sheet.querySelector("h2").textContent]);
      await p.evaluate(()=>{const u=BY.get("u817");room2(u.k);job2(u.ids[0])});await p.waitForTimeout(400);const a0=await at(),ids=await p.evaluate(()=>BY.get("u817").ids);
      let g=await drag("#sheet .jok",-60);assert.ok(g[1]);assert.notEqual(g[0],a0[2]);assert.deepEqual(await at(),a0,"a short drag springs back");assert.ok(await p.evaluate(()=>!sheet.matches(".cut")&&!sheet.style.getPropertyValue("--vh")),"the blur is whole again");
      g=await drag("#sheet .jok",-170);assert.deepEqual([(await at())[1],(await at())[2]],[ids[1],g[0]],"the next job is the one that came in");
      g=await drag("#sheet .handle",170);assert.deepEqual(await at(),a0,"the head takes it too");assert.equal(await drag("#sheet .jok",170),null,"nothing before the first job");assert.equal((await at())[1],ids[0]);
      await p.evaluate(()=>room2("u817"));await p.waitForTimeout(400);g=await drag("#sheet .cnt4",-170);const b0=await at();assert.notEqual(b0[0],"u817");assert.equal(b0[2],g[0]);await drag("#sheet .cnt4",170);assert.equal((await at())[0],"u817");assert.equal(await p.evaluate(()=>sheet.open),true)}
    // A press on ‹ ›, in a room or a job: the page before leaves on one side while the next comes in on the other, and the drawer keeps its place (owner 2026-12-24 "ยังไม่เห็นหน้าถัดไป หน้าก่อน").
    {await p.emulateMedia({reducedMotion:"no-preference"});const film=async(q,dir)=>{await p.evaluate(()=>{window.__f=[];const t0=performance.now(),x=e=>{const v=getComputedStyle(e).translate;return v==="none"?0:parseFloat(v)};(function f(){const g=sheet.querySelector(":scope>.shGh"),r=sheet.getBoundingClientRect();__f.push([Math.round(r.top)+"/"+Math.round(r.height),x(sheet.querySelector(":scope>.inside")),g?x(g):null,sheet.clientWidth]);if(performance.now()-t0<550)requestAnimationFrame(f)})()});await p.click(q);await p.waitForTimeout(650);
        const f=await p.evaluate(()=>__f),m=f.filter(x=>x[2]!=null);assert.equal(new Set(f.map(x=>x[0])).size,1,"one place and height");assert.ok(m.length>3,"both pages: "+m.length);for(const [,n,g,w] of m)assert.ok(Math.abs(n-g-dir*w)<3,`side by side ${n} ${g} ${w}`);assert.deepEqual([f.at(-1)[1],f.at(-1)[2]],[0,null])};
      const nx='#sheet>.handle .jnav button:last-child',pv='#sheet>.handle .jnav button:first-child',h=()=>p.evaluate(()=>[focus,JI]);
      await p.evaluate(()=>room2("u817"));await p.waitForTimeout(450);if(p.viewportSize().width<651)assert.equal(await p.evaluate(()=>Math.round(sheet.getBoundingClientRect().top)),8,"the room opens full");await film(nx,1);const k=(await h())[0];assert.notEqual(k,"u817");await film(pv,-1);assert.equal((await h())[0],"u817");
      for(let n=0;n<2;n++)await p.click(nx);await p.waitForTimeout(350);const two=await p.evaluate(()=>D.units.indexOf(BY.get(focus))-D.units.indexOf(BY.get("u817")));assert.equal(two,2,"two quick presses count");await p.evaluate(()=>room2("u817"));await p.waitForTimeout(400);
      await p.evaluate(()=>job2(BY.get("u817").ids[0]));await p.waitForTimeout(450);await film(nx,1);await film(pv,-1);await p.evaluate(()=>room2("u817"));await p.waitForTimeout(400);
      // Owner's video 2026-12-24 "เวลาเปิดแล้วหน้า checklist มันหาย": on a phone the room stays behind its job, up to date, and is there again the moment the job goes down.
      if(p.viewportSize().width<651){const under=()=>p.evaluate(()=>RU&&RU.h.isConnected?[RU.d.querySelector("h2 b").textContent,Math.round(RU.d.getBoundingClientRect().top),RU.d.querySelector(".inside").scrollTop,RU.d.querySelectorAll(".it2").length]:null),room=()=>p.evaluate(()=>[sheetKind,sheet.open,focus,Math.round(sheet.getBoundingClientRect().top),STACK.length]),n=await p.locator("#sheet .it2").count();assert.equal(await under(),null);
        for(const how of["x","back","above","pull"]){await p.evaluate(()=>job2(BY.get("u817").ids[0]));await p.waitForTimeout(450);assert.deepEqual(await under(),["817",8,0,n],how);const y=await p.evaluate(()=>sheet.getBoundingClientRect().top);assert.ok(y>200);
          if(how==="x")await p.click('#sheet .handle [data-act="close"]');if(how==="back")await p.goBack();if(how==="above")await p.mouse.click(180,60);if(how==="pull"){await p.mouse.move(150,y+12);await p.mouse.down();await p.mouse.move(150,y+190,{steps:6});await p.mouse.up()}
          await p.waitForFunction(()=>sheetKind==="room");assert.equal((await room())[3],8,"the room is in its place at once: "+how);await p.waitForTimeout(400);assert.deepEqual(await room(),["room",true,"u817",8,0],how);assert.equal(await under(),null);assert.equal(await p.locator("#sheet .shGh").count(),0)}
        await p.click('#sheet [data-act="printroom"]');await p.waitForFunction(()=>sheetKind==="print");assert.equal((await under())[0],"817","the room stays behind the print too");await p.goBack();await p.waitForFunction(()=>sheetKind==="room"&&sheet.open);await p.waitForTimeout(400)}
      // A room opened while the drawer is still going down stays open, and one back closes it.
      await p.evaluate(()=>closeAnim());await p.waitForTimeout(50);await p.evaluate(()=>room2("u812"));await p.waitForTimeout(600);assert.deepEqual(await p.evaluate(()=>[sheet.open,focus]),[true,"u812"]);await p.goBack();await p.waitForFunction(()=>!sheet.open);await p.evaluate(()=>room2("u817"));await p.waitForTimeout(450)}
    await toRoom();await p.evaluate(()=>room2("u812"));
    await note812();assert.equal(await ways(".addpic"),"environmentfalse,-true");
    for(const [n,s] of [[1,".cam"],[2,":not(.cam)"]]){await p.setInputFiles(`#sheet .addpic${s} input`,onePic);await p.waitForFunction(n=>document.querySelectorAll("#sheet .pics .thumb").length>=n,n);assert.equal(await p.locator("#sheet .pics .thumb").count(),n,"one photo each time")}
    for(const n of [1,0]){await p.click('#sheet [data-act="rmpic:0"]');await p.waitForFunction(n=>document.querySelectorAll("#sheet .pics .thumb").length===n,n)}
    await p.fill("#t","เปลี่ยนอะไหล่แล้ว");await p.click('#sheet [data-act="send"]');await p.waitForSelector("#sheet .hist2 >> text=เปลี่ยนอะไหล่แล้ว");await toRoom();
    assert.ok((await doc("r2","u812"),await A("GET","/api/sync?since=0")).body.docs.some(x=>x.col==="issues"&&/เปลี่ยนอะไหล่แล้ว/.test(x.data?.t||"")),"the note was changed");
    // Owner 2026-12-21 "ปิดใบงานเองเลย": the contractor's done closed the CS ticket; deleting that note reopens it.
    assert.equal((await doc("issues","ifix812")).data.st,"closed","done closes the open CS ticket");
    await note812();await answer(p, () => p.click('#sheet [data-act="delnote"]'));await p.waitForSelector("#sheet .jb");await toRoom();
    await p.waitForSelector('#sheet [data-act="job:0"]:not(.s1)');
    assert.equal((await doc("issues","ifix812")).data.st,"open","deleting the done note reopens it");
    assert.equal((await doc("r2","u812")).data.b[0],"x","its ticket is open again: to fix");
    // Offline queue (owner 2026-12-21): a job sent again with its cid answers the first save, no second note.
    const twice=await p.evaluate(async()=>{const b={k:"u812",i:"0",v:"p",t:"cid test",ph:[],cid:"cidtest00001"};const a=await call("POST","set",b),c=await call("POST","set",b);await call("POST","fix",{id:a.id,del:true});return [a.id,c.id,!!a.dup,c.dup]});
    assert.deepEqual(twice,["icidtest00001","icidtest00001",false,true],"a resend with the same cid is the same note");
    // New screens (owner 2026-12-21, wiki/crew-redesign.md), crew app admins first: one tap เสร็จ, ติดปัญหา with a reason, undo.
    await p.click('#sheet [data-act="close"]');await p.waitForSelector("#sheet",{state:"hidden"}); // it slides away first; a page opened meanwhile would go with it
    const mid=await p.evaluate(async()=>(await call("GET","session")).id);
    // People management (owner 2026-12-21, crew-people.js): only a crew app admin, audited under their name, never locks them out.
    const pc=(m,path,body)=>p.evaluate(async([m,path,body])=>{try{return {ok:true,b:await call(m,path,body)}}catch(e){return {s:e.status}}},[m,path,body]);
    assert.equal((await pc("GET","people")).s,403,"not an admin: no people screen");
    assert.equal((await A("PATCH","/api/doc/crew/"+mid,{adm:true})).status,200);
    const pp=(await pc("GET","people")).b;
    assert.deepEqual([pp.me,pp.teams.map(t=>t.k),pp.members.some(m=>m.id===mid&&m.adm),pp.items.some(x=>x.i==="0"&&x.n),pp.floors.includes(8)],[mid,["supply"],true,true,true]);
    assert.ok(pp.accounts.every(a=>Object.keys(a).sort().join()==="login,member,must"),"no password hash or session in the list");
    assert.deepEqual([(await pc("POST","people",{op:"save",id:mid,n:"ช่างทดสอบ",role:"lead",fl:"",tms:["supply"],ro:[],all:1,adm:false})).s,(await pc("POST","people",{op:"del",id:mid})).s],[400,400],"cannot drop own admin or remove self");
    assert.equal((await pc("POST","accounts",{login:"byadmin",name:"เพิ่มโดยแอดมิน",tm:"supply",pw:"temp-pass-9x"})).ok,true,"an admin issues a web ID");
    const nm=(await pc("GET","people")).b.members.find(m=>m.n==="เพิ่มโดยแอดมิน");
    assert.ok((await audit(nm.id)).some(x=>x.who==="ช่างทดสอบ (เว็บช่าง crewtest)"),"audited under the admin");
    assert.equal((await pc("POST","people",{op:"save",id:nm.id,n:"เพิ่มโดยแอดมิน",role:"",fl:"8-9",tms:["supply"],ro:[],all:0,adm:false})).ok,true);
    assert.deepEqual([(await doc("crew",nm.id)).data.fl,(await doc("crew",nm.id)).data.tms],["8-9",["supply"]]);
    assert.equal((await pc("POST","people",{op:"save",id:nm.id,n:"x",role:"",fl:"8-9",tms:["nope"],ro:[],all:0,adm:false})).s,400,"unknown team");
    await A("PUT","/api/doc/crew/Uwait9",{n:"รอเข้า",tm:"",ok:false,at:Date.now()});
    assert.equal((await pc("POST","people",{op:"ok",id:"Uwait9"})).s,400,"approve needs a team");
    assert.equal((await pc("POST","people",{op:"ok",id:"Uwait9",tm:"supply"})).ok,true);
    assert.deepEqual([(await doc("crew","Uwait9")).data.ok,(await doc("crew","Uwait9")).data.tm],[true,"supply"]);
    assert.equal((await pc("POST","people",{op:"del",id:"Uwait9"})).ok,true);{const w=await doc("crew","Uwait9");assert.ok(!w||w.del,"declined: gone")}
    assert.equal((await pc("POST","people",{op:"teams",list:[]})).s,400,"a save never drops a team");
    // Two admins on the same page: the later save of an old page is refused, not written over the other's.
    {const old=(await pc("GET","people")).b,m=old.members.find(x=>x.id===nm.id),sv=(n,at)=>pc("POST","people",{op:"save",id:nm.id,n,role:"",fl:"8-9",tms:["supply"],ro:[],all:0,adm:false,at});
      assert.equal((await sv("คนแรก",m.rev)).ok,true);assert.equal((await sv("คนหลัง",m.rev)).s,409);assert.equal((await pc("GET","people")).b.members.find(x=>x.id===nm.id).n,"คนแรก");
      assert.equal((await pc("POST","people",{op:"teams",list:old.teams,at:old.at-1})).s,409);assert.equal((await sv("เพิ่มโดยแอดมิน",(await pc("GET","people")).b.members.find(x=>x.id===nm.id).rev)).ok,true)}
    // ทีมลบได้เพิ่มได้ (owner 2026-12-22): added and removed on the page; not the last team, not one with people in it.
    assert.equal((await pc("POST","people",{op:"teamdel",k:"supply"})).s,400,"the last team stays");
    const tks=async()=>(await doc("settings","crews")).data.list.map(t=>t.n);await p.evaluate(()=>{PPL=null;return mg("t")});
    assert.equal(await p.locator('#sheet [data-act^="mgtd:"]').count(),0,"nothing to remove with one team");
    await answer(p, () => p.click('[data-act="mgnt"]'), "ทีมใหม่");await p.waitForSelector('#sheet .mgcard >> nth=1');assert.deepEqual(await tks(),["ทีมประปา","ทีมใหม่"]);
    assert.equal((await pc("POST","people",{op:"teamdel",k:"supply"})).s,400,"people work in it");
    const why=await answer(p,()=>p.click('[data-act="mgtd:supply"]'));assert.match(why,/ยังลบ “ทีมประปา” ไม่ได้[\s\S]*เพิ่มโดยแอดมิน/);
    await answer(p, () => p.locator('#sheet [data-act^="mgtd:"]').nth(1).click(), false);assert.equal((await tks()).length,2,"cancel keeps it");
    await answer(p, () => p.locator('#sheet [data-act^="mgtd:"]').nth(1).click());await p.waitForSelector('#sheet .mgcard >> nth=1',{state:"detached"});assert.deepEqual(await tks(),["ทีมประปา"]);
    await p.click('#sheet .handle [data-act="close"]');await p.waitForSelector("#sheet",{state:"hidden"});
    assert.equal((await pc("POST","people",{op:"teams",list:[{k:"supply",n:"ทีมประปา",items:["0","1","2"],trs:[]}]})).ok,true);
    assert.deepEqual((await doc("settings","crews")).data.list[0].items,["0","1","2"]);
    // ไฟฟ้า / ประปา / แอร์ only tick jobs (owner 2026-12-22): a team saved with a whole system shows its jobs, one can come out,
    // and the save is a plain list of jobs.
    await A("PUT","/api/doc/settings/crews",{list:[{k:"supply",n:"ทีมประปา",items:[],trs:["pl"]}]});
    const cat=(await pc("GET","people")).b.items,sys=k=>cat.filter(x=>x.tr===k).map(x=>x.i);assert.ok(sys("pl").includes("0")&&sys("el").length&&!sys("el").includes("0"),"each job names its system");
    const team=async()=>(await doc("settings","crews")).data.list[0];
    await p.evaluate(()=>{PPL=null;return mg("t")});assert.equal(await p.locator("#sheet .mgchip").count(),sys("pl").length,"the system's jobs show as the team's jobs");
    await p.click('[data-act="mgjobs:0"]');await p.waitForSelector('[data-act="mgsys:pl"].on');assert.equal(await p.locator('#sheet [data-act^="mgpk:"].on').count(),sys("pl").length);
    await p.click('[data-act="mgpk:0"]');assert.equal(await p.getAttribute('[data-act="mgsys:pl"]',"aria-pressed"),"mixed");await p.click('[data-act="mgsys:el"]');await p.click('#sheet [data-act="mgpks"]');await p.waitForSelector("#sheet .mgcard");
    assert.deepEqual([[...(await team()).items].sort(),(await team()).trs],[[...sys("pl").filter(i=>i!=="0"),...sys("el")].sort(),[]],"plumbing without the basin, all electrical, no whole system left");
    await p.click('[data-act="mgjobs:0"]');await p.click('[data-act="mgsys:el"]');await p.click('[data-act="mgsys:pl"]');await p.click('#sheet [data-act="mgpks"]');await p.waitForSelector("#sheet .mgcard");
    assert.deepEqual([...(await team()).items].sort(),[...sys("pl")].sort(),"a full system unticks, a part one fills up");await p.click('#sheet .handle [data-act="close"]');await p.waitForSelector("#sheet",{state:"hidden"});
    await A("PUT","/api/doc/settings/crews",{list:[{k:"supply",n:"ทีมประปา",items:["0","1"]}]});await A("DELETE","/api/doc/crew/"+nm.id);
    // Join requests in Telegram, moved from CS: the same right as the people screen.
    assert.deepEqual((await pc("GET","tgadm")).b,{chats:[],bot:false,name:""});
    assert.equal(await p.evaluate(()=>fetch("/api/crew-web/tgadm").then(r=>r.status)),403,"only this app's own calls");
    await A("PATCH","/api/doc/crew/"+mid,{adm:false});assert.equal((await pc("GET","tgadm")).s,403,"not an admin");await A("PATCH","/api/doc/crew/"+mid,{adm:true});
    // The screens themselves: a web ID for a LINE member, approve a request, floors and teams of one person.
    await A("PUT","/api/doc/crew/Uwait8",{n:"รอเข้าสอง",tm:"supply",ok:false,at:Date.now()});
    await p.reload();await p.waitForSelector(".v2 main h1");
    await p.click('[data-act="menu"]');await p.click('#sheet [data-act="mg"]');
    await p.click('#sheet [data-act="mged:Uline1"]');await p.click('#sheet [data-act="mglink:Uline1"]');await p.fill("#mgl","lineone");
    const lp=await p.inputValue("#mgpw");await p.click('#sheet [data-act="mgsend:link:Uline1"]');await p.waitForSelector("#mgmsg");
    const lm=await p.textContent("#mgmsg");assert.ok(lm.includes("lineone")&&lm.includes(lp),"the login message shows once");
    await p.click('#sheet [data-act="mgfin"]');await p.waitForSelector('#sheet [data-act="mged:Uline1"] .mgtg.web');
    await p.fill("#mgq","zzz");await p.waitForSelector("#mgnone:not([hidden])");assert.equal(await p.locator("#sheet .mgp:visible").count(),0,"people that do not match are not seen");await p.fill("#mgq","lineone");await p.click('#sheet [data-act="mged:Uline1"]');
    await p.click('#sheet [data-act="mgfa:1"]');await p.selectOption('#sheet [data-mgrg="0|0"]',"5");await p.selectOption('#sheet [data-mgrg="0|1"]',"6");await p.click('#sheet [data-act="mgsave"]');
    await p.waitForSelector('#sheet [data-act="mged:Uline1"] >> text=5');assert.deepEqual([(await doc("crew","Uline1")).data.fl,(await doc("crew","Uline1")).data.tms],["5-6",["supply"]]);
    await p.click('#sheet [data-act="mgt:w"]');await p.waitForSelector("#mgtg >> text=ยังไม่ได้ตั้งบอท Telegram");
    await p.click('#sheet [data-act="mgok:Uwait8"]');await p.waitForSelector('#sheet [data-act="mgok:Uwait8"]',{state:"detached"});
    assert.equal((await doc("crew","Uwait8")).data.ok,true,"approved in the crew web");
    // The list of people (loaded again after a save) arrives after the person has gone to someone's settings, or closed the sheet: it must not take the screen.
    {const url="**/api/crew-web/people";let go;const slow=async()=>{const g=new Promise(r=>go=r);await p.route(url,async r=>{await g;await r.continue()})},come=async()=>{const d=p.waitForResponse(url);go();await d;await p.waitForTimeout(150);await p.unroute(url)};
      await slow();await p.evaluate(()=>{mgShow();mgEdit("Uline1")});await come();assert.equal(await p.evaluate(()=>sheetKind),"mgedit","the settings being filled in stay");
      await p.click('#sheet .handle [data-act="close"]');await p.waitForFunction(()=>!sheet.open);
      await p.click('[data-act="menu"]');await slow();await p.click('#sheet [data-act="mg"]');await p.evaluate(()=>closeAnim());await p.waitForFunction(()=>!sheet.open);await come();assert.equal(await p.evaluate(()=>sheet.open),false,"closed while it loaded: it stays closed")}
    await A("DELETE","/api/doc/crew/Uwait8");await A("DELETE","/api/doc/crew/Uline1");
    {const d=(await doc("r2","u812")).data;await A("PUT","/api/doc/r2/u812",{...d,b:"x"+d.b.slice(1)})}
    await p.reload();await p.waitForSelector(".v2 main h1");
    await p.click('[data-act="v2:floor"]');await p.click('[data-act="f2:8"]');await p.click('[data-act="room2:u812"]');
    // Installing on a point to fix: still "to fix" for CS and the crew, with a second tag; undo takes it off.
    await p.click('#sheet [data-act="job:0"]');await set("u812","0","g");await toRoom();
    await p.waitForSelector('#sheet .it2.sx[data-act="job:0"] >> text=กำลังติดตั้ง');assert.equal((await doc("r2","u812")).data.b[0],"x");
    await p.click('#sheet [data-act="job:0"]');await p.waitForSelector("#sheet .st4 .sg.on");
    await answer(p, () => p.click('#sheet '+J("jundo","u812","0")));await p.waitForSelector("#sheet .st4 .sg:not(.on)");await toRoom();
    assert.ok(!/กำลังติดตั้ง/.test(await p.textContent('#sheet .it2[data-act="job:0"]')));
    await p.click('#sheet [data-act="job:0"]');await set("u812","0","1");await toRoom();
    await p.waitForSelector('#sheet .it2.s1[data-act="job:0"]');
    assert.equal((await doc("r2","u812")).data.b[0],"1","one tap เสร็จ saves");
    // ติดปัญหา works as the others do: saved with no reason first, then a suggestion and words join it.
    const probs=async()=>(await doc("r2","u812"),await A("GET","/api/sync?since=0")).body.docs.filter(x=>x.col==="issues"&&x.data?.k==="u812"&&String(x.data?.i)==="1"&&/^แจ้งปัญหา/.test(x.data?.t||"")).map(x=>x.data.t);
    // CS marked this one done: a crew problem brings it back as an open fix.
    await p.click('#sheet [data-act="job:1"]');assert.deepEqual(await p.$$eval("#sheet .st4 button",x=>x.map(b=>b.dataset.act.split(":")[3])),["w","g","p","1"]);
    // Anyone in the team changes a done, CS's too, after a question (owner 2026-12-24 "เปลี่ยนเสร็จได้ทุกคน"); taking it back gives the done back.
    {const b1=async()=>(await doc("r2","u812")).data.b[1],J1=v=>"#sheet "+J("jset","u812","1",v);assert.equal(await b1(),"1");
      for(const v of ["w","g"]){await answer(p,()=>p.click(J1(v)));await p.waitForSelector(J1(v)+".on:not(.wait)");assert.equal(await b1(),"w",v+" over a done");
        await p.click(v==="w"?"#sheet "+J("jundo","u812","1"):J1("1"));await p.waitForSelector(J1("1")+".on:not(.wait)");await p.waitForFunction(()=>!busy);assert.equal(await b1(),"1","undo gives the done back")}}
    await set("u812","1","p");assert.equal((await doc("r2","u812")).data.b[1],"x");assert.deepEqual(await probs(),["แจ้งปัญหา"]);
    await p.click('#sheet .jt2 [data-tip="ของยังไม่มา"]');assert.equal(await p.inputValue("#sheet .jc textarea"),"ของยังไม่มา");/* the status that is already on, tapped with words waiting, saves them */await p.fill("#sheet .jc textarea","ของยังไม่มา, รอของ");await p.waitForTimeout(750);await p.click("#sheet "+J("jset","u812","1","p"));await p.waitForFunction(()=>!busy&&document.querySelector("#sheet .jc textarea").value==="");
    assert.deepEqual(await probs(),["แจ้งปัญหา\nของยังไม่มา, รอของ"]);assert.ok(await p.evaluate(()=>reasonOf(NOTES.get("u812|1")[0])==="ของยังไม่มา"),"the first part is the reason");
    await toRoom();await p.click('#sheet [data-act="job:0"]');await answer(p, () => p.click('#sheet '+J("jundo","u812","0")));await p.waitForSelector("#sheet .st4 .s1:not(.on)");await toRoom();
    await p.waitForSelector('#sheet .it2.sx[data-act="job:0"]');
    assert.equal((await doc("r2","u812")).data.b[0],"x","undo takes the done back: CS's ticket is open again");
    await p.click('#sheet [data-act="close"]');await p.waitForFunction(()=>!sheet.open);
    assert.equal((await pc("POST","set",{k:"u812",i:"0",v:"1",quick:true})).s,412,"queued tap cannot close an open CS ticket");
    assert.equal((await doc("issues","ifix812")).data.st,"open");
    await A("PUT","/api/doc/r2/u816",{b:"w"+"-".repeat(28),e:{},c:false,d:"",by:"test",at:Date.now()});
    await p.reload();await p.waitForSelector(".v2 main h1");
    await p.click('[data-act="v2:floor"]');await p.click('[data-act="f2:8"]');
    // Android back on an open dialog is a close request (as Esc), not history.back(): form → job → room → floor, one step each
    // (owner's video 2026-12-22). "native": Chrome before closedby, where the dialog itself gets the request.
    for(const native of [false,true]){
      if(native)await p.evaluate(()=>document.querySelector("#sheet").removeAttribute("closedby"));
      await p.click('[data-act="room2:u816"]');await p.click('#sheet [data-act="job:0"]');if(!native)await set("u816","0","g");await hist("u816|0");await p.click('#sheet [data-act^="edit:"]');await p.waitForSelector("#sheet #t");
      await p.keyboard.press("Escape");await p.waitForSelector("#sheet>.inside .jb");
      await p.keyboard.press("Escape");await p.waitForSelector('#sheet [data-act="job:0"]');
      await p.keyboard.press("Escape");await p.waitForSelector("#sheet",{state:"hidden"});
      if(!native){await p.click('[data-act="room2:u816"]');await p.waitForSelector('#sheet [data-act="job:0"]');await settle();
        await p.evaluate(()=>{closeAnim();redraw()});await p.waitForFunction(()=>!sheet.open&&!history.state?.popup,null,{timeout:3000}).catch(()=>assert.fail("new data while the room goes down must not bring it up again"))}
      assert.equal(await p.locator('main [data-act="room2:u816"]').count(),1,"back from the room stays on the floor");assert.deepEqual(await p.evaluate(()=>{const t=document.querySelector('main [data-act="room2:u816"]');return[t.querySelector(".sg use")?.getAttribute("href"),/กำลังติดตั้ง 1/.test(t.getAttribute("aria-label"))]}),["#i-drill",true],"the room shows its installing job as an icon");
    }
    await p.evaluate(()=>document.querySelector("#sheet").setAttribute("closedby","none"));
    await p.click('[data-act="room2:u816"]');await p.click('#sheet [data-act="job:0"]');await answer(p, () => p.click('#sheet '+J("jundo","u816","0")));await p.waitForSelector("#sheet .st4 .sg:not(.on)");await toRoom();await p.click('#sheet .handle [data-act="close"]');await p.waitForFunction(()=>!sheet.open);
    // The gesture itself (a CloseWatcher per step): job → room, then the drawer goes down and the floor stays.
    {const back=()=>p.evaluate(()=>{const w=BW.at(-1);w.requestClose()}),n=()=>p.evaluate(()=>BW.length);
      await p.click('[data-act="room2:u816"]');await p.click('#sheet [data-act="job:0"]');assert.equal(await n(),2);
      await back();await p.waitForSelector('#sheet [data-act="job:0"]');await p.waitForFunction(()=>BW.length===1);
      await back();await p.waitForFunction(()=>CLOSING);await p.waitForFunction(()=>!sheet.open);assert.equal(await n(),0);
      assert.equal(await p.locator('main [data-act="room2:u816"]').count(),1);assert.deepEqual(await p.evaluate(()=>[sheet.style.transform,sheet.style.pointerEvents,sheet.getAnimations().length]),["","",0])}
    await p.click('[data-act="jobpick"]');assert.deepEqual(await p.$$eval("#sheet .picks button",x=>x.filter(e=>!e.querySelector(".jic path")?.getAttribute("d")).length),0,"every job has its icon");assert.notEqual(...await p.evaluate(()=>[jic({n:"แอร์"}),jic({n:"ฝ้า"})]));
    // The job list has a search (owner 2026-12-25): only what matches is seen, and the drawer keeps its height.
    {const seen=()=>p.$$eval("#sheet .pkg [data-n]",x=>x.filter(e=>e.offsetHeight).map(e=>e.dataset.act)),all=await seen(),top=()=>p.evaluate(()=>Math.round(sheet.getBoundingClientRect().height)),h=await top(),one=await p.evaluate(()=>D.items.find(x=>String(x.i)==="0").n);
      await p.fill("#pkq",one);const got=await seen();assert.ok(got.includes("job2:0")&&got.length<all.length,"the search leaves only what matches: "+got);await p.fill("#pkq","zzz");assert.deepEqual(await seen(),[]);assert.ok(await p.isVisible("#pknone"));assert.ok(Math.abs(await top()-h)<2,"the drawer keeps its height");
      await p.fill("#pkq","");assert.deepEqual(await seen(),all)}
    await p.click('#sheet [data-act="job2:0"]');
    await p.click('[data-act="jobpick"]');await p.click('#sheet [data-act="job2:1"]');
    assert.equal(await p.locator('main [data-act^="jset:"]').count(),0,"a row has no status button to hit by accident");
    const row=(u,i)=>`main [data-act="hit:${u}:${i}"]`,shut=async()=>{await p.click('#sheet .handle [data-act="close"]');await p.waitForFunction(()=>!sheet.open)},settled=()=>p.waitForFunction(()=>!Q.length,null,{timeout:12000}),b816=async i=>(await doc("r2","u816")).data.b[i];
    await p.click(row("u816","1"));assert.deepEqual(await p.$$eval("#sheet .st4 button",x=>x.map(b=>b.dataset.act.split(":")[3]+(b.ariaPressed==="true"?"*":""))),["w","g","p","1"]);
    await note("บันทึกก่อนตรวจ","u816","1");assert.equal(await p.evaluate(()=>BY.get("u816").st["1"]),"-","plain note cannot mark unchecked as not installed");assert.equal(await b816(1),"-");
    // Installing leaves CS alone; undo takes it back; not installed reaches CS. The drawer stays open all along.
    await set("u816","1","g");await p.click("#sheet "+J("jundo","u816","1"));await p.waitForSelector("#sheet .st4 .sg:not(.on)");assert.equal(await p.evaluate(()=>NOTES.get("u816|1").length),1);
    await set("u816","1","g");assert.equal(await b816(1),"-");
    // A wrong tap changed at once leaves one note, not two.
    await set("u816","1","p");assert.equal(await b816(1),"x");assert.deepEqual(await p.evaluate(()=>NOTES.get("u816|1").map(codeOf)),["p",""]);
    // Typed and not saved: it is still there after closing, and the row says so.
    await p.fill("#sheet .jc textarea","ค้าง");await shut();await p.waitForSelector("#rapid-u816 .rst.sp");await p.waitForSelector("#rapid-u816 .rmeta >> text=ยังไม่บันทึก");
    // Our own report reads ติดปัญหา in the list as it does in the room, not ต้องแก้ไข from CS.
    await p.click('[data-act="rf2:p"]');assert.deepEqual(await p.$$eval(".rapid article",x=>x.map(e=>e.id)),["rapid-u812","rapid-u816"]);
    await p.click(row("u816","1"));assert.equal(await p.inputValue("#sheet .jc textarea"),"ค้าง");await p.fill("#sheet .jc textarea","");
    // ยังไม่ติดตั้ง takes the ติดปัญหา mark away, and a note under it does not bring it back.
    await set("u816","1","w");await note("รอกระจก","u816","1");await p.waitForSelector("#sheet .st4 .sw.on");await shut();await p.waitForSelector("#rapid-u816",{state:"detached"});await p.click('[data-act="rf2:"]');await p.waitForSelector("#rapid-u816 .rst.sw");
    assert.equal(await b816(1),"w");
    // Installing for several rooms at once, then the note's status changed in its edit form.
    const u817=(await doc("r2","u817"))?.data.b;
    // A job opened from the one-job floor closes to that floor, from its ✕ and back; its arrows go room by room (owner 2026-12-22).
    {const at=()=>p.evaluate(()=>[sheetKind,view2,JOB]);
      await p.click(row("u816","1"));assert.deepEqual(await at(),["job","floor","1"]);await p.click('#sheet [data-act="jstep:1"]');assert.equal(await p.evaluate(()=>focus),"u817");await p.click('#sheet [data-act="jstep:-1"]');assert.equal(await p.evaluate(()=>focus),"u816");await shut();assert.deepEqual(await at(),["","floor","1"]);
      await p.click(row("u816","1"));await p.goBack();await p.waitForFunction(()=>!sheet.open);assert.deepEqual(await at(),["","floor","1"])}
    await p.click('[data-act="ms2"]');assert.equal(await p.locator(".msbar button").count(),1,"no faded buttons before a room is picked");assert.notEqual(await p.evaluate(()=>getComputedStyle(document.querySelector(".msbar")).backgroundColor),"rgba(0, 0, 0, 0)");
    await p.click('[data-act="jroom:u816"]');await p.click('[data-act="jroom:u817"]');
    // A picked unit shows its ring whatever its status (look A's card shadow once hid it on ยังไม่ตรวจ), and the bar stands clear of the menu bar.
    assert.deepEqual(await p.evaluate(()=>{const e=document.querySelector(".mark.sel"),c=e.cloneNode(true);c.classList.remove("s1","sx","sw","sg","sp");c.classList.add("s0");e.after(c);const r=[e,c].map(x=>/ 3px/.test(getComputedStyle(x).boxShadow));c.remove();const m=document.querySelector(".msbar").getBoundingClientRect(),d=document.querySelector("#dock").getBoundingClientRect();return [...r,innerWidth>=1000||m.bottom<=d.top]}),[true,true,true]);
    await answer(p, () => p.click('[data-act="ms2go"]'));await p.waitForSelector("#rapid-u816 .rst.sg");await p.waitForSelector("#rapid-u817 .rst.sg");
    assert.deepEqual([(await doc("r2","u816")).data.b[1],(await doc("r2","u817"))?.data.b],["w",u817],"CS statuses unchanged");
    const setTo=async(v,q)=>{await p.click(row("u816","1"));await hist("u816|1");await p.locator('#sheet [data-act^="edit:"]').first().click();await p.click(`#sheet [data-act="fv:${v}"]`);await p.click('#sheet [data-act="send"]');await p.waitForSelector("#sheet .jb");await shut();await p.waitForSelector("#rapid-u816 .rst."+q)};
    await setTo("1","s1");assert.equal(await b816(1),"1");
    // Done goes back only after a yes.
    await p.click(row("u816","1"));await answer(p, () => p.click("#sheet "+J("jset","u816","1","g")), false);assert.equal(await b816(1),"1");
    await answer(p, () => set("u816","1","g"));await shut();await p.waitForSelector("#rapid-u816 .rst.sg");assert.equal(await b816(1),"w");
    await setTo("1","s1");await setTo("w","sw");await setTo("g","sg");assert.equal(await b816(1),"w");
    // From the ประวัติ tab a job opens on its own: ✕ and a save both return to the list, not to a room.
    await p.click('[data-act="v2:log"]');
    // The dot of each note has the colour of its own status, a closed fix included.
    {const c=await p.$$eval("main .lgr .h2",r=>r.map(e=>[e.classList[1],e.querySelector(".grow").firstChild.textContent+e.querySelector(".grow").childNodes[1].textContent]));assert.ok(c.length>3);
      const of=[["งานแก้ปิดแล้ว","s1"],["CS เปิดงานแก้","sx"],["ติดปัญหา","sp"],["เสร็จ","s1"],["ยังไม่ติดตั้ง","sw"],["กำลังติดตั้ง","sg"]];let seen=new Set();for(const[k,t]of c)for(const[w,q]of of)if(t.endsWith("· "+w)||t.endsWith("· "+w+" ")){assert.equal(k,q,t);seen.add(w)}assert.ok(seen.has("ติดปัญหา")&&seen.size>1,[...seen]+" of "+c.map(x=>x[1]))}
    await p.fill("#logSearch","รอของ");await p.selectOption('[data-set2="logS2"]',"open");
    await p.waitForSelector('main [data-act="hit:u812:1"]');
    assert.equal(await p.locator('main [data-act="hit:u816:1"]').count(),0);
    await p.click('[data-act="resetLog"]');await p.click('main [data-act="hit:u816:1"]');await p.waitForSelector('#sheet .jb [data-p="hist"]');await p.click('#sheet .handle [data-act="close"]');
    await p.waitForSelector("#sheet",{state:"hidden"});assert.equal(await p.textContent("main h1"),"ประวัติ");
    await p.locator('main [data-act^="edit:"]').first().click();await p.fill("#t","แก้จากประวัติ");await p.click('#sheet [data-act="send"]');await p.waitForSelector("#sheet",{state:"hidden"});await p.waitForSelector("main >> text=แก้จากประวัติ");
    // One card per room, newest first, and a room filter that follows the floor (owner 2026-12-24 "ประวัติยังไม่มีหมวดห้อง").
    {const heads=()=>p.$$eval("main .lgrh b",a=>a.map(e=>e.textContent)),all=await heads();assert.ok(all.length>1);assert.equal(new Set(all).size,all.length,"each room once");
      assert.equal(await p.evaluate(()=>[...document.querySelectorAll('main [data-act^="hit:"]')].every(e=>e.closest(".lgr").querySelector(".lgrh").dataset.act.split(":")[1]===e.dataset.act.split(":")[1])),true,"notes stand in their own room");
      await p.selectOption('[data-set2="logR2"]',"u816");assert.deepEqual(await heads(),["ห้อง 816"]);
      const other=await p.$$eval('[data-set2="logF2"] option',a=>a.map(o=>o.value).find(v=>v&&v!=="8"));await p.selectOption('[data-set2="logF2"]',other);assert.equal(await p.inputValue('[data-set2="logR2"]'),"","another floor lets the room go");
      await p.click('[data-act="resetLog"]');assert.deepEqual(await heads(),all);
      await p.click('main [data-act="room2:u816"]');await p.waitForSelector("#sheet[open]");await p.keyboard.press("Escape");await p.waitForFunction(()=>!sheet.open);assert.equal(await p.textContent("main h1"),"ประวัติ")}
    // เลือกชั้น (shown with a mouse) lists every floor.
    await p.click('[data-act="v2:floor"]');await p.$eval('[data-act="floorpick"]',x=>x.click());await p.click('#sheet [data-act="f2go:8"]');await p.waitForSelector("#sheet",{state:"hidden"});
    await p.click('[data-act="jobpick"]');await p.click('#sheet [data-act="job2:0"]');
    // Desktop (owner picked PC B 2026-12-22): floors, a board by status and the picked room's panel, saving through the same acts.
    {const col=(u,c)=>`.pcb section.${c} [data-act="rowopen:${u}:0"]`,head=()=>p.textContent(".pct h2");
      await p.setViewportSize({width:1000,height:760});await p.waitForSelector(".pcb");assert.equal(await p.locator("main .rrow,.strip").count(),0,"no phone list on a desktop");
      assert.match(await p.textContent('.stp [data-act="floorpick"]'),/^FLOOR8$/,"the floor stands in the toolbar");
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll(".pcb .cc button")].every(b=>b.getBoundingClientRect().right<=b.closest("section").getBoundingClientRect().right)),"cards stay in their column");
      await p.setViewportSize({width:1366,height:800});
      assert.equal(await p.locator(".pcp button").count(),0);await p.click(col("u816","sw"));assert.equal(await head(),"816");assert.equal(await p.locator(".pcp .st4 button").count(),4);
      await set("u816","0","p",".pcp ");await p.waitForSelector(col("u816","sp"));assert.equal(await head(),"816");await note("เทส","u816","0",".pcp ");await p.waitForSelector(".pcp .hist2 >> text=เทส");
      await p.fill(".pcp textarea","ค้าง");await p.evaluate(()=>render());assert.deepEqual(await p.evaluate(()=>[document.activeElement.value,document.activeElement.selectionStart]),["ค้าง",4],"a redraw keeps the text and the caret");await p.fill(".pcp textarea","");
      await p.click(".pcp "+J("jset","u816","0","g"));await p.waitForSelector(".pcp .st4 .sg.on");await p.waitForSelector(col("u816","sp"));await p.click(".pcp "+J("jundo","u816","0"));await p.waitForSelector(".pcp .st4 .sp.on");await p.waitForSelector(col("u816","sp"));
      await answer(p, () => p.click(".pcp "+J("jundo","u816","0")));await p.waitForSelector(col("u816","sw"));
      await p.click('.pcp [data-act="rowstep:1"]');assert.equal(await head(),"817");await p.click('.pcp [data-act="rowstep:-1"]');assert.equal(await head(),"816");
      // The keys of the CS popup: ← → for the room beside, 1-4 for the statuses in the order shown; a digit typed in the note is only text.
      await p.keyboard.press("ArrowRight");assert.equal(await head(),"817");await p.keyboard.press("ArrowLeft");assert.equal(await head(),"816");
      await p.keyboard.press("Digit3");await p.waitForSelector(".pcp .st4 .sp.on:not(.wait)");await p.click(".pcp "+J("jundo","u816","0"));await p.waitForSelector(".pcp .st4 .sw.on");
      await p.focus(".pcp textarea");await p.keyboard.type("4");assert.deepEqual([await p.inputValue(".pcp textarea"),await p.locator(".pcp .st4 .s1.on").count()],["4",0]);await p.fill(".pcp textarea","");await p.evaluate(()=>document.activeElement.blur());
      assert.deepEqual([await head(),await p.evaluate(()=>[view2,JOB].join())],["816","floor,0"]);
      const at=f=>p.waitForFunction(f=>F2===f&&!sheet.open&&document.querySelector(".stp .f b").textContent===String(f),f);
      await p.click('.stp [data-act="floorpick"]');await p.click('.pcf [data-act="f2:9"]');await at(9);assert.equal(await p.locator(".pcp button").count(),0,"another floor clears the pick");await p.click('[data-act="fstep:-1"]');await at(8);
      // Whole rooms: the room and its jobs stand beside the map, which stays in use; what opens over them comes back to them (owner picked B 2026-12-24).
      await p.click('[data-act="job2:"]');const dock=(k,u)=>p.waitForFunction(([k,u])=>sheet.open&&!sheet.matches(":modal")&&sheetKind===k&&focus===u&&!STACK.length===(k==="room"),[k,u]);
      await p.click('main [data-act="room2:u812"]');await dock("room","u812");assert.ok(await p.evaluate(()=>[...document.querySelectorAll(".tile2,.tl button,.bar button")].every(e=>e.getBoundingClientRect().right<=sheet.getBoundingClientRect().left+1)),"the panel covers nothing");
      await p.click('main [data-act="room2:u816"]');await dock("room","u816");await p.click('#sheet [data-act="job:0"]');await dock("job","u816");await p.fill("#sheet textarea","ค้าง");await p.evaluate(()=>redraw());assert.equal(await p.inputValue("#sheet textarea"),"ค้าง","news keeps what is being typed");await p.fill("#sheet textarea","");
      await p.click('main [data-act="room2:u812"]');await dock("room","u812");await p.click('#sheet [data-act="job:0"]');await dock("job","u812");{const j=()=>p.evaluate(()=>JI);await p.keyboard.press("ArrowRight");assert.equal(await j(),"1","the next job of the room");await p.keyboard.press("ArrowLeft");assert.equal(await j(),"0")}await dock("job","u812");await p.keyboard.press("Escape");await dock("room","u812");
      await p.keyboard.press("Slash");await p.waitForSelector("#q2");assert.ok(await p.evaluate(()=>sheet.matches(":modal")));await p.keyboard.press("Escape");await dock("room","u812");
      await p.click('#dock [data-act="menu"]');await p.waitForSelector("#sheet .me");await p.click('#sheet [data-act="close"]');await dock("room","u812");
      // A print over the panel at the right: the panel and the map beside it stay as they are, there and back.
      {const w=()=>p.evaluate(()=>[Math.round(document.querySelector("main .c,main .tile2").getBoundingClientRect().width),docked()||!!RU?.h.isConnected,sheetKind]),m=await w();await p.click('#sheet [data-act="printroom"]');await p.waitForFunction(()=>sheetKind==="print");assert.deepEqual(await w(),[m[0],true,"print"],"the panel stays beside the map under a print");await p.goBack();await p.waitForFunction(()=>sheetKind==="room");assert.deepEqual(await w(),m)}
      await p.setViewportSize({width:700,height:800});await p.waitForFunction(()=>sheet.matches(":modal")&&sheetKind==="room");await p.setViewportSize({width:1366,height:800});await dock("room","u812");
      await p.goBack();await at(8);assert.equal(await p.evaluate(()=>view2),"floor");await p.click('[data-act="jobpick"]');await p.click('#sheet [data-act="job2:0"]');await p.waitForSelector(".pcb");
      await p.setViewportSize({width:390,height:844});await p.waitForSelector("#rapid-u816");assert.equal((await doc("r2","u816")).data.b[0],"w")}
    // No signal: the status and then its note wait as one save, undo takes it off the phone, and it goes by itself later.
    await p.context().setOffline(true);await p.click(row("u816","0"));await set("u816","0","g");await p.click("#sheet "+J("jundo","u816","0"));await p.waitForFunction(()=>!Q.length&&!busy);
    await set("u816","0","1");await note("ไม่มีสัญญาณ","u816","0");assert.deepEqual(await p.evaluate(()=>Q.map(j=>[j.v,j.t,j.quick])),[["1","ไม่มีสัญญาณ",true]]);
    assert.equal(await b816(0),"w");
    await p.context().setOffline(false);await settled();await p.waitForSelector("#sheet .st4 .s1.on");await shut();await p.waitForSelector("#rapid-u816 .rst.s1");
    assert.equal(await b816(0),"1","a waiting save syncs after reconnect");
    assert.equal((await pc("POST","set",{k:"u816",i:"0",v:"1",quick:true})).s,412,"another floor tap cannot close an already finished point");
    // Outside LINE, and the install sheet (owner 2026-12-22): crew app admins only while they try it.
    {const state=await p.context().storageState(),opened=[];
      const phone=async(ua,path="/crew")=>{const c=await p.context().browser().newContext({storageState:{cookies:state.cookies,origins:[]},userAgent:ua,viewport:{width:390,height:800},hasTouch:true,serviceWorkers:"block"});opened.push(c);const q=await c.newPage();q.setDefaultTimeout(6500);q.on("pageerror",e=>errors.push(e.message));await q.goto(base+path);return q};
      const AND="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36",IPH="Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
      await A("PATCH","/api/doc/crew/"+mid,{adm:false});
      const l=await phone(AND+" Line/15.1.0/IAB");await l.waitForSelector(".v2 main h1");await l.waitForTimeout(1200);
      assert.deepEqual([await l.locator(".gate").count(),await l.evaluate(()=>sheet.open),new URL(l.url()).search],[0,false,""],"other contractors see no change in LINE");
      await l.evaluate(()=>qTx("readwrite",st=>st.put({cid:cidNew(),k:"u816",i:"1",v:"n",t:"ค้างใน LINE",files:[],ph:[],member:ID,tm:D.team.k,at:Date.now()})));
      await A("PATCH","/api/doc/crew/"+mid,{adm:true});
      await l.route("**/api/crew-web/set",r=>r.abort());await l.reload();await l.waitForSelector(".qbar");assert.equal(await l.locator(".gate").count(),0,"unsent work keeps the page usable");
      await l.unroute("**/api/crew-web/set");await l.reload();await l.waitForSelector(".gate a.primary");await l.waitForURL(/openExternalBrowser=1/);
      await l.waitForSelector(".gate a.primary");await l.waitForTimeout(600);assert.match(await l.textContent(".gate h1"),/Chrome/);
      assert.ok((await A("GET","/api/sync?since=0")).body.docs.some(x=>x.col==="issues"&&x.data?.t==="ค้างใน LINE"),"the kept work was sent before leaving");
      const m=await phone(IPH.replace("Version/18.5","")+" [FBAN/MessengerForiOS;FBAV/500]");assert.match(await m.getAttribute(".gate a.primary","href"),/^x-safari-http.*\/crew$/);
      const f=await phone(AND+" [FB_IAB/FB4A;FBAV/500]");assert.match(await f.getAttribute(".gate a.primary","href"),/^intent:.*com\.android\.chrome;end$/);
      const i=await phone(IPH,"/crew?openExternalBrowser=1");await i.waitForSelector("#sheet .inst ol");assert.equal(new URL(i.url()).search,"","the flag leaves the address");
      assert.match(await i.textContent("#sheet .inst"),/เพิ่มไปยังหน้าจอโฮม/);await i.click('#sheet .actions [data-act="close"]');await i.waitForSelector("#sheet",{state:"hidden"});
      await i.reload();await i.waitForSelector(".v2 main h1");await i.waitForTimeout(1200);assert.equal(await i.evaluate(()=>sheet.open),false,"put off: not at every opening");
      await i.click('.tools [data-act="menu"]');await i.click('#sheet [data-act="install"]');await i.click('#sheet [data-act="installed"]');await i.waitForSelector("#sheet",{state:"hidden"});
      const g=await phone(AND);await g.waitForSelector("#sheet .inst ol");
      await g.evaluate(()=>{const e=new Event("beforeinstallprompt",{cancelable:true});e.prompt=async()=>{window.asked=1};e.userChoice=Promise.resolve({outcome:"accepted"});dispatchEvent(e)});
      await g.click('#sheet [data-act="installgo"]');await g.waitForSelector("#sheet",{state:"hidden"});assert.equal(await g.evaluate(()=>window.asked),1,"the phone's own install question");
      for(const c of opened)await c.close()}
    // The app opens from the last answer kept on the phone, before the network says anything; what changed meanwhile comes in on the page as it stands.
    {const kept1=()=>p.waitForFunction(()=>!DIRTY&&kept(COPYK)===ID&&!Q.length&&!qBusy);await p.evaluate(()=>{keepSoon();room2("u816")});await kept1();const was=await p.evaluate(()=>BY.get("u817").st["0"]);
      const r817=(await A("GET","/api/sync?since=0")).body.docs.find(d=>d.col==="r2"&&d.id==="u817"&&!d.del);
      let go;const gate=new Promise(r=>go=r);await p.route(/crew-web\/(data|session)/,async r=>{await gate;await r.continue()});await p.reload();await p.waitForSelector("#dock .selected");
      assert.deepEqual(await p.evaluate(()=>[LOADED>0,BY.get("u817").st["0"],BY.get("u816").st["0"]]),[true,was,"1"],"the app is there with no answer yet");await p.evaluate(()=>{room2("u817");window.same=document.querySelector("main")});
      await A("PUT","/api/doc/r2/u817",{b:(was==="x"?"1":"x")+"-".repeat(28),e:{},c:false,d:"",by:"x",at:Date.now()});go();await p.waitForFunction(w=>BY.get("u817").st["0"]!==w,was);
      await p.waitForSelector(was==="x"?"#sheet .it2.s1":"#sheet .it2.sx");assert.deepEqual(await p.evaluate(()=>[window.same===document.querySelector("main"),sheetKind,focus]),[true,"room","u817"],"the open room stays");await p.unroute(/crew-web\/(data|session)/);
      // The job opened last has a frame in its room, as in CS, and what is behind a drawer is blurred.
      await p.click('#sheet [data-act="job:1"]');await p.waitForSelector("#sheet .jb");assert.match(await p.evaluate(()=>getComputedStyle(sheet,"::backdrop").backdropFilter),/blur/);
      // With the keyboard up the whole note box and its save button are in sight, under the head.
      const vs=p.viewportSize();await p.evaluate(()=>document.querySelector("#sheet .jb textarea").focus());await p.setViewportSize({width:vs.width,height:390});
      await p.waitForFunction(()=>{const r=q=>document.querySelector(q).getBoundingClientRect();return r("#sheet>.handle").top>=0&&r("#sheet .jb .jc").top>=r("#sheet>.handle").bottom-1&&r("#sheet .jb .jf button").bottom<=innerHeight});await p.setViewportSize(vs);await p.waitForFunction(()=>!document.documentElement.classList.contains("kb"));await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press("Escape");await p.waitForSelector("#sheet>.inside .it2.last");assert.deepEqual(await p.$$eval("#sheet>.inside .it2.last",l=>l.map(e=>e.dataset.act)),["job:1"]);
      await p.keyboard.press("Escape");await p.waitForSelector("#sheet",{state:"hidden"});
      // Signed out somewhere else: the copy is gone, the sign-in page comes once.
      await kept1();const ck=await p.context().cookies();await p.context().clearCookies();await p.reload();await p.waitForSelector("#login");assert.equal(await p.evaluate(()=>kept(COPYK)),null);assert.equal(await p.locator(".v2 main").count(),0);
      await p.context().addCookies(ck);await p.reload();await p.waitForSelector("#dock .selected");
      // The checks after this one count the rooms to fix: 817 goes back to what it was.
      await (r817?A("PUT","/api/doc/r2/u817",{...r817.data,at:Date.now()}):A("DELETE","/api/doc/r2/u817"));await p.waitForFunction(w=>BY.get("u817").st["0"]===w,was);await kept1()}
    await p.click('.tools [data-act="menu"]');await p.click('#sheet [data-act="logout"]');await p.waitForSelector("#login");
    assert.deepEqual(await p.evaluate(async()=>[kept(COPYK),await copyRead(),(await copyTx("readonly",st=>st.count()))]),[null,null,0],"signing out takes the copy away");
    // English (owner 2026-12-21 "สลับภาษาอังกฤษ"): kept per phone, Thai again with the same button.
    await p.click('[data-act="lang"]');await p.waitForFunction(()=>document.querySelector("h1")?.textContent==="Sign in");
    assert.equal(await p.getAttribute("#login","placeholder"),"Contractor ID");
    await p.click('[data-act="lang"]');await p.waitForFunction(()=>document.querySelector("h1")?.textContent==="เข้าสู่ระบบ");
    assert.deepEqual(errors,[]);assert.deepEqual(line,[]);
    await p.close();await admin.ctx.close();
    // A web ID for a LINE contractor (same member), then the ID changed by the contractor and by CS (owner 2026-12-21).
    await A("PUT","/api/doc/crew/Ulinktest",{n:"Link Tester",tm:"supply",ok:true,at:Date.now()});
    assert.equal((await A("POST","/api/crew-accounts",{link:true,member:"Ulinktest",login:"linktest",pw:"temp-pass-123"},{"content-type":"application/json"})).status,200);
    assert.equal((await A("POST","/api/crew-accounts",{link:true,member:"Ulinktest",login:"linktest2",pw:"temp-pass-123"},{"content-type":"application/json"})).status,409,"one ID per member");
    assert.equal((await A("POST","/api/crew-accounts",{link:true,member:"Unobody",login:"nobody",pw:"temp-pass-123"},{"content-type":"application/json"})).status,409,"only a member that exists");
    const W=async(path,body,ck="",id="Ulinktest")=>{const r=await fetch(base+"/api/crew-web/"+path,{method:body?"POST":"GET",headers:{"x-crew-web":"1","x-crew-id":id,"content-type":"application/json",cookie:ck},body:body?JSON.stringify(body):undefined});const c=(r.headers.get("set-cookie")||"").match(/__Host-gscrew=([a-f0-9]*)/);return {status:r.status,body:await r.json().catch(()=>null),ck:c?"__Host-gscrew="+c[1]:ck}};
    let w=await W("login",{login:"linktest",pw:"temp-pass-123"});w=await W("password",{pw:"own-pass-456"},w.ck);
    assert.deepEqual((await W("session",null,w.ck)).body,{must:false,name:"Link Tester",id:"Ulinktest",login:"linktest"},"the web ID is the LINE member");
    assert.equal((await W("rename",{login:"linkme",pw:"wrong-pass"},w.ck)).status,403,"rename needs the current password");
    assert.equal((await W("rename",{login:"crewtest",pw:"own-pass-456"},w.ck)).status,409,"an ID in use");
    assert.equal((await W("rename",{login:"linkme",pw:"own-pass-456"},w.ck)).status,200);
    assert.equal((await W("session",null,w.ck)).body.login,"linkme","the session stays after a rename");
    assert.equal((await A("POST","/api/crew-accounts",{rename:true,member:"Ulinktest",login:"link.cs"},{"content-type":"application/json"})).status,200);
    assert.equal((await W("login",{login:"link.cs",pw:"own-pass-456"})).status,200,"signs in with the ID CS set");
    assert.equal((await W("login",{login:"linkme",pw:"own-pass-456"})).status,401,"the old ID is gone");
    // Own name and password from the menu under the picture (owner 2026-12-23 "ทำในเว็บช่างด้วย").
    const w2=await W("login",{login:"link.cs",pw:"own-pass-456"});
    for(const n of ["","  ","x".repeat(41),"a\nb",5])assert.equal((await W("name",{name:n},w.ck)).status,400,"a bad name");
    assert.equal((await W("name",{name:" Link Renamed "},w.ck)).status,200);
    assert.equal((await W("session",null,w.ck)).body.name,"Link Renamed");
    const kept=(await A("GET","/api/sync?since=0")).body.docs.find(d=>d.col==="crew"&&d.id==="Ulinktest").data;assert.deepEqual([kept.n,kept.tm,kept.ok],["Link Renamed","supply",true],"only the name changes");
    assert.equal((await W("name",{name:"Nobody"})).status,401);assert.equal((await W("name",{name:"Nobody"},w.ck,"Uother")).status,401,"a tab of another account");
    assert.equal((await W("password",{pw:"next-pass-789"},w.ck)).status,403,"the current password is needed");
    assert.equal((await W("password",{old:"wrong-pass",pw:"next-pass-789"},w.ck)).status,403);
    for(const pw of ["short","link.cs","own-pass-456"])assert.equal((await W("password",{old:"own-pass-456",pw},w.ck)).status,400,"not a usable password");
    assert.equal((await W("session",null,w2.ck)).status,200,"nothing changed yet");
    assert.equal((await W("password",{old:"own-pass-456",pw:"next-pass-789"},w.ck)).status,200);
    assert.equal((await W("session",null,w.ck)).status,200,"this phone stays signed in");
    assert.equal((await W("session",null,w2.ck)).status,401,"the other phone signs in again");
    assert.equal((await W("login",{login:"link.cs",pw:"own-pass-456"})).status,401);
    assert.equal((await W("login",{login:"link.cs",pw:"next-pass-789"})).status,200);
    await A("DELETE","/api/doc/crew/Ulinktest");await A("DELETE","/api/doc/crew/Uline1");
    await A("DELETE","/api/doc/settings/crews");await A("DELETE","/api/doc/r2/u812");await A("DELETE","/api/doc/issues/ifix812");
  });

  await check("the LINE page leads to the contractors' web app: it opens outside LINE once, keeps a button, and work not sent yet keeps the old page", async () => {
    const stub='window.liff={init:async()=>{},isInClient:()=>true,isLoggedIn:()=>true,getAccessToken:()=>"test:Umv1:Mover",getContext:()=>({userId:"Umv1"}),openWindow:o=>{const l=JSON.parse(sessionStorage.opened||"[]");l.push(o);sessionStorage.opened=JSON.stringify(l)}};';
    const phone=async(ua,sdk)=>{const c=await browser.newContext({viewport:{width:390,height:844},userAgent:ua,isMobile:true,hasTouch:true,serviceWorkers:"block"}),p=await c.newPage();p.setDefaultTimeout(8000);await p.route("https://static.line-scdn.net/**",r=>sdk?r.fulfill({contentType:"text/javascript",body:stub}):r.abort());return p};
    const LINE="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36 Line/14.9.0 LIFF",opened=p=>p.evaluate(()=>JSON.parse(sessionStorage.opened||"[]"));
    const p=await phone(LINE,true);await p.goto(base+"/liff");await p.waitForSelector("#mvGo");await p.waitForFunction(()=>sessionStorage.opened);
    assert.deepEqual(await opened(p),[{url:base+"/crew",external:true}],"opens outside LINE by itself");assert.equal(await p.locator("#hd").isVisible(),false);
    await p.click("#mvGo");assert.equal((await opened(p)).length,2,"the button opens it again");assert.equal(new URL(p.url()).pathname,"/liff");
    await p.reload();await p.waitForSelector("#mvGo");await p.waitForTimeout(400);assert.equal((await opened(p)).length,2,"a reload does not open it once more");
    const n=await phone(LINE,false);await n.goto(base+"/liff");await n.waitForSelector("#mvGo");await n.click("#mvGo");await n.waitForURL(/\/crew\?openExternalBrowser=1$/);
    const o=await phone(LINE.replace(/ Line.*/,""),false);await o.goto(base+"/liff");await o.waitForURL(/\/crew$/);
    // A photo or note still on this phone: the old page stays until it is sent.
    const q=await phone(LINE,false);await q.goto(base+"/liff");await q.waitForSelector("#mvGo");
    await q.evaluate(()=>qTx("readwrite",s=>s.put({id:"q1",own:"Umv1",at:Date.now()})));await q.reload();await q.waitForTimeout(1200);assert.equal(await q.locator("#mvGo").count(),0,"unsent work keeps the page");
    for(const x of [p,n,o,q])await x.context().close();
  });

  await check("contractor app (LINE): join, admin approves, sees only its team's items and no customer data, 'installed' sets done with a crew note", async () => {
    const L = (tok) => async (m, p, b) => { const x = await fetch(base + p, { method: m, headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: b == null ? undefined : JSON.stringify(b) }); return { status: x.status, body: await x.json().catch(() => null) }; };
    const S = L("test:Ugoi1:Somchai");
    assert.equal((await L("")("GET", "/api/crew/me")).status, 401, "no LINE token");
    assert.equal((await L("bogus")("GET", "/api/crew/me")).status, 401, "a token LINE does not know");
    assert.match(await (await fetch(base + "/liff")).text(), /"test":true/, "the page carries its config");
    assert.equal((await B("PUT", "/api/doc/settings/crews", { list: [] })).status, 403, "only an admin sets teams");
    assert.equal((await A("PUT", "/api/doc/items_extra/cab1", { g: "0", th: "ตู้อ่าง", en: "Cabinet", tr: "fu" })).status, 200);
    assert.equal((await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"] }] })).status, 200);
    let r = await S("GET", "/api/crew/me");
    assert.equal(r.body.member, null); assert.deepEqual(r.body.teams, [{ k: "goi", n: "ทีม goi" }]);
    assert.equal((await S("POST", "/api/crew/join", { tm: "nope" })).status, 400);
    assert.equal((await fetch(base + "/api/tghook", { method: "POST", body: "{}" })).status, 403, "Telegram's hook needs its secret");
    assert.equal((await B("POST", "/api/tgadm/link")).status, 403, "only an admin links a Telegram chat for join requests");
    assert.equal((await A("GET", "/api/tgadm")).body.bot, false);
    assert.deepEqual((await S("POST", "/api/crew/join", { tm: "goi" })).body.member, { tm: "goi", ok: false });
    assert.equal((await S("GET", "/api/crew/data")).status, 403, "not approved yet");
    assert.equal((await B("PATCH", "/api/doc/crew/Ugoi1", { ok: true })).status, 403, "only an admin approves");
    assert.equal((await A("PATCH", "/api/doc/crew/Ugoi1", { ok: true })).status, 200);
    const d = (await S("GET", "/api/crew/data")).body, u = d.units.find((x) => x.u === "501");
    assert.deepEqual(d.items, [{ i: "cab1", n: "ตู้อ่าง", ne: "Cabinet", g: "ห้องน้ำ", ge: "Bathroom", tr: "fu" }], "items carry their category, in Thai and English, and their trade");
    const { s: side, ...u0 } = u;
    assert.deepEqual(u0, { k: "u501", u: "501", f: 5, ty: "1B-B", st: { cab1: "-" }, o: "1B-B|0" }, "number, floor, type, the order key and the team's status only");
    assert.equal(typeof side, "string", "and the floor's side (POY/MOTI)");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "7", v: "1" })).status, 400, "an item of another team");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1", v: "n" })).status, 400, "a plain note needs text or a photo");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1", v: "1", t: "ประกอบครบ" })).status, 200);
    const r2 = await doc("r2", "u501");
    assert.equal(r2.data.e.cab1, "1");
    assert.equal(r2.data.b, "00000011000101110100100000011".replace(/0/g, "w"), "a unit with no doc yet starts from its seed");
    const note = (await A("GET", "/api/sync?since=0")).body.docs.find((x) => x.col === "issues" && x.data?.crew?.id === "Ugoi1");
    assert.deepEqual([note.data.k, note.data.i, note.data.st, note.data.ev, note.data.crew.tm, note.data.t], ["u501", "cab1", "note", "1", "goi", "สถานะ: เสร็จ\nประกอบครบ"]);
    const d2 = (await S("GET", "/api/crew/data")).body;
    assert.equal(d2.units.find((x) => x.k === "u501").st.cab1, "1");
    assert.ok((await audit("u501")).some((x) => x.who === "Somchai (LINE ทีม goi)"), "the audit names the contractor");
    const now1 = d2.live.find((x) => x.n === "Somchai");
    assert.deepEqual(now1 && [now1.u, now1.f, now1.cs], ["501", 5, false], "working now: the contractor who just saved, in that room");
    // A systems team (trs: plumbing) gets every plumbing item besides its own, and may save them; a hidden item stays out.
    await A("PUT", "/api/doc/settings/hidden", { ids: ["25"] });
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"], trs: ["pl"] }] });
    const sys = (await S("GET", "/api/crew/data")).body.items.map((x) => x.i);
    assert.deepEqual(sys, ["0", "1", "2", "3", "cab1", "26"], "its own item and the plumbing items (basin, toilet, shower, bidet, kitchen tap), in CS's order; the hidden kitchen sink is left out");
    assert.equal((await S("POST", "/api/crew/set", { k: "u502", i: "26", v: "1" })).status, 200, "a trade item can be saved");
    // Crew problems on unchecked or finished work become fixes in CS too.
    assert.equal((await doc("r2", "u502")).data.b[26], "1", "CS must read installed on a built-in item");
    const st0 = async (k) => (await S("GET", "/api/crew/data")).body.units.find((x) => x.k === k).st;
    await A("PUT", "/api/doc/r2/u504", { b: "-".repeat(29), e: {}, c: false, d: "" });
    const waiting = await S("POST","/api/crew/set",{ k:"u504",i:"2",v:"w",t:"รอช่าง" });
    assert.equal(waiting.body.iss.st,"note"); assert.equal(waiting.body.st,"w");
    await A("PUT","/api/doc/r2/u504",{ b:"-".repeat(29),e:{},c:false,d:"" },{"x-base":String((await doc("r2","u504")).at)});
    const problem = await S("POST", "/api/crew/set", { k: "u504", i: "0", v: "p", t: "รอของ" });
    assert.deepEqual([problem.status, problem.body.st], [200, "x"], "problem response updates LIFF without a reload");
    assert.equal((await doc("issues", problem.body.id)).data.i, 0, "CS reads a numeric built-in ID");
    assert.equal(problem.body.iss.i, "0", "crew clients still receive string IDs");
    assert.equal((await st0("u504"))["0"], "x", "built-in item");
    assert.equal((await doc("r2", "u504")).data.b, "x" + "-".repeat(28));
    // A plain note (v "n") keeps the status and carries no "แจ้งปัญหา" head, so it never counts as a problem.
    assert.equal((await S("POST", "/api/crew/set", { k: "u504", i: "1", v: "n" })).status, 400, "a note needs text or a photo");
    const plain = await S("POST", "/api/crew/set", { k: "u504", i: "1", v: "n", t: "ประกอบไว้แล้ว" });
    assert.deepEqual([plain.status, plain.body.st, (await doc("issues", plain.body.id)).data.t], [200, null, "ประกอบไว้แล้ว"]);
    assert.equal((await doc("r2", "u504")).data.b, "x" + "-".repeat(28), "a note changes no status");
    assert.equal((await S("POST", "/api/crew/fix", { id: plain.body.id, t: "" })).status, 400, "an edit cannot empty a note");
    await S("POST", "/api/crew/fix", { id: plain.body.id, del: true });
    // กำลังติดตั้ง (v "g"): a crew-only entry; CS keeps its status.
    const going = await S("POST", "/api/crew/set", { k: "u504", i: "1", v: "g" });
    assert.deepEqual([going.status, going.body.st, (await doc("issues", going.body.id)).data.t], [200, null, "สถานะ: กำลังติดตั้ง"]);
    assert.equal((await doc("r2", "u504")).data.b, "x" + "-".repeat(28), "installing changes no CS status");
    const goingEd = await S("POST", "/api/crew/fix", { id: going.body.id, t: "รอกระจก" });
    assert.deepEqual([goingEd.body.st, (await doc("issues", going.body.id)).data.t], [null, "สถานะ: กำลังติดตั้ง\nรอกระจก"], "an edit keeps the installing head");
    assert.equal(goingEd.body.iss.ed, false, "words added to a fresh bare status finish that save");
    assert.equal((await S("POST", "/api/crew/fix", { id: going.body.id, t: "รอกระจก 2" })).body.iss.ed, true, "changing them later is an edit");
    // ติดปัญหา saves with no reason, like the other statuses (owner 2026-12-22).
    const bareP = await S("POST", "/api/crew/set", { k: "u504", i: "2", v: "p" });
    assert.deepEqual([bareP.status, bareP.body.st, bareP.body.iss.t], [200, "x", "แจ้งปัญหา"]);
    await S("POST", "/api/crew/fix", { id: bareP.body.id, del: true });
    { const d = (await doc("r2", "u504")).data; await A("PUT", "/api/doc/r2/u504", { ...d, b: d.b.slice(0, 2) + "-".repeat(27) }); }
    const head = async () => (await doc("issues", going.body.id)).data.t.split("\n")[0], flipTo = async (v) => { const r = await S("POST", "/api/crew/fix", { id: going.body.id, t: "รอกระจก", v }); return [r.status, r.body.st, await head(), (await doc("r2", "u504")).data.b[1]]; };
    assert.deepEqual(await flipTo("p"), [200, "x", "แจ้งปัญหา", "x"], "a problem opens a fix");
    assert.deepEqual(await flipTo("g"), [200, "w", "สถานะ: กำลังติดตั้ง", "w"]);
    assert.deepEqual(await flipTo("1"), [200, "1", "สถานะ: เสร็จ", "1"]); assert.deepEqual(await flipTo("g"), [200, "w", "สถานะ: กำลังติดตั้ง", "w"]);
    await S("POST", "/api/crew/fix", { id: going.body.id, del: true });
    assert.equal((await doc("r2", "u504")).data.b, "xw" + "-".repeat(27));
    assert.equal((await S("POST", "/api/crew/set", { k: "u504", i: "cab1", v: "p", t: "รอของ" })).status, 200);
    assert.equal((await doc("r2", "u504")).data.e.cab1, "x", "custom item");
    const basin = await S("POST", "/api/crew/set", { k: "u504", i: 0, v: "1" });
    assert.equal((await st0("u504"))["0"], "1", "installed survives a LIFF reload");
    assert.equal((await doc("r2", "u504")).data.b, "1w" + "-".repeat(27), "neighbours are unchanged");
    for (const [v, expected] of [["p", "x"], ["1", "1"]]) {
      const change = await S("POST", "/api/crew/fix", { id: basin.body.id, v, t: "test" });
      assert.equal(change.body.st, expected);
      assert.equal((await st0("u504"))["0"], expected);
    }
    await S("POST", "/api/crew/fix", { id: basin.body.id, del: true });
    assert.equal((await st0("u504"))["0"], "x", "undoing done restores the ticket and checklist");
    assert.equal((await doc("r2", "u504")).data.e.cab1, "x", "custom item still intact");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1", v: "p", t: "ขาดมือจับ" })).status, 200);
    assert.equal((await st0("u501")).cab1, "x", "a problem after done reopens the point");
    assert.equal((await doc("issues", problem.body.id)).data.st,"open");
    const duplicate=await S("POST","/api/crew/set",{ k:"u501",i:"cab1",v:"p",t:"repeat" });
    assert.equal(duplicate.body.iss.st,"note","repeated report does not duplicate a ticket");
    // Anyone in the team takes back a done (owner 2026-12-24 "เปลี่ยนเสร็จได้ทุกคน"): a new note over it, the first writer's note stays.
    {
      await A("PUT", "/api/doc/crew/Umate2", { n: "Mate", tm: "goi", ok: true }); const M = L("test:Umate2:Mate"), P = { k: "u506", i: "1" };
      const now = async (...ids) => [(await doc("r2", "u506")).data.b[1], ...(await Promise.all(ids.map((x) => doc("issues", x)))).map((x) => x.data?.st)].join();
      const set = async (c, v, more) => { const r = await c("POST", "/api/crew/set", { ...P, v, ...more }); return { s: r.status, id: r.body.id, st: r.body.st }; }, del = async (c, id) => (await c("POST", "/api/crew/fix", { id, del: true })).body.st;
      const fix = await set(S, "p"), d1 = await set(S, "1"); assert.equal(await now(fix.id), "1,closed");
      assert.equal((await M("POST", "/api/crew/fix", { id: d1.id, v: "w", t: "" })).status, 403, "another person's note is not rewritten");
      await set(M, "g"); assert.equal(await now(fix.id), "1,closed", "an old page's note leaves the done alone");
      const back = await set(M, "w", { from: "1" }); assert.deepEqual([back.s, back.st], [200, "x"]); assert.equal(await now(fix.id, d1.id), "x,open,note", "the fix it had closed is open again");
      assert.equal((await set(M, "g", { from: "1" })).s, 412, "no longer done: refused");
      assert.equal(await del(M, back.id), "1"); assert.equal(await now(fix.id), "1,closed", "taken back: done and its fix as before");
      let b2 = await set(M, "g", { from: "1" }); assert.equal(await del(S, d1.id), null); assert.equal(await now(fix.id), "x,open", "deleting the older done changes nothing now");
      await del(M, b2.id); assert.equal(await now(fix.id), "x,open", "that done is gone: nothing to give back"); b2 = await set(M, "g");
      const d2 = await set(M, "1"); assert.equal(await now(fix.id), "1,closed"); await del(M, b2.id); assert.equal(await now(fix.id), "1,closed", "a later done stands");
      assert.equal(await del(M, d2.id), "x"); assert.equal(await now(fix.id), "x,open");
      // Done by CS itself: no crew note under it.
      await del(S, fix.id); { const d = await doc("r2", "u506"); await A("PUT", "/api/doc/r2/u506", { ...d.data, b: d.data.b[0] + "1" + d.data.b.slice(2) }, { "x-base": String(d.at) }); }
      for (const v of ["w", "g"]) { const r = await set(M, v, { from: "1" }); assert.equal(await now(), "w"); assert.equal(await del(M, r.id), "1"); assert.equal(await now(), "1"); }
      const p1 = await set(M, "p"); assert.equal(await now(p1.id), "x,open"); assert.equal(await del(M, p1.id), "1", "a problem taken back gives the done back");
      const w1 = await set(M, "w", { from: "1" }), d3 = await set(S, "1"); assert.equal(await del(S, d3.id), "w", "under the later done the point was not installed"); await del(M, w1.id);
      await A("DELETE", "/api/doc/crew/Umate2", null, { "x-base": String((await doc("crew", "Umate2")).at) });
    }
    // Work per team (owner 2026-12-20, GPT team page): a team in ro is view only, all=1 views every team, the label alone changes nothing.
    assert.deepEqual((await S("GET", "/api/crew/data")).body.can, { w: 1 }, "a team they have: save");
    await A("PATCH", "/api/doc/crew/Ugoi1", { role: "lead" });
    assert.deepEqual((await S("GET", "/api/crew/data")).body.can, { w: 1 }, "the label is only a label");
    await A("PATCH", "/api/doc/crew/Ugoi1", { ro: ["goi"] });
    const ro = (await S("GET", "/api/crew/data")).body;
    assert.equal(ro.can.w, 0); assert.ok(ro.iss.length && ro.iss.every((v) => !v.can), "no entry is editable");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1", v: "p", t: "x" })).status, 403, "view only cannot save");
    assert.equal((await S("POST", "/api/crew/fix", { id: ro.iss[0].id, t: "x" })).status, 403, "view only cannot edit");
    assert.equal((await S("POST", "/api/crew/photo")).status, 403, "view only cannot upload");
    assert.equal((await S("POST", "/api/crew/move", { k: "u501", i: "cab1", to: "goi", t: "x" })).status, 404, "moving fixes is gone");
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "tb", n: "ทีม B", items: ["26"] }, { k: "goi", n: "ทีม goi", items: ["cab1"] }] });
    const TM = async (tm, m = "GET", b) => { const r = await fetch(base + "/api/crew/" + (m === "GET" ? "data" : "set"), { method: m, headers: { authorization: "Bearer test:Ugoi1:Somchai", "x-crew-tm": tm, "content-type": "application/json" }, body: b && JSON.stringify(b) }); return { status: r.status, body: await r.json().catch(() => null) }; };
    assert.equal((await TM("tb")).body.team.k, "goi", "a team they do not have falls back to theirs");
    await A("PATCH", "/api/doc/crew/Ugoi1", { ro: [], all: 1 });
    let tv = await TM("");
    assert.deepEqual([tv.body.team.k, tv.body.teams.map((t) => t.k), tv.body.can.w], ["goi", ["goi", "tb"], 1], "opens on the team they work in, then the ones they view");
    tv = await TM("tb");
    assert.deepEqual([tv.body.team.k, tv.body.can.w, tv.body.items.map((x) => x.i)], ["tb", 0, ["26"]], "every team: view only where they do not work");
    assert.equal((await TM("tb", "POST", { k: "u501", i: "26", v: "p", t: "x" })).status, 403, "no save in a viewed team");
    // Their own entry in a team that became view only cannot be edited from a team where they work.
    await A("PATCH", "/api/doc/crew/Ugoi1", { tms: ["goi", "tb"], ro: ["goi"], all: 0 });
    const fx = await fetch(base + "/api/crew/fix", { method: "POST", headers: { authorization: "Bearer test:Ugoi1:Somchai", "x-crew-tm": "tb", "content-type": "application/json" }, body: JSON.stringify({ id: ro.iss.find((v) => v.me).id, t: "x" }) });
    assert.equal(fx.status, 403, "no edit of a view-only team's entry from another team");
    await A("PATCH", "/api/doc/crew/Ugoi1", { tms: ["goi"], ro: [], all: 1 });
    await A("PATCH", "/api/doc/crew/Ugoi1", { tm: "", tms: [] });
    assert.deepEqual([(await TM("")).body.team.k, (await TM("")).body.can.w], ["tb", 0], "views every team, works in none");
    await A("PATCH", "/api/doc/crew/Ugoi1", { all: 0 });
    assert.equal((await S("GET", "/api/crew/data")).status, 403, "no team: no access");
    await A("PATCH", "/api/doc/crew/Ugoi1", { tm: "goi", tms: ["goi"], role: "" });
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"] }] });
    // Floors per person: only rooms on those floors come, and saves elsewhere are refused; unreadable text gives none.
    await A("PATCH", "/api/doc/crew/Ugoi1", { fl: "6-7" });
    const fd = (await S("GET", "/api/crew/data")).body;
    assert.ok(fd.units.length && fd.units.every((x) => x.f >= 6 && x.f <= 7), "only floors 6-7");
    assert.ok(fd.iss.every((v) => fd.units.some((x) => x.k === v.k)), "only those rooms' notes");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1", v: "p", t: "x" })).status, 404, "a room on another floor");
    await A("PATCH", "/api/doc/crew/Ugoi1", { fl: "abc" });
    assert.equal((await S("GET", "/api/crew/data")).body.units.length, 0, "unreadable floors: nothing, not everything");
    await A("PATCH", "/api/doc/crew/Ugoi1", { fl: "" });
    assert.ok((await S("GET", "/api/crew/data")).body.units.some((x) => x.k === "u501"), "empty: every floor again");
    // An app admin with several teams also has "ทุกทีม" (k "*"): every team's items together.
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"] }, { k: "tb", n: "ทีม B", items: ["26"] }] });
    await A("PATCH", "/api/doc/crew/Ugoi1", { adm: true });
    const AL = async (tm) => (await fetch(base + "/api/crew/data", { headers: { authorization: "Bearer test:Ugoi1:Somchai", "x-crew-tm": tm } })).json();
    const allT = await AL("*");
    assert.deepEqual([allT.team, allT.teams.map((t) => t.k), allT.items.map((x) => x.i).sort()], [{ k: "*", n: "ทุกทีม" }, ["*", "goi", "tb"], ["26", "cab1"]]);
    assert.deepEqual((await AL("tb")).items.map((x) => x.i), ["26"], "one team still works");
    await A("PATCH", "/api/doc/crew/Ugoi1", { adm: false });
    // A team with every system loads too: its item ids (with repeats) are far over D1's 100 bound values per query.
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"], trs: ["el", "pl", "ac"] }] });
    const big = await S("GET", "/api/crew/data");
    assert.equal(big.status, 200, "a systems team loads"); assert.ok(big.body.items.length >= 12, "all its items");
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"] }] }); await A("PUT", "/api/doc/settings/hidden", { ids: [] });
    // A contractor fixes their own entry: another member may not; deleting "installed" puts the item back to not installed.
    const O = L("test:Ugoi2:Other");
    await O("POST", "/api/crew/join", { tm: "goi" }); await A("PATCH", "/api/doc/crew/Ugoi2", { ok: true });
    assert.equal((await O("POST", "/api/crew/fix", { id: note.id, t: "x" })).status, 403, "not their entry");
    const ed = await S("POST", "/api/crew/fix", { id: note.id, t: "ประกอบครบ ขาดมือจับ" });
    assert.deepEqual([ed.status, ed.body.iss.t, ed.body.iss.ed], [200, "สถานะ: เสร็จ\nประกอบครบ ขาดมือจับ", true]);
    assert.equal((await doc("issues", note.id)).data.t, "สถานะ: เสร็จ\nประกอบครบ ขาดมือจับ");
    // Photos are edited as a whole list; an id that is neither uploaded-looking nor already there is dropped.
    await S("POST", "/api/crew/fix", { id: note.id, t: "ประกอบครบ ขาดมือจับ", ph: ["pabc12345", "../evil"] });
    assert.deepEqual((await doc("issues", note.id)).data.ph, ["pabc12345"]);
    // Switching the status back (without deleting) undoes installed; switching again sets it done.
    const fp = await S("POST", "/api/crew/fix", { id: note.id, t: "ขาดมือจับ", v: "p" });
    assert.deepEqual([fp.status, fp.body.st, fp.body.iss.t], [200, "x", "แจ้งปัญหา\nขาดมือจับ"]);
    assert.deepEqual([(await doc("r2", "u501")).data.e.cab1, (await doc("issues", note.id)).data.ev], ["x", undefined]);
    assert.equal((await S("POST", "/api/crew/fix", { id: note.id, t: "ประกอบครบ", v: "1" })).body.st, "1");
    assert.deepEqual([(await doc("r2", "u501")).data.e.cab1, (await doc("issues", note.id)).data.ev], ["1", "1"]);
    // An app admin (set in the CS app) sees every team and may fix any contractor's entry.
    await A("PATCH", "/api/doc/crew/Ugoi2", { adm: true });
    assert.equal((await O("POST", "/api/crew/fix", { id: note.id, t: "ประกอบครบ ขาดมือจับ" })).status, 200, "an admin edits another's entry");
    assert.ok((await audit(note.id)).some((x) => x.who === "Other (LINE admin)"), "the audit names the admin");
    const od = (await O("GET", "/api/crew/data")).body;
    assert.deepEqual([od.adm, od.iss.find((x) => x.id === note.id)?.can, od.iss.find((x) => x.id === note.id)?.me], [true, true, false]);
    const dl = await S("POST", "/api/crew/fix", { id: note.id, del: true });
    assert.deepEqual([dl.status, dl.body.st], [200, "x"]);
    assert.equal((await doc("r2", "u501")).data.e.cab1, "x", "back to open problem");
    assert.ok((await audit(note.id)).some((x) => x.op === "delete" && x.who === "Somchai (LINE ทีม goi)"), "the delete is audited");
    // A type with two bathrooms gets the item twice (cab1, cab1~2), as in the CS app; a third does not exist.
    await A("PUT", "/api/doc/settings/typeitems", { cnt: { "1B-B": { 0: 2 } } });
    assert.deepEqual((await S("GET", "/api/crew/data")).body.units.find((x) => x.k === "u501").st, { cab1: "x", "cab1~2": "-" });
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1~2", v: "1" })).status, 200);
    assert.equal((await doc("r2", "u501")).data.e["cab1~2"], "1", "bathroom 2 done in the CS data");
    assert.equal((await S("POST", "/api/crew/set", { k: "u501", i: "cab1~3", v: "1" })).status, 400, "no third bathroom");
    // The room lists its jobs in CS's order for the type: bathroom 1 then 2, or as the type's own order (tyi.ord) puts them.
    const ou = (d) => d.ord[d.units.find((x) => x.k === "u501").o];
    assert.deepEqual(ou((await S("GET", "/api/crew/data")).body), ["cab1", "cab1~2"]);
    await A("PUT", "/api/doc/settings/typeitems", { cnt: { "1B-B": { 0: 2 } }, ord: { "1B-B": ["0~2", "0"] } });
    assert.deepEqual(ou((await S("GET", "/api/crew/data")).body), ["cab1~2", "cab1"], "CS's order for the type");
    await A("DELETE", "/api/doc/settings/typeitems");
    // The job list follows CS too, whatever order the team was given its items in (owner 2026-12-22).
    const gs0 = await doc("settings", "groups");
    await A("PUT", "/api/doc/settings/groups", { ...gs0?.data, order: ["4", "0"], iord: { 0: ["5", "cab1", "1"] } });
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["0", "1", "cab1", "5", "21"] }] });
    const jl = (await S("GET", "/api/crew/data")).body;
    assert.deepEqual(jl.items.map((x) => x.i), ["21", "5", "cab1", "1", "0"]);
    for (const x of jl.units) assert.deepEqual(jl.ord[x.o].map((i) => i.replace(/~.*/, "")).filter((i, n, a) => a.indexOf(i) === n), ["21", "5", "cab1", "1", "0"]);
    if (gs0) await A("PUT", "/api/doc/settings/groups", gs0.data); else await A("DELETE", "/api/doc/settings/groups");
    // One contractor in two teams works in the team the app names (x-crew-tm), and only with that team's items.
    await A("PUT", "/api/doc/settings/crews", { list: [{ k: "goi", n: "ทีม goi", items: ["cab1"] }, { k: "tb", n: "ทีม tb", items: ["7"] }] });
    await A("PATCH", "/api/doc/crew/Ugoi1", { tms: ["goi", "tb"] });
    const inTb = async (m, p, b) => { const x = await fetch(base + p, { method: m, headers: { authorization: "Bearer test:Ugoi1:Somchai", "x-crew-tm": "tb", "content-type": "application/json" }, body: b == null ? undefined : JSON.stringify(b) }); return { status: x.status, body: await x.json() }; };
    const tb = (await inTb("GET", "/api/crew/data")).body;
    assert.deepEqual([tb.team.k, tb.teams.map((t) => t.k), tb.items.map((x) => x.i)], ["tb", ["goi", "tb"], ["7"]]);
    assert.equal((await inTb("POST", "/api/crew/set", { k: "u501", i: "cab1", v: "1" })).status, 400, "goi's item while working in tb");
    assert.equal((await S("GET", "/api/crew/data")).body.team.k, "goi", "no header: the first team");
    await A("PUT", "/api/doc/issues/ics1", { k: "u501", u: "501", i: "cab1", st: "open", t: "ขอบไม่เต็ม", ph: [], ph2: [], by: ALICE.id, at: Date.now() });
    const csn = (await S("GET", "/api/crew/data")).body.iss.find((x) => x.id === "ics1");
    assert.deepEqual([csn.by, csn.cs, csn.t], ["CS", ALICE.name, "ขอบไม่เต็ม"], "a CS note names its inspector");
    await A("DELETE", "/api/doc/issues/ics1");
    assert.equal((await A("DELETE", "/api/doc/crew/Ugoi1")).status, 200);
    assert.equal((await S("GET", "/api/crew/data")).status, 403, "a removed member sees nothing");
  });

  await check("crew places: one job in several places is one entry, and each place keeps its own status, note and photos", () => crewPlaces({ session, browser, base }));
  await check("ส่งงาน: each contractor's rooms by side and trade, ticked, copied and printed", () => crewSend({ session, login, browser, base }));

  await check("languages: nothing Thai is left in English on the crew web and LINE; notes and suggestions are translated, stored as written", () => crewLang({ session, browser, base }));

  await check("crew bug review: the 16 symptom groups stay fixed", () => crewBugs({ session, login, browser, base }));

  await check("PATCH after DELETE is 404 and leaves no edit row after the delete", async () => {
    const id = "pd" + Date.now();
    assert.equal((await A("PUT", `/api/doc/issues/${id}`, { st: "open", t: "x" })).status, 200);
    assert.equal((await A("DELETE", `/api/doc/issues/${id}`)).status, 200);
    assert.equal((await B("PATCH", `/api/doc/issues/${id}`, { t: "late edit" })).status, 404);
    assert.equal((await B("PATCH", `/api/doc/issues/nosuch${id}`, { t: "late edit" })).status, 404);
    assert.deepEqual((await audit(id)).map((r) => r.op), ["set", "delete"]);
  });

  await check("PATCH racing DELETE: never an edit row after the delete, and the doc stays deleted", async () => {
    for (let n = 0; n < 15; n++) {
      const id = "pr" + n + "x" + Date.now();
      await A("PUT", `/api/doc/issues/${id}`, { st: "open", t: "x" });
      const [p] = await Promise.all([B("PATCH", `/api/doc/issues/${id}`, { t: "edit " + n }), A("DELETE", `/api/doc/issues/${id}`)]);
      const ops = (await audit(id)).map((r) => r.op);
      assert.equal(ops.at(-1), "delete", `run ${n}: ${ops} (patch ${p.status})`);
      assert.equal(ops.length, p.status === 200 ? 3 : 2, `run ${n}: ${ops} (patch ${p.status})`);
      assert.equal((await doc("issues", id)), undefined);
    }
  });

  await check("four PATCHes of different keys at once all land (server merges on the newest copy)", async () => {
    for (let n = 0; n < 15; n++) {
      const id = "pk" + n + "x" + Date.now();
      await A("PUT", `/api/doc/issues/${id}`, { st: "open" });
      await Promise.all([1, 2, 3, 4].map((x) => (x % 2 ? A : B)("PATCH", `/api/doc/issues/${id}`, { ["k" + x]: x })));
      const d = (await doc("issues", id)).data;
      assert.deepEqual([d.k1, d.k2, d.k3, d.k4], [1, 2, 3, 4], `run ${n}`);
    }
  });

  await check("a PATCH from a stale copy (x-base) is 409 with the current doc, and writes no audit row", async () => {
    const id = "ps" + Date.now();
    const at0 = (await A("PUT", `/api/doc/issues/${id}`, { st: "open", ph2: [] }, { "x-base": "0" })).body.at;
    const bob = await B("PATCH", `/api/doc/issues/${id}`, { ph2: ["p_after_bob"] }, { "x-base": String(at0) });
    assert.equal(bob.status, 200);
    const alice = await A("PATCH", `/api/doc/issues/${id}`, { ph2: ["p_after_alice"] }, { "x-base": String(at0) });
    assert.equal(alice.status, 409);
    assert.deepEqual([alice.body.error, alice.body.at, alice.body.data.ph2], ["stale", bob.body.at, ["p_after_bob"]]);
    assert.deepEqual((await audit(id)).map((r) => r.op), ["set", "edit"]);
    assert.equal((await A("PUT", `/api/doc/issues/${id}`, { st: "x" }, { "x-base": String(at0) })).status, 409, "PUT from the stale copy");
    assert.equal((await A("PUT", `/api/doc/issues/${id}`, { st: "x" }, { "x-base": "0" })).status, 409, "PUT that thinks the doc is new");
    assert.equal((await A("PATCH", `/api/doc/issues/${id}`, { a: 1 }, { "x-base": "x" })).status, 400);
  });

  await check("a cs_log PUT sent twice (retry after a lost answer) is 200 both times and stores one record with one audit row", async () => {
    const id = "lretry" + Date.now(), body = { k: "u508", s: "cust", t: "buyer signed", ph: [], at: 1 };
    const r1 = await A("PUT", `/api/doc/cs_log/${id}`, body), r2 = await A("PUT", `/api/doc/cs_log/${id}`, body);
    assert.deepEqual([r1.status, r2.status, r2.body.at], [200, 200, r1.body.at]);
    assert.equal((await A("PUT", `/api/doc/cs_log/${id}`, { ...body, t: "changed" })).status, 409, "a different body is still refused");
    assert.deepEqual((await audit(id)).map((r) => r.op), ["add"]);
  });

  await check("project settings and checklist items are admin-only on the server; the per-unit mirror is not", async () => {
    for (const [m, p] of [["PUT", "/api/doc/settings/groups"], ["PATCH", "/api/doc/settings/typeitems"], ["DELETE", "/api/doc/settings/hidden"], ["PUT", "/api/doc/items_extra/cadm1"], ["PUT", "/api/doc/settings/cfg"]])
      assert.equal((await B(m, p, m === "DELETE" ? null : { by: "bob" })).status, 403, `bob ${m} ${p}`);
    assert.equal((await B("PUT", "/api/doc/settings/mirror", { m: {}, by: "bob" })).status, 200, "mirror stays open");
    assert.equal((await A("PUT", "/api/doc/items_extra/cadm1", { g: "0", th: "x", en: "x", tr: "ot" })).status, 200, "admin");
    assert.equal((await audit("cadm1")).length, 1, "only the admin write is in the history");
  });

  await check("deliveries: anyone may add and change one; only an admin deletes it", async () => {
    const body = { no: 1, name: "Public Glass", qty: 1, ld: "2026-12-06", eta: "2026-12-20", rc: null, h: [], by: "bob", at: 1 };
    assert.equal((await B("PUT", "/api/doc/ship/sbk1", body)).status, 200, "bob adds");
    assert.equal((await B("PATCH", "/api/doc/ship/sbk1", { eta: "2026-12-22" })).status, 200, "bob moves the ETA");
    assert.equal((await B("DELETE", "/api/doc/ship/sbk1")).status, 403, "bob may not delete");
    assert.equal((await A("DELETE", "/api/doc/ship/sbk1")).status, 200, "admin deletes");
  });

  await check("doc numbers: issued by the server in sequence, never twice under concurrent phones, the same for an unchanged reprint, logged in the audit", async () => {
    const be = new Date(Date.now() + 7 * 36e5).getUTCFullYear() + 543;
    const issue = (S, ref, hash, type = "ins") => S("POST", "/api/docno", { type, list: [{ ref, hash, k: "u508", u: "508" }] });
    const rs = await Promise.all(Array.from({ length: 20 }, (_, n) => issue(n % 2 ? A : B, `u${600 + n}|R1`, "h" + n)));
    assert.deepEqual(rs.map((r) => r.status), Array(20).fill(200));
    const nos = rs.map((r) => r.body.nos[0]);
    assert.equal(new Set(nos).size, 20, "no number twice");
    assert.deepEqual(nos.slice().sort(), Array.from({ length: 20 }, (_, n) => `GS-INS-${be}-${String(n + 1).padStart(4, "0")}`));
    assert.equal((await issue(A, "u600|R1", "h0")).body.nos[0], nos[0], "same sheet, same content: same number");
    assert.equal((await issue(A, "u600|R1", "changed")).body.nos[0], `GS-INS-${be}-0021`, "content changed: next number");
    assert.equal((await issue(B, "pl|12", "j1", "job")).body.nos[0], `GS-JOB-${be}-0001`, "each doc type has its own sequence");
    assert.equal((await A("PUT", "/api/doc/settings/cfg", { pins: "ABC-INS", by: "a", at: 1 })).status, 200);
    assert.equal((await issue(A, "u601|R2", "x")).body.nos[0], `ABC-INS-${be}-0022`, "admin-set prefix, same counter");
    const rows = (await A("GET", "/api/audit?after=0")).body.rows.filter((r) => r.col === "docno");
    assert.equal(rows.length, 23, "one audit row per number issued, none for the reprint");
    const r0 = rows.find((r) => r.id === `GS-JOB-${be}-0001`);
    assert.deepEqual([r0.op, r0.who, JSON.parse(r0.data).ref, JSON.parse(r0.data).type], ["issue", who(BOB), "pl|12", "job"]);
    assert.equal((await A("POST", "/api/docno", { type: "x", list: [{ ref: "a", hash: "b" }] })).status, 400);
    assert.equal((await A("POST", "/api/docno", { type: "ins", list: [{ ref: "a b", hash: "b" }] })).status, 400);
  });

  await check("a locked step is voided by a new add-only record: the entry stays unchanged, one void per entry, audited, and nothing else can pass as a void", async () => {
    const id = "lv" + Date.now(), entry = { k: "u508", u: "508", s: "hand", d: "2026-12-01", t: "wrong unit", ph: [], by: "x", at: 1 };
    assert.equal((await A("PUT", `/api/doc/cs_log/${id}`, entry)).status, 200);
    const vd = { k: "u508", u: "508", s: "void", v: id, by: BOB.name, at: 2 };
    assert.equal((await B("PUT", `/api/doc/cs_log/v-${id}`, vd)).status, 200);
    assert.equal((await B("PUT", `/api/doc/cs_log/v-${id}`, vd)).status, 200, "a retry of the same void is fine");
    assert.equal((await A("PUT", `/api/doc/cs_log/v-${id}`, { ...vd, at: 3 })).status, 409, "only one void per entry");
    assert.deepEqual((await doc("cs_log", id)).data, entry, "the voided entry is unchanged");
    assert.equal((await A("PATCH", `/api/doc/cs_log/${id}`, { void: 1 })).status, 409);
    assert.equal((await A("DELETE", `/api/doc/cs_log/${id}`)).status, 409);
    const rows = await audit(`v-${id}`);
    assert.deepEqual(rows.map((r) => [r.op, r.who]), [["void", who(BOB)]]);
    for (const [vid, body, why] of [[`v-nosuch${id}`, { ...vd, v: "nosuch" + id }, "no such entry"], [`v-x${id}`, { ...vd, v: id }, "id does not match"], [`v-v-${id}`, { ...vd, v: `v-${id}` }, "a void of a void"], [`v-${id}x`, { ...entry }, "a v- id that is not a void"], [`lother${id}`, { ...vd }, "a void under another id"]])
      assert.equal((await A("PUT", `/api/doc/cs_log/${vid}`, body)).status, 400, why);
    const id2 = "lw" + Date.now(); await A("PUT", `/api/doc/cs_log/${id2}`, entry);
    assert.equal((await A("PUT", `/api/doc/cs_log/v-${id2}`, { ...vd, v: id2, k: "u509" })).status, 400, "a void for another unit");
  });

  await check("audit who is `name (id)`, so a rename does not hide which account wrote", async () => {
    assert.equal((await A("PUT", "/api/users/bob", { name: ALICE.name })).status, 200);
    const id = "wh" + Date.now();
    await B("PUT", `/api/doc/issues/${id}`, { st: "open" });
    assert.equal((await audit(id))[0].who, `${ALICE.name} (bob)`);
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name })).status, 200);
    assert.equal((await audit("bob")).at(-1).who, who(ALICE));
  });

  await check("a read-only account reads everything but every write is refused; an admin can't be read only", async () => {
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: true })).status, 200);
    try {
      assert.equal((await B("GET", "/api/me")).body.ro, true);
      assert.equal((await A("GET", "/api/users")).body.users.find((u) => u.id === "bob").ro, true);
      assert.equal((await B("GET", "/api/sync?since=0")).status, 200, "reads");
      const id = "ro" + Date.now();
      assert.equal((await B("PUT", `/api/doc/issues/${id}`, { st: "open" })).status, 403, "doc PUT");
      assert.equal((await B("PUT", "/api/doc/ship/" + id, { n: "x" })).status, 403, "deliveries");
      assert.equal((await B("POST", "/api/upload", new Uint8Array([137, 80, 78, 71]), { "content-type": "image/png" })).status, 403, "photo");
      assert.equal(await doc("issues", id), undefined, "nothing stored");
      await A("PUT", "/api/users/" + ALICE.id, { name: ALICE.name, admin: true, ro: true });
      assert.equal((await A("GET", "/api/me")).body.ro, false, "an admin is never read only");
      const last = (await audit("bob")).at(-1); assert.deepEqual((typeof last.data === "string" ? JSON.parse(last.data) : last.data).did, ["ro"], "logged");
    } finally {
      assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: false })).status, 200);
    }
    assert.equal((await B("GET", "/api/me")).body.ro, false);
  });

  await check("photo inbox sync and AI quota/scan endpoints enforce schema and read-only rules", async () => {
    const q = await B("GET", "/api/ai/quota");
    assert.equal(q.status, 200);
    assert.equal(q.body.limit, 10000);
    assert.equal(q.body.left, 10000);
    assert.equal(q.body.over, 0);
    assert.equal(q.body.thbToday, 0);
    assert.equal(q.body.thbMonth, 0);
    assert.equal(q.body.allowOver, true);
    assert.equal(q.body.perPhoto, 15);
    // Simulate over-limit usage in D1: 12,000 neurons today -> 2,000 overage -> 0.77 THB
    const todayUtc = new Date().toISOString().slice(0, 10);
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--command",
      `INSERT OR REPLACE INTO ai_usage (day, neurons, scans, tr_calls, at) VALUES ('${todayUtc}', 12000, 800, 0, ${Date.now()})`]);
    const qOver = await B("GET", "/api/ai/quota");
    assert.equal(qOver.status, 200);
    assert.equal(qOver.body.left, 0);
    assert.equal(qOver.body.over, 2000);
    assert.equal(qOver.body.thbToday, 0.77);
    assert.equal(qOver.body.thbMonth, 0.77);
    run("npx", ["wrangler", "d1", "execute", "gs-room-ready", "--local", "--persist-to", persist, "--command",
      `DELETE FROM ai_usage WHERE day='${todayUtc}'`]);
    assert.equal((await B("POST", "/api/ai/scan", { photos: [] })).status, 400, "empty batch rejected");
    assert.equal((await B("POST", "/api/ai/scan", { photos: [{ i: 0, dataUrl: "https://evil.example/x.jpg" }] })).status, 400, "non-dataUrl rejected");
    const id = "ib" + Date.now();
    assert.equal((await B("PUT", `/api/doc/inbox/${id}`, { k: "u508", u: "508", f: 5, ph: "p1", at: 1 })).status, 200, "inbox PUT");
    assert.equal((await doc("inbox", id)).data.ph, "p1", "inbox synced");
    assert.equal((await B("DELETE", `/api/doc/inbox/${id}`)).status, 200, "inbox DELETE");
    assert.equal(await doc("inbox", id), undefined, "inbox removed");
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: true })).status, 200);
    try {
      assert.equal((await B("PUT", `/api/doc/inbox/${id}`, { k: "u508", ph: "p2" })).status, 403, "ro inbox PUT blocked");
      assert.equal((await B("POST", "/api/ai/scan", { photos: [{ i: 0, dataUrl: "data:image/jpeg;base64,/9j/4AAQ" }] })).status, 403, "ro AI scan blocked");
    } finally {
      assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: false })).status, 200);
    }
  });

  await check("photo reading by hand: answers become proposals for unchecked items only, faults stop the unit, and what people changed is counted", async () => {
    const { proposal, compare } = await import("../scripts/photo-read/photo-read.mjs"), box = [{ id: "ib2", u: "125", f: 1, ph: "t_b", at: 2 }, { id: "ib1", u: "125", f: 1, ph: "t_a", at: 1 }], now = { b: "-x" + "-".repeat(27), e: { cz: "w" } };
    const p = proposal("u125", { 0: ["w", [1], "ไม่ใช้"], 1: ["1", [1]], cz: ["x", [2], "x"], cy: ["x", [2, 1], " รอย "], 2: ["0", [], "บัง"] }, now, box, 9);
    assert.deepEqual(p.a, { 0: ["w", ["ib1"], ""], cy: ["x", ["ib2", "ib1"], "รอย"], 2: ["0", [], "บัง"] }, "checked items are left alone, photos are numbered as they were taken"); assert.deepEqual([p.k, p.u, p.st, p.n, p.ph[0]], ["u125", "125", "ok", 2, ["ib1", "t_a"]]);
    const q = proposal("u125", { 0: ["1", [1]] }, now, box.slice(0, 1), 10, p); assert.deepEqual(q.a.cy, p.a.cy, "earlier answers stay"); assert.deepEqual(q.a[0], ["1", ["ib2"], ""]); assert.equal(q.ph.length, 2);
    for (const bad of [{ 0: ["f", [1]] }, { 0: ["w", [3]] }, { 0: ["w", [1, 2, 1]] }, { 1: ["w", [1]] }]) assert.throws(() => proposal("u125", bad, now, box, 9));
    assert.deepEqual(compare([p], { u125: { b: "w-" , e: { cy: "1" } } }), { 0: { seen: 1, changed: [] }, cy: { seen: 1, changed: [["125", "x", "1"]] } });
    for (const v of Object.values(JSON.parse(readFileSync(root + "/scripts/photo-read/knowledge.json", "utf8")))) assert.ok(v.n && v.a && v.tip);
  });

  await check("AI reads a unit's waiting photos into proposals only: r2 and issues stay, answers are checked, failures say why", async () => {
    const k = "u508", row = async () => (await doc("airead", k))?.data, its = [...Array(30).keys()].map((n) => ({ i: n < 29 ? String(n) : "cabc~2", g: "ห้องน้ำ", n: "ข้อ " + n, h: n ? "wwwx1" : "", w: n === 1 ? ["รอยขีดข่วน"] : [] })), ask = (x = {}) => B("POST", "/api/ai/read", { k, its, ...x });
    assert.equal((await B("GET", "/api/me")).body.ai, true, "the page knows there is a key");
    assert.equal((await ask()).status, 404, "no photos yet"); assert.equal(await row(), undefined);
    for (const x of [{ k: "../x" }, { its: [] }, { its: [{ i: "1", n: "" }] }, { its: [{ i: "a b", n: "x" }] }]) assert.equal((await ask(x)).status, 400, JSON.stringify(x));
    const ph = [], used = async () => JSON.stringify([await doc("r2", k), await doc("issues", "x")]), before = await used();
    for (let n = 0; n < 3; n++) { const { id } = (await B("POST", "/api/upload?stage=1", new Uint8Array([255, 216, 255, n]), { "content-type": "image/jpeg" })).body; ph.push(id); await B("PUT", `/api/doc/inbox/air${n}`, { k, u: "508", f: 5, ph: id, at: 10 - n }); }
    await B("PUT", "/api/doc/inbox/airx", { k, u: "508", f: 5, ph: ph[0], at: 1, x: 1 });
    // Two photos an item at most, numbers that do not exist are dropped, words only with "to fix" and "cannot tell".
    ai.seen = []; ai.answer = (x) => x.n === 1 ? ["1", [1, 9], "ไม่ใช้"] : x.n === 2 ? ["x", [3, 2, 1], "ขอบบิ่น <b>"] : x.n === 30 ? ["0", [], "มืด"] : ["w", [2], ""];
    const [r, twice] = await Promise.all([ask(), sleep(150).then(() => ask())]); assert.deepEqual([r.status, r.body.ok, r.body.n, r.body.got], [200, true, 3, 30], JSON.stringify(r.body)); assert.ok([200, 409].includes(twice.status));
    const v = await row(); assert.deepEqual([v.st, v.er, v.n, v.a["0"], v.a["1"], v.a["cabc~2"], v.a["5"]], ["ok", undefined, 3, ["1", ["air2"], ""], ["x", ["air0", "air1"], "ขอบบิ่น <b>"], ["0", [], "มืด"], ["w", ["air1"], ""]]);
    assert.equal(await used(), before, "nothing is entered by itself");
    const q = ai.seen.slice(0, 3).sort((a, b) => a.items[0].n - b.items[0].n); assert.deepEqual(q.map((x) => x.items.length), [14, 14, 2]); assert.ok(q.every((x) => x.photos === 3 && x.headers.authorization === "Bearer test-key" && x.body.output_config.effort === "low"));
    assert.deepEqual(q.map((x) => JSON.stringify([x.body.system, x.body.output_config, x.body.messages[0].content.slice(0, -1)])).filter((x, n, a) => x !== a[0]), [], "the same photos and rules in front, so the cache is used");
    assert.match(q[0].body.messages[0].content.at(-1).text, /2\. ห้องน้ำ · ข้อ 1 \| last rooms: w w w x 1 \| words used: รอยขีดข่วน/);
    // Asked again for some items only: the other answers stay. While one reading runs a second is refused.
    ai.seen = []; ai.answer = () => ["1", [1], ""]; ai.wait = 700; const p1 = ask({ its: its.slice(0, 1) }); await sleep(300); assert.equal((await row()).st, "run"); assert.equal((await ask()).status, 409); await p1; ai.wait = 0;
    assert.deepEqual([(await row()).a["0"][0], (await row()).a["1"][0], Object.keys((await row()).a).length], ["1", "x", 30]);
    // An answer that breaks the schema is asked for once more and never kept half; a refused key, an empty account and a refusal say so.
    ai.seen = []; ai.next = [{ stop: "schema_enforcement_failed" }]; assert.equal((await ask({ its: its.slice(0, 2) })).body.ok, true); assert.equal(ai.seen.length, 2);
    for (const [n, er, tries] of [[{ status: 401, type: "authentication_error" }, "key", 1], [{ status: 402, type: "billing_error" }, "credit", 1], [{ stop: "refusal" }, "err", 3]]) { ai.seen = []; ai.next = [n]; const x = await ask(); assert.deepEqual([x.body.ok, x.body.er, ai.seen.length], [false, er, tries], er); assert.deepEqual([(await row()).st, (await row()).er], ["ok", er]); }
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, ro: true })).status, 200);
    try { assert.equal((await ask()).status, 403, "read only"); } finally { await A("PUT", "/api/users/bob", { name: BOB.name, ro: false }); }
    assert.equal((await fetch(base + "/api/ai/read", { method: "POST", body: "{}" })).status, 401, "signed out");
    assert.equal((await B("PUT", "/api/doc/airead/u508", { k })).status, 400, "only the server writes proposals");
    for (const n of [0, 1, 2, "x"]) await B("DELETE", "/api/doc/inbox/air" + n); ai.next = []; ai.answer = () => ["w", [1], ""];
  });

  await check("a locked account answers exactly like a wrong password", async () => {
    const login = async (id, pw) => { const r = await fetch(base + "/api/login", { method: "POST", body: JSON.stringify({ id, pw }) }); return [r.status, await r.text()]; };
    const nobody = await login("nosuchuser", "wrong-wrong");
    for (let n = 0; n < 7; n++) assert.deepEqual(await login(BOB.id, "wrong-wrong"), nobody, "wrong try " + n);
    assert.deepEqual(await login(BOB.id, BOB.pw), nobody, "locked, right password");
    assert.equal((await A("PUT", "/api/users/bob", { name: BOB.name, pw: BOB.pw })).status, 200, "admin reset");
    assert.equal((await login(BOB.id, BOB.pw))[0], 200, "unlocked by the reset");
  });

  await check("photos (a year) and floor plans (a day, re-uploads can change them) are cached privately", async () => {
    const { id } = (await A("POST", "/api/upload", new Uint8Array([137, 80, 78, 71]), { "content-type": "image/png" })).body;
    const g = await A("GET", "/api/blob/" + id);
    assert.equal(g.headers.get("cache-control"), "private, max-age=31536000, immutable");
    run("npx", ["wrangler", "r2", "object", "put", "gs-room-ready-photos/plans/f-5.webp", "--file", "static/plans/f-5.webp", "--content-type", "image/webp", "--local", "--persist-to", persist]);
    const plan = await A("GET", "/plans/f-5.webp");
    assert.deepEqual([plan.status, plan.headers.get("cache-control")], [200, "private, max-age=86400"]);
  });

  await check("the app page, login page and units.json answer 304 while the browser's ETag (also weakened to W/) matches", async () => {
    for (const p of ["/", "/units.json"]) {
      const r = await A("GET", p), etag = r.headers.get("etag");
      assert.match(etag || "", /^"[0-9a-z]+"$/, p + " has an ETag");
      assert.equal(r.headers.get("cache-control"), "no-cache");
      assert.equal((await A("GET", p, null, { "if-none-match": etag })).status, 304, p + " same ETag");
      assert.equal((await A("GET", p, null, { "if-none-match": `"x", W/${etag}` })).status, 304, p + " weak ETag in a list");
      assert.equal((await A("GET", p, null, { "if-none-match": '"x"' })).status, 200, p + " other ETag");
    }
    const app = (await A("GET", "/")).headers.get("etag"), out = await fetch(base + "/", { headers: { "if-none-match": app } });
    assert.deepEqual([out.status, /id="pw"/.test(await out.text())], [200, true], "signed out: the login page, not a 304 for the app page");
    assert.equal((await fetch(base + "/", { headers: { "if-none-match": out.headers.get("etag") } })).status, 304, "login page has its own ETag");
  });

  await check("a photo's thumbnail is stored once and served for grids; a photo without one is served full size", async () => {
    const { id } = (await A("POST", "/api/upload", new Uint8Array([137, 80, 78, 71]), { "content-type": "image/png" })).body;
    const t = (p) => A("GET", "/api/thumb/" + p).then((r) => [r.status, r.headers.get("content-type"), r.headers.get("cache-control")]);
    assert.deepEqual(await t(id), [200, "image/png", "private, max-age=31536000, immutable"], "no thumbnail yet: the photo itself");
    const jpg = new Uint8Array([255, 216, 255, 224, 1, 2, 3]), put = (p, h = { "content-type": "image/jpeg" }, b = jpg) => A("PUT", "/api/thumb/" + p, b, h).then((r) => r.status);
    assert.equal(await put(id, { "content-type": "image/png" }), 415, "jpeg only");
    assert.equal(await put("p" + "0".repeat(12)), 404, "no such photo");
    assert.equal(await put("bad!id"), 400, "bad id");
    assert.equal(await put(id), 200);
    assert.deepEqual(await t(id), [200, "image/jpeg", "private, max-age=31536000, immutable"], "the thumbnail");
    assert.equal(await put(id), 409, "never replaced");
    assert.equal((await A("GET", "/api/blob/" + id)).headers.get("content-type"), "image/png", "the photo itself is unchanged");
  });

  await check("add-user: needs --local or --remote, and a rerun to reset a password keeps the admin right", async () => {
    const r = spawnSync("node", ["scripts/add-user.mjs", "carol", "Carol"], { cwd: root, input: "carol-secret\n", encoding: "utf8" });
    assert.notEqual(r.status, 0, "no --local/--remote refused");
    run("node", ["scripts/add-user.mjs", ALICE.id, ALICE.name, "--local", "--persist-to", persist], ALICE.pw + "\n");
    const A2 = await session(ALICE);
    assert.deepEqual((({ admin, must }) => ({ admin, must }))((await A2("GET", "/api/me")).body), { admin: true, must: true }, "still admin after a plain reset, and must pick a new password");
    assert.equal((await A2("POST", "/api/password", { old: ALICE.pw, new: "alice-secret-2" })).status, 200);
    assert.equal((await A2("GET", "/api/audit?after=0")).body.rows.filter((x) => x.col === "users" && x.id === ALICE.id && x.data.includes("script")).map((x) => JSON.parse(x.data).admin).at(-1), true);
    run("node", ["scripts/add-user.mjs", BOB.id, BOB.name, "--no-admin", "--local", "--persist-to", persist], BOB.pw + "\n");
  });
}, { ai: true });
