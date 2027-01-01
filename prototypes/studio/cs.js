const pages=[2,1,0,3,4,5],views=[[2,'log','ตรวจห้อง'],[1,'map','ผังชั้น'],[3,'case','ตามงาน'],[0,'home','สรุป']],alternatives=['ทีละจุด','ตามโซน'],routes={2:inspect,1:floorView,3:follow,0:dashboard,4:handover,5:activity}
function chooseRoom(r){R=r;F=ru().f;view(2)}
function goTask(r,i){R=r;F=ru().f;variant=0;view(2);focus=i;group=zone(i);render()}
function skip(i){
 const a=roomsLeft(ru())
 if(a.length===1&&a[0]===i)return sheet('ยังเหลือ 1 จุด','<p>เก็บจุดนี้ไว้ตรวจรอบหน้าได้</p>'+btn('ห้องถัดไป','chooseRoom('+floor()[(floor().indexOf(ru())+1)%floor().length].r+')','full primary gap'))
 focus=a.find(v=>v>i)??a[0]??-1;group='';render();toast('ข้ามไว้ · เหลือตรวจ '+a.length+' จุด')
}
const areas=x=>[...new Set(x.ids.map(zone))]
function zoneButtons(){
 const x=ru()
 return '<div class=zones>'+areas(x).map((v,j)=>{
 const a=x.ids.filter(i=>zone(i)===v),b=a.filter(i=>state(R,i)==='-')
 return btn(v+' <small>'+(b.length?'เหลือ '+b.length+' จุด':'ตรวจครบ ✓')+'</small>','selectZone('+j+')',group===v?'selected':'')
 }).join('')+'</div>'
}
function zones(){sheet('เลือกโซน · '+ru().u,zoneButtons())}
function selectZone(j){dlg.close();group=areas(ru())[j];const a=ru().ids.filter(i=>zone(i)===group);focus=a.find(i=>state(R,i)==='-')??a[0];render(true);scrollTo(0,0)}
function changeLog(){
 const a=ru().ids.filter(i=>notes(R,i).length)
 sheet('อัปเดตห้อง '+ru().u,(a.map(i=>pointRow(R,i)).join('')||'ยังไม่มีบันทึกเพิ่ม')+'<h3 class=space>ที่ยังไม่ได้ตรวจ</h3>'+roomsLeft(ru()).map(i=>pointRow(R,i)).join(''))
}
function inspect(){
 const x=ru(),a=roomsLeft(x),d=x.ids.length-a.length
 if(focus<0||!x.ids.includes(focus))focus=a[0]??-1
 const i=focus;group=group||zone(i<0?x.ids[0]:i)
 const top=pager(x,'เหลือ '+a.length+' จุด')+progress(d,x.ids.length)
 let body=''
 if(!variant)body=i<0?'<article class=empty><h2>ตรวจครบแล้ว</h2><p>มีงานแก้ '+x.ids.filter(k=>issue(state(R,k))).length+' จุด</p>'+btn('ห้องถัดไป','chooseRoom('+floor()[(floor().indexOf(x)+1)%floor().length].r+')','primary gap')+'</article>':card(R,i,true)
 else{
  const items=x.ids.filter(k=>zone(k)===group)
  body='<div class=line>'+btn(group+ic('down'),'zones()','jobtitle')+btn(pendingOnly?'ดูทุกจุด':'เฉพาะค้าง','pendingOnly=!pendingOnly;render()','inlinebtn white')+'</div><div class=rows>'+ (items.filter(k=>!pendingOnly||a.includes(k)).map(k=>{
   const pair=R+','+k,s=state(R,k)
   return '<div class="fieldline taskline">'+btn('<b>'+title(k)+'</b><small><i class="checkdot '+style(s)+'"></i>'+states[s]+'</small>','detailsFor('+pair+')','text')+icon('cam','edit('+pair+')','ถ่ายรูป '+title(k))+(s==='-'||s==='0'?btn('เสร็จ','record('+pair+',"1")','mark success'):btn('ดูจุดนี้','detailsFor('+pair+')','mark soft'))+'</div>'
  }).join('')||'<p class=empty>ตรวจโซนนี้ครบแล้ว</p>')+'</div>'+btn('โซนถัดไป '+ic('next'),'selectZone('+((areas(x).indexOf(group)+1)%areas(x).length)+')','full gap white')
 }
 const lower='<div class="line gap"><div class=counter>ตรวจแล้ว '+d+' / '+x.ids.length+'</div>'+btn(ic('list')+' เช็กลิสต์','checklist()','quiet')+btn('อัปเดต '+x.ids.filter(k=>notes(R,k).length).length,'changeLog()','gold quiet')+'</div>'
 return heading('ตรวจห้อง')+'<div class=shell>'+roomRail()+'<div class="boxBody checkHead">'+top+body+lower+'</div><div class=side><div class=panel><div class=line><h3>เช็กลิสต์ตามโซน</h3><small>'+d+'/'+x.ids.length+'</small></div>'+zoneButtons()+'</div>'+(i>=0?historyFor(R,i):recent())+'</div></div>'
}
function floorView(){
 if(!desk.matches)return mapPage()
 const v=floor(),x=ru(),list=v.filter(z=>[true,roomsLeft(z).length,z.ids.some(i=>issue(state(z.r,i))),ready(z)][filter])
 const cols=['หน้าห้อง / ทางเข้า','ห้องนั่งเล่น','ครัว','ห้องน้ำ 1','ห้องนอน 1','ระเบียง 1']
 const r=detailKey?.r??R,area=detailKey?.area||cols[0],target=rooms[r],ids=target.ids.filter(i=>zone(i)===area)
 const table='<div id=compare class=worktable><table class=compare><thead><tr><th>ห้อง</th>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+list.map(z=>'<tr class="'+(r===z.r?'active':'')+'"><td>'+btn(z.u,'chooseRoom('+z.r+')')+'</td>'+cols.map((c,l)=>{
  const a=z.ids.filter(i=>zone(i)===c),n=a.filter(i=>state(z.r,i)==='-').length,m=a.filter(i=>issue(state(z.r,i))).length
  return '<td>'+(a.length?btn(m?'แก้ '+m:n?'เหลือ '+n:'ตรวจครบ','selectCell('+z.r+','+l+')',(m?'sx':n?'su':'s1')+(z.r===r&&c===area?' sel':'')):'—')+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div>'
 return intro('เทียบห้องทั้งชั้น')+tabs(['ทั้งหมด '+v.length,'ตรวจไม่ครบ','แก้ / ติดขัด','เสร็จครบ'],filter,n=>'filter='+n+';detailKey=null;render()')+'<div class=deskCompare><div style="min-width:0">'+table+'<p class=bodyMore>ตารางแสดง 6 โซนหลัก · แตะเลขห้องเพื่อดูครบทุกโซน รวมตำแหน่งที่ 2 และ 3</p></div><div class=side><article><h2>ห้อง '+target.u+'</h2><small>'+area+'</small>'+ids.map(i=>pointRow(r,i)).join('')+btn('เปิดห้องนี้','chooseRoom('+r+')','full primary gap')+'</article></div></div>'
}
function selectCell(r,j){R=r;detailKey={r,area:['หน้าห้อง / ทางเข้า','ห้องนั่งเล่น','ครัว','ห้องน้ำ 1','ห้องนอน 1','ระเบียง 1'][j]};render()}
function follow(){return mobileFollow()}
function menu(){sheet('เครื่องมือ',action('search','ไปที่ห้อง','ค้นหาได้ทุกชั้น','find()')+action('building','เปลี่ยนชั้น','ชั้น '+F,'chooseFloor()')+action('cam','ถ่ายรูปก่อนจด','ห้อง '+ru().u,'quickPic()')+action('grid','รูปหน้างาน','ชั้น '+F,'gallery()')+action('key','ส่งมอบ','ลูกค้าและแฟ้มส่งนิติ','view(4)')+action('time','ประวัติ','ชั้น '+F,'view(5)')+action('print','พิมพ์',page===3?'ใบงานแก้':'ใบตรวจห้อง '+ru().u,page===3?'printIssues()':'printRoom()')+btn('ล้างผลทดลอง','resetDemo()','soft full gap')+'<p class=bodyMore>ข้อมูลจำลอง เก็บเฉพาะเครื่องนี้</p>')}
