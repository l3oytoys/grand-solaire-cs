const pages=[0,1,2,3,4,5],views=[[0,'building','ภาพรวม'],[1,'map','รายชั้น'],[2,'log','ตรวจห้อง'],[3,'case','งานแก้']]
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
 return '<div class=statTiles>'+a.map((n,j)=>btn('<span><i style="background:'+hues[j]+'"></i>'+states[codes[j]]+'</span><b>'+fmt(n)+'</b>','pickStatus('+j+')',j===pick?'picked':'').replace('<button ', '<button aria-pressed="'+(j===pick)+'" ')).join('')+'</div>'
}
function toLevel(f){F=f;R=sumList(floor()).items[0]?.x.r??floor()[0].r;view(1)}
// The building and floor views use one scope. Changing floors never records work.
let rememberedFloor=0
function overview(){
 const groups=floors.map(f=>({f,...sumList(floorRooms.get(f))}))
 const a=codes.map((_,i)=>all(groups.map(l=>l.a[i]))),n=all(a)
 const missing=rooms.filter(x=>!x.t)
 const hero='<section class="panorama front">'+facade()+'<div class="estate"><div class=overline>GRAND SOLAIRE</div><h1>ภาพรวมโครงการ</h1><div>'+floors.length+' ชั้น · '+fmt(rooms.length)+' ห้อง · '+types.filter(Boolean).length+' ไทป์</div></div>'+
  '<div class=completion><strong>'+(n?(100*a[3]/n).toFixed(1)+'%':'—')+'</strong><div><b>'+(typ>=0||task>=0?'เสร็จตามตัวกรอง':'บันทึกว่าเสร็จแล้ว')+'</b><small>'+fmt(a[3])+' / '+fmt(n)+' จุด</small></div></div>'+
  '<div class=scopeSummary>'+ribbon(a)+stats(a)+'</div></section>'
 const meta='<div class=metaInfo>สำเนา ณ STAMP น. · บันทึกในเครื่อง</div>'
 const issue=missing.length?btn(ic('fix')+' รอระบุไทป์ '+missing.length+' ห้อง '+ic('next'),'typ=types.indexOf("");task=pick=-1;toLevel('+missing[0].f+')','missingType'):''
 return hero+board(groups)+meta+issue
}
function level(){return board(floors.map(f=>({f,...sumList(floorRooms.get(f))})))}
function board(groups){
 const eligible=groups.filter(g=>g.items.length)
 const current=groups.find(g=>g.f===F)
 const {a,n,items}=current
 const first=items.find(({x})=>x.t&&x.ids.some(i=>pending(x,i)))
 const rail=groups.map(g=>{
  const selected=g.f===F
  const number=pick<0?g.a[0]:g.a[pick]
  const aria='ชั้น '+g.f+' · '+g.items.length+' ห้อง · '+states[codes[Math.max(0,pick)]]+' '+fmt(number)+' จุด'
  return '<button class="floorLine'+(selected?' current':'')+'" aria-label="'+aria+'" aria-pressed="'+selected+'" onclick="switchFloor('+g.f+')" '+(g.items.length?'':'disabled')+'><span class=lno>'+g.f+'</span><span class=floorText><b>'+g.items.length+' ห้อง</b><small>'+states[codes[Math.max(0,pick)]]+' '+fmt(number)+' จุด</small></span>'+ic('next')+'</button>'
 }).join('')
 const railBox='<div class=floorPicker><div class=railTitle><b>เลือกชั้น</b>'+btn('ทุกชั้น '+ic('down'),'chooseFloor()','linkButton')+'</div><div id=floorRail>'+rail+'</div></div>'
 const amount=pick<0?'รอตรวจ '+fmt(a[0])+' จุด':states[codes[pick]]+' '+fmt(a[pick])+' จุด'
 const tally=(pick===3?'':amount+' · ')+'เสร็จ '+fmt(a[3])+' / '+fmt(n)+' จุด'
 const header='<div class=boardTitle><div><h2>ชั้น '+F+' <small>'+items.length+' ห้อง</small></h2><span>'+tally+'</span></div>'+
  btn(ic('search')+' หาห้อง','find()','white lookup')+'</div>'
 const tools='<div class=scopeLine>'+filters()+(items.length?btn(ic('print'),'printScope()','white printScope','พิมพ์รายการตามตัวกรอง'):'')+'</div>'
 const active=pick>=0||typ>=0||task>=0
 const chosen=active?'<div class=filterSummary><span>'+[types[typ]|| (typ>=0?'รอไทป์':''),allJobs[task],states[codes[pick]]].filter(Boolean).join(' · ')+'</span>'+clearLink()+'</div>':''
 const start=first?btn('<span>'+ic(pick<=0?'log':'case')+(pick<=0?' ตรวจต่อ':' ดูงาน')+' ห้อง '+first.x.u+'</span>'+ic('arrow'),'visit('+first.x.r+')','resume'):''
 const cards=items.map(({x,t})=>{
  const label=!x.t?'รอไทป์':pick>=0?states[codes[pick]]+' '+t[pick]:t[0]?'รอตรวจ '+t[0]:t[2]?'ต้องแก้ '+t[2]:t[1]?'รอติดตั้ง '+t[1]:'เสร็จครบ'
  const kind=pick>=0?pick:t[0]?0:t[2]?2:t[1]?1:3
  return btn('<strong>'+x.u+'</strong><small>'+(x.t||'—')+' · '+all(t)+' จุด</small><span class=tileState style="--dot:'+hues[kind]+'">'+label+'</span>','visit('+x.r+')','unitTile','ห้อง '+x.u+' '+(x.t||'รอไทป์')+' '+label)
 }).join('')
 const info=items.length?'<div class=roomMode><b>'+(pick<0?'ห้องทั้งหมด':states[codes[pick]])+' · '+items.length+'</b>'+btn(ic(comparing?'map':'grid')+(comparing?'ดูห้อง':'เทียบห้อง'),'comparing=!comparing;render()','linkButton')+'</div>':''
 const none='<div class=blank>ชั้นนี้ไม่มีห้องตามตัวกรอง'+(eligible.length?btn('ไปชั้น '+eligible[0].f,'switchFloor('+eligible[0].f+')','white gap'):'')+'</div>'
 return '<div class=workBoard>'+railBox+'<div class=sheetBody>'+header+tools+(page===1?'<div class="levelBlock compactStats">'+ribbon(a)+stats(a)+'</div>':'')+chosen+start+info+(!cards?none:comparing?compareRooms(items):'<div class=unitGrid>'+cards+'</div>')+'</div></div>'
}
function alignRail(){
 const rail=$('floorRail'),current=rail?.querySelector('.current')
 if(!current)return
 const b=rail.getBoundingClientRect(),c=current.getBoundingClientRect()
 if(desk.matches){
  rail.scrollTop=rememberedFloor
  const y=current.getBoundingClientRect().top-b.top
  const visible=Math.min(b.height,Math.max(c.height,innerHeight-Math.max(80,b.top)-24))
  if(y<0||y+c.height>visible)rail.scrollTop+=y-(visible-c.height)/2
  rail.onscroll=()=>rememberedFloor=rail.scrollTop
 }else rail.scrollLeft+=(c.left-b.left)-(b.width-c.width)/2
}
function switchFloor(f){
 dlg.close();F=f
 const before=$('floorRail'),left=before?.scrollLeft,top=before?.scrollTop
 R=sumList(floor()).items[0]?.x.r??floor()[0].r
 render()
 const rail=$('floorRail'),el=rail?.querySelector('.current')
 if(el){
  if(desk.matches)rail.scrollTop=top
  else rail.scrollLeft=left
  const b=rail.getBoundingClientRect(),c=el.getBoundingClientRect()
  if(c.left<b.left||c.right>b.right||c.top<b.top||c.bottom>b.bottom)alignRail()
  el.focus({preventScroll:true})
 }
 const panel=document.querySelector('.workBoard .sheetBody')
 if(panel.getBoundingClientRect().top<(desk.matches?0:56))panel.scrollIntoView({block:'start'})
 if(!lowMotion.matches)panel.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:170})
}
function pickStatus(j){
 pick=pick===j?-1:j
 if(pick>=0&&!sumList(floor()).items.length){
  const first=floors.find(f=>sumList(floorRooms.get(f)).items.length)
  if(first&&page===0){F=first;R=sumList(floor()).items[0].x.r}
 }
 render()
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
 const queue=a.filter(i=>i!==focus)
 const preview=queue.find(i=>i>focus)??queue[0]
 const nextPoint=preview==null?'':btn('<small>จุดถัดไป</small><b>'+title(preview)+'</b><span>'+zone(preview)+'</span>'+ic('next'),'focusAt('+preview+')','pointPreview')
 const below=nextPoint+'<div class=nextActions>'+btn(ic('log')+' เช็กลิสต์','checklist()','white')+(linked!==null?btn('ห้อง '+rooms[linked].u+ic('next'),'visit('+linked+')','white'):btn('กลับชั้น '+F,'view(1)','white'))+'</div>'
 const finished='<div class=roomEnd><h2>'+(a.length?'ดูผลตามตัวกรอง':waiting.length?'ไม่เหลือจุดตามตัวกรอง':'ตรวจครบแล้ว')+'</h2><p>รอติดตั้ง '+counts[1]+' จุด　·　ต้องแก้ '+counts[2]+' จุด</p>'+counts.map((n,j)=>n?btn(states[codes[j]]+' '+n+' จุด '+ic('next'),'task=-1;pick='+j+';focus=-1;render(true)','full white gap'):'').join('')+'</div>'
 return '<div class="atlas inspectGrid"><div>'+top+(x.t?summaryLine+scope+(focus<0?finished:card(R,focus,true))+below:'<div class=blank>ยังไม่ระบุไทป์ห้อง<br>แจ้งแอดมินเช็กแบบก่อนลงผล</div>')+'</div><div class="desk sheetBody"><h2>เช็กลิสต์ตามพื้นที่</h2>'+(x.t?areaGrid():'')+(focus>=0?historyFor(R,focus):'')+'</div></div>'
}


