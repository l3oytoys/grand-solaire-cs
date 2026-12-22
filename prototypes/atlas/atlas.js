const pages=[0,1,2,3,4,5],views=[[0,'building','โครงการ'],[1,'map','ชั้น'],[2,'log','ตรวจห้อง'],[3,'case','งานแก้']]
const routes=[overview,level,inspect,mobileFollow,handover,activity]
const codes=['-','0','x','1'],hues=['var(--s0)','var(--sw)','var(--sx)','var(--s1)']
const types=[...new Set(rooms.map(x=>x.t))].sort()
let typ=-1,task=-1,pick=-1
const accepts=i=>task<0||jobId(i)===task
const all=a=>a.reduce((v,n)=>v+n,0)
function sumList(list){
 const a=[0,0,0,0],items=[]
 for(const x of list){
  if(typ>=0&&x.t!==types[typ])continue
  const t=[0,0,0,0]
  for(let k=0;k<x.ids.length;k++){
   const i=x.ids[k]
   if(!accepts(i))continue
   const j=codes.indexOf(seen.get(key(x.r,i))||x.s[k])
   t[j]++;a[j]++
  }
  if(pick<0?all(t):t[pick])items.push({x,t})
 }
 return {a,items,n:all(a)}
}
function ribbon(a){
 return '<div class=ribbon>'+[3,2,1,0].map(i=>a[i]?'<i style="background:'+hues[i]+';width:'+100*a[i]/all(a)+'%"></i>':'').join('')+'</div>'
}
function filters(){
 const sel=(name,items,v,k)=>'<select aria-label="'+name+'" class="'+(v>=0?'applied':'')+'" onchange="'+k+'=+this.value;render()"><option value="-1">'+name+'</option>'+items.map((t,i)=>[t,i]).sort(([a],[b])=>a.localeCompare(b,'th')).map(([t,i])=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+(t||'รอระบุไทป์')+'</option>').join('')+'</select>'
 return '<div class=pickers>'+sel('ทุกไทป์',types,typ,'typ')+sel('ทุกงาน',allJobs,task,'task')+'</div>'
}
const clearLink=()=>typ>=0||task>=0||pick>=0?btn('ล้างตัวกรอง','task=typ=pick=-1;render()','clearPick'):''
function stats(a){
 return '<div class=statTiles>'+a.map((n,j)=>btn('<span><i style="background:'+hues[j]+'"></i>'+states[codes[j]]+'</span><b>'+fmt(n)+'</b>','pickStatus('+j+')',j===pick?'picked':'')).join('')+'</div>'
}
function toLevel(f){F=f;R=sumList(floor()).items[0]?.x.r??floor()[0].r;view(1)}
const emptyScope=()=>'<div class=blank>ไม่พบห้องที่ตรงกัน<br>'+clearLink()+'</div>'
function overview(){
 const grouped=floors.map(f=>({f,...sumList(floorRooms.get(f))}))
 const levels=grouped.filter(l=>l.items.length),items=levels.flatMap(l=>l.items)
 const a=codes.map((_,i)=>all(grouped.map(l=>l.a[i]))),n=all(a)
 const missing=rooms.filter(x=>!x.t)
 const front='<section class=front>'+facade()+'<div class=overline>GRAND SOLAIRE</div><h1>ภาพรวมโครงการ</h1><div>'+floors.length+' ชั้น　·　'+fmt(rooms.length)+' ห้อง　·　'+types.filter(Boolean).length+' ไทป์</div></section>'
 const totals='<section class=score><div class=line><h3>บันทึกว่าเสร็จแล้ว</h3>'+clearLink()+'</div><strong>'+(n?(100*a[3]/n).toFixed(1)+'%':'—')+'</strong><small>'+fmt(a[3])+' จาก '+fmt(n)+' จุด</small>'+ribbon(a)+stats(a)+'</section>'
 const list=levels.map(({f,a,items})=>btn('<div class=lno>'+f+'</div><div class=grow><div class=line><b>'+items.length+' ห้อง</b><span>'+(pick<0?fmt(a[3])+' / '+fmt(all(a)):fmt(a[pick]))+'</span></div>'+ribbon(a)+'</div>'+ic('next'),'toLevel('+f+')','floorLine')).join('')
 const shortcut=typ>=0||task>=0||pick>=0?btn('ดู '+fmt(items.length)+' ห้องตามตัวกรอง '+ic('down'),"document.querySelector('.sheetBody').scrollIntoView()",'resume mobile'):btn('<span>'+ic('log')+' ตรวจห้อง '+ru().u+'</span>'+ic('arrow'),'chooseRoom('+R+')','resume')
 return '<div class=atlas><div class=projectSide>'+front+totals+shortcut+
 '<div class=metaInfo>สำเนา ณ STAMP น. · บันทึกในเครื่อง</div>'+
 (missing.length?btn(ic('fix')+' รอระบุไทป์ '+missing.length+' ห้อง '+ic('next'),'typ=types.indexOf(\'\');task=pick=-1;toLevel('+missing[0].f+')','missingType'):'')+
 '</div><div class=sheetBody><div class=line><h2>ดูตามชั้น</h2>'+btn(ic('search')+' หาห้อง','find()','white')+'</div>'+filters()+
 '<div class="line subhead"><span>'+levels.length+' ชั้น · '+fmt(items.length)+' ห้อง</span><span>'+(pick>=0?states[codes[pick]]:'เสร็จ / ทั้งหมด')+' (จุด)</span></div><div class=flist>'+(list||emptyScope())+'</div></div></div>'
}
function level(){
 const {a,n,items}=sumList(floor())
 const line='<div class=line>'+btn(ic('prev')+' โครงการ','view(0)','backTo')+icon('search','find()','ค้นหาห้อง')+'</div>'
 const block='<div class=levelBlock><div class=line>'+btn('ชั้น '+F+ic('down'),'chooseFloor()','levelPick')+'<b>'+floor().length+' ห้อง</b></div>'+filters()+
 '<div class="line subhead"><span>เสร็จ '+fmt(a[3])+' / '+fmt(n)+' จุด</span>'+clearLink()+'</div>'+ribbon(a)+stats(a)+'</div>'
 const cards=items.map(({x,t})=>{
  const desc=!x.t?'รอไทป์':pick>=0?states[codes[pick]]+' '+t[pick]:t[0]?'รอตรวจ '+t[0]:'ตรวจครบ'
  return btn('<strong>'+x.u+'</strong><small>'+(x.t||'—')+' · '+all(t)+' จุด</small>'+ribbon(t)+'<span>'+desc+'</span>','visit('+x.r+')','unitTile')
 }).join('')
 const lead=items.find(({x,t})=>x.t&&(pick<0&&task>=0?t[0]+t[1]+t[2]:t[pick>=0?pick:0]))
 return '<div class=atlas><div class=projectSide>'+line+block+(lead?btn((pick<=0?'ตรวจต่อ':'ดูงาน')+' ห้อง '+lead.x.u+ic('arrow'),'visit('+lead.x.r+')','resume'):'')+'</div><div class=sheetBody><div class="line roomHeading"><h2>'+items.length+' ห้อง</h2>'+btn(comparing?'ดูห้อง':'เทียบห้อง','comparing=!comparing;render()','white')+btn(ic('print')+' พิมพ์รายการ','printScope()','white')+'</div>'+(cards?(comparing?compareRooms(items):'<div class=unitGrid>'+cards+'</div>'):emptyScope())+'</div></div>'
}
function printScope(){
 const list=points(floor().filter(x=>typ<0||types[typ]===x.t)).filter(c=>accepts(c.i)&&(pick<0||codes[pick]===c.s))
 if(list.length)printList('ชั้น '+F+' · '+(allJobs[task]||'ทุกงาน'),list)
}
function chooseRoom(r){typ=task=pick=-1;visit(r)}
function visit(r){R=r;F=ru().f;view(2)}
function pending(x,i){
 const s=state(x.r,i)
 return accepts(i)&&(task>=0&&pick<0?s!=='1':s===(codes[pick]||'-'))
}
function openPoints(){return ru().ids.filter(i=>pending(ru(),i))}
function skip(i){
 const a=openPoints()
 if(a.length<2)return toast('เก็บไว้ตรวจรอบหน้าได้ · ผลเดิมยังอยู่')
 focus=a.find(v=>v>i)??a[0];render();toast('ข้ามไว้ · ยังเหลือ '+a.length+' จุด')
}
function focusAt(i){dlg.close();focus=i;render(true)}
function areaList(z){
 const ids=ru().ids.filter(i=>zone(i)===z)
 sheet(z+' · '+ru().u,ids.map(i=>btn('<b>'+title(i)+'</b>'+tag(state(R,i)),'focusAt('+i+')','zoneItem')).join(''),'','checklist()')
}
function areaGrid(){
 return '<div class=areaGrid>'+[...new Set(ru().ids.map(zone))].map(z=>{
  const ids=ru().ids.filter(i=>zone(i)===z),a=codes.map(c=>ids.filter(i=>state(R,i)===c).length)
  return btn('<div class=zoneHead>'+roomIcon(z)+'<small>'+ids.length+' จุด</small></div><b>'+z+'</b>'+ribbon(a)+'<span class=zoneFoot><span>'+(a[0]?'รอตรวจ '+a[0]:'ตรวจครบ')+' · เสร็จ '+a[3]+'</span>'+ic('next')+'</span>','areaList('+JSON.stringify(z)+')','areaTile')
 }).join('')+'</div>'
}
function checklist(){sheet('เช็กลิสต์ห้อง '+ru().u,areaGrid(),ru().t+'　·　มีผลแล้ว '+(ru().ids.length-roomsLeft(ru()).length)+' จาก '+ru().ids.length+' จุด')}
function zones(){checklist()}
function inspect(){
 const x=ru(),ids=x.ids,waiting=roomsLeft(x),a=openPoints(),n=ids.length
 const list=sumList(floor()).items.map(y=>y.x.r)
 const linked=list.find(r=>r>R&&rooms[r].t&&rooms[r].ids.some(i=>pending(rooms[r],i)))??null
 if(!ids.includes(focus))focus=a[0]??(task>=0&&pick<0?ids.find(accepts)??-1:-1)
 const counts=codes.map(c=>ids.filter(i=>state(R,i)===c).length)
 const top='<div class=line>'+btn(ic('prev')+' ชั้น '+F,'view(1)','backTo')+btn(ic('search')+' เปลี่ยนห้อง','find()','backTo')+'</div><div class="line roomTitle"><h1>ห้อง '+x.u+'</h1><span>'+(x.t||'รอระบุไทป์')+'</span></div>'
 const summaryLine='<div class=checkLine>มีผลแล้ว '+(n-waiting.length)+' / '+n+' จุด <span>เสร็จ '+counts[3]+' จุด</span></div>'+ribbon(counts)
 const scope=task>=0||pick>=0?btn((allJobs[task]||'ทุกงาน')+' · '+(states[codes[pick]]||'ยังไม่เสร็จ')+' ×','chooseRoom(R)','soft gap'):''
 const below='<div class=nextActions>'+btn(ic('log')+' เช็กลิสต์','checklist()','white')+(linked!==null?btn('ห้อง '+rooms[linked].u+ic('next'),'visit('+linked+')','white'):btn('กลับชั้น '+F,'view(1)','white'))+'</div>'
 const finished='<div class=roomEnd><h2>'+(a.length?'ดูผลตามตัวกรอง':waiting.length?'ไม่เหลือจุดตามตัวกรอง':'ตรวจครบแล้ว')+'</h2><p>รอติดตั้ง '+counts[1]+' จุด　·　ต้องแก้ '+counts[2]+' จุด</p>'+counts.map((n,j)=>n?btn(states[codes[j]]+' '+n+' จุด '+ic('next'),'task=-1;pick='+j+';focus=-1;render(true)','full white gap'):'').join('')+'</div>'
 return '<div class="atlas inspectGrid"><div>'+top+(x.t?summaryLine+scope+(focus<0?finished:card(R,focus,true))+below:'<div class=blank>ยังไม่ระบุไทป์ห้อง<br>แจ้งแอดมินเช็กแบบก่อนลงผล</div>')+'</div><div class="desk sheetBody"><h2>เช็กลิสต์ตามพื้นที่</h2>'+(x.t?areaGrid():'')+(focus>=0?historyFor(R,focus):'')+'</div></div>'
}


