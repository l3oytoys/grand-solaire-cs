"""Static gs-crew trial, replacing only the network boundary and the floor work view."""
import base64,json,re
from pathlib import Path
root=Path(__file__).resolve().parent
def build_crew(data,out):
 rows,names,tr=data
 items={}
 units=[]
 for u,f,t,ids,sts in rows:
  if f not in range(8,13):continue
  st={}
  for i,v in zip(ids,sts):
   if tr[i]!='fu':continue
   n,g=names[i].split(' · ')
   suffix=re.search(r' (\d+)$',g)
   g=re.sub(r' \d+$','',g)
   j=next((k for k,z in items.items() if z['g']==g and z['n']==n),str(i))
   items[j]=dict(i=j,n=n,g=g)
   key=j+'~'+suffix[1] if suffix and suffix[1]!='1' else j
   st[key]='w' if v in ('0','a') else v
  if st:units.append(dict(u=u,k='u'+u,f=f,ty=t,st=st))
 demo=(root/'mock.js').read_text().replace('/*SAMPLE*/',json.dumps([units,list(items.values())],ensure_ascii=False).replace('<','\\u003c'))
 p=root.parent.parent/'public'
 s=(p/'crew.html').read_text()
 s=re.sub('<link [^>]+>','',s)
 for f in list((p/'fonts').glob('*.woff2'))+list(p.glob('gs-logo*.png')):
  s=s.replace('/'+str(f.relative_to(p)).replace('ibmplexsansthai','plexthai'),'data:'+('font/woff2' if f.suffix=='.woff2' else 'image/png')+';base64,'+base64.b64encode(f.read_bytes()).decode())
 s=s[:s.index('async function call(')]+demo+s[s.index('const teamKey='):]
 s=s.replace('function live(){','function live(){return;').replace('gsCrewQ','gsCrewStudioQ').replace('gsCrewUI','gsCrewStudioUI').replace('<head>', '''<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src blob: data:">''')
 s=s.replace('</style>',(root/'gscrew.css').read_text()+'</style>',1)
 s=s.replace("if(JOB&&CW()&&!MS2)return strip2('f2',F2)+seg+jobGrid(us);","if(JOB&&CW()&&!MS2)return trialFloor(us);")
 s=s.replace("case 'fastnote':{","""case 'flipDeck':compact=!compact;if(!compact)deckRoom=LASTR||deckRoom;render();scrollTo(0,0);return;
 case 'assembled':return trialAssembly(b);
 case 'slideRoom':deckRoom=k;LASTR=k;render();scrollTo(0,0);return;
 case 'floorList':return show('choosefloor',T('เลือกชั้น','Choose floor'),teamName(),'<div class="picks">'+FLOORS.map(f=>btn('chooseF:'+f,T('ชั้น ','Floor ')+f,f===F2?'on':'')).join('')+'</div>','');
 case 'chooseF':close(sheet);setF2(k);deckRoom='';render();scrollTo(0,0);return;
 case 'fastnote':{""")
 s=s.replace('const paths={search:',"const paths={snap:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',search:")
 common=(root/'studio.js').read_text()
 art=common[common.index('function artwork('):common.index('function quickActions(')].replace('const t=title(i),g=zone(i)','const t=jobName(i)')
 s=s.replace('\nboot();',art+(root/'gscrew.js').read_text().replace("ic('photo')","ic('snap')")+'\nboot();')
 s=s.replace("if(!o)return;\n if(['sum','floor','log']", "if(!o)o={v:'floor',f:10,j:'22'};\n if(['sum','floor','log']")
 s=s.replace('gs-crew-sample-assembly','gs-crew-sample-assembly-2').replace("let assembled={}","let assembled={'u1002|22':true,'u1037|22~2':true}").replace("JSON.parse(localStorage.getItem(asmKey)||'{}')","JSON.parse(localStorage.getItem(asmKey))||assembled")
 s=s.replace("say(T('ผลทดลองเฉพาะเครื่องนี้ · ไม่ส่งเข้า CS','Local demo only'))","say(T('บันทึกในเครื่องนี้แล้ว','Saved on this device'))")
 (out/'gs-crew.html').write_text(s)
