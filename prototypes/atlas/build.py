"""Review-only build. Input is a private export from the CS itemCols/tyOk/sOf projection."""
import json,sys,subprocess,datetime,re
from pathlib import Path
from tempfile import TemporaryDirectory
p=Path(__file__).resolve().parent
studio=p.parent/'studio'
sys.path.insert(0,str(studio))
from crew_build import build_crew
source,out=Path(sys.argv[1]),Path(sys.argv[2])
d=json.loads(source.read_text())
stamp=datetime.datetime.fromtimestamp(d['at']/1000,datetime.timezone(datetime.timedelta(hours=7)))
version='atlas-'+str(d['at'])
dump=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
rows=[]
assert len(d['names'])==len(d['tr'])
for k,f,t,u,*_ in d['units']:
 assert re.fullmatch(r'[A-Za-z0-9 ._/-]+',str(u)) and re.fullmatch(r'[A-Za-z0-9 ._/-]*',t)
 st=d['results'][k]
 assert len(st)==len(d['names']) and set(st)<=set('10-xn')
 ids=[i for i,s in enumerate(st) if s!='n']
 rows.append([str(u),f,t,ids,st.replace('n','')])
assert len({r[0] for r in rows})==len(rows)
owned={}
for r,i,team,*_ in d['issues']:
 if i in rows[r][3] and rows[r][4][rows[r][3].index(i)]=='x' and team in d['tr']:
  owned[str(r)+'/'+str(i)]=team
assert all(not re.search('[<>&]',n) for n in d['names'])
data=[rows,d['names'],d['tr']]
with TemporaryDirectory() as tmp:
 subprocess.run([sys.executable,'-B',studio/'build.py',source,tmp],check=True)
 s=(Path(tmp)/'GS-CS.html').read_text()
def cut(start,end,repl=''):
 global s
 a=s.index(start);b=s.index(end,a)
 s=s[:a]+repl+s[b:]
