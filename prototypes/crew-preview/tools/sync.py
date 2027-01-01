import sys,json,datetime,subprocess,re
import datetime,collections
cols={'units_extra':'u f type of fu sale','r2':'b e','unit_meta':'type gone fu sale','cs_log':'k s d at v void','items_extra':'g th en tr at','issues':'k i st tr at ph t','settings':'list move names order inames hideg iord hide only cnt ord ids rep map'}
res=subprocess.run(['curl','--max-time','35','-sS','-f','-b','.session','https://cs.aehome.workers.dev/api/sync'],capture_output=True,check=True)
payload=json.loads(res.stdout)
docs=[]
notes=[]
for doc in payload['docs']:
 c=doc['col']
 if doc['del'] or c not in cols:continue
 if c=='settings' and doc['id'] not in ('groups','typeitems','hidden','trades'):continue
 if c=='issues' and doc['data'].get('st')!='open':
  x=doc['data']
  if x.get('st')=='note' and x.get('crew') and x.get('i')!=None:
   notes.append([x.get('k'),str(x.get('i')),x.get('at') or doc['at'],str(x.get('ev'))=='1',x.get('ph') or []])
  continue
 doc['d']=json.dumps({k:v for k,v in doc.pop('data').items() if k in cols[c].split()})
 docs.append(doc)
photo={}
for i,d in enumerate(docs):
 d['data']={k:v for k,v in json.loads(d.pop('d')).items() if v is not None}
 if d['col']=='cs_log' and d['data'].get('void'):d['data']['void']=True
 if d['col']=='issues':
  x=d['data']
  import hashlib
  key='j'+hashlib.sha256(d['id'].encode()).hexdigest()[:18]
  photo[key]=[x.pop('ph',[]),x.pop('t',''),x.get('at') or d['at']]
  d['id']=key
  x['t']=''
 d['del']=False
print(collections.Counter(d['col'] for d in docs))
now=datetime.datetime.now(datetime.timezone.utc)
seed=json.load(open('seed.json'))
keys={'u'+re.sub('[^0-9A-Za-z]+','-',x[0]) for x in seed}
extra={d['id'] for d in docs if d['col']=='units_extra'}
gone={d['id'] for d in docs if d['col']=='unit_meta' and d['data'].get('gone')}
shown=(keys|extra)-gone
print('seed,extra new,gone,shown,open in shown',len(keys),len(extra-keys),len(gone&(keys|extra)),len(shown),sum(d['col']=='issues' and d['data'].get('k') in shown for d in docs))
json.dump(dict(now=payload['now'],docs=docs),open('data.json','w'),ensure_ascii=False)


json.dump(photo,open('links.json','w'))

json.dump(notes,open('notes.json','w'))
