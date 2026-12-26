const desk=matchMedia('(min-width:961px)')
let detailKey=null, variant=mode?1:0, pendingOnly=false, deskFilter=0
function init(){
 index()
 try{
  const mem=JSON.parse(localStorage.getItem(prefKey))
  if(mem&&rooms[mem.r]){
   R=mem.r;F=ru().f;variant=mem.variant===1?1:0
   if(mode&&allJobs[mem.job])J=mem.job
   if(ru().ids.includes(mem.i))focus=mem.i
  }
 }catch{}
 if(mode&&focus<0&&R===roomNo(1001))R=roomNo(1004)
 render();restore();desk.onchange=()=>render()
}
const prefKey=mode?'gs-tool-last':'gs-check-last'
function savePlace(){
 try{localStorage.setItem(prefKey,JSON.stringify({r:R,job:J,variant,i:focus}))}catch{}
}
function restore(){
 const el=$('room'+R)
 if(el&&el.getBoundingClientRect().top>innerHeight-140)el.scrollIntoView({block:'center'})
}
function toggleVariant(v){variant=v;filter=0;group='';render(true);scrollTo(0,0);restore()}
function toast(t,undo=false){
 clearTimeout(timer)
 $('msg').innerHTML='<div class="announce row" role=status><span>'+esc(t)+'</span>'+(undo?btn('ย้อนกลับ','undo()'):'')+'</div>'
 timer=setTimeout(()=>$('msg').innerHTML='',5000)
}
function setF(f){F=f;R=floor()[0].r;deskFilter=0;view(page)}
function openRoom(r){chooseRoom(r)}
function switcher(a,b){return '<div class=switcher>'+[a,b].map((t,i)=>btn(t,'toggleVariant('+i+')',i===variant?'chosen':'')).join('')+'</div>'}
function progress(n,d){return '<div class=liner><span style="width:'+Math.round(100*n/(d||1))+'%"></span></div>'}
function pager(x,extra){
 const list=floor(),j=list.indexOf(x)
 return '<div class=pager>'+icon('prev','chooseRoom('+list[(j+list.length-1)%list.length].r+')','ห้องก่อนหน้า')+'<div class=middle>'+btn('<b>ห้อง '+x.u+'</b>'+ic('down'),'find()','pick')+'<small>ชั้น '+F+'　·　'+esc(x.t)+'　·　'+extra+'</small></div>'+icon('next','chooseRoom('+list[(j+1)%list.length].r+')','ห้องถัดไป')+'</div>'
}
function floorPick(){return btn('ชั้น '+F+ic('down'),'chooseFloor()','white')}
function heading(t){return '<div class="line bread desk"><h1>'+t+'</h1><div class=row>'+floorPick()+btn(ic('search')+' ค้นหาห้อง','find()','white')+btn(ic('print')+' พิมพ์',mode?'printWork()':'printRoom()','white')+'</div></div>'}
function roomRail(){
 let list=floor()
 return '<aside id=rail class="panel railPanel fixed"><div class=line><h3>ห้องชั้น '+F+'</h3><small>'+list.length+' ห้อง</small></div><div class=rail>'+list.map(x=>{
 const ids=mode?x.ids.filter(i=>jobId(i)===J):x.ids, n=ids.filter(i=>state(x.r,i)!==(mode?'1':'-')).length
 const todo=mode?n:ids.length-n
 return btn('<div><b>'+x.u+'</b><small>'+x.t+'</small></div><small>'+(todo?(mode?'เหลือ ':'รอตรวจ ')+todo:ids.length?(mode?'เสร็จ':'ตรวจครบ'):'ไม่มีงาน')+'</small>','chooseRoom('+x.r+')',R===x.r?'selected':'')
 }).join('')+'</div></aside>'
}
function render(animate=false){
 const oldY=$('rail')?.scrollTop||0,sy=$('compare')?.scrollTop||0,sx=$('compare')?.scrollLeft||0
 document.body.classList.toggle('focusMobile',page===start)
 $('head').innerHTML='<div class=brand><img alt="" src="LOGO_URL"><div><strong>GRAND SOLAIRE</strong><small>'+(mode?'งานช่าง':'ตรวจห้อง')+' · ต้นแบบ</small></div></div><nav>'+views.map(([p,k,t])=>btn(ic(k)+t,'view('+p+')',page===p?'active':'')).join('')+btn(ic('more')+' เพิ่มเติม','menu()')+'</nav><div class=row>'+(page===start?switcher(...alternatives):icon('search','find()','ค้นหาห้อง'))+'</div>'
 app.innerHTML=routes[page]()+ (flag?'<p class=sx>พื้นที่เต็ม รูปและผลล่าสุดยังอยู่ในหน้านี้เท่านั้น</p>':'')
 if(animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)app.animate([{opacity:.5,transform:'translateY(6px)'},{opacity:1}],{duration:180})
 if($('rail')){
  const rail=$('rail');rail.scrollTop=oldY
  const curr=rail.querySelector('.selected')
  if(curr&&(curr.offsetTop<oldY||curr.offsetTop+curr.offsetHeight>oldY+rail.clientHeight))rail.scrollTop=curr.offsetTop-rail.clientHeight/2
 }
 if($('compare')){$('compare').scrollTo(sx,sy)}
 if(page===start)savePlace()
}
function historyFor(r,i){
 return '<div class=panel><div class=line><h3>ประวัติจุดนี้</h3>'+btn(ic('cam'),'edit('+r+','+i+')','round soft','เพิ่มรูป')+'</div>'+
 (notes(r,i).slice().reverse().map(eventCard).join('')||'<p class="dim gap">ยังไม่มีรูปหรือบันทึก</p>')+'</div>'
}
function artwork(i){
 const t=title(i),g=zone(i)
 let shape=''
 if(t.includes('อ่าง')||t.includes('ซิงค์')){
 shape='<path d="M66 80 151 45 228 73 141 111Z" fill="#fffdf7"/><path d="m66 80 75 31 87-38v9l-87 39-75-32Z" fill="#e8dfcb"/>'
 shape+='<path d="M71 91v49l69 31 82-37V85l-81 36z" fill="#eadfc9"/><path d="M141 121v50l81-37V85z" fill="#faf5ea"/><path d="m143 143 77-34m-52 14 25-11m-25 35 25-11"/>'
 for(let x=76;x<140;x+=6)shape+='<path d="M'+x+' '+(95+(x-76)*.43)+'v44" stroke="#b1976a" stroke-width=".8"/>'
 shape+='<path d="M104 79q0-14 40-16t41 15v8q-5 13-40 14-39-1-41-15Z" fill="#fffdf8"/><ellipse cx="144" cy="78" rx="40" ry="14" fill="#f8f2e5"/><ellipse cx="144" cy="78" rx="35" ry="10" fill="#e6dcc7"/><ellipse cx="144" cy="81" rx="5" ry="2"/><path d="M137 62V36q0-13 12-8l14 6v7l-14-5q-5-2-5 3v25l-7-2Z" fill="#c3a16c"/><path d="M130 44l16 6"/>'
 }else if(t.includes('โถ')){
 shape='<path d="m93 29 46-16 44 17v53l-46 19-44-19z" fill="#f6efe0"/><path d="m94 30 43 17 45-17m-45 17v42"/><path d="M102 86v39q0 36 55 33l19-9-8-29q36-9 35-35Z" fill="#e5d9bd"/><ellipse cx="151" cy="88" rx="53" ry="25" fill="#fffdf5"/><ellipse cx="151" cy="88" rx="37" ry="16"/><ellipse cx="137" cy="29" rx="9" ry="4"/>'
 }else if(/สายฉีด|ฝักบัว|ก๊อก/.test(t)){
 shape='<path d="M105 96v28c0 58 82 43 82-9V58M92 83h24v15H92zM172 18l23 5-5 39-11 1-3-29-14-2v-9z" fill="#f6ebd6"/><path d="M110 99v24c0 47 72 37 72-10V63M103 83V64h15M161 33l-11 21m17-18-8 23m13-19-5 17" stroke-dasharray="4 3"/>'
 }else if(/ประตู|หน้าต่าง|ตู้|กระจก/.test(t)){
 shape='<path d="M91 42l92-28 28 12v112l-93 31-27-15z" fill="#e9dec8"/><path d="M118 169V54l93-28v112z" fill="#fffcf4"/><path d="M92 42l26 12m47-14v112m-6-61v15m12-19v16M95 49v98M102 52v98M110 54v100"/>'
 }else{
 shape='<path d="M67 117V48l81-32 82 34v70l-78 37Z" fill="#f9f3e6"/><path d="M67 117l81-35 82 38-78 37z" fill="#e4d5b9"/><path d="M148 16v66m-44 20 81 39M105 133l82-34M83 55l45-18v35L83 91zM157 31l54 22v12l-54-21z" fill="#fff"/>'
 }
 return '<svg class="drawing fade" viewBox="0 0 290 182" aria-hidden="true"><g fill="none" stroke="#c9b18b" stroke-width=".7"><path d="M35 98 235 12M48 18l204 86M31 111l166 69M102 177l156-68M64 25v132M230 18v133" stroke-dasharray="3 4"/><path d="M43 80v60m-4-56 8-8m-8 68 8-8M246 74v60m-4-56 8-8m-8 68 8-8"/></g><ellipse cx="149" cy="151" rx="85" ry="12" fill="#ad8a4c" opacity=".09"/><g stroke="#80673f" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" fill="none">'+shape+'</g></svg>'
}
function quickActions(r,i,cs){
 const s=state(r,i),pair=r+','+i
 const left=cs?btn('ยังไม่ติดตั้ง','record('+pair+',"0")','white'):tr[i]==='fu'&&!issue(s)?btn(s==='a'?'บันทึกเพิ่ม':'ประกอบไว้แล้ว',s==='a'?'edit('+pair+')':'record('+pair+',"a")','white'):btn('จดบันทึก','edit('+pair+')','white')
 return '<div class=choiceZone>'+(!db.delivered.includes(r)?(s!=='1'?btn(ic('ok')+(issue(s)?'แก้เสร็จ':cs?'เสร็จ':'ติดตั้งเสร็จ'),'record('+pair+',"1")','cta full'):'')+
 '<div class=split>'+(s==='1'?btn('ดูประวัติ','detailsFor('+pair+')','white'):left)+btn(ic('fix')+(s==='1'?'เปิดกลับให้แก้':cs?'แจ้งแก้':'ติดขัด'),'edit('+pair+',"'+(cs||s==='1'?'x':'b')+'")','sx')+'</div>':'ส่งลูกค้าแล้ว')+
 '<div class=stripActions>'+btn(ic('cam')+' รูป / บันทึก','edit('+pair+')','gold')+btn(cs?'ข้ามไว้ '+ic('next'):'ห้องถัดไป '+ic('next'),cs?'skip('+i+')':'stepRoom(1)','quiet')+'</div></div>'
}
function card(r,i,cs){
 const x=rooms[r],s=state(r,i),h=notes(r,i),e=h.at(-1)
 return '<div class=bigCard><div class=display><div class=line>'+btn(zone(i)+ic('down'),cs?'zones()':'pickJob()','smallbtn')+tag(s)+'</div>'+artwork(i)+'</div>'+
 '<div class=subject><h1>'+title(i)+'</h1><div class=nudge>ห้อง '+x.u+'　·　ทีม'+trade[owner(r,i)]+'</div>'+
 (e&&e.n?btn(esc(e.n)+' '+ic('next'),'detailsFor('+r+','+i+')','gold full'):'')+quickActions(r,i,cs)+'</div></div>'
}
