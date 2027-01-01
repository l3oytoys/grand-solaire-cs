'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],main=$('main'),sheet=$('#sheet'),photo=$('#photo'),paper=$('#paper'),notice=$('#notice');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=x=>x.toLocaleString('en-US'),unique=a=>[...new Set(a)];
const paths={search:'M20 20l-5-5M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 11h1',right:'m9 5 7 7-7 7',close:'M6 6l12 12M6 18 18 6',done:'m4 12 5 5L21 5',work:'M5 21V3h13v18M3 21h18m-8-9h1',photo:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 9h1',edit:'M4 20l5-1 12-12-4-4L5 15zM14 6l4 4',plus:'M12 4v16M4 12h16',reload:'M4 4v6h6m-6 0a8.3 8.3 0 1 1 1 7',person:'M4 21v-2a8 5 0 0 1 16 0v2M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0',back:'M20 12H4m7-7-7 7 7 7'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const btn=(code,label,cls='',extra='')=>`<button data-act="${esc(code)}" class="${cls}" type="button" ${extra}>${label}</button>`;
const icon=(code,k,text)=>btn(code,ic(k),'icon',`aria-label="${text}" title="${text}"`);
const opt=(k,n,v)=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(n)}</option>`;
const manage=location.pathname.includes('/manage'),pid=new URLSearchParams(location.search).get('id')||'field',query='?id='+encodeURIComponent(pid);
const get=async(path,payload)=>{const r=await fetch('/easy/api/'+path,payload?{method:'POST',headers:{'Content-Type':'application/json','X-GS-Preview':'1'},body:JSON.stringify(payload)}:{});if(!r.ok)throw Error();return r.json()};
const date=a=>new Date(a).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'});
let D,rows,groups=[],mode='fix',fl='',trade='',search='',limit=30,focusRoom=null,tm,current=[],pending=null,gen=0,lastY=0;
const saveKey='gs-easy-results-1',labels={fix:'งานแก้',todo:'ติดตั้ง',ok:'เสร็จแล้ว'};
let edits={};try{edits=JSON.parse(localStorage.getItem(saveKey)||'{}')}catch{}
function say(s){clearTimeout(tm);(photo.open?photo:sheet.open?sheet:document.body).append(notice);notice.innerHTML=s;notice.hidden=false;tm=setTimeout(()=>notice.hidden=true,4300)}
function hide(){notice.hidden=true;document.body.append(notice)}
history.scrollRestoration='manual';history.replaceState({root:true},'');
function close(d,back=true){
 if(!d.open)return;
 hide();d.close();
 if(d===sheet){paper.replaceChildren();gen++;focusRoom=null;roomScope='';pending=null;window.scrollTo(0,lastY)}
 if(back&&history.state?.popup)history.back()
}
function show(title,subtitle,content,actions,keep=false){
 const y=keep?$('.inside')?.scrollTop||0:0;
 hide();paper.replaceChildren();gen++;
 sheet.innerHTML=`<div class="handle"><div class="grow"><h2>${title}</h2><small>${subtitle}</small></div>${icon('close','close','ปิด')}</div><div class="inside">${content}</div><div class="actions">${actions}</div>`;
 sheet.setAttribute('aria-label',title);
 if(!sheet.open){lastY=scrollY;sheet.showModal();history.pushState({popup:true},'')}
 $('.inside').scrollTop=y;
 const head=$('.handle');let start=0;
 head.onpointerdown=e=>{if(e.target.closest('button'))return;start=e.clientY;head.setPointerCapture(e.pointerId)};
 head.onpointerup=e=>{if(start&&e.clientY-start>48)close(sheet);start=0}
}
for(const d of [sheet,photo]){
 d.oncancel=e=>{e.preventDefault();close(d)};
 d.onclick=e=>{if(e.target!==d)return;let r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close(d)}
}
addEventListener('popstate',e=>{if(photo.open)close(photo,false);if(sheet.open&&!e.state?.popup)close(sheet,false)});
const groupByRoom=list=>{const g=new Map();for(const row of list){if(!g.has(row.r))g.set(row.r,[]);g.get(row.r).push(row)}return [...g].sort(([a],[b])=>D.units[a][0]-D.units[b][0]||D.units[a][1].localeCompare(D.units[b][1],'en',{numeric:true}))};
function index(){
 rows={fix:[],todo:[],ok:[]};
 function add(r,j,t,id,txt,ph,orig,wait,at){
 const e=edits[id],k=e?.status||orig;
 rows[k].push({r,j,t,id,txt:e?.why||txt,ph,orig,wait,at,k,edited:!!e})
 }
 D.jobs.forEach(([r,j,t,id,txt,ph,at])=>add(r,j,t,id,txt,ph,'fix',false,at));
 D.units.forEach(([f,u,s],r)=>{
 for(let j=0;j<s.length;j++){
 const st=s[j];if(st==='n'||st==='x')continue;
 add(r,j,D.tr[j],u+'-'+j+'-'+D.tr[j],'',[],st==='1'?'ok':'todo',st==='0')
 }})
}
const getPhoto=(h,full=false)=>'/easy/api/'+(full?'blob':'thumb')+'/'+h+query;
const thumb=(h,n=0,label='รูปหน้างาน')=>`<div class="thumb">${ic(h?'photo':'work')}${h?`<img loading="lazy" alt="${esc(label)}" src="${getPhoto(h)}">`:''}${n?`<span>${ic('photo')}${n}</span>`:''}</div>`;
document.addEventListener('error',e=>{if(e.target.matches?.('.thumb img')){e.target.parentElement.classList.add('error');e.target.remove()}},true);
function headerControls(){
 $('.demo').innerHTML=icon('night','moon','สลับโทนสี')+(manage?'':icon('sync','reload','โหลดข้อมูลใหม่ · '+date(D.at)));
 $('[data-act=night]').setAttribute('aria-pressed', String(document.documentElement.dataset.theme==='dark'));
}
function build(){
 initViews();nav();paper.replaceChildren();
 const trades=Object.keys(D.T),fs=unique(D.units.map(u=>u[0])).sort((a,b)=>a-b);
 const subtitle=[trades.length===1?D.T[trades[0]]:'',fs.length===1?'ชั้น '+fs[0]:D.low===1&&D.high===65?'ทุกชั้น':'ชั้น '+D.low+'–'+D.high].filter(Boolean).join(' · ');
 headerControls();
 if(view==='overview')return overview(fs);
 if(view==='logs')return logPage(fs);
 if(view==='floors')return floorPage(fs);
 if(view==='follow')return followPage();
 main.innerHTML=`${previous?btn('prior',ic('back')+(previous==='overview'?'ภาพรวม':'รายชั้น'),'quiet'):''}<div class="between"><div><h1>${D.allowReturn?'งานในโครงการ':'งานของฉัน'}</h1><div class="worktitle">${esc(subtitle)}</div></div>${btn('print',ic('print')+'พิมพ์')}</div>
 <nav class="tabs">${Object.entries(labels).map(([k,v])=>btn('mode:'+k,v,mode===k?'sel':'')).join('')}</nav>
 <div class="options"><label class="search grow">${ic('search')}<input id="search" type="search" placeholder="ค้นหาเลขห้อง หรืองาน" value="${esc(search)}" aria-label="ค้นหาเลขห้องหรืองาน"></label>
 ${fs.length>1?`<select id="floor" aria-label="ชั้น">${opt('','ทุกชั้น',fl)}${fs.map(f=>opt(f,'ชั้น '+f,fl)).join('')}</select>`:''}
 ${trades.length>1?`<select id="trade" aria-label="งาน">${opt('','ทุกงาน',trade)}${trades.map(k=>opt(k,D.T[k],trade)).join('')}</select>`:''}</div>
 <div class="filters">${mode==='todo'?`<select id="stage" aria-label="ผลติดตั้ง">${opt('','ทุกจุด',stage)}${opt('wait','ยังไม่ติดตั้ง',stage)}${opt('none','ยังไม่ตรวจ',stage)}</select>`:''}${D.allowReturn||mode==='todo'?`<select id="item" aria-label="จุดตรวจ"></select>`:''}</div>${proposals()}<section id="result"></section><div class="foot">ข้อมูล ${date(D.at)} น.</div>`;
 $('#search').oninput=e=>{search=e.target.value;limit=30;results()};
 $('#search').onkeydown=e=>{if(e.key==='Enter'&&groups.length)$('#result .room')?.click()};
 if($('#floor'))$('#floor').onchange=e=>{fl=e.target.value;limit=30;results()};
 if($('#trade'))$('#trade').onchange=e=>{trade=e.target.value;limit=30;results()};
 if($('#stage'))$('#stage').onchange=e=>{stage=e.target.value;limit=30;results()};
 if($('#item'))$('#item').onchange=e=>{byItem=e.target.value;limit=30;results()};
 results()
}
function results(){
 if(view!=='rooms'){nav();if(view==='follow')followPage();return}
 nav();
 const q=search.trim().toLowerCase(),base=byStatus(stage||mode).filter(x=>(!fl||+fl===D.units[x.r][0])&&(!trade||trade===x.t)&&(!q||D.units[x.r][1].toLowerCase().includes(q)||D.names[x.j]?.toLowerCase().includes(q)||x.txt.toLowerCase().includes(q)||D.T[x.t].includes(q)));
 if($('#item')){
 const opts=tally(base,x=>x.j);
 if(!opts.some(([j])=>String(j)===byItem))byItem='';
 $('#item').innerHTML=opt('','ทุกจุดตรวจ',byItem)+opts.map(([j,n])=>opt(j,D.names[j]+' ('+num(n)+')',byItem)).join('')
 }
 const a=byItem?base.filter(x=>x.j===+byItem):base;
 groups=groupByRoom(a);
 if(sortRooms)groups.sort((a,b)=>b[1].length-a[1].length);
 const html=groups.slice(0,limit).map(([r,xs])=>{
 const [f,u]=D.units[r],photos=xs.flatMap(x=>x.ph).filter(Boolean),details=unique(xs.map(x=>x.txt||D.names[x.j].split(' · ')[0]));
 return btn('open:'+r,`${thumb(photos[0],photos.length)}<div class="grow"><div class="between wrap"><h2>ห้อง ${esc(u)}</h2><span class="tag ${mode}">${xs.length} ${mode==="fix"?"ใบ":"จุด"}</span></div><div class="line">${D.low!==D.high?'ชั้น '+f+' · ':''}${esc(details.slice(0,2).join(' · '))}</div></div>${ic('right')}`,'room')
 }).join('');
 $('#result').innerHTML=`<div class="between results"><h3>${num(groups.length)} ห้อง · ${num(a.length)} ${mode==='fix'?'ใบ':'จุด'}</h3>${q||fl||trade||stage||byItem?btn('clear','ล้างตัวกรอง','quiet'):'<small>แตะห้องเพื่อดูงาน</small>'}</div>
 ${D.allowReturn&&a.length?`<div class="between listTools">${btn('sort',sortRooms?'เรียงเลขห้อง':'งานมากก่อน','quiet')}${mode!=='ok'?btn('bulk',ic('pin')+'เก็บทั้งชุด · '+num(a.length),'soft'):''}</div>`:''}
 ${mode==='todo'?'<p class="muted"  style="margin-bottom:10px">เช็กลิสต์ตามแบบห้อง รวมจุดที่ยังไม่ตรวจ</p>':''}
 ${html?`<div class="grid">${html}</div>`:`<div class="empty"><h3>${q||fl||trade||stage||byItem?'ไม่พบงานที่ค้นหา':'ไม่มีรายการ'}</h3>${q||fl||trade||stage||byItem?btn('clear','ดูทั้งหมด','quiet'):''}</div>`}
 ${groups.length>limit?btn('more','ดูอีก '+Math.min(30,groups.length-limit)+' ห้อง','gap wide'):''}
 ${Object.keys(edits).length?btn('reset','ล้างผลทดลองในเครื่องนี้','quiet wide gap'):''}`;
 $('[data-act="print"]').disabled=!a.length
}
function tag(x){return x.k==='todo'?x.wait?'ยังไม่ติดตั้ง':'ยังไม่ตรวจ':x.k==='ok'?'เสร็จแล้ว':'ต้องแก้'}
function openRoom(r,keep=false){
 focusRoom=r;
 const selected=view==='follow'?activePins().filter(x=>x.r===r):groups.find(([k])=>k===r)?.[1]||[];
 current=roomScope?rows[roomScope].filter(x=>x.r===r):selected;
 const roomTabs=`<div class="roomTabs">${[['','ที่เลือก'],...Object.entries(labels)].map(([k,n])=>btn('roomScope:'+k,n,roomScope===k?'primary':'')).join('')}</div>`;
 const [f,u]=D.units[r];
 const cards=current.map((x,i)=>{
 const can=D.work.includes(x.t);
 const images=x.ph.map((h,j)=>h?btn('photo:'+i+':'+j,thumb(h,0,D.names[x.j]),'photoBtn','aria-label="ดูรูป '+(j+1)+'"'):'<small>รูปยังไม่พร้อมจากเครื่องเดิม</small>').join('');
 return `<article class="job"><div class="between">${jobChange(x,i)||`<small>${i+1} · ${esc(D.T[x.t])}</small>`}<div class="flex"><span class="tag ${x.k}">${tag(x)}</span>${x.k!=='ok'?watchBtn(x,i):''}</div></div>
 <h3>${esc(D.names[x.j])}</h3>${x.txt?`<p>${esc(x.txt)}</p>`:''}
 ${x.at&&x.k==='fix'?`<small>เปิดเมื่อ ${date(x.at)} น.</small>`:''}
 ${images?`<div class="photos">${images}</div>`:''}
 ${can&&x.k!=='ok'?btn('done:'+i,ic('done')+(x.k==='todo'?'ติดตั้งแล้ว':'เสร็จแล้ว'),'primary wide'):x.k==='ok'&&D.allowReturn?btn('reopen:'+i,'เปิดแก้','soft wide'):''}</article>`
 }).join('');
 show('ห้อง '+esc(u),'ชั้น '+f+' · '+(roomScope?labels[roomScope]:view==='follow'?'ตามงาน':labels[mode])+' '+current.length+' รายการ',roomTabs+(cards||'<div class="empty"><h2>ครบแล้ว</h2><p>ไม่มีรายการที่เลือกเหลือในห้องนี้</p></div>'),btn('close','กลับ')+(current.length?btn('printroom',ic('print')+'พิมพ์ห้องนี้','soft'):''),keep)
}
function viewPhoto(i,j){
 const x=current[i];if(!x?.ph[j])return;
 const [f,u]=D.units[x.r],list=x.ph.filter(Boolean),idx=list.indexOf(x.ph[j]);
 photo.innerHTML=`<div class="between"><b>ห้อง ${esc(u)} · ชั้น ${f}</b>${icon('hidephoto','close','ปิดรูป')}</div><img alt="กำลังเปิดรูป" src="${getPhoto(x.ph[j],true)}"><div class="caption">${esc(D.names[x.j])}${x.txt?' · '+esc(x.txt):''}${list.length>1?`<div class="between">${icon('photo:'+i+':'+x.ph.indexOf(list[(idx+list.length-1)%list.length]),'back','ก่อนหน้า')}${idx+1} / ${list.length}${icon('photo:'+i+':'+x.ph.indexOf(list[(idx+1)%list.length]),'right','ถัดไป')}</div>`:''}</div>`;
 const img=$('#photo img');img.onerror=()=>{img.onerror=null;img.src=getPhoto(x.ph[j]);say('รูปเต็มไม่พร้อม แสดงรูปย่อแทน')};img.onclick=()=>close(photo);
 if(!photo.open){photo.showModal();history.pushState({popup:true,image:true},'')}
}
function apply(x,status,why=''){
 if(!x)return;
 const old=edits[x.id];edits[x.id]={status,why:why||old?.why||''};
 pending={x,old};
 save();index();results();openRoom(x.r,true);
 say((status==='ok'?'บันทึกเสร็จแล้ว':'เปิดแก้แล้ว')+' · จำลอง '+btn('undo','ย้อนกลับ','soft'))
}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(edits))}catch{}}
let packageRows=[],withPhotos=false,roomPrint=false;
function startPrint(inside=false,chosen=null){
 roomPrint=inside;
 packageRows=chosen||(inside?current:groups.flatMap(g=>g[1]));
 if(!packageRows.length)return;
 withPhotos=packageRows.some(x=>x.ph.some(Boolean))&&packageRows.length<=30;
 printOptions()
}
function printOptions(){
 const a=packageRows,n=a.reduce((m,x)=>m+x.ph.filter(Boolean).length,0),rooms=unique(a.map(x=>x.r)),first=D.units[a[0].r],title=rooms.length===1?'ห้อง '+esc(first[1]):num(rooms.length)+' ห้อง';
 const preview=a.slice(0,5).map(x=>`<div class="listprint flex">${withPhotos&&x.ph.some(Boolean)?thumb(x.ph.find(Boolean)):''}<div class="grow"><small>ห้อง ${esc(D.units[x.r][1])} · ${esc(D.T[x.t])}</small><div class="name">${esc(D.names[x.j])}</div>${x.txt?`<small>${esc(x.txt)}</small>`:''}</div></div>`).join('');
 show('พิมพ์ใบงาน A4',title+' · '+num(a.length)+' รายการ',`<div class="panel">${n?`<label class="toggle"><input id="photos" type="checkbox" ${withPhotos?'checked':''}>แนบรูปหน้างาน (${num(n)} รูป)</label>`:'<small>ไม่มีรูปแนบในรายการที่เลือก</small>'}
 <small>${view==='follow'?'เฉพาะชุดที่เลือก':roomPrint?'เฉพาะรายการที่เปิดอยู่ในห้องนี้':'รวมทุกห้องที่ตรงกับตัวกรอง แม้ยังไม่ได้เลื่อนดู'}</small>
 ${a.length>100?'<p class="tip gap">งานชุดนี้มีหลายหน้า เลือกชั้นหรือค้นหาเลขห้องก่อนพิมพ์เพื่อลดกระดาษ</p>':''}
 <div id="progress" aria-live="polite"></div></div>
 <h3 class="gap">ตัวอย่างรายการ</h3>${preview}${a.length>5?`<small class="gap">และอีก ${num(a.length-5)} รายการ</small>`:''}`,btn('leaveprint','กลับ')+btn('prepare',ic('print')+'พิมพ์ / PDF','primary'));
 if($('#photos'))$('#photos').onchange=e=>{withPhotos=e.target.checked;printOptions()}
}
function renderPaper(a,pics){
 const paperMode=unique(a.map(x=>x.k)).length>1?"mixed":a[0]?.k;
 const fs=unique(a.map(x=>D.units[x.r][0])),roomCount=new Set(a.map(x=>x.r)).size;
 const floor=fs.length===1?'ชั้น '+fs[0]:'รวม '+fs.length+' ชั้น',ts=unique(a.map(x=>D.T[x.t]));
 const sub=(ts.length===1?' · '+ts[0]:'')+' · '+floor;
 const large=pics&&a.length<=4&&a.reduce((s,x)=>s+x.ph.length,0)<=4;
 paper.className=large?'large':pics?'standard':'compact';
 paper.innerHTML=`<table><colgroup><col style="width:16%"><col>${pics?`<col style="width:${large?36:24}%">`:''}<col style="width:12%"></colgroup>
 <thead><tr><th class="doc" colspan="${pics?4:3}"><div class="between"><h1>${paperMode==='mixed'?'ใบตามงาน':paperMode==='fix'?'ใบงานแก้ไข':['todo','mixed'].includes(paperMode)?'ใบตรวจงานติดตั้ง':'รายงานงานที่เสร็จแล้ว'}</h1><h2 class="printBrand"><img src="/easy/gs-logo-gold.png" alt="" width="40" height="40">Grand Solaire</h2></div>
 <div class="between"><h2>${num(roomCount)} ห้อง · ${num(a.length)} รายการ${esc(sub)}</h2><small>ข้อมูล ${date(D.at)} น.</small></div><small>เอกสารตัวอย่าง · ผลทดลองในเครื่องไม่มีผลกับระบบจริง</small></th></tr>
 <tr><th>ห้อง</th><th>รายการและตำแหน่ง</th>${pics?'<th>รูปหน้างาน</th>':''}<th>${paperMode==='ok'?'ผล':'เสร็จ'}</th></tr></thead>
 <tbody>${a.map((x,i)=>`<tr><td><strong>${esc(D.units[x.r][1])}</strong><small>ชั้น ${D.units[x.r][0]}</small></td><td><b>${i+1}. ${esc(D.names[x.j])}</b>${pics?`<small>${esc(D.T[x.t])} · ${tag(x)}</small>`:`<small class="inline">${ts.length>1?' · '+esc(D.T[x.t]):''}${['todo','mixed'].includes(paperMode)?' · '+tag(x):''}</small>`}${x.txt?`<div class="detailline">${esc(x.txt)}</div>`:''}</td>${pics?`<td>${x.ph.map(h=>h?`<img data-source="${getPhoto(h,large)}" alt="รูปไม่พร้อม">`:'<small>รูปไม่พร้อม</small>').join('')||'—'}</td>`:''}<td>${paperMode==='ok'?'เสร็จ':'<i class="box"></i>'}</td></tr>`).join('')}</tbody></table>
 <div class="signature">ผู้ปฏิบัติงาน ............................................................. &emsp; วันที่ ............. / ............. / .............</div>`
}
async function prepare(){
 const g=gen;
 renderPaper(packageRows,withPhotos);
 const button=$('[data-act="prepare"]'),progress=$('#progress'),imgs=$$('#paper img[data-source]');
 button.disabled=true;if($('#photos'))$('#photos').disabled=true;
 let cursor=0,loaded=0,failed=0;
 async function load(){
 while(cursor<imgs.length&&gen===g){
 const img=imgs[cursor++];img.src=img.dataset.source;
 try{await img.decode()}catch{failed++;img.replaceWith('โหลดรูปไม่ได้')}
 if(gen===g)progress.textContent='เตรียมรูป '+num(++loaded)+' / '+num(imgs.length)
 }}
 await Promise.all([
  ...Array.from({length:Math.min(5,imgs.length)},load),
  $('#paper .printBrand img').decode().catch(()=>{}),document.fonts.ready
 ]);
 if(gen!==g)return;
 button.disabled=false;if($('#photos'))$('#photos').disabled=false;
 if(failed){progress.textContent='โหลดรูปไม่ได้ '+failed+' รูป เลือกพิมพ์เท่าที่มี หรือลองใหม่';button.dataset.act='native';button.textContent='พิมพ์เท่าที่มี';progress.insertAdjacentHTML('beforeend',btn('prepare','ลองใหม่','quiet'));return}
 progress.textContent='ใบงานพร้อมพิมพ์แล้ว';window.print()
}
addEventListener('beforeprint',()=>{if(!paper.childElementCount&&!manage&&view==='rooms'&&groups.length)renderPaper(sheet.open&&current.length?current:groups.flatMap(g=>g[1]),false)});
addEventListener('afterprint',()=>paper.replaceChildren());
function people(){
 main.innerHTML=`<div class="between"><div><h1>จัดงานให้แต่ละคน</h1><small>เฉพาะแอดมิน · บัญชีตัวอย่าง</small></div>${btn('new',ic('plus')+'เพิ่มคน','primary')}</div>
 <p class="tip gap">แก้เฉพาะต้นแบบ เปิดดูหน้าของแต่ละคนได้จากปุ่ม “ดูหน้าเว็บ”</p>
 ${Object.entries(D.people).map(([k,p])=>`<section class="person"><div class="flex"><span class="avatar">${ic('person')}</span><div class="grow"><h3>${esc(p.name)} <span class="label">${p.level==='head'?'หัวหน้างาน':'ทีมงาน'}</span></h3><small>${p.low===1&&p.high===65?'ทุกชั้น':'ชั้น '+p.low+(p.low===p.high?'':'–'+p.high)}${p.work.length?' · ทำ '+esc(p.work.map(t=>D.T[t]).join(', ')):''}</small>${p.see.length?`<small>ดู ${p.see.includes('*')?'ทุกงาน':esc(p.see.map(t=>D.T[t]).join(', '))}</small>`:''}</div>${icon('edit:'+k,'edit','ตั้งค่างาน')}<a class="link" href="/easy/?id=${k}">ดูหน้าเว็บ</a></div></section>`).join('')}`
}
function edit(k){
 const p=D.people[k]||{name:'',level:'team',work:[],see:[],low:1,high:65};
 const floor=(key,label)=>`<label class="field grow">${label}<select id="${key}">${D.floors.map(f=>opt(f,'ชั้น '+f,p[key])).join('')}</select></label>`;
 show(k?'ตั้งค่างาน':'เพิ่มคน','ใช้ชื่อสมมติในต้นแบบ',`<label class="field">ชื่อเรียก<input id="name" maxlength="36" value="${esc(p.name)}" placeholder="เช่น ช่างเอก"></label>
 <label class="field">หน้าที่<select id="level">${opt('head','หัวหน้างาน',p.level)}${opt('team','ทีมงาน',p.level)}</select></label><small id="help"></small><label class="toggle"><input type="checkbox" id="canRoute" ${(p.canRoute??(p.level==='head'))?'checked':''}>เปลี่ยนช่างที่รับผิดชอบในใบงานได้</label><small>หากไม่เลือก จะเสนอเปลี่ยนหมวดได้อย่างเดียว</small>
 <div class="flex">${floor('low','เริ่มที่')}${floor('high','ถึง')}</div>
 <label class="toggle"><input type="checkbox" id="all" ${p.see.includes('*')?'checked':''}>ดูทุกงานในชั้นที่เลือก</label>
 <div class="panel">${Object.entries(D.T).map(([t,name])=>{const a=p.work.includes(t)?'do':p.see.includes(t)?'see':'off';return `<label class="between choice">${esc(name)}<select data-t="${t}">${opt('off','ไม่แสดง',a)}${opt('see','ดูได้',a)}${opt('do','ทำงานนี้',a)}</select></label>`}).join('')}</div>`,btn('close','ยกเลิก')+btn('save:'+k,'บันทึก','primary'));
 const explain=()=>{const all=$('#all').checked;$('#help').textContent=$('#level').value==='head'?'ดูงานและเปิดแก้ได้ เลือก “ทำงานนี้” หากลงผลเองด้วย':'ลงผลได้เฉพาะช่องที่เลือก “ทำงานนี้”';$$('[data-t]').forEach(el=>{el.options[0].textContent=all?'ดูได้':'ไม่แสดง';el.options[1].hidden=all;if(all&&el.value==='see')el.value='off'})};
 $('#level').onchange=()=>{$('#all').checked=$('#level').value==='head';explain()};$('#all').onchange=explain;explain()
}
async function saveUser(key){
 const types=v=>$$('[data-t]').filter(el=>el.value===v).map(el=>el.dataset.t);
 const p={key,canRoute:$('#canRoute').checked,name:$('#name').value.trim(),low:+$('#low').value,high:+$('#high').value,level:$('#level').value,work:types('do'),see:$('#all').checked?['*']:types('see')};
 if(!p.name)return say('กรอกชื่อเรียกก่อน');
 if(p.low>p.high)return say('ชั้นเริ่มต้นต้องไม่เกินชั้นสุดท้าย');
 if(!p.work.length&&p.level==='team')return say('เลือก “ทำงานนี้” อย่างน้อย 1 งาน');
 if(!p.work.length&&!p.see.length)return say('เลือกงานให้ดูอย่างน้อย 1 งาน');
 await get('people',p);close(sheet);await boot();say('บันทึกในต้นแบบแล้ว')
}
async function act(b){
 const [action,k,v]=b.dataset.act.split(':');
 switch(action){
 case 'close':return close(sheet);
 case 'hidephoto':return close(photo);
 case 'mode':mode=k;stage=byItem='';limit=30;build();return;
 case 'clear':fl=trade=search=stage=byItem='';limit=30;build();return;
 case 'more':limit+=30;results();return;
 case 'open':roomScope='';return openRoom(+k);
 case 'photo':return viewPhoto(+k,+v);
 case 'done':if(D.work.includes(current[k].t))apply(current[k],'ok');return;
 case 'undo':if(pending){const {x,old}=pending;old?edits[x.id]=old:delete edits[x.id];save();pending=null;index();results();openRoom(x.r,true)}return;
 case 'reopen':if(D.allowReturn)show('เปิดแก้','ห้อง '+esc(D.units[focusRoom][1]),`<h3>${esc(D.names[current[k].j])}</h3><label class="field">จุดที่ต้องแก้<textarea maxlength="250" id="reason" rows="3" placeholder="เช่น สวิตช์เอียง"></textarea></label><p class="tip">ทดลองเท่านั้น ยังไม่ส่งงานไปหาช่าง</p>`,btn('resume','กลับ')+btn('return:'+k,'เปิดแก้','primary'));return;
 case 'return':if(!$('#reason').value.trim())return say('ระบุจุดที่ต้องแก้');if(D.allowReturn)apply(current[k],'fix',$('#reason').value.trim());return;
 case 'resume':return openRoom(focusRoom);
 case 'print':return startPrint();
 case 'printroom':return startPrint(true);
 case 'leaveprint':return roomPrint?openRoom(focusRoom):close(sheet);
 case 'prepare':return prepare();
 case 'native':return window.print();
 case 'reset':return show('ล้างผลทดลองในเครื่องนี้','ล้างเฉพาะผลที่กดเสร็จหรือเปิดแก้ในต้นแบบ','<p>ข้อมูลจริงและการจัดงานของแอดมินยังอยู่ครบ</p>',btn('close','ยกเลิก')+btn('confirm','ล้างผลทดลอง','primary'));
 case 'confirm':edits={};save();close(sheet);index();build();return;
 case 'sync':b.disabled=true;b.classList.add('spinning');say('กำลังโหลดข้อมูลจากโครงการ…');try{const s=await get('refresh',{});await boot();say(s.ok?'โหลดข้อมูลล่าสุดแล้ว':'กำลังแสดงข้อมูลที่บันทึกไว้')}finally{b.disabled=false;b.classList.remove('spinning')}return;
 case 'edit':return edit(k);
 case 'new':return edit('');
 case 'save':return saveUser(k);
 case 'change':return changeSheet(+k);
 case 'route':return routeJob(+k,v,b);
 case 'review':{
 const x=rows.fix.find(x=>x.id===k);if(!x)return;
 drill('fix',byFloor(x));openRoom(x.r);return changeSheet(current.findIndex(y=>y.id===k))}
 case 'go':return move(k);
 case 'drill':return drill(k,v,b.dataset.act.split(':')[3]);
 case 'prior':{const y=fromY;move(previous);scrollTo(0,y);return}
 case 'logs':return move('logs');
 case 'logmore':logN+=30;return build();
 case 'matrix':fold=!fold;return build();
 case 'order':floorSort=floorSort==='count'?'floor':'count';return build();
 case 'fmode':floorMode=k;return build();
 case 'sort':sortRooms=!sortRooms;return results();
 case 'roomScope':roomScope=k;return openRoom(focusRoom);
 case 'pin':return pinItems([current[k]]);
 case 'bulk':return pinItems(groups.flatMap(g=>g[1]),false);
 case 'unpin':return pinItems(trail[k]);
 case 'watchroom':roomScope='';return openRoom(+k);
 case 'printset':return startPrint(false,trail[k]);
 case 'message':return message(+k);
 case 'copy':{const field=$('#msg');field.focus();field.select();try{await navigator.clipboard.writeText(field.value);say('คัดลอกแล้ว')}catch{say('เลือกข้อความแล้ว แตะคัดลอกได้เลย')}return}
 case 'night':{
 const night=document.documentElement.dataset.theme!=='dark';
 setPalette(night);
 try{localStorage.setItem(themePref,night?'1':'0')}catch{}
 return
 }
 case 'explain':return show('วิธีนับงาน','ข้อมูลโครงการ ณ '+date(D.at)+' น.',`<div class="panel"><h3>งานแก้</h3>นับใบงานที่ยังเปิดอยู่ จุดเดียวอาจมีหลายใบ แยกหมวดตามใบงาน<h3 class="gap">งานติดตั้ง</h3>นับจุดตามแบบของห้อง แยกจุดที่ระบุว่ายังไม่ติดตั้งกับจุดที่ยังไม่มีผลตรวจ<h3 class="gap">บันทึกช่าง</h3>นับครั้งที่ลงบันทึก ดูผลล่าสุดได้ในห้อง</div><p class="tip gap">การกดเสร็จและเปิดแก้ในต้นแบบมีผลเฉพาะเครื่องนี้</p>`,btn('close','เข้าใจแล้ว','primary'));
 case 'retry':return boot()
 }}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b).catch(()=>say('ทำรายการไม่ได้ กรุณาลองใหม่'))});
async function boot(){
 D=await get(manage?'people':'jobs'+query);
 if(manage){Object.assign(paths,extraIcon);headerControls();document.title='จัดงาน · Grand Solaire';people();return}
 if(trade&&!D.T[trade])trade='';if(fl&&!D.units.some(a=>a[0]===+fl))fl='';
 index();build()
}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
boot().then(async()=>{
 if(manage)return;
 const room=new URLSearchParams(location.search).get('room');
 if(room){
 const r=D.units.findIndex(u=>u[1]===room);
 if(r>=0){
 const t=new URLSearchParams(location.search).get('trade');
 const pick=D.jobs.some(x=>x[0]===r&&x[2]===t)?t:'';
 if(D.allowReturn)previous='overview';
 mode=rows.fix.some(x=>x.r===r)?'fix':rows.todo.some(x=>x.r===r)?'todo':'ok';
 trade=pick;fl=String(D.units[r][0]);view='rooms';build();
 if(groups.some(g=>g[0]===r))openRoom(r);
 }}
 if(Date.now()-D.at<300000)return;
 try{
 const stamp=D.at,res=await get('refresh',{});
 if(!res.ok||photo.open||sheet.open||search||fl||trade||mode!=='fix'||scrollY>10||stamp!==D.at)return;
 const next=await get('jobs'+query);
 if(photo.open||sheet.open||search||fl||trade||mode!=='fix'||scrollY>10)return;
 D=next;index();build()
 }catch{}
}).catch(()=>main.innerHTML='<div class="empty">เปิดข้อมูลไม่ได้ '+btn('retry','ลองใหม่')+'</div>')
