const [sampleUnits,sampleItems]=/*SAMPLE*/
const me={id:'studio-crew',name:'ทดลอง'},team={k:'fu',n:'เฟอร์นิเจอร์'},photos=new Map()
const crewStore={me,team,teams:[team],adm:false,can:{w:1},plans:{},live:[],items:sampleItems,units:sampleUnits,iss:[{id:'demo-fix',k:'u1003',u:'1003',i:'22',st:'open',t:'บานตู้เบียดขอบ',ph:[],at:Date.now(),by:'CS'}]}
try{Object.assign(crewStore,JSON.parse(localStorage.getItem('gs-trial-db')||'{}'))}catch{}
function rememberCrew(){try{localStorage.setItem('gs-trial-db',JSON.stringify({units:crewStore.units,iss:crewStore.iss}))}catch{say('พื้นที่เก็บในเครื่องเต็ม')}}
async function call(method,path,b){
 if(path==='session')return me
 if(path==='data')return structuredClone(crewStore)
 if(path==='photo'){
  const id=cidNew(),fr=new FileReader()
  const url=await new Promise((ok,fail)=>{fr.onload=()=>ok(fr.result);fr.onerror=fail;fr.readAsDataURL(b)})
  photos.set(id,b);try{localStorage.setItem('gs-sample-photo-'+id,url)}catch{}
  return {id}
 }
 if(path.startsWith('blob/')){
  const id=path.slice(5)
  if(photos.has(id))return new Response(photos.get(id))
  const u=localStorage.getItem('gs-sample-photo-'+id)
  if(u&&u.startsWith('data:image/'))return fetch(u)
  throw Error('no image')
 }
 if(path==='set'){
  const u=crewStore.units.find(x=>x.k===b.k),old=crewStore.iss.find(x=>x.id===b.cid)
  if(old)return {dup:true,iss:old}
  if(!u||!(b.i in u.st))throw Object.assign(Error(),{status:404})
  const before=u.st[b.i]
  if(b.quick&&['x','1'].includes(before))throw Object.assign(Error(),{status:412})
  const st=b.v==='1'?'1':b.v==='p'&&before==='-'?'w':before
  const closed=st==='1'&&b.v==='1'?crewStore.iss.filter(x=>x.k===b.k&&x.i===b.i&&x.st==='open'):[]
  for(const x of closed)x.st='closed'
  const iss={id:b.cid,i:b.i,k:b.k,u:u.u,at:Date.now(),t:(b.v==='1'?'สถานะ: เสร็จ\n':b.v==='p'?'แจ้งปัญหา\n':'')+b.t,st:'note',by:me.name,me:true,can:true,ph:b.ph,before,v:b.v}
  u.st[b.i]=st;crewStore.iss.push(iss);rememberCrew()
  return {st,iss,closed:closed.map(x=>x.id)}
 }
 if(path==='fix'){
  const iss=crewStore.iss.find(x=>x.id===b.id),u=crewStore.units.find(x=>x.k===iss.k)
  if(b.del){crewStore.iss=crewStore.iss.filter(x=>x!==iss);if(iss.v==='1')u.st[iss.i]=iss.before;rememberCrew();return {st:u.st[iss.i]}}
  Object.assign(iss,{t:b.t,ph:b.ph});rememberCrew();return {iss}
 }
 throw Error('This operation needs the live service')
}
