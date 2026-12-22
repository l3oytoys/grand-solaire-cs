// A swipe is an optional shortcut. Every destination also has a labelled button.
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)')
function swipeArtwork(selector,navigate){
 let track=null
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest(selector)
  if(!e.isPrimary||e.button!==0||!el||e.target.closest('button')||document.querySelector('dialog[open]'))return
  track={el,id:e.pointerId,x:e.clientX,y:e.clientY,dx:0}
  el.setPointerCapture(e.pointerId)
 })
 document.addEventListener('pointermove',e=>{
  if(track?.id!==e.pointerId)return
  const dx=e.clientX-track.x
  track.dx=Math.abs(dx)>1.3*Math.abs(e.clientY-track.y)?dx:0
  if(!lowMotion.matches){track.el.style.transition='none';track.el.style.translate=Math.max(-58,Math.min(58,track.dx*.45))+'px'}
 })
 const finish=e=>{
  if(track?.id!==e.pointerId)return
  const {dx,el}=track;track=null
  el.style.transition='';el.style.translate=''
  if(e.type==='pointerup'&&Math.abs(dx)>62&&el.isConnected)navigate(dx<0?1:-1)
 }
 document.addEventListener('pointerup',finish)
 document.addEventListener('pointercancel',finish)
}
function askDecision(title,detail,label,back){
 const box=document.createElement('dialog')
 box.id='decision'
 box.setAttribute('aria-label',title)
 box.innerHTML='<h2></h2><p></p><form method="dialog" class=decisionButtons><button value="no" autofocus></button><button value="yes"></button></form>'
 box.querySelector('h2').textContent=title;box.querySelector('p').textContent=detail
 box.querySelectorAll('button').forEach((el,i)=>el.textContent=i?label:back)
 document.body.append(box)
 box.onclick=e=>{if(e.target===box&&outsidePanel(e,box))box.close()}
 return new Promise(resolve=>{
  box.onclose=()=>{box.remove();resolve(box.returnValue==='yes')}
  box.showModal()
 })
}
function outsidePanel(e,d){
 const b=d.getBoundingClientRect()
 return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom
}
