import urllib.request,json,concurrent.futures
from pathlib import Path
root=Path('/workspace/mj-research')
def f(p):
 bv=p.name.split('.')[0]
 if bv=='BV1sS2hBVEPy':return
 d=json.loads(p.read_text())['data'];url=d['durl'][0]['url']
 req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/video/'+bv+'/'})
 try:
  with urllib.request.urlopen(req,timeout=30) as r,open(root/(bv+'.mp4'),'wb') as out:
   while b:=r.read(1024*1024):out.write(b)
  print(bv,'downloaded', (root/(bv+'.mp4')).stat().st_size,flush=True)
 except Exception as e:print(bv,type(e).__name__,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(f,root.glob('*.play.json')))
