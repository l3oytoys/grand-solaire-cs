// Run against an isolated D1. A CS user and two contractors work in the same room.
import assert from "node:assert/strict";
import { suite, ALICE, BOB, root } from "./harness.mjs";
suite("CS, LINE and crew web share people and open fixes", async ({session,login,browser,base})=>{
  const A=await session(ALICE), headers={"content-type":"application/json"};
  await A("PUT","/api/doc/settings/crews",{list:[{k:"supply",n:"ทีมประปา",items:["0","1"]}]});
  await A("PUT","/api/doc/crew/Uline1",{n:"Line One",tm:"supply",ok:true,at:Date.now()});
  await A("PUT","/api/doc/r2/u812",{b:"11"+"-".repeat(27),e:{},c:false,d:"",at:Date.now()});
  assert.equal((await A("POST","/api/avatar",{photo:"data:image/svg+xml,invalid"},headers)).status,400);
  const change=async(page,menu,button,api)=>{
    page.setDefaultTimeout(12000);
    page.on("pageerror",e=>console.error(e.message));
    await page.click(menu);
    const chooser=page.waitForEvent("filechooser");
    await page.click(button);
    const saved=page.waitForResponse(r=>r.url().endsWith(api));
    await (await chooser).setFiles(root+"/public/gs-logo-gold.png");
    assert.equal((await saved).status(),200);
    console.log("saved",api);
  };
  const {page:cs}=await login(ALICE,{phone:true});
  await change(cs,"#who","#avatar","/api/avatar");
  await cs.waitForSelector("#who img");await cs.keyboard.press("Escape");
  const mobile=()=>browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const l=await mobile();
  await l.goto(base+"/liff?t=test:Uline1:LineOne");
  await l.waitForFunction(()=>!!document.getElementById("hd")?.textContent.includes("LineOne"));
  await change(l,"#hd","#avatar","/api/crew/avatar");
  const problem=await l.evaluate(()=>api("POST","set",{k:"u812",i:"0",v:"p",t:"พื้นไม่สโลป"}));
  assert.equal(problem.st,"x");assert.equal(problem.iss.st,"open");
  const pw="temp-pass-1x";
  assert.equal((await A("POST","/api/crew-accounts",{login:"crewtest",name:"ช่างทดสอบ",tm:"supply",pw},headers)).status,200);
  const p=await mobile();
  await p.goto(base+"/crew");await p.fill("#login","crewtest");await p.fill("#pass",pw);await p.click("#entry button[type=submit]");
  await p.fill("#newpass","new-crew-test");await p.fill("#repeat","new-crew-test");await p.click("#entry button[type=submit]");
  await change(p,'[data-act="menu"]','[data-act="avatar"]',"/api/crew-web/avatar");
  // The photo fills its circle in both headers (owner 2026-12-22 "รูปเรามันไม่เต็มวง").
  for(const [pg,b] of [[cs,"#who"],[p,'.tools [data-act="menu"]']]){await pg.waitForSelector(b+" .gs-photo");const [a,c]=await pg.evaluate(b=>{const e=document.querySelector(b);return [e.querySelector(".gs-photo").getBoundingClientRect().width,e.getBoundingClientRect().height]},b);assert.ok(a>=c-20&&a>=29,`photo ${a} in ${c}`)}
  await p.waitForSelector('[data-act="clearAvatar"]');await p.keyboard.press("Escape");
  // The menu under the picture (owner 2026-12-23): a popup, nothing else changes page, back and a tap outside only close it.
  {const open=async pg=>{await pg.waitForSelector("#sheet",{state:"hidden"});await pg.click('.tools [data-act="menu"]');await pg.waitForSelector("#sheet[data-k=menu] .me");await pg.waitForTimeout(250)},shut=pg=>pg.waitForSelector("#sheet",{state:"hidden"});
   const at=()=>p.evaluate(()=>location.pathname+view2+(document.querySelector("main h1")?.textContent||""));const was=await at();
   for(const by of ["back","esc","out","x"]){await open(p);
    const [m,b,w,h,over]=await p.evaluate(()=>{const r=e=>document.querySelector(e).getBoundingClientRect().toJSON(),i=document.querySelector("#sheet .inside");return [r("#sheet"),r('.tools [data-act="menu"]'),innerWidth,innerHeight,i.scrollWidth-i.clientWidth]});
    assert.ok(m.width<300&&m.top>=b.bottom&&m.top<b.bottom+12&&m.right<=w-8&&m.bottom<=h-8&&over<=0,"beside the picture, on the screen "+JSON.stringify([m,b]));
    await (by==="back"?p.goBack():by==="esc"?p.keyboard.press("Escape"):by==="out"?p.touchscreen.tap(20,700):p.click('#sheet .handle [data-act="close"]'));await shut(p);assert.equal(await at(),was,by+" only closes the menu")}
   await open(p);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll("#sheet .me [data-act]")].map(b=>b.dataset.act)),["myname","avatar","clearAvatar","renameid","newpw","lang","night","logout"]);
   // An answer asked for before the change and landing after it must not bring the old name back.
   let free,asked;const held=new Promise(r=>free=r),went=new Promise(r=>asked=r);await p.route("**/api/crew-web/data?*",async r=>{const a=await r.fetch();asked();await held;await r.fulfill({response:a})},{times:1});
   const late=p.evaluate(()=>load(true).then(()=>render()));await went;
   await p.evaluate(()=>{clearTimeout(keepT);return keepNow()});
   await p.click('[data-act="myname"]');await p.fill("dialog.ask input","ช่างชื่อใหม่");await p.click("dialog.ask .primary, dialog.ask [value=yes], dialog.ask button:last-child");
   await p.waitForFunction(()=>document.querySelector("#sheet .handle h2")?.textContent==="ช่างชื่อใหม่");free();await late;assert.match(await p.textContent(".identity .who"),/^ช่างชื่อใหม่ · /);
   await p.click('[data-act="newpw"]');await p.waitForSelector("#opw");
   const put=async(a,b,c)=>{await p.fill("#opw",a);await p.fill("#npw1",b);await p.fill("#npw2",c);await p.click('[data-act="savepw"]')},err=t=>p.waitForFunction(t=>document.querySelector("#sheet .err")?.textContent.includes(t),t);
   await put("new-crew-test","short","short");await err("อย่างน้อย 8");await put("new-crew-test","new-crew-two","new-crew-tow");await err("ไม่ตรงกัน");await put("wrong-one-1","new-crew-two","new-crew-two");await err("ไม่ถูกต้อง");
   assert.equal(await p.inputValue("#npw1"),"new-crew-two","what was typed stays after a mistake");await put("new-crew-test","new-crew-two","new-crew-two");await p.waitForSelector("#sheet[data-k=menu] .me");
   await p.click('[data-act="renameid"]');await p.waitForSelector("#nid");await p.waitForTimeout(450);const r=await p.evaluate(()=>{const b=sheet.getBoundingClientRect();return [b.left,b.right-innerWidth,Math.round(b.bottom-innerHeight)]});assert.deepEqual(r,[0,0,0],"a form is the full drawer again");
   await p.click('#sheet .actions [data-act="menu"]');await p.waitForSelector("#sheet[data-k=menu] .me");await p.keyboard.press("Escape");await shut(p);
   // The copy on the phone has the new name too: with no answer from the server yet, opening again shows it.
   let go;const wait=new Promise(r=>go=r);await p.route("**/api/crew-web/data?*",async r=>{await wait;await r.continue()});
   await p.reload();await p.waitForSelector('.tools [data-act="menu"]');assert.match(await p.textContent(".identity .who"),/^ช่างชื่อใหม่ · /);go()}
  // The people page shows each person: their upload, else their LINE picture, else a letter (owner 2026-12-22 "จัดการช่างยังไม่มีรูป").
  {const w=(await A("GET","/api/crew-accounts")).body;const id=(w.accounts||w).find(x=>x.login==="crewtest").member;
   await A("PUT","/api/doc/crew/"+id,{n:"ช่างทดสอบ",pic:"",web:true,tm:"supply",ok:true,adm:true,at:Date.now()});
   for(const [k,n,pic] of [["Upic1","มีรูปไลน์","https://profile.line-scdn.net/ok1"],["Upic2","รูปเสีย","https://profile.line-scdn.net/gone"],["Upic3","รูปแปลก","https://evil.example/x.png"]])await A("PUT","/api/doc/crew/"+k,{n,pic,tm:"supply",ok:true,at:Date.now()});
   const px=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==","base64");
   await p.route("https://profile.line-scdn.net/**",r=>r.request().url().endsWith("/ok1")?r.fulfill({contentType:"image/png",body:px}):r.fulfill({status:404,body:""}));
   await p.reload();await p.waitForSelector('.tools [data-act="menu"]');await p.click('.tools [data-act="menu"]');await p.click('#sheet [data-act="mg"]');await p.waitForSelector(".mgp");
   await p.waitForFunction(()=>![...document.querySelectorAll(".mgp img")].some(i=>!i.complete));await p.waitForTimeout(200);
   const face=n=>p.locator(".mgp",{hasText:n}).locator(".mgav").evaluate(e=>[e.querySelector("img")?.naturalWidth>0,e.textContent,e.getBoundingClientRect().width]);
   assert.deepEqual(await face("ช่างทดสอบ"),[true,"",32]);assert.deepEqual(await face("มีรูปไลน์"),[true,"",32]);
   assert.deepEqual(await face("รูปเสีย"),[false,"ร",32],"a dead picture turns back to the letter");assert.deepEqual(await face("รูปแปลก"),[false,"ร",32],"only LINE's picture host");
   if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+"/mg.png"});await p.locator(".mgp",{hasText:"มีรูปไลน์"}).click();await p.waitForSelector(".mgme img");if(process.env.SHOT){await p.waitForTimeout(500);await p.screenshot({path:process.env.SHOT+"/mge.png"})}await p.keyboard.press("Escape");await p.reload();await p.waitForSelector('[data-act="v2:log"]');
   for(const k of ["Upic1","Upic2","Upic3"])await A("DELETE","/api/doc/crew/"+k)}
  await p.evaluate(()=>call("POST","set",{k:"u812",i:"1",v:"n",t:"test"}));
  await p.click('[data-act="v2:log"]');await p.fill('#logSearch','ไม่สโลป');
  await p.waitForSelector('[data-act="hit:u812:0"]');await p.selectOption('[data-set2="logS2"]','open');
  await p.waitForSelector('.hist2 .sx');
  // One set of pictures everywhere a name stands (owner 2026-12-23 "avatar ไม่แสดงในหลายๆที่"): history, new-from-crew, search, users, LINE.
  const shot=async(pg,n)=>{if(process.env.SHOT){await pg.waitForTimeout(500);await pg.screenshot({path:process.env.SHOT+"/"+n+".png"})}};
  const pics=(pg,sel)=>pg.waitForFunction(s=>{const l=[...document.querySelectorAll(s)];return l.length&&l.every(e=>e.querySelector("img")?.naturalWidth>0)},sel);
  await pics(p,".hist2 [data-face]");await shot(p,"f-log");await p.click('[data-act="hit:u812:0"]');await p.waitForSelector("#sheet .hist2, #sheet .jb");await shot(p,"f-job");
  await l.reload();await l.waitForFunction(()=>!!D?.units);await l.evaluate(()=>openRoom("u812"));await l.waitForTimeout(400);await l.evaluate(()=>go({v:"hist"}));await pics(l,"#hl [data-face]");await shot(l,"f-line");
  const cd=await p.evaluate(()=>fetch("/api/crew-web/faces",{headers:{"x-crew-web":"1","x-crew-id":ID}}).then(r=>r.text()));assert.ok(!/Uline1|cs:|crew:/.test(cd),"no LINE ids or CS logins in the crew's faces");
  await cs.reload();await cs.waitForSelector("#map .fl");await cs.evaluate(()=>crewSheet());await pics(cs,"#sheet .crw [data-face]");await shot(cs,"f-new");
  await cs.evaluate(()=>{closeSheet();pick("u812");itemSheet("0")});await pics(cs,"#sheet .cmh [data-face]");await shot(cs,"f-item");await cs.evaluate(()=>closeSheet());
  await cs.evaluate(()=>searchSheet());await cs.fill("#srQ","LineOne");await pics(cs,"#sheet [data-srp] [data-face]");await shot(cs,"f-find");
  await cs.evaluate(()=>{closeSheet();menuSheet()});await cs.click("#m-users");await pics(cs,'#sheet .usr[data-u="alice"] [data-face]');assert.equal(await cs.textContent('#sheet .usr[data-u="bob"] .av'),"B","a letter without a picture");await shot(cs,"f-users");await cs.evaluate(()=>closeSheet());
  const {live}= (await A("GET","/api/people")).body;
  assert.equal(live.length,3);assert.equal(live.filter(x=>x.cs).length,1);
  for(const v of live){assert.ok(v.photo?.startsWith("data:image/jpeg;base64,"));assert.equal(v.u,"812");assert.ok(!v.id)}
  await cs.reload();await cs.waitForSelector("#map .fl");await cs.evaluate(()=>setView("dash"));
  await cs.waitForSelector("#recentTeam .recentGrid img");
  // One job, one number: the CS summary counts a job as the crew's สรุป does.
  const crewJobs=await p.evaluate(()=>sumData().J.map(j=>[j.x.n,j.all])),csJobs=new Map(await cs.evaluate(()=>progOf("").J.map(j=>[j.name,j.all])));
  assert.ok(crewJobs.length);for(const [n,all] of crewJobs)assert.deepEqual(csJobs.get(n),all,"same count for "+n);
  assert.equal(await cs.locator("#recentTeam button").count(),3);
  await cs.click("#recentTeam button:first-child");
  await cs.waitForSelector('#unit .it[data-i="0"].st-x');
  await cs.locator("#unitLog").evaluate(e=>e.click());
  await cs.waitForSelector("#lgL >> text=พื้นไม่สโลป");
  await cs.keyboard.press("Escape");
  await cs.evaluate(()=>{unpick();setView("map")});await cs.click('#map [data-mfl="8"]');
  await cs.waitForSelector('.c[data-k="u812"] .recentCrew');
  assert.equal(await cs.locator('.c[data-k="u812"] .recentCrew .workAv').count(),3,"three people, three faces");
  assert.equal((await A("POST","/api/avatar",{photo:""},headers)).status,200);
  // A person without an upload here takes the one under the same login in the other app; it cannot be removed from here.
  {const jpg=await p.evaluate(()=>D.me.avatar);assert.ok(jpg);assert.equal((await A("POST","/api/crew-accounts",{login:"bob",name:"บ๊อบ",tm:"supply",pw:"temp-pass-1x"},headers)).status,200);
   const B=await session(BOB);assert.equal((await B("GET","/api/people")).body.photo,"");assert.equal((await B("POST","/api/avatar",{photo:jpg},headers)).status,200);
   const f=(await A("GET","/api/faces")).body,id=(await A("GET","/api/crew-accounts")).body,m=(id.accounts||id).find(x=>x.login==="bob").member;assert.equal(f.p["crew:"+m],jpg);assert.equal(f.p["cs:bob"],jpg);
   assert.match((await A("GET","/api/faces?v="+f.v)).headers.get("cache-control"),/immutable/);assert.match((await A("GET","/api/faces?v=old")).headers.get("cache-control"),/no-store/);
   assert.equal((await B("POST","/api/avatar",{photo:""},headers)).status,200);assert.notEqual((await A("GET","/api/faces")).body.v,f.v);
   // The same login in CS and the crew web is one person, shown at the latest room only (owner 2026-12-24).
   const mine=async()=>(await A("GET","/api/people")).body.live.filter(x=>x.a==="cs:bob"||x.a==="crew:"+m).map(x=>x.u+x.cs),note=async(id,n)=>assert.equal((await B("PUT","/api/doc/issues/"+id,{k:"u"+n,u:n,i:0,st:"note",t:"ลอง",ph:[],by:BOB.id,at:Date.now()})).status,200);
   await note("ibob1","816");assert.deepEqual(await mine(),["816true"]);
   const wb=async(path,b)=>fetch(base+"/api/crew-web/"+path,{method:"POST",headers:{"x-crew-web":"1","content-type":"application/json",...(ck?{cookie:ck,"x-crew-id":m,"x-crew-tm":"supply"}:{})},body:JSON.stringify(b)});let ck="";
   const take=r=>{const c=r.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");if(c)ck=c;return r};
   take(await wb("login",{login:"bob",pw:"temp-pass-1x"}));const pw=take(await wb("password",{pw:"bob-own-pass-1"}));assert.equal(pw.status,200,await pw.text());
   const st=await wb("set",{k:"u817",i:"1",v:"n",t:"ลอง"});assert.equal(st.status,200,await st.text());assert.deepEqual(await mine(),["817false"],"one person, the latest room");
   await note("ibob2","816");assert.deepEqual(await mine(),["816true"])}
  const updated=(await A("GET","/api/people")).body;
  assert.equal(updated.photo,"");assert.equal(updated.live.filter(x=>x.photo).length,2);
  // Data that arrives while a button is held must not swap the button away: the tap still counts (crew web and LINE).
  const hold=async(pg,sel,sync,done)=>{const el=pg.locator(sel).first(),b=await el.boundingBox();await pg.mouse.move(b.x+b.width/2,b.y+b.height/2);await pg.mouse.down();await sync();await pg.waitForTimeout(1200);await pg.mouse.up();await pg.waitForFunction(done,null,{timeout:3000})};
  await p.reload();await p.waitForSelector("#dock .selected");await p.click("#dock [data-act$=floor],#dock button >> nth=1");await p.waitForTimeout(1500);
  const at=await p.evaluate(()=>view2);await hold(p,"#dock button:not(.selected)",()=>p.evaluate(v=>{window.at0=v;window.redraws=0;const o=render;render=(...a)=>{redraws++;return o(...a)};pull(true)},at),()=>view2!==at0);
  assert.ok(await p.evaluate(()=>redraws)>=1,"the waiting redraw still comes");
  await l.reload();await l.waitForSelector("[data-fl]");await l.waitForTimeout(1500);
  await hold(l,"[data-fl]",()=>l.evaluate(()=>{const o=load;load=async()=>{await o();return true};pull(true)}),()=>V.v==="floor");
}, { part: true });
