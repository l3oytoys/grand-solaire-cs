const art=`<svg class="blueprint" viewBox="0 0 365 182" fill="none" stroke="#ae8b57" stroke-width="1" aria-hidden="true"><circle cx="268" cy="75" r="42" fill="#d7b275" stroke="none"/><g stroke="#ae8b57" opacity=".75"><path d="M128 183V15h10v168M20 54V44h224v10H20l108-39m116 29L138 15M47 54v43m-5 0h10l-5 7z"/>${Array.from({length:22},(_,i)=>`<path d="M${21+i*10} 44l10 10"/>`).join("")}${Array.from({length:14},(_,i)=>`<path d="M128 ${18+12*i}l10 12"/>`).join("")}</g><path d="M0 175h39v-35h16v28h15v-56h22v33h21v37M140 160h20v-40h14v-28h24v90M330 152h10v-40h25"/>
${[[207,39,61,16],[270,78,70,14],[163,103,59,10],[91,154,106,5]].map(([x,y,w,n])=>`<g transform="translate(${x} ${y})"><path fill="#af926b" d="M0 10 ${w*.6} 0 ${w} 12v170H0Z"/><path fill="#786349" d="M${w*.6} 0 ${w} 12v170H${w*.6}Z"/>${Array.from({length:n},(_,i)=>`<path stroke="#b39668" d="M0 ${10+i*10}l${w*.6} -10 ${w*.4} 12"/>`).join("")}${[.12,.24,.36,.48,.6,.74,.87].map(a=>`<path d="M${w*a} 11v170" opacity=".6"/>`).join("")}</g>`).join("")}</svg>`;
'use strict';
let view='',previous='',stage='',floorMode='fix',floorTrade='',floorSort='count',sortRooms=false,byItem='',fold=true,roomScope='',fromY=0,watched=new Set(),watchStore='',trail=[];
const extraIcon={chart:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',floors:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',pin:'M6 3h12v18l-6-4-6 4z',clock:'M3 6v5h5M3 11a9 9 0 1 1 2 7M12 7v5l4 2',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12',warn:'M12 3 2 21h20zM12 9v5m0 3v.1',list:'M9 5h12M9 12h12M9 19h12M3 4l1 1 2-2M3 11l1 1 2-2M3 18l1 1 2-2',copy:'M9 9h12v12H9zM5 15H3V3h12v2',grid:'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16M15 4v16'};
const summaryNames={fix:'งานแก้',wait:'ยังไม่ติดตั้ง',none:'ยังไม่ตรวจ',ok:'เสร็จแล้ว'};
const byStatus=k=>k==='wait'||k==='none'?rows.todo.filter(x=>x.wait===(k==='wait')):rows[k];
const unitFor=k=>k==='fix'?'ใบ':'จุด';
const labelFloor=f=>f?'ชั้น '+f:'ทุกชั้น';
const activePins=()=>[...rows.fix,...rows.todo].filter(x=>watched.has(x.id));
const oneOf=(a,k)=>a.filter(x=>x.k===k);
function initViews(){
 Object.assign(paths,extraIcon);
 if(view)return;
 view=D.allowReturn?'overview':'rooms';
 watchStore='gs-easy-watch-'+pid;
 try{watched=new Set(JSON.parse(localStorage.getItem(watchStore)||'[]'))}catch{}
}
function nav(){
 let el=$('#dock');if(!el){el=document.createElement('nav');el.id='dock';main.after(el)}
 const count=watched.size?activePins().length:0;
 el.innerHTML=`<div>${[['overview','chart','ภาพรวม'],['rooms','work','รายห้อง'],['floors','floors','รายชั้น'],['follow','pin','ตามงาน']].map(([k,img,name])=>btn('go:'+k,ic(img)+name+(k==='follow'&&count?`<sup>${count>999?'999+':count}</sup>`:''),k===view||view==='logs'&&k==='overview'?'selected':'')).join('')}</div>`
}
function move(v,reset=true){
 if(sheet.open)close(sheet);
 if(reset){previous='';search=fl=trade=stage=byItem='';limit=30;mode='fix'}
 view=v;build();scrollTo(0,0)
}
function drill(k,f='',t=''){
 fromY=scrollY;previous=view;stage=['wait','none'].includes(k)?k:'';mode=stage?'todo':k;fl=String(f||'');trade=t;byItem=search='';limit=30;move('rooms',false)
}
function tally(a,key){
 const map=new Map();
 for(const x of a){const k=key(x);map.set(k,(map.get(k)||0)+1)}
 return [...map].sort((a,b)=>b[1]-a[1])
}
const byFloor=x=>D.units[x.r][0],byTrade=x=>x.t;
function ranks(a,floors){
 const counts=tally(a,floors?byFloor:byTrade);
 const list=counts.slice(0,floors?5:counts.length);
 return `<section class="panel stats"><div class="between"><h3>${floors?'งานแก้รายชั้น':'งานแก้ตามหมวด'}</h3>${floors?btn('go:floors','ทุกชั้น'+ic('right'),'quiet'):'<small>จำนวนใบ</small>'}</div>
 ${list.map(([key,n])=>btn('drill:fix:'+(floors?key+':':':'+key),`<span>${floors?'ชั้น '+key:esc(D.T[key])}</span><i class="meter"><i style="width:${n*100/counts[0][1]}%"></i></i><b>${num(n)}</b>${ic('right')}`,'rank '+(floors?'level':''))).join('')||'<p class="muted gap">ไม่มีงานแก้</p>'}</section>`
}
function overview(fs){
 const a=rows.fix,top=tally(a,x=>byFloor(x)+'-'+x.t)[0],nr=new Set(a.map(x=>x.r)).size;
 const [f,t]=(top?.[0]||'').split('-');
 const last=D.logs?.[0];
 main.innerHTML=`<div class="between"><div><h1>ภาพรวมงาน</h1><small>${num(D.units.length)} ห้อง · ${fs.length} ชั้น</small></div>${btn('logs',ic('clock')+'บันทึกช่าง')}</div>
 ${proposals()}<div class="hero gap">${art}<div><span>งานแก้ที่เปิดอยู่</span><strong>${num(a.length)} <em>ใบ</em></strong><span>ใน ${num(nr)} ห้อง</span></div>
 ${top?`<div class="first"><span>งานแก้มากที่สุด</span><b>ชั้น ${f} · ${esc(D.T[t])}</b>${btn('drill:fix:'+f+':'+t,'ดู '+num(top[1])+' ใบ '+ic('right'))}</div>`:''}</div>
 <div class="totals">${Object.entries(summaryNames).map(([k,label],i)=>btn('drill:'+k,`<span>${ic(['warn','work','list','done'][i])}${label}${ic('right')}</span><b>${num(byStatus(k).length)} <small>${unitFor(k)}</small></b>`,'stat '+k)).join('')}</div>
 <div class="pair">${ranks(a,true)}${ranks(a,false)}</div>
 ${last?btn('logs',ic('clock')+`<div class="grow"><b>บันทึกล่าสุด · ห้อง ${esc(D.units[last[0]][1])}</b><small>${esc(D.names[last[1]])} · ${date(last[6])}</small></div>`+ic('right'),'room recent gap'):''}
 <div class="foot">ข้อมูล ${date(D.at)} น. ${btn('explain','วิธีนับงาน','quiet')}</div>`
}
function floorPage(fs){
 const a=byStatus(floorMode),xs=floorTrade?a.filter(x=>x.t===floorTrade):a;
 const totals=new Map(tally(xs,byFloor)),max=Math.max(1,...totals.values()),ts=floorTrade?[floorTrade]:Object.keys(D.T),cells=new Map(tally(xs,x=>byFloor(x)+'-'+x.t)),peak=Math.max(1,...cells.values());
 const order=[...fs].sort((a,b)=>floorSort==='count'?(totals.get(b)||0)-(totals.get(a)||0)||a-b:a-b);
 const row=f=>`<tr><th>${btn('drill:'+floorMode+':'+f+':'+floorTrade,'ชั้น '+f)}</th>${ts.map(t=>{const n=cells.get(f+'-'+t)||0;return `<td>${n?btn('drill:'+floorMode+':'+f+':'+t,num(n),n>=peak*.65?'hot':n>=peak*.25?'mid':'cool',`aria-label="ชั้น ${f} ${D.T[t]} ${n} ${unitFor(floorMode)}"`):'–'}</td>`}).join('')}</tr>`;
 main.innerHTML=`<div class="between"><div><h1>งานรายชั้น</h1><small>${summaryNames[floorMode]} ${num(xs.length)} ${unitFor(floorMode)}</small></div>${btn('matrix',ic(fold?'grid':'floors')+(fold?'ตาราง':'รายชั้น'))}</div>
 <div class="parts gap">${Object.entries(summaryNames).map(([k,n])=>btn('fmode:'+k,n,k===floorMode?'primary':'')).join('')}</div>
 <div class="options gap"><select class="grow" id="system" aria-label="หมวดงาน">${opt('','ทุกงาน',floorTrade)}${Object.entries(D.T).map(([k,n])=>opt(k,n,floorTrade)).join('')}</select>${btn('order',floorSort==='count'?'เรียงตามชั้น':'งานมากก่อน')}</div>
 ${fold?`<div class="floorgrid gap">${order.map(f=>{const n=totals.get(f)||0;return btn('drill:'+floorMode+':'+f+':'+floorTrade,`<div class="between"><b>ชั้น ${f}</b>${ic('right')}</div><div>${num(n)} ${unitFor(floorMode)}</div><i class="meter"><i style="width:${100*n/max}%"></i></i>`,'tile '+(n?'':'blank'))}).join('')}</div>`:`<p class="muted gap">เลื่อนข้างเพื่อเทียบหมวด แตะยอดเพื่อดูห้อง</p><div class="matrix"><table><thead><tr><th>ชั้น</th>${ts.map(t=>`<th>${btn('drill:'+floorMode+'::'+t,esc(D.T[t].split(' / ')[0]))}</th>`).join('')}</tr></thead><tbody>${order.map(row).join('')}</tbody></table></div>`}`;
 $('#system').onchange=e=>{floorTrade=e.target.value;build()}
}
function pinItems(xs,toggle=true){
 const remove=toggle&&xs.every(x=>watched.has(x.id));
 for(const x of xs)if(remove)watched.delete(x.id);else watched.add(x.id);
 try{localStorage.setItem(watchStore,JSON.stringify([...watched]))}catch{}
 nav();
 if(view==='rooms')results();
 if(sheet.open&&focusRoom!==null)openRoom(focusRoom,true);
 if(view==='follow'&&!sheet.open)followPage();
 say((remove?'เอาออกแล้ว ':'เก็บไว้ตามงานแล้ว ')+num(xs.length)+' รายการ')
}
const watchBtn=(x,i)=>btn('pin:'+i,ic('pin'),watched.has(x.id)?'quiet marked':'quiet unmarked',`aria-label="${watched.has(x.id)?'เอาออกจากรายการตาม':'เก็บไว้ตามงาน'}"`);
function followPage(){
 const pins=activePins(),all=tally(pins,x=>byFloor(x)+'-'+x.t);
 trail=all.map(([id])=>pins.filter(x=>byFloor(x)+'-'+x.t===id));
 main.innerHTML=`<div class="between"><div><h1>ตามงาน</h1><small>${num(pins.length)} รายการ · ${num(new Set(pins.map(x=>x.r)).size)} ห้อง</small></div>${btn('go:rooms',ic('plus')+'เลือกงาน')}</div>
 ${pins.length?`<p class="muted gap">เก็บไว้เฉพาะบัญชีนี้ในเครื่อง แยกตามชั้นและหมวด</p>${trail.map((a,i)=>`<section class="panel gap"><div class="between"><div><h3>ชั้น ${byFloor(a[0])} · ${esc(D.T[a[0].t])}</h3><small>${num(a.length)} รายการ</small></div>${btn('message:'+i,ic('copy')+'ข้อความ','soft')}</div>
 ${groupByRoom(a).map(([r,xs])=>btn('watchroom:'+r,`<b>${esc(D.units[r][1])}</b><span class="grow">${esc(D.names[xs[0].j])}${xs.length>1?' +'+(xs.length-1):''}</span>${ic('right')}`,'saved')).join('')}
 <div class="between">${btn('unpin:'+i,'เอาชุดนี้ออก','quiet')}${btn('printset:'+i,ic('print')+'พิมพ์ชุดนี้')}</div></section>`).join('')}`:`<div class="empty gap">${ic('pin')}<h3>ยังไม่มีงานที่เก็บไว้</h3><p class="muted">แตะที่คั่นในห้อง หรือเก็บทั้งชุดจากหน้ารายห้อง</p>${btn('go:rooms','เลือกห้อง','primary gap')}</div>`}`
}
function message(i){
 const a=trail[i],s=`Grand Solaire · ชั้น ${byFloor(a[0])} · ${D.T[a[0].t]}\nรบกวนตามงาน ${a.length} รายการ\n`+groupByRoom(a).map(([r,xs])=>`ห้อง ${D.units[r][1]}\n`+xs.map(x=>'• '+D.names[x.j]+(x.txt?' — '+x.txt:'')+' ('+tag(x)+')').join('\n')).join('\n')+'\nเสร็จแล้วลงผลในเว็บได้เลยครับ';
 show('เตรียมข้อความ','คัดลอกไปส่งเองได้ ไม่มีการส่งอัตโนมัติ',`<textarea rows="11" id="msg" aria-label="ข้อความตามงาน">${esc(s)}</textarea>`,btn('close','กลับ')+btn('copy',ic('copy')+'คัดลอก','primary'))
}
let logF='',logT='',logN=30;
function logPage(fs){
 const logs=(D.logs||[]).filter(([r,j,t])=>(!logF||D.units[r][0]===+logF)&&(!logT||t===logT));
 current=logs.map(([r,j,t,id,done,ph,at])=>({r,j,t,id,txt:done?'แจ้งเสร็จ':'ลงบันทึก',ph,at,done}));
 main.innerHTML=`${btn('go:overview',ic('back')+'ภาพรวม','quiet')}<h1>บันทึกจากช่าง</h1><small>แจ้งเสร็จ ${logs.filter(x=>x[4]).length} ครั้ง · รวม ${logs.length} บันทึก</small>
 <div class="flex gap"><select id="logF" aria-label="ชั้น">${opt('','ทุกชั้น',logF)}${fs.map(f=>opt(f,labelFloor(f),logF)).join('')}</select>
 <select id="logT" aria-label="หมวดงาน">${opt('','ทุกงาน',logT)}${Object.entries(D.T).map(([k,n])=>opt(k,n,logT)).join('')}</select></div>
 <div class="grid gap">${current.slice(0,logN).map((x,i)=>`<article class="job log"><div class="between"><b>ห้อง ${esc(D.units[x.r][1])}</b><span class="tag ${x.done?'ok':'todo'}">${x.txt}</span></div><small>${date(x.at)} · ${esc(D.T[x.t])}</small><p>${esc(D.names[x.j])}</p>
 ${x.ph.length?`<div class="photos">${x.ph.map((h,j)=>h?btn('photo:'+i+':'+j,thumb(h),'photoBtn','aria-label="ดูรูป"'):'รูปไม่พร้อม').join('')}</div>`:''}</article>`).join('')||'<p>ยังไม่มีบันทึก</p>'}</div>${logs.length>logN?btn('logmore','ดูเพิ่ม','wide gap'):''}`;
 $('#logF').onchange=e=>{logF=e.target.value;logN=30;build()};$('#logT').onchange=e=>{logT=e.target.value;logN=30;build()}
}
function jobChange(x,i){
 if(x.k!=='fix'||x.orig!=='fix')return '';
 const entry=D.audit?.[x.id];
 return btn('change:'+i,ic('edit')+esc(D.T[x.t])+(entry?.pending?' · มีคนเสนอแก้':entry?.history?.length?' · เปลี่ยนแล้ว':''),'quiet editTrade',`aria-label="${D.canRoute?'เปลี่ยน':'เสนอเปลี่ยน'}ช่างที่รับผิดชอบ"`)
}
function changeSheet(i){
 const x=current[i],entry=D.audit[x.id],next=entry?.pending||'',verb=D.canRoute?'เปลี่ยนช่าง':'เสนอเปลี่ยนช่าง';
 const hist=(entry?.history||[]).slice().reverse().map(h=>`<div class="history"><small>${esc(h.name)} · ${date(h.at)}</small><b>${({move:'เปลี่ยน',propose:'เสนอ',reject:'คงงานเดิม'})[h.action]} · ${esc(D.dest[h.old])} → ${esc(D.dest[h.new])}</b><p class="break">${esc(h.why)}</p></div>`).join('');
 const canAct=D.canRoute||!next;
 show(verb+'ที่รับผิดชอบ','ห้อง '+esc(D.units[x.r][1])+' · '+esc(D.names[x.j]),`<article class="panel"><p>${esc(x.txt)}</p>
 <small>ตอนนี้ส่งให้ช่าง${esc(D.T[x.t])}</small>
 ${next?`<div class="tip gap">เสนอให้ส่งช่าง${esc(D.dest[next])}</div>`:''}
 ${canAct?`<label class="field">ควรส่งให้ช่างอะไร<select id="dest">${opt('','เลือกหมวดงาน',next)}${Object.entries(D.dest).filter(([k])=>k!==x.t).map(([k,n])=>opt(k,n,next)).join('')}</select></label>
 <label class="field">หมายเหตุ <small>เว้นได้</small><textarea id="why" rows="2" maxlength="180" placeholder="เช่น ผิวปูนเรียบแล้ว เหลือเก็บสี"></textarea></label>`:''}</article>
 <p class="muted gap">${D.canRoute?'เปลี่ยนเฉพาะใบนี้ รูปและประวัติยังอยู่ครบ':'ส่งให้คนที่แก้หมวดได้พิจารณา ระหว่างนี้งานยังอยู่หมวดเดิม'} · เฉพาะต้นแบบ</p>
 ${next&&D.canRoute?btn('route:'+i+':reject','คงหมวดเดิม','quiet'):''}
 ${hist?`<h3 class="gap">ประวัติใบนี้</h3>${hist}`:''}`,
 btn('resume','กลับ')+(canAct?btn('route:'+i+':'+(D.canRoute?'move':'propose'),verb,'primary'):''))
}
async function routeJob(i,action,b){
 const x=current[i],to=action==='reject'?D.audit[x.id].pending:$('#dest').value;
 if(!to)return say('เลือกหมวดงานก่อน');
 const opts={job:x.id,user:pid,from:x.t,to,action,rev:D.audit[x.id]?.history.length||0,why:$('#why')?.value||''};
 b.disabled=true;
 try{
  const result=await get('trade',opts),r=focusRoom;
  D=await get('jobs'+query);index();build();
  if(sheet.open&&r!==null&&r===focusRoom){
   if(action==='move'&&D.T[to])roomScope='fix';
   if(D.jobs.some(j=>j[3]===x.id))openRoom(r,true);else close(sheet)
  }
  say(!result.ok?'มีคนแก้ไปแล้ว โหลดข้อมูลล่าสุดให้แล้ว':action==='move'?'เปลี่ยนเป็นงาน'+esc(D.dest[to])+' แล้ว':action==='reject'?'คงหมวดเดิมแล้ว':'ส่งข้อเสนอในต้นแบบแล้ว')
 }finally{b.disabled=false}
}
function proposals(){
 const pending=rows.fix.filter(x=>D.audit[x.id]?.pending);
 if(!D.canRoute||!pending.length)return '';
 return `<section class="panel gap"><h3>รอเปลี่ยนช่าง · ${pending.length} ใบ</h3>${pending.map(x=>btn('review:'+x.id,`<b>${esc(D.units[x.r][1])}</b><div class="grow">${esc(D.names[x.j])}<small>${esc(D.T[x.t])} → ${esc(D.dest[D.audit[x.id].pending])}</small></div>${ic('right')}`,'saved')).join('')}</section>`
}
