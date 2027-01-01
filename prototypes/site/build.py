"""Build a private offline design review with synthetic progress and no customer records."""
from pathlib import Path
import json,base64,sys,random
root=Path(__file__).resolve().parent
p=root.parent.parent/'public'
d=json.loads(Path(sys.argv[1]).read_text())
rng=random.Random(1028)
rooms=[]
for k,f,t,u,*_ in d['units']:
 ids=[i for i,s in enumerate(d['results'][k]) if s!='n']
 progress=max(.04,.94-(f-5)/65)
 st=''
 for i in ids:
  x=rng.random()
  s='1' if x<progress*.64 else 'x' if x<progress*.71 else 'a' if x<progress*.74 and d['tr'][i]=='fu' else '0' if x<progress else '-'
  if f==10 and i in [22,38]:s={'1001':'1','1002':'a','1003':'x','1004':'-','1037':'1' if i==22 else 'a'}.get(u,'0' if sum(map(ord,u))%5 else '1')
  if u=='1001' and i in [3,5,6,8,21,24,27,29,70,71,74,119]:s='-' if i!=5 else 'x'
  if u=='1001' and i<23 and i!=5:s='1'
  if u=='1001' and i in [23,25,26,27,28]:s='-'
  if u=='1001' and i==24:s='1'
  if u in ['1008','1011','1012','1018','1020','1022']:s='1'
  st+=s
 rooms.append([str(u),f,t,ids,st])
print(len(rooms),sum(len(r[3]) for r in rooms))
b64=lambda f:base64.b64encode(f.read_bytes()).decode()
css=''.join('@font-face{font-family:Plex;font-weight:%s;src:url(data:font/woff2;base64,%s)}'%(w,b64(p/f'fonts/ibmplexsansthai-{w}.woff2')) for w in [400,600,700])
css+='@font-face{font-family:DM;font-weight:100 900;src:url(data:font/woff2;base64,'+b64(p/'fonts/dmsans.woff2')+') ;unicode-range:U+0000-00FF}'
payload=json.dumps([rooms,d['names'],d['tr']],ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
Path(sys.argv[2]).write_text((root/'site.html').read_text().replace('/*FONTS*/',css).replace('LOGO64',b64(p/'gs-logo-gold.png')).replace('/*DATA*/',payload))
