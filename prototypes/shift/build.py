import sys,json,random,base64,csv,collections
from pathlib import Path
here=Path(__file__).resolve().parent
out=Path(sys.argv[2])
d=json.loads(Path(sys.argv[1]).read_text())
rooms=[(u,t,d['results'][k]) for k,f,t,u,*_ in d['units'] if f==10]
rng=random.Random(210)
names=d['names']
cells=[]
for i,n in enumerate(names):
 vals=[s[i] for u,t,s in rooms if s[i]!='n']
 rng.shuffle(vals)
 for u,t,s in rooms:
  if s[i]!='n':cells.append(dict(u=u,i=i,s=vals.pop()))
assert len(rooms)==53 and len(cells)==2795
cells.sort(key=lambda a:(a['u'],a['i']))
events=[]
def event(minute,c,who,result,note='',team='',photo=False):
 events.append(dict(m=minute,u=c['u'],i=c['i'],who=who,r=result,n=note,t=team,p=photo))
# Two inspectors split the corridor. Cases are synthetic, timestamps are scenario parameters.
for j,(u,t,s) in enumerate(rooms):
 row=[c for c in cells if c['u']==u]
 start=495+(j%27)*14
 who='CS ก' if j<27 else 'CS ข'
 if j in [6,34,49]:
  event(start,dict(u=u,i=-1),who,'skip','ห้องล็อก')
  continue
 for z,c in enumerate(c for c in row if c['s']=='-' and c['i'] not in [22,38]):
  if j%9==2 and z==0:
   event(start,c,who,'skip','ยังทดสอบไม่ได้')
  elif (j+z)%5==0:
   event(start+z,c,who,'x','ผิวเป็นรอย','ทีมติดตั้ง',True)
  else:event(start+z,c,who,'1' if (j+z)%3 else '0')
for j,c in enumerate(c for c in cells if c['i'] in (22,38)):
 u=c['u']
 if u in ['1007','1035','1050']:event(505+j*6,c,'ทีมเฟอร์ฯ','b','ห้องล็อก','โฟร์แมน')
 elif j%8==1 or (u=='1037' and c['i']==38):event(505+j*6,c,'ทีมเฟอร์ฯ','a','รอกระจก')
 elif j%11==4 and u!='1037':event(505+j*6,c,'ทีมเฟอร์ฯ','b','ของไม่ครบ','ทีมเฟอร์ฯ',True)
 else:event(505+j*6,c,'ทีมเฟอร์ฯ','1')
for j,c in enumerate([c for c in cells if c['i']==5 and c['s']=='x'][:9]):
 event(715+j*5,c,'ทีมกระจก','1','เปลี่ยนกระจกแล้ว')
# One continuous case, with the same evidence preserved across teams.
c=next(c for c in cells if c['u']=='1001' and c['i']==5)
for e in list(events):
 if e['u']=='1001' and e['i']==5:events.remove(e)
event(515,c,'CS ก','x','ผนังข้างวงกบเป็นรอย','ทีมปูน',True)
event(620,c,'โฟร์แมน','move','ผิวปูนเรียบแล้ว ต้องแต้มสี','ทีมสี')
event(810,c,'ทีมสี','1','แต้มสีแล้ว','ทีมสี',True)
event(937,c,'CS ข','x','ยังเห็นรอยใต้สวิตช์','ทีมสี',True)
events.sort(key=lambda e:e['m'])
def clock(m):return '%02d:%02d'%divmod(m,60)
with (out/'GS-Shift.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['เวลาจำลอง','ผู้ลงผล','ห้อง','รายการ','ผล','หมายเหตุ','ส่งต่อ','รูปจำลอง'])
 for e in events:w.writerow([clock(e['m']),e['who'],e['u'],names[e['i']] if e['i']>=0 else 'ทั้งห้อง',dict(zip('10xab','เสร็จ ยังไม่ติดตั้ง แก้ ประกอบไว้ ติดขัด'.split()),skip='ข้าม',move='เปลี่ยนทีม')[e['r']],e['n'],e['t'],int(e['p'])])
print(len(events),collections.Counter(e['who'] for e in events),sum(e['p'] for e in events),collections.Counter(e['r'] for e in events if e['who']=='ทีมเฟอร์ฯ'))
print([(e['u'],e['r']) for e in events if e['u']=='1037' and e['who']=='ทีมเฟอร์ฯ'])
p=here.parent.parent/'public'
b64=lambda file:base64.b64encode(file.read_bytes()).decode()
css=''.join('@font-face{font-family:plex;font-weight:%s;src:url(data:font/woff2;base64,%s)}'%(w,b64(p/f'fonts/ibmplexsansthai-{w}.woff2')) for w in [400,600,700])
payload=[dict((u,t) for u,t,s in rooms),names,cells,events]
(out/'GS-Shift.html').write_text((here/'template.html').read_text().replace('/*DB*/',json.dumps(payload,ensure_ascii=False).replace('<','\\u003c')).replace('/*FONT*/',css).replace('LOGO64',b64(p/'gs-logo-gold.png')))
