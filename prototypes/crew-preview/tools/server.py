import os,sys,json,subprocess,threading,time,re,hashlib,gzip,urllib.parse,functools,secrets,shutil
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
os.umask(0o077)
base=Path(__file__).resolve().parent
web=base.parents[1]/'gs-design'
os.chdir(base)
os.environ.update(json.loads(Path('runtime.json').read_text())['env'])
keyfile=base/'people.json'
lock=threading.RLock()
refresh=threading.Lock()
permits=threading.Semaphore(5)
if not keyfile.exists():
 keyfile.write_text(json.dumps({'field':dict(name='ช่างเอก',level='team',low=10,high=10,work=['el'],see=[]),'site':dict(name='พี่ต้น',level='head',low=1,high=65,work=[],see=['*']),'paint':dict(name='ช่างบอย',level='team',low=4,high=4,work=['pa'],see=[])}))
def people():return json.loads(keyfile.read_text())
historyFile=base/'changes.json'
def changes():
 return json.loads(historyFile.read_text()) if historyFile.exists() else {}
def permitted(p):
 return bool(p.get('canRoute',p['level']=='head'))
def assigned(k,t,history):
 return history.get(k,{}).get('to',t)
def reclassify(o):
 with lock:
  a=people()
  p=a[o['user']]
  k=o['job']
  record=next((x for x in data['jobs'] if x[3]==k),None)
  if not record:raise ValueError()
  f=data['units'][record[0]][0]
  history=changes()
  t=assigned(k,record[2],history)
  if not (p['low']<=f<=p['high'] and t in visible(p)):raise ValueError()
  event=history.get(k,{'history':[]})
  if t!=o['from'] or len(event['history'])!=o['rev']:return False
  dest=o['to']
  if dest not in data['T'] or dest==t:raise ValueError()
  why=o.get('why','').strip()[:180]
  action=o['action']
  if action not in ['move','propose','reject']:raise ValueError()
  if action!='propose' and not permitted(p):raise ValueError()
  if action=='reject' and not event.get('pending'):raise ValueError()
  if action=='propose' and event.get('pending'):raise ValueError()
  if action=='move':event['to']=dest
  event['history'].append(dict(name=p['name'],old=t,new=dest,why=why,action=action,at=int(time.time()*1000)))
  event['pending']=dest if action=='propose' else ''
  history[k]=event
  temp=historyFile.with_suffix('.new')
  temp.write_text(json.dumps(history,ensure_ascii=False))
  os.replace(temp,historyFile)
  return True
def read_cache():
 global data,media
 data=json.loads((base/'cache.json').read_text())
 media={}
 for r,j,t,key,txt,photos,*rest in data['jobs']+data.get('logs',[]):
  if not isinstance(photos,list):continue
  for i,code in enumerate(photos):
   if isinstance(code,str) and re.fullmatch(r't_[A-Za-z0-9_-]{10,200}(\.[A-Za-z0-9_-]{10,200})?|p[0-9a-z]{6,40}',code):
    h=hashlib.sha256((key+'@'+code).encode()).hexdigest()[:24]
    media[h]=(code,data['units'][r][0],t,key)
    photos[i]=h
   else:photos[i]=None
read_cache()
def visible(p):
 return set(data['T']) if '*' in p['see'] else set(p['work']+p['see'])
def scoped(p):
 trades=visible(p)
 if not trades:raise ValueError()
 index={}
 units=[]
 skip=[i for i,t in enumerate(data['tr']) if t not in trades]
 for r,(f,num,s) in enumerate(data['units']):
  if not p['low']<=f<=p['high']:continue
  index[r]=len(units)
  if skip:
   chars=list(s)
   for i in skip:chars[i]='n'
   s=''.join(chars)
  units.append([f,num,s])
 def select(rows):
  return [[index[r],j,t,*rest] for r,j,t,*rest in rows if r in index and t in trades]
 history=changes()
 jobs=[]
 audit={}
 for r,j,orig,k,*rest in data['jobs']:
  if r not in index: continue
  t=assigned(k,orig,history)
  if t not in trades:continue
  jobs.append([index[r],j,t,k,*rest])
  if k in history:audit[k]=history[k]

 logs=select(data.get('logs',[]))
 keep={x[1] for x in jobs}|{i for i,t in enumerate(data['tr']) if t in trades}
 return dict(at=data['at'],canRoute=permitted(p),dest=data['T'],audit=audit,units=units,jobs=jobs,logs=logs,T={k:v for k,v in data['T'].items() if k in trades},names=[n if i in keep else '' for i,n in enumerate(data['names'])],tr=[t if t in trades else None for t in data['tr']],work=p['work'],allowReturn=p['level']=='head',low=p['low'],high=p['high'])