let comparing=false
function compareRooms(items){
 const zones=[...new Set(names.map((_,i)=>zone(i)).filter(z=>items.some(({x})=>x.ids.some(i=>zone(i)===z&&accepts(i)))))]
 return '<div class=worktable id=compare><table class=compare><thead><tr><th>ห้อง</th>'+zones.map(z=>'<th>'+z+'</th>').join('')+'</tr></thead><tbody>'+items.map(({x})=>'<tr><td>'+btn(x.u,'visit('+x.r+')')+'</td>'+zones.map(z=>{
  const ids=x.ids.filter(i=>zone(i)===z&&accepts(i)),a=codes.map(s=>ids.filter(i=>state(x.r,i)===s).length)
  return '<td>'+(!ids.length||!x.t?'—':btn((pick<0?a[3]+' / '+ids.length:a[pick])+ribbon(a),'compareZone('+x.r+','+JSON.stringify(z)+')','cell','ห้อง '+x.u+' '+z+' '+(pick<0?'เสร็จ '+a[3]+' จาก '+ids.length:states[codes[pick]]+' '+a[pick])+' จุด'))+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div><p class=metaInfo>'+(pick<0?'เสร็จ / ทั้งหมด':states[codes[pick]])+' · แตะช่องเพื่อดูรายการ</p>'
}
function compareZone(r,z){
 const a=rooms[r].ids.filter(i=>zone(i)===z&&accepts(i)&&(pick<0||state(r,i)===codes[pick]))
 sheet(rooms[r].u+' · '+z,a.map(i=>btn(title(i)+tag(state(r,i)),'visit('+r+');focusAt('+i+')','zoneItem')).join('')||'ไม่มีรายการตามตัวกรอง')
}
// Fine-line elevation for the project summary. The checklist totals come from sumList.
function lockDrawing(){
 return '<svg class="drawing fade" viewBox="0 0 290 182" aria-hidden="true"><g stroke="#9d804b" stroke-width="1.5" stroke-linejoin="round" fill="none"><path stroke="#d6c6aa" stroke-width=".8" d="M38 49h201M38 150h201M93 10v165M199 10v165"/><path d="M113 28l47-9 10 4v132l-47 10-10-5z" fill="#eadfc9"/><path d="M123 33l47-10v132l-47 10z" fill="#fffdf5"/><path d="M113 28l10 5m8 9 31-7v54l-31 6z"/><path d="M137 53l19-4m-19 14 19-4m-19 14 19-4m-19 14 19-4" stroke-width="3" stroke-dasharray="3 5"/><ellipse cx="143" cy="115" rx="14" ry="15" fill="#f0e4ce"/><path d="M142 107l76-14 7 4v9l-77 15-7-4z" fill="#e5d3b4"/><path d="M143 107l6 5 76-15m-76 15v9" fill="#fffdf7"/><ellipse cx="144" cy="142" rx="4" ry="5"/></g></svg>'
}
function facade(){
 const floors=Array.from({length:24},(_,j)=>{
  const y=12+j*6.7
  return '<path d="M'+(28-j*.5)+' '+(y+25-j*.5)+' L116 '+y+' l46 '+(20-j*.4)+'"/>'
 }).join('')
 return '<svg class=facade viewBox="0 0 186 156" aria-hidden="true"><circle cx="101" cy="84" r="76" fill="currentColor" opacity=".085"/><g fill="none" stroke="currentColor" stroke-width=".85">'+floors+'<path d="M28 37 18 162M116 12v150M162 32v130M46 32 38 162M80 22 76 162M130 18v144M153 28v134M20 112 0 118M162 104 185 111"/><path d="M62 27 55 162M99 17 97 162M138 22v140" stroke-width="2.4"/><path d="M26 34 116 8 163 29" stroke-width="1.6"/></g></svg>'
}
