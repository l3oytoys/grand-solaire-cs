// A separate, durable preference per app. With no selection, follow the OS.
const appearance=(()=>{
 const system=matchMedia('(prefers-color-scheme: dark)')
 const root=document.documentElement
 const key='gs-atlas-APP_NAME-theme'
 let selection
 try{selection=localStorage.getItem(key)}catch{}
 const nextLabel=()=>root.dataset.theme==='dark'?'ใช้โหมดสว่าง':'ใช้โหมดมืด'
 function apply(){
  root.dataset.theme=selection||(system.matches?'dark':'light')
  for(const tag of document.querySelectorAll('meta[name=theme-color]'))tag.content=root.dataset.theme==='dark'?'#171719':'#ffffff'
  for(const el of document.querySelectorAll('.themeSwitch')){
   el.title=nextLabel();el.setAttribute('aria-label',nextLabel())
  }
 }
 function toggle(){
  selection=root.dataset.theme==='dark'?'light':'dark'
  try{localStorage.setItem(key,selection)}catch{}
  apply()
 }
 function control(){
  return '<button type="button" class="themeSwitch" title="'+nextLabel()+'" aria-label="'+nextLabel()+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path class=moon d="M20.8 13.8A9 9 0 0 1 10.2 3.2a9 9 0 1 0 10.6 10.6Z"/><g class=sun><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g></svg></button>'
 }
 apply()
 system.addEventListener('change',apply)
 document.addEventListener('click',e=>{
  if(!e.target.closest('.themeSwitch'))return
  toggle()
 })
 return {toggle,control}
})()