cut('const [data,names,tr]', '\n', 'const [data,names,tr]='+dump(data))
cut('const seed=', 'let db=seed()', 'const assigned='+dump(owned)+'\nconst seed=()=>({events:[],delivered:[],niti:false})\n')
motion=(p/'motion.js').read_text()
skin=(p/'surfaces.css').read_text()+(p/'workspace.css').read_text()
theme=(p/'theme.js').read_text()
s=s.replace('</style>','</style><script>'+theme.replace('APP_NAME','cs')+'</script>',1)
s=s.replace("+(page===start?switcher(...alternatives)", "+appearance.control()+(page===start?switcher(...alternatives)")
cut('function sheet(t,body)', 'function find()', motion+(p/'panels.js').read_text())
cut('const pages=', 'function menu(){',(p/'atlas.js').read_text()+'\n')
s=s.replace("function setF(f){F=f;", "function setF(f){if(page===0||page===1)return switchFloor(f);if(page===2)return toLevel(f);F=f;")
s=s.replace('if(page===start)savePlace()', 'if(page===start)savePlace();if(page===0||page===1)alignRail()')
cut('function dashboard()', 'function action(')
cut('function allFloors()', 'function grid(')
cut('function grid(', 'function pointRow(')
s=s.replace("?.t||tr[i]", "?.t||assigned[key(r,i)]||tr[i]").replace('gs-cs-field-v2',version).replace('gs-check-last',version+'-pos')
s=s.replace("events.length>3","events.length>0").replace('index();view(start)','index();localStorage.removeItem(prefKey);location.reload()')
s=s.replace("page=start,", "page=0,").replace("switcher(...alternatives)","icon('print','printRoom()','พิมพ์ใบตรวจ')")
s=s.replace("if(!rooms[r]?.ids.includes(i))return;","if(!rooms[r]?.t||!rooms[r].ids.includes(i))return toast('ตรวจไทป์และรายการก่อนลงผล');")
s=s.replace("function artwork(i){","function artwork(i){if(title(i).includes('ล็อกดิจิตอล'))return lockDrawing();if(title(i).includes('หน้าต่าง'))return windowDrawing();")
s=s.replace("page===start?icon('print','printRoom()','พิมพ์ใบตรวจ'):icon('search','find()','ค้นหาห้อง')", "page===start?icon('print','printRoom()','พิมพ์ใบตรวจ'):icon('time','view(5)','ประวัติการทดลอง')")
s=s.replace("งานแก้และติดขัด","งานแก้").replace("แก้ / ติดขัด (จุด)","ต้องแก้ (จุด)")
s=s.replace('const left=roomsLeft(ru());focus=', 'const left=openPoints();focus=')
s=s.replace("btn('ติดขัด','edit('+k+',\"b\")','s0')","''").replace("['note','x','b',","['note','x',")
s=s.replace("['ทั้งหมด','ติดขัด','มีรูป','มีบันทึก']","['ทั้งหมด','มีรูป','มีบันทึก']").replace("[true,c.s==='b',notes","[true,notes")
s=s.replace('ข้อมูลจำลอง','สำเนา • ทดลองในเครื่อง').replace('ตรวจห้อง\')+\' · ต้นแบบ','CS\')+\' · ทดลอง').replace('ยังไม่ติดตั้ง','รอติดตั้ง')
s=s.replace("function resetDemo(){if(confirm('ล้างผลและรูปที่ทดลองทั้งหมด?'))", "async function resetDemo(){if(await askDecision('ล้างผลทดลอง?', 'ลบรูปและบันทึกที่ทดลองในเครื่องนี้ แล้วกลับไปใช้สำเนาเดิม','ล้างผล','ยกเลิก'))")
s=s.replace("function deliver(r){if(ready(rooms[r])&&confirm('จำลองส่งมอบห้อง '+rooms[r].u+' ให้ลูกค้า?'))", "async function deliver(r){if(ready(rooms[r])&&await askDecision('ส่งมอบห้อง '+rooms[r].u+'?', 'บันทึกการส่งมอบเฉพาะในตัวอย่างนี้','ส่งมอบ','ยกเลิก'))")
s=s.replace('</style>',(p/'atlas.css').read_text()+skin+'</style>',1).replace('STAMP',stamp.strftime('%d/%m/%Y · %H:%M'))
s=s.replace('<meta charset=utf-8>',"""<meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src blob: data:">""")
def interaction_styles(page):
 # Scope the original templates to their own layer. Drop inherited pointer rules
 # here so desktop emulation on touch devices cannot leave a sticky highlight.
 start=page.index('<style>')+len('<style>')
 end=page.index('</style>',start)
 base=page[start:end]
 for rule in (
  'button:hover{filter:brightness(.96);box-shadow:0 1px 4px #102c4116}',
  '.compare tr:hover td{background:#faf9f6}',
  '@media(hover:hover){.room:hover,button:hover:not(:disabled),a.link:hover{box-shadow:0 0 0 2px #a8885b55}}',
  'button:active{transform:scale(.96)}','button:active{transform:scale(.98)}',
  '.v2 button:active:not(:disabled),:root:has(.v2) #sheet button:active:not(:disabled){transform:scale(.95)}',
 ):base=base.replace(rule,'')
 return page[:start]+'@layer screens {\n'+base+'\n}\n'+(p/'interactions.css').read_text()+page[end:]

(out/'GS-Project.html').write_text(interaction_styles(s))
# Project only furniture on the selected sample floors. Never include another team's issues.
crew=[]
for r,(u,f,t,ids,st) in enumerate(rows):
 if f not in range(8,13):continue
 vals=[(i,v) for i,v in zip(ids,st) if d['tr'][i]=='fu' and (v!='x' or owned.get(f'{r}/{i}')=='fu')]
 crew.append([u,f,t,[i for i,v in vals],''.join(v for i,v in vals)])
with TemporaryDirectory() as tmp:
 build_crew([crew,d['names'],d['tr']],Path(tmp))
 c=(Path(tmp)/'gs-crew.html').read_text()
