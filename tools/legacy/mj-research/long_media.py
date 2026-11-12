import json,urllib.request,concurrent.futures
from pathlib import Path
root=Path('/workspace/mj-research');bv='BV1sS2hBVEPy'
def get(u,p):
 if u.startswith('//'):u='https:'+u
 if u.startswith('http:'):u='https:'+u[5:]
 req=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Referer':f'https://www.bilibili.com/video/{bv}/'})
 try:
  with urllib.request.urlopen(req,timeout=30) as r,open(p,'wb') as out:
   while b:=r.read(1024*1024):out.write(b)
  print(p.name,p.stat().st_size,flush=True)
 except Exception as e:print(p.name,type(e).__name__,str(e),flush=True)
s=json.loads((root/(bv+'.shot.json')).read_text())['data']
tasks=[(u,root/f'{bv}-sprite-{i}.jpg') for i,u in enumerate(s['image'])]
a=json.loads((root/(bv+'.dash.json')).read_text())['data']['dash']['audio'][0]
tasks.append((a['baseUrl'],root/(bv+'.m4a')))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:list(ex.map(lambda t:get(*t),tasks))
