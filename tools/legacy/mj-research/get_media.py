import urllib.request,urllib.error,gzip,json,concurrent.futures
from pathlib import Path
root=Path('/workspace/mj-research')
def f(p):
 d=json.loads(p.read_text());bv=d['bvid'];cid=d['videoData']['cid']
 for typ,url in [('play','https://api.bilibili.com/x/player/playurl?bvid='+bv+'&cid='+str(cid)+'&qn=32&fnval=1&platform=html5'),('shot','https://api.bilibili.com/x/player/videoshot?bvid='+bv+'&cid='+str(cid)+'&index=1'),('sub','https://api.bilibili.com/x/player/v2?bvid='+bv+'&cid='+str(cid))]:
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/video/'+bv+'/'})
   r=urllib.request.urlopen(req,timeout=20);raw=r.read()
   if raw[:2]==b'\x1f\x8b':raw=gzip.decompress(raw)
   data=json.loads(raw);(root/(bv+'.'+typ+'.json')).write_text(json.dumps(data))
   print(bv,typ,'code',data.get('code'),'keys',list((data.get('data') or {}).keys()),flush=True)
  except Exception as e:print(bv,typ,type(e).__name__,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(f,root.glob('*.__INITIAL_STATE__.json')))