cutat=c.index("iss:[{id:'demo-fix'")
c=c[:cutat]+"""iss:sampleUnits.flatMap(u=>Object.keys(u.st).filter(i=>u.st[i]==='x').map(i=>({id:u.k+'-'+i,k:u.k,u:u.u,i,st:'open',t:'ดูจุดที่ต้องแก้หน้างาน',ph:[],at:"""+str(d['at'])+""",by:'CS'})))}"""+c[c.index('\n',cutat):]
c=c.replace("{'u1002|22':true,'u1037|22~2':true}",'{}').replace('gs-trial-db',version+'-crew').replace('gsCrewStudio',version+'-crew').replace('gs-crew-sample-assembly-2',version+'-asm')
c=c.replace('ยังไม่ติดตั้ง','รอติดตั้ง').replace('ต้องแก้ไข','ต้องแก้')
c=c.replace("case 'flipDeck':", '''case 'partsOnly':return crewScope('parts');
 case 'remainingOnly':return crewScope('pending');
 case 'allWork':return crewScope('all');
 case 'flipDeck':partsOnly=remainingOnly=false;''')
c=c[:c.index('function trialFloor(us){')]+motion+(p/'crew.js').read_text()+c[c.index('function trialAssembly(b)'): ]
c=c.replace("if(!confirm(`${T('ตั้งเป็นเสร็จ','Set done:')} ${jobName(JOB)} ${MS2.size} ${T('ห้อง?','rooms?')}`))", "if(!await askDecision(T('ยืนยันงานเสร็จ','Confirm completion'),jobName(JOB)+' · '+MS2.size+T(' ห้อง',' rooms'),T('เสร็จ','Done'),T('ยกเลิก','Cancel')))")

c=c[:c.index('const themeKey=')]+theme.replace('APP_NAME','crew')+c[c.index('// ---- server'):]
c=c[:c.index("case 'night':")]+"case 'night':appearance.toggle();if(sheetKind==='menu')menu();return;"+c[c.index('\n',c.index("case 'night':")):]
c=c.replace("$('.tools').innerHTML=icon('find'", "$('.tools').innerHTML=appearance.control()+icon('find'")
c=c.replace('</style>', (p/'crew.css').read_text()+skin+'</style>',1)
(out/'gs-crew-field.html').write_text(interaction_styles(c))

# Alternative floor view for owner review. Retain the previous review file for comparison.
simple = c.replace('function render2(){', 'function render2(){if(view2==="floor")return renderWorkFloor();')
simple = simple.replace("if(['sum','floor','log'].includes(o.v))view2=o.v;", "")
simple = simple.replace("let view2='sum'", "let view2='floor'")
simple = simple.replace("view2=sessionStorage.getItem('gsCrewView2')||'sum'", "view2='floor'")
simple = simple.replace("loadLast();frame2();", "loadLast();frame2();$('main').classList.remove('workFloor');")
simple = simple.replace("view2!=='sum')go2('sum')", "view2!=='floor')go2('floor')")
simple = simple.replace("if(b.quick&&", """if(b.v==='reopen' && before!=='1')throw Object.assign(Error(),{status:412})
  if(b.quick&&""").replace("const st=b.v==='1'?", "const st=b.v==='reopen'?'w':b.v==='1'?")
# A private snapshot may include active installation markers from the crew history.
# Match the real item to the exact catalog position, then to the preview's grouped job.
positions={str(key):idx for idx,key in enumerate(d['keys'])}
markers=[]
for k,item,at in d.get('installationNotes',[]):
 idx=positions.get(str(item))
 if idx is None or d['tr'][idx]!='fu':continue
 name,area=d['names'][idx].split(' · ')
 suffix=re.search(r' (\d+)$',area)
 markers.append([k,name,re.sub(r' \d+$','',area),suffix[1] if suffix else '1',at])
simple=simple.replace('function rememberCrew(){', 'restoreInstallations('+dump(markers)+');\nfunction rememberCrew(){')
simple=simple.replace("b.v==='p'?'แจ้งปัญหา", "b.v==='g'?'สถานะ: กำลังติดตั้ง\\n':b.v==='p'?'แจ้งปัญหา")
simple = simple.replace('boot();', (p/'simple-floor.js').read_text()+'\nboot();')
simple = simple.replace('</style>', (p/'simple-floor.css').read_text()+'</style>', 1)
(out/'gs-crew-simple.html').write_text(interaction_styles(simple))