let comparing=false
function compareRooms(items){
 const zones=[...new Set(names.map((_,i)=>zone(i)).filter(z=>items.some(({x})=>x.ids.some(i=>zone(i)===z&&accepts(i)))))]
 return '<div class=worktable id=compare><table class=compare><thead><tr><th>ห้อง</th>'+zones.map(z=>'<th>'+z+'</th>').join('')+'</tr></thead><tbody>'+items.map(({x})=>'<tr><td>'+btn(x.u,'visit('+x.r+')')+'</td>'+zones.map(z=>{
  const ids=x.ids.filter(i=>zone(i)===z&&accepts(i)),a=codes.map(s=>ids.filter(i=>state(x.r,i)===s).length)
  return '<td>'+(!ids.length||!x.t?'—':btn((pick<0?a[3]+' / '+ids.length:a[pick])+ribbon(a),'compareZone('+x.r+','+JSON.stringify(z)+')','cell'))+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div><p class=metaInfo>'+(pick<0?'เสร็จ / ทั้งหมด':states[codes[pick]])+' · แตะช่องเพื่อดูรายการ</p>'
}
function compareZone(r,z){
 const a=rooms[r].ids.filter(i=>zone(i)===z&&accepts(i)&&(pick<0||state(r,i)===codes[pick]))
 sheet(rooms[r].u+' · '+z,a.map(i=>btn(title(i)+tag(state(r,i)),'visit('+r+');focusAt('+i+')','zoneItem')).join('')||'ไม่มีรายการตามตัวกรอง')
}
function pickStatus(j){
 pick=pick===j?-1:j
 render()
 if(!desk.matches&&pick>=0)document.querySelector('.sheetBody').scrollIntoView({block:'start'})
}
function lockDrawing(){
 return '<svg class="drawing fade" viewBox="0 0 290 182" aria-hidden="true"><g stroke="#9d804b" stroke-width="1.5" stroke-linejoin="round" fill="none"><path stroke="#d6c6aa" stroke-width=".8" d="M38 49h201M38 150h201M93 10v165M199 10v165"/><path d="M113 28l47-9 10 4v132l-47 10-10-5z" fill="#eadfc9"/><path d="M123 33l47-10v132l-47 10z" fill="#fffdf5"/><path d="M113 28l10 5m8 9 31-7v54l-31 6z"/><path d="M137 53l19-4m-19 14 19-4m-19 14 19-4m-19 14 19-4" stroke-width="3" stroke-dasharray="3 5"/><ellipse cx="143" cy="115" rx="14" ry="15" fill="#f0e4ce"/><path d="M142 107l76-14 7 4v9l-77 15-7-4z" fill="#e5d3b4"/><path d="M143 107l6 5 76-15m-76 15v9" fill="#fffdf7"/><ellipse cx="144" cy="142" rx="4" ry="5"/></g></svg>'
}

// Fine-line elevation for the project summary. The checklist totals come from sumList.
function facade(){
 const floors=Array.from({length:24},(_,j)=>{
  const y=12+j*6.7
  return '<path d="M'+(28-j*.5)+' '+(y+25-j*.5)+' L116 '+y+' l46 '+(20-j*.4)+'"/>'
 }).join('')
 return '<svg class=facade viewBox="0 0 186 156" aria-hidden="true"><circle cx="101" cy="84" r="76" fill="currentColor" opacity=".085"/><g fill="none" stroke="currentColor" stroke-width=".85">'+floors+'<path d="M28 37 18 162M116 12v150M162 32v130M46 32 38 162M80 22 76 162M130 18v144M153 28v134M20 112 0 118M162 104 185 111"/><path d="M62 27 55 162M99 17 97 162M138 22v140" stroke-width="2.4"/><path d="M26 34 116 8 163 29" stroke-width="1.6"/></g></svg>'
}
