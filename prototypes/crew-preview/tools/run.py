import os,sys,json,re,time,subprocess
from pathlib import Path
os.umask(0o077)
os.chdir(Path(__file__).parent)
cfg=json.loads(Path('runtime.json').read_text())
os.environ.update(cfg['env'])
subprocess.run([sys.executable,'sync.py'],check=True,stdout=subprocess.DEVNULL)
env=os.environ.copy()
env.pop('CLOUDFLARE_API_TOKEN',None)
subprocess.run([cfg['node'],'convert.cjs'],env=env,check=True,stdout=subprocess.DEVNULL,timeout=60)

d=json.load(open('snapshot.json'))
photos=json.load(open('links.json'))
T={'el':'ไฟฟ้า','ti':'ปูน / กระเบื้อง','pa':'สี','fu':'เฟอร์นิเจอร์ / บิลท์อิน','al':'อะลูมิเนียม / กระจก','pl':'ประปา / สุขภัณฑ์','ce':'ฝ้า','ac':'แอร์','do':'ประตู / ไม้','st':'หิน','ot':'อื่น ๆ'}
data=dict(at=d['at'],tr=d['tr'],names=d['names'],T=T,units=[],jobs=[])
for i,u in enumerate(d['units']):
 data['units'].append([int(u[1]),str(u[3]),d['results'][u[0]]])
for r,j,t,a,k,idx in d['issues']:
 assert idx in photos and t in T
 if j<0:
  data['names'].append({'10':'ฝ้า','14':'หน้าต่าง'}.get(k,'งานแก้ในห้อง'))
  j=len(data['names'])-1
 ph,txt,stamp=photos[idx]
 txt=re.sub(r'(?<!\d)0\d[\d -]{7,12}\d(?!\d)','[เบอร์โทร]',txt or '')
 data['jobs'].append([r,j,t,idx,txt,ph or [],stamp])
assert len(data['jobs'])==len(photos)
data['logs']=[]
for key,job,at,done,ph in sorted(json.load(open('notes.json')),key=lambda n:-n[2]):
 if key not in d['roomKeys'] or job not in d['keys']:continue
 j=d['keys'].index(job)
 data['logs'].append([d['roomKeys'].index(key),j,d['tr'][j],'log'+str(len(data['logs'])),done,ph,at])
Path('cache.new').write_text(json.dumps(data,ensure_ascii=False))
os.replace('cache.new','cache.json')
print('Loaded',len(data['units']),len(data['jobs']))
