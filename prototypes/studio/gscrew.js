// Separate gs-crew design trial. Use crew.html's own actions and per-account IndexedDB queue.
let compact=true, deckRoom=''
const asmKey='gs-crew-sample-assembly'
let assembled={}
try{assembled=JSON.parse(localStorage.getItem(asmKey)||'{}')}catch{}
function trialPoint(u,i){
 const hit='hit:'+u.k+':'+i,s=hasTicket(u.k,i)?'x':u.st[i],q=Q.find(x=>x.k===u.k&&x.i===i&&x.tm===D.team.k)
 const part=assembled[u.k+'|'+i]&&s!=='1'&&s!=='x'
 const label=q?T('รอส่ง','Queued'):part?T('ประกอบไว้','Assembled'):stWord(s)
 const loc=jobIds(u,JOB).length>1?catOf(i,u):u.ty
 const code=q?(q.quick&&!q.attempted&&!q.sending&&(q.until>Date.now()||!navigator.onLine)?'fastundo:'+q.cid:hit):s==='x'||s==='1'?hit:'fastdone:'+u.k+':'+i
 const title=q?(code.startsWith('fastundo:')?T('ย้อนกลับ','Undo'):T('รอส่ง','Queued')):s==='x'?T('ดูงานแก้','View fix'):s==='1'?T('เสร็จแล้ว','Done'):T('เสร็จ','Done')
 const action=btn(code,(s==='x'||q?'':ic('done'))+title,'direct '+(q?'queued':s==='x'?'needs':s==='1'?'saved':'finish'),'aria-label="'+esc(title+' '+u.u+' '+loc)+'"')
 const camera=btn(q?hit:'fastnote:'+u.k+':'+i,ic('photo')+(compact?'':T('จด / รูป','Note / photo')),'flat camera','aria-label="'+esc(T('จดหรือถ่ายรูป ','Note or photo ')+u.u+' '+loc)+'"')
 if(compact)return '<div class="crewRow">'+btn(hit,'<span><b>'+esc(u.u)+'</b> <small>'+esc(loc)+'</small><small class="under '+(part?'lilac':s==='x'?'rust':s==='1'?'jade':'')+'">'+label+'</small></span>','flat labelRoom')+camera+action+'</div>'
 const tool=s==='x'||s==='1'||q?btn(hit,T('รายละเอียด','Details'),'plainAction'):btn('assembled:'+u.k+':'+i,part?T('ยกเลิกประกอบไว้','Undo assembly'):T('ประกอบไว้แล้ว','Assembled'),'plainAction')
 return '<section class="deckCard"><div class="engrave"><div class="between"><b>'+esc(catOf(i,u))+'</b><small>'+label+'</small></div>'+artwork(i)+'</div><div class="underArt"><h2>'+esc(jobName(i))+'</h2><small>'+T('ห้อง','Room')+' '+esc(u.u)+' · '+esc(u.ty)+'</small>'+action+'<div class="buttons2">'+tool+btn(hit,T('ปัญหา / ประวัติ','Issue / history'),'plainAction')+'</div>'+camera+'</div></section>'
}
function trialFloor(us){
 const rows=us.map(u=>[u,jobIds(u,JOB)]).filter(([,ids])=>ids.length)
 const total=rows.reduce((n,[,ids])=>n+ids.length,0),done=rows.reduce((n,[u,ids])=>n+ids.filter(i=>u.st[i]==='1').length,0)
 const title=btn('jobpick',esc(jobName(JOB))+' ⌄','jobHeading flat')
 const picker=btn('floorList',T('ชั้น ','Floor ')+F2+' ⌄','chooseF')
 const change=btn('flipDeck',ic(compact?'work':'chart')+T(compact?'ทีละห้อง':'ทั้งชั้น',compact?'Room':'Floor'),'swap flat')
 const top='<div class="crewPin"><div class="between">'+title+picker+'</div><div class="progressLine"><i style="width:'+100*done/(total||1)+'%"></i></div><div class="between fastTitle"><span>'+done+'/'+total+' '+T('จุดเสร็จ','done')+'</span>'+change+(compact?btn('ms2',T('หลายห้อง','Multiple'),'swap flat'):'')+'</div></div>'
 if(!rows.length)return top+'<p class="empty">'+T('ชั้นนี้ไม่มีรายการนี้ เลือกงานอื่น','Choose another job')+'</p>'
 if(!compact){
  let n=rows.findIndex(([u])=>u.k===deckRoom);if(n<0)n=Math.max(0,rows.findIndex(([u,ids])=>ids.some(i=>['-','w'].includes(u.st[i])&&!hasTicket(u.k,i)&&!assembled[u.k+'|'+i])))
  const [u,ids]=rows[n];deckRoom=u.k
  const nav='<div class="between oneNav">'+btn('slideRoom:'+rows[(n+rows.length-1)%rows.length][0].k,ic('back'),'circle','aria-label="ก่อนหน้า"')+btn('jroom:'+u.k,T('ห้อง ','Room ')+esc(u.u),'flat roomTitle')+btn('slideRoom:'+rows[(n+1)%rows.length][0].k,ic('right'),'circle','aria-label="ถัดไป"')+'</div>'
  return top+nav+'<div class="crewDeck">'+ids.map(i=>trialPoint(u,i)).join('')+'</div>'
 }
 return top+'<div class="compactList rapid">'+rows.map(([u,ids])=>'<article id="rapid-'+esc(u.k)+'" class="'+(u.k===LASTR?'last':'')+'">'+ids.map(i=>trialPoint(u,i)).join('')+'</article>').join('')+'</div>'+btn('job2:',T('ดูทุกงานในห้อง','All room jobs'),'wide gap')
}
function trialAssembly(b){
 const [,k,i]=b.dataset.act.split(':'),u=BY.get(k)
 if(!CW()||!u||!jobIds(u,JOB).includes(i)||qHas(k,i)||!['-','w'].includes(u.st[i]))return
 const key=k+'|'+i
 assembled[key]=!assembled[key]
 try{localStorage.setItem(asmKey,JSON.stringify(assembled))}catch{}
 render();say(T('ผลทดลองเฉพาะเครื่องนี้ · ไม่ส่งเข้า CS','Local demo only'))
}