def reload_data():
 if not refresh.acquire(False):return False
 try:
  if time.time()-data['at']/1000 <20:return True
  if not (base/'.session').is_file():return False
  r=subprocess.run([sys.executable,'run.py'],timeout=105,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  if r.returncode:return False
  with lock:read_cache()
  return True
 except Exception:return False
 finally:refresh.release()
@functools.lru_cache(maxsize=180)
def fetch(kind,code):
 with permits:
  res=subprocess.run(['curl','-s','-f','--max-time','18','-b',str(base/'.session'),'https://cs.aehome.workers.dev/api/'+kind+'/'+code],capture_output=True)
 if res.returncode or not res.stdout.startswith((b'\xff\xd8',b'\x89PNG',b'RIFF')):raise ValueError()
 return res.stdout
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(web),**kw)
 def log_message(self,*a):pass
 def list_directory(self):return self.send_error(404)
 def end_headers(self):
  if self.path.startswith('/easy'):
   self.send_header('Cache-Control','private, no-store')
   self.send_header('Referrer-Policy','no-referrer')
   self.send_header('X-Content-Type-Options','nosniff')
   self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'")
  super().end_headers()
 def send(self,o,status=200,typ='application/json; charset=utf-8'):
  b=o if isinstance(o,bytes) else json.dumps(o,ensure_ascii=False,separators=(',',':')).encode()
  self.send_response(status)
  if 'gzip' in self.headers.get('accept-encoding','') and 'json' in typ and len(b)>500:
   b=gzip.compress(b,compresslevel=3);self.send_header('Content-Encoding','gzip')
  self.send_header('Content-Type',typ)
  self.send_header('Content-Length',str(len(b)))
  self.end_headers()
  self.wfile.write(b)
 def do_GET(self):
  u=urllib.parse.urlsplit(self.path)
  if not u.path.startswith('/easy/api/'):return super().do_GET()
  path=u.path[10:]
  if self.headers.get('Sec-Fetch-Site')=='cross-site':return self.send({},403)
  try:
   with lock:
    accounts=people()
    if path=='people':return self.send(dict(people=accounts,T=data['T'],floors=sorted({u[0] for u in data['units']})))
    p=accounts[urllib.parse.parse_qs(u.query)['id'][0]]
    if path=='jobs':return self.send(scoped(p))
    kind,h=path.split('/')
    if kind not in ('thumb','blob'):raise ValueError()
    code,f,t,key=media[h]
    t=assigned(key,t,changes())
    if not (p['low']<=f<=p['high'] and t in visible(p)):raise ValueError()
   b=fetch(kind,code)
   self.send(b,200,'image/jpeg' if b.startswith(b'\xff') else 'image/png' if b.startswith(b'\x89') else 'image/webp')
  except (KeyError,ValueError,IndexError):self.send({},404)
 def do_POST(self):
  if self.headers.get('X-GS-Preview')!='1' or self.headers.get('Sec-Fetch-Site')=='cross-site':return self.send({},403)
  if self.path=='/easy/api/refresh':return self.send({'ok':reload_data()})
  if self.path not in ('/easy/api/people','/easy/api/trade'):return self.send({},404)
  try:
   n=int(self.headers.get('Content-Length','0'))
   if not 0<n<4000:raise ValueError()
   p=json.loads(self.rfile.read(n))
   if self.path=='/easy/api/trade':
    return self.send({'ok':reclassify(p)})
   with lock:
    accounts=people()
    k=p.pop('key')
    if not k:k=secrets.token_hex(10)
    elif k not in accounts:raise ValueError()
    if p['level'] not in ('team','head') or not isinstance(p['name'],str) or not 0<len(p['name'].strip())<=36:raise ValueError()
    if not 1<=int(p['low'])<=int(p['high'])<=65:raise ValueError()
    if not set(p['work'])<=data['T'].keys() or not set(p['see'])<=set(data['T'])|{'*'} or not visible(p):raise ValueError()
    if p['level']=='team' and not p['work']:raise ValueError()
    accounts[k]=p
    new=keyfile.with_suffix('.new')
    new.write_text(json.dumps(accounts,ensure_ascii=False))
    os.replace(new,keyfile)
   return self.send({'ok':True,'key':k})
  except (ValueError,TypeError,KeyError):self.send({},400)
class Server(ThreadingHTTPServer):
 request_queue_size=64
Server(('127.0.0.1',int(sys.argv[1])),Handler).serve_forever()
