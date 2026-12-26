const zonePaths=[
 'M4 21h16M6 21V3h12v18m-4-9h1',
 'M5 12V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M5 18v2m14-2v2M6 14v-2a2 2 0 1 0-4 0v4q0 2 2 2h16q2 0 2-2v-4a2 2 0 1 0-4 0v2Z',
 'M3 11h18v9H3zM3 6h7v5m4 0V6a2 2 0 1 1 4 0v1M7 11v9m8-9v9M4 4h5',
 'M2 12h20m-19 0 1 5q.3 2 3 2h10q2.7 0 3-2l1-5M7 19v2m10-2v2M5 12V6a3 3 0 0 1 6 0m-2 1h4',
 'M3 19V7m18 12v-5q0-2-3-2H3m0 5h18M6 12V9h5v3m3 0V9h4v3',
 'M3 21h18M6 21V4h12v17m-6 0V4M3 12h18M9 12v9m6-9v9',
 'M4 20V4h16v16H4zm8-16v16m-3-9v3m6-3v3'
]
function roomIcon(z){
 const k=['หน้าห้อง','ห้องนั่งเล่น','ครัว','ห้องน้ำ','ห้องนอน','ระเบียง'].findIndex(v=>z.startsWith(v))
 return '<span class=zoneIcon><svg class=ico viewBox="0 0 24 24" aria-hidden="true"><path d="'+zonePaths[k<0?6:k]+'"/></svg></span>'
}
let closingPanel
function dismissPanel(offset=0){
 if(!dlg.open||closingPanel)return
 const end=()=>{dlg.classList.remove('dismissing');dlg.style.transform='';dlg.close();closingPanel=null}
 if(lowMotion.matches)return end()
 dlg.classList.add('dismissing')
 closingPanel=dlg.animate([{transform:'translateY('+offset+'px)',opacity:1},{transform:'translateY('+(desk.matches?'26px':'100%')+')',opacity:0}],{duration:180,easing:'ease-in'})
 closingPanel.onfinish=end
}
function sheet(t,body,hint='',back=''){
 dlg.classList.remove('dismissing')
 closingPanel?.cancel();closingPanel=null;dlg.style.transform=''
 dlg.setAttribute('aria-labelledby','sheetTitle')
 dlg.innerHTML='<div class="line titleRow">'+(back?btn(ic('prev'),back,'panelPrev','กลับไปทุกพื้นที่'):'')+'<div><h2 id=sheetTitle>'+esc(t)+'</h2>'+(hint?'<small class=sheetLabel>'+esc(hint)+'</small>':'')+'</div>'+icon('close','dismissPanel()','ปิด')+'</div><div class=sheetContent>'+body+'</div>'
 if(!dlg.open)dlg.showModal()
 else dlg.querySelector('.round').focus({preventScroll:true})
 const head=dlg.querySelector('.titleRow')
 let drag
 head.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||closingPanel||e.target.closest('button'))return
  drag={y:e.clientY,at:performance.now(),id:e.pointerId,dy:0}
  head.setPointerCapture(e.pointerId)
 }
 head.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  drag.dy=Math.max(0,e.clientY-drag.y)
  if(!lowMotion.matches)dlg.style.transform='translateY('+drag.dy+'px)'
 }
 head.onpointerup=head.onpointercancel=e=>{
  if(drag?.id!==e.pointerId)return
  const {dy,at}=drag;drag=null
  if(e.type==='pointerup'&&(dy>90||dy>32&&dy/(performance.now()-at)>.5))return dismissPanel(dy)
  dlg.style.transform=''
  if(dy&&!lowMotion.matches)dlg.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:210,easing:'ease-out'})
 }
}
dlg.oncancel=e=>{e.preventDefault();dismissPanel()}
dlg.onclick=e=>{if(e.target===dlg&&outsidePanel(e,dlg))dismissPanel()}
dlg.addEventListener('close',()=>{closingPanel?.cancel();closingPanel=null;dlg.style.transform=''})
swipeArtwork('.inspectGrid .display',d=>{
 const list=sumList(floor()).items.map(y=>y.x.r).filter(r=>rooms[r].t)
 const r=d>0?list.find(r=>r>R):list.findLast(r=>r<R)
 if(r!=null)visit(r)
 else toast(d>0?'ถึงห้องสุดท้ายแล้ว':'ห้องแรกของรายการ')
})
function windowDrawing(){
 return '<svg class="drawing fade" viewBox="0 0 290 182" aria-hidden="true"><g stroke-linejoin="round" stroke-width="1.5" stroke="#956e3b" fill="none"><path stroke="#ddd0b8" d="M41 34h206M41 142h206M60 10v161M230 10v161"/><path d="M66 33 209 16l10 6v125L76 164l-10-6z" fill="#eadfc9"/><path d="M76 39 219 22v125L76 164z" fill="#fffdfa"/><path d="m83 46 61-7v107l-61 8zm69-8 60-7v107l-60 7z" fill="#eae7df"/><path d="M87 152V50l57-7m12 100V42l56-7M66 33l10 6M139 83v15m18-17v15"/><path stroke="#ffffff" stroke-width="3" d="m95 91 33-36m-28 50 25-27m42 42 35-40m-23 41 14-16"/></g></svg>'
}
