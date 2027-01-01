// Count assembly for unfinished positions only. Preserve individual positions in multi-bathroom units.
let partsOnly=false
function assembledRows(rows){
 return rows.map(([u,ids])=>[u,ids.filter(i=>assembled[u.k+'|'+i]&&['-','w'].includes(u.st[i])&&!hasTicket(u.k,i))]).filter(([,ids])=>ids.length)
}
swipeArtwork('.deckCard .engrave',direction=>{
 const arrows=document.querySelectorAll('.oneNav .circle')
 arrows[direction>0?1:0]?.click()
})
let remainingOnly=false
function crewScope(kind){
 partsOnly=kind==='parts'&&!partsOnly
 remainingOnly=kind==='pending'&&!remainingOnly
 render();scrollTo(0,0)
}
function trialFloor(us){
 const allRows=us.map(u=>[u,jobIds(u,JOB)]).filter(([,ids])=>ids.length)
 const count=rows=>rows.reduce((n,[,ids])=>n+ids.length,0)
 const pending=allRows.map(([u,ids])=>[u,ids.filter(i=>u.st[i]!=='1'||hasTicket(u.k,i)||qHas(u.k,i))]).filter(([,ids])=>ids.length)
 const parts=assembledRows(pending),total=count(allRows),left=count(pending),done=total-left
 if(!parts.length)partsOnly=false
 const rows=partsOnly?parts:remainingOnly?pending:allRows
 const heading=btn('jobpick',esc(jobName(JOB))+' ⌄','jobHeading flat')
 const picker=btn('floorList',T('ชั้น ','Floor ')+F2+' ⌄','chooseF')
 const toggle=btn('flipDeck',ic(compact?'work':'chart')+T(compact?'ทีละห้อง':'ทั้งชั้น',compact?'Room':'Floor'),'swap flat')
 const tab=(act,t,selected)=>btn(act,t,selected?'chosen':'','aria-pressed="'+selected+'"')
 const tabs=compact?'<div class=workFilters>'+tab('allWork',T('ทั้งหมด','All'),!partsOnly&&!remainingOnly)+tab('remainingOnly',T('ยังไม่เสร็จ ','Open ')+left,remainingOnly)+(parts.length?tab('partsOnly',T('ประกอบไว้ ','Built ')+count(parts),partsOnly):'')+'</div>':''
 const multi=compact&&!partsOnly&&!remainingOnly?btn('ms2',T('เลือกหลายห้อง','Select rooms'),'swap flat'):''
 const meter='<div class=taskMeter><div class=between><span>'+allRows.length+T(' ห้อง',' rooms')+'</span><span>'+T('เสร็จแล้ว ','Done ')+done+' / '+total+T(' จุด',' items')+'</span></div><div class=progressLine><i style="width:'+100*done/(total||1)+'%"></i></div></div>'
 const top='<section class=crewPin><div class=jobIntro><div class=between>'+heading+picker+'</div>'+(compact?'<div class=jobArt>'+artwork(JOB)+'</div>':'')+meter+'</div>'+tabs+'<div class="between fastTitle">'+toggle+multi+'</div></section>'
 let body=''
 if(!rows.length)body='<p class=empty>'+(!total?T('ชั้นนี้ไม่มีรายการนี้ เลือกงานอื่น','Choose another job'):T('เสร็จครบทุกจุดแล้ว','All done'))+'</p>'
 else if(!compact){
  let n=rows.findIndex(([u])=>u.k===deckRoom)
  if(n<0)n=Math.max(0,rows.findIndex(([u,ids])=>ids.some(i=>['-','w'].includes(u.st[i])&&!hasTicket(u.k,i)&&!assembled[u.k+'|'+i])))
  const [u,ids]=rows[n];deckRoom=u.k
  const nav='<div class="between oneNav">'+btn('slideRoom:'+rows[(n+rows.length-1)%rows.length][0].k,ic('back'),'circle','aria-label="ก่อนหน้า"')+btn('jroom:'+u.k,T('ห้อง ','Room ')+esc(u.u),'flat roomTitle')+btn('slideRoom:'+rows[(n+1)%rows.length][0].k,ic('right'),'circle','aria-label="ถัดไป"')+'</div>'
  body=nav+'<div class="crewDeck">'+ids.map(i=>trialPoint(u,i)).join('')+'</div>'
 }else{
  body='<div class="compactList rapid">'+rows.map(([u,ids])=>'<article id="rapid-'+esc(u.k)+'" class="'+(u.k===LASTR?'last':'')+'">'+ids.map(i=>trialPoint(u,i)).join('')+'</article>').join('')+'</div>'+btn('job2:',T('ดูทุกงานในห้อง','All room jobs'),'wide gap')
 }
 return '<div class="teamBoard '+(compact?'floorMode':'singleMode')+'">'+top+'<div class=crewBody>'+body+'</div></div>'
}
