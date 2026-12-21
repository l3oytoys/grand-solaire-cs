"""Use the previous demo's synthetic building seed, emit two standalone review files."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,sys,json,re
p=Path(__file__).resolve().parent
with TemporaryDirectory() as tmp:
 file=Path(tmp)/'base.html'
 subprocess.run([sys.executable,p.parent/'site/build.py',sys.argv[1],file],check=True)
 src=file.read_text()
def cut(s,start,end,repl=''):
 a=s.index(start);b=s.index(end,a)
 return s[:a]+repl+s[b:]
def build():
 s=src
 logo=re.search('src="(data:image/png;base64,[^"]+)',s)[1]
 s=s.replace('gs-design-3','gs-cs-field-v2')
 s=s.replace('</style>',(p/'theme.css').read_text()+'</style>')
 s=cut(s,'function render(animate','const layout=')
 s=cut(s,'function inspect(){','function checklist()')
 s=cut(s,'function work(){','function matrix()')
 s=cut(s,'function change(m)','function tabs(')
 s=cut(s,'function menu(){','function resetDemo()')
 s=cut(s,'function toast(','function undo()')
 s=cut(s,'function goPoint(','function grid(')
 s=s.replace('function follow(){','function mobileFollow(){')
 s=s.replace("if(page===2&&r===R&&s!=='note'&&s!=='move'&&way===0)","if(page===2&&r===R&&s!=='note'&&s!=='move'&&focus===i)")
 s=s.replace('focus=left[0]??-1','focus=left.find(k=>k>i)??left[0]??-1')
 s=s.replace("function view(n){dlg.close();","function view(n){if(!pages.includes(n))return;dlg.close();detailKey=null;")
 s=s.replace("function record(r,i,s,n='',t='',p=''){","""function record(r,i,s,n='',t='',p=''){
 if(!rooms[r]?.ids.includes(i))return;
 """)
 s=s.replace('index();change(0)','index();view(start)')
 s=s.replace("mode=location.hash==='#crew'?1:0,page=mode?1:0,", "page=start,")
 s=s.replace('let R=roomNo(1001)', 'const mode=0,start=2;let R=roomNo(1001)')
 s=s.replace('Grand Solaire • หน้างาน','Grand Solaire · CS')
 extra=(p/'cs.js').read_text()
 from crew_build import build_crew
 start=s.index('=',s.index('const [data,names,tr]'))+1
 build_crew(json.loads(s[start:s.index('\n',start)]),Path(sys.argv[2]))
 s=cut(s,'function pickJob()','function issues()')
 s=s.replace("printWork=()=>printList(allJobs[J]+' ชั้น '+F,filtered()),","")
 s=s.replace("mode?'ช่าง':'CS'","'CS'")
 s=s.replace('index();render()\n</script>',(p/'studio.js').read_text().replace('LOGO_URL',logo)+'\n'+extra+'\ninit()\n</script>')
 out=Path(sys.argv[2])/'GS-CS.html'
 out.write_text(s)
build()
