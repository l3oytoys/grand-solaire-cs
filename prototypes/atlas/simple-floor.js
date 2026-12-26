function restoreInstallations(markers){
 for(const [room,name,area,repeat,at] of markers){
  const unit=sampleUnits.find(u=>u.k===room)
  const job=sampleItems.find(j=>j.n===name&&j.g===area)
  if(!unit||!job)continue
  const i=job.i+(repeat==='1'?'':'~'+repeat)
  const id='installation-'+room+'-'+i+'-'+at
  if(!(i in unit.st)||crewStore.iss.some(n=>n.id===id))continue
  crewStore.iss.push({id,k:room,u:unit.u,i,at,st:'note',by:'ช่าง',t:'สถานะ: กำลังติดตั้ง',ph:[]})
 }
}
function inInstallation(u,i){
 return ['-','w'].includes(u.st[i])&&!hasTicket(u.k,i)&&(GO.has(u.k+'|'+i)||assembled[u.k+'|'+i])
}
// Review variant. The working list and its expanded point share the same floor, job and scroll.
let expandedRoom='', pickedPoint='', filterOpen=false, filterParts=false, floorDraft=null
function discardFloorDraft(){
 for(const p of floorDraft?.photos||[])if(p.url)URL.revokeObjectURL(p.url)
 floorDraft=null
}
function resetFloorSelection(){
 expandedRoom=pickedPoint=''
 discardFloorDraft()
}
function visiblePoints(u){
 return jobIds(u,JOB).filter(i=>{
  if(filterParts)return inInstallation(u,i)
  return !filterOpen||u.st[i]!=='1'||hasTicket(u.k,i)||qHas(u.k,i)
 })
}
function workLabel(u,i){
 if(qHas(u.k,i))return T('รอส่ง','Queued')
 if(hasTicket(u.k,i))return stWord('x')
 if(inInstallation(u,i))return T('กำลังติดตั้ง','Installing')
 return stWord(u.st[i])
}
function workPointButton(u,i){
 const q=Q.find(j=>j.k===u.k&&j.i===i&&j.tm===D.team.k)
 if(q?.quick&&!q.attempted&&!q.sending&&(q.until>Date.now()||!navigator.onLine))
  return btn('fastundo:'+q.cid,T('ย้อนกลับ','Undo'),'direct queued')
 if(!CW()||q||hasTicket(u.k,i)||!['w','-'].includes(u.st[i]))return ''
 return btn('fastdone:'+u.k+':'+i,ic('done')+T('เสร็จ','Done'),'direct finish','aria-label="'+esc(T('เสร็จ ห้อง ','Done, room ')+u.u+' '+catOf(i,u))+'"')
}
function floorEditor(u,i){
 const notes=NOTES.get(u.k+'|'+i)||[]
 const history=notes.map(v=>'<div class="floorNote"><b>'+esc(v.by)+'</b> · '+esc(date(v.at))+'<p>'+esc(v.t)+'</p>'+notePics(v)+(CW()&&v.me&&v.can?btn('changeFloorNote:'+v.id,T('แก้บันทึก','Edit note'),'textCtl'):'')+'</div>').join('')
 const f=floorDraft
 const can=CW()&&!qHas(u.k,i)
 let controls=''
 if(can&&f){
  const chips=f.photos.map((p,j)=>'<div class="floorPic">'+(p.id?thumb(p.id):'<img alt="" src="'+esc(p.url)+'">')+btn('dropFloorPic:'+j,'×','','aria-label="'+T('เอารูปออก','Remove photo')+'"')+'</div>').join('')
  controls='<label class="floorText">'+(f.kind==='p'?T('ปัญหาที่พบ','Problem found'):T('บันทึกหน้างาน','Site note'))+'<textarea id="floorText" rows="2" maxlength="440">'+esc(f.text)+'</textarea></label><div class="floorPics">'+chips+'</div><div class="inlineControls">'+(f.photos.length<8?'<label class="photoCtl">'+ic('snap')+T('เพิ่มรูป','Add photo')+'<input id="floorFile" type="file" accept="image/*" multiple></label>':'')+btn('saveFloorNote',T('บันทึก','Save'),'primary')+btn('cancelFloorNote',T('ยกเลิก','Cancel'),'textCtl')+'</div>'
 }else if(can){
  controls='<div class="inlineControls">'+btn('newFloorNote',ic('snap')+T('จด / รูป','Note / photo'))+
    (u.st[i]==='1'?btn('floorState:reopen',T('เปิดงานอีกครั้ง','Reopen')):
     hasTicket(u.k,i)||u.st[i]==='x'?btn('floorState:1',T('แก้เสร็จแล้ว','Fix complete')):(inInstallation(u,i)?'':btn('floorState:g',T('กำลังติดตั้ง','Installing'))))+
    (u.st[i]!=='1'?btn('floorProblem',T('แจ้งปัญหา','Report problem')):'')+'</div>'
 }
 return controls+(history?'<details class="pointHistory" '+(f?.id?'open':'')+'><summary>'+T('บันทึกและรูป','Notes and photos')+' · '+notes.length+'</summary>'+history+'</details>':'')
}
function roomLine(u,ids){
 const open=u.k===expandedRoom
 const selected=ids.includes(pickedPoint)?pickedPoint:ids[0]
 const done=ids.filter(i=>u.st[i]==='1').length
 const single=ids.length===1
 const sub=single?workLabel(u,ids[0]):T('เสร็จ ','Done ')+done+' / '+ids.length+T(' จุด',' points')
 const label='<span class="roomLead"><strong>'+esc(u.u)+'</strong><small>'+esc(u.ty)+'</small></span><span class="workStatus">'+esc(sub)+'</span>'
 const act=single?workPointButton(u,ids[0]):''
 const header='<div class="workLine">'+btn('expandFloorRoom:'+u.k,label,'roomToggle','aria-expanded="'+open+'"')+(act||btn('expandFloorRoom:'+u.k,open?T('ย่อ','Hide'):T('ดูงาน','View'),'look'))+'</div>'
 let body=''
 if(open){
  const tabs=ids.length>1?'<div class="pointTabs">'+ids.map(i=>btn('pickFloorPoint:'+i,esc(catOf(i,u)),selected===i?'chosen':'','aria-pressed="'+(selected===i)+'"')).join('')+'</div>':''
  body='<div class="workInset">'+tabs+'<div class="pointHead"><div><b>'+esc(jobName(selected))+'</b><small>'+esc(catOf(selected,u))+' · '+esc(workLabel(u,selected))+'</small></div>'+(!single?workPointButton(u,selected):'')+'</div>'+floorEditor(u,selected)+'</div>'
 }
 return '<article id="rapid-'+esc(u.k)+'" class="roomBand'+(open?' expanded':'')+'">'+header+body+'</article>'
}
function renderWorkFloor(){
 loadLast()
 if(!FLOORS.includes(F2))F2=FLOORS[0]
 const units=floorUnits(F2)
 const jobs=D.items.filter(x=>units.some(u=>jobIds(u,String(x.i)).length))
 if(!jobs.some(x=>String(x.i)===JOB))JOB=jobs.length?String(jobs[0].i):''
 const rows=units.map(u=>[u,visiblePoints(u)]).filter(([,ids])=>ids.length)
 if(expandedRoom){
  const current=rows.find(([u])=>u.k===expandedRoom)
  if(!current)resetFloorSelection()
  else if(!current[1].includes(pickedPoint)){discardFloorDraft();pickedPoint=current[1][0]}
 }
 const ids=units.flatMap(u=>jobIds(u,JOB).map(i=>[u,i]))
 const done=ids.filter(([u,i])=>u.st[i]==='1'&&!hasTicket(u.k,i)).length
 const hasParts=ids.some(([u,i])=>inInstallation(u,i))
 frame2()
 const main=$('main')
 main.className='workFloor'
 document.querySelector('#dock').innerHTML=''
 const select=(id,label,options)=>'<label>'+label+'<select id="'+id+'">'+options+'</select></label>'
 const more='<details class="floorMore"><summary>'+T('เครื่องมือ','Tools')+'</summary><div>'+btn('v2:sum',T('สรุปทีม','Team summary'))+btn('v2:log',T('ประวัติทีม','Team history'))+(CW()&&JOB?btn('ms2',T('เลือกหลายห้อง','Select rooms')):'')+'</div></details>'
 const header='<section class="floorControls"><div class="between"><h1>'+T('ผังชั้น','Floor')+'</h1>'+more+'</div><div class="floorSelects">'+select('workLevel',T('ชั้น','Floor'),FLOORS.map(f=>opt(f,f,F2)).join(''))+select('workJob',T('งาน','Job'),jobs.map(x=>opt(x.i,iN(x),JOB)).join(''))+'</div></section>'
 const filters='<div class="floorScopes">'+[['all',T('ทั้งหมด','All'),!filterOpen&&!filterParts],['left',T('ยังไม่เสร็จ','Open'),filterOpen],...(hasParts||filterParts?[['parts',T('กำลังติดตั้ง','Installing'),filterParts]]:[])].map(([key,label,on])=>btn('floorScope:'+key,label,on?'chosen':'','aria-pressed="'+on+'"')).join('')+'</div>'
 main.innerHTML=header+(MS2?jobGrid(units)+msBar2():filters+'<div class="between floorCount"><b>'+rows.length+T(' ห้อง',' rooms')+'</b><small>'+T('เสร็จ ','Done ')+done+' / '+ids.length+T(' จุด',' points')+'</small></div><div class="rapid floorList">'+(rows.map(([u,ids])=>roomLine(u,ids)).join('')||'<p class="empty">'+T('ไม่มีงานตามที่เลือก','No matching work')+'</p>')+'</div>')
 $('#workLevel').onchange=e=>{resetFloorSelection();filterParts=false;setF2(e.target.value);render();scrollTo(0,0)}
 $('#workJob').onchange=e=>{resetFloorSelection();filterParts=false;MS2=null;JOB=e.target.value;render();scrollTo(0,0)}
 if($('#floorText'))$('#floorText').oninput=e=>floorDraft.text=e.target.value
 if($('#floorFile'))$('#floorFile').onchange=e=>{
  for(const file of [...e.target.files].slice(0,8-floorDraft.photos.length))floorDraft.photos.push({file,url:URL.createObjectURL(file)})
  render()
 }
 lazy(main);qBar();saveLast()
}
async function floorAction(action,key){
 if(action==='floorScope'){resetFloorSelection();filterOpen=key==='left';filterParts=key==='parts';return render()}
 if(action==='expandFloorRoom'){
  const open=expandedRoom!==key
  resetFloorSelection()
  if(open){expandedRoom=LASTR=key;pickedPoint=visiblePoints(BY.get(key))[0]}
  return render()
 }
 const u=BY.get(expandedRoom),i=pickedPoint
 if(!u||!visiblePoints(u).includes(i))return
 if(action==='pickFloorPoint'){if(visiblePoints(u).includes(key)){discardFloorDraft();pickedPoint=key;render()}return}
 if(!CW()||qHas(u.k,i))return
 if(action==='newFloorNote'||action==='floorProblem')floorDraft={text:'',photos:[],kind:action==='floorProblem'?'p':'n'}
 if(action==='changeFloorNote'){
  const n=noteById(key)
  if(!n?.me||!n.can||n.k!==u.k||n.i!==i)return
  floorDraft={id:key,text:bodyOf(n.t),prefix:n.t.slice(0,n.t.length-bodyOf(n.t).length),photos:(n.ph||[]).map(id=>({id})),kind:n.v}
 }
 if(action==='dropFloorPic'){const [p]=floorDraft.photos.splice(+key,1);if(p?.url)URL.revokeObjectURL(p.url)}
 if(action==='cancelFloorNote')discardFloorDraft()
 if(action==='saveFloorNote'||action==='floorState'){
  if(busy)return
  const f=floorDraft
  if(action==='saveFloorNote'&&(!f||(!f.text.trim()&&!f.photos.length)))return say(T('ใส่ข้อความหรือรูปก่อนบันทึก','Add a note or photo first'))
  busy=true
  try{
   const ph=[]
   for(const p of f?.photos||[]){p.id??=(await call('POST','photo',await shrink(p.file),true)).id;ph.push(p.id)}
   const v=action==='floorState'?key:f.kind
   const t=v==='reopen'?T('เปิดงานอีกครั้ง','Reopened'):f?.text.trim()||''
   const result=f?.id?await call('POST','fix',{id:f.id,t:(f.prefix||'')+t,ph}):await call('POST','set',{k:u.k,i,v,t,ph,cid:cidNew()})
   if(result.st)u.st[i]=result.st
   if(result.iss){const old=noteById(result.iss.id);if(old)Object.assign(old,result.iss);else D.iss.push(result.iss)}
   tickets(result);index();discardFloorDraft();say(T('บันทึกแล้ว','Saved'))
  }catch{return say(T('บันทึกไม่ได้ ลองอีกครั้ง','Could not save. Try again'))}finally{busy=false}
 }
 render()
}
const inlineActions=new Set(['expandFloorRoom','pickFloorPoint','floorScope','newFloorNote','changeFloorNote','dropFloorPic','cancelFloorNote','saveFloorNote','floorState','floorProblem'])
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b)return
 const [a,k]=b.dataset.act.split(':')
 if(a==='print'&&view2==='floor'){PF=F2;PI=JOB}
 if(sheetKind==='find'&&view2==='floor'&&['room2','hit'].includes(a)){
  const u=BY.get(k)
  if(u?.ids.length){
   e.stopImmediatePropagation()
   close(sheet);resetFloorSelection();MS2=null;filterParts=filterOpen=false;setF2(u.f)
   pickedPoint=a==='hit'?b.dataset.act.split(':')[2]:jobIds(u,JOB)[0]||u.ids[0]
   JOB=bOf(pickedPoint);expandedRoom=LASTR=u.k;render()
   document.getElementById('rapid-'+u.k)?.scrollIntoView({block:'center'})
  }
 }
 if(inlineActions.has(a)){e.stopImmediatePropagation();if(!busy)floorAction(a,k).catch(()=>say(T('ทำรายการไม่ได้','Could not save')))}
},true)
