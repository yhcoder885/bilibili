from pathlib import Path
import urllib.request,json,gzip,concurrent.futures
from PIL import Image
r=Path('/workspace/mj-research');bv='BV1Hpun6nEHa';v=json.loads((r/(bv+'.__INITIAL_STATE__.json')).read_text())['videoData']
def fetch_image(item):
 label,u=item
 if u.startswith('http:'):u='https:'+u[5:]
 req=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Referer':f'https://www.bilibili.com/video/{bv}/'})
 try:
  with urllib.request.urlopen(req,timeout=25) as src:b=src.read()
  p=r/(bv+'-'+label+'.jpg');p.write_bytes(b);im=Image.open(p)
  print(json.dumps({'kind':label,'dimensions':im.size,'bytes':len(b),'path':str(p)},ensure_ascii=False),flush=True)
 except Exception as e:print(label,type(e).__name__,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:list(ex.map(fetch_image,[('cover-original',v['pic']),('firstframe-original',v['pages'][0]['first_frame'])]))
u=f'https://api.bilibili.com/x/player/playurl?bvid={bv}&cid={v["cid"]}&qn=80&fnval=16&fourk=0'
try:
 req=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Referer':f'https://www.bilibili.com/video/{bv}/'})
 with urllib.request.urlopen(req,timeout=25) as src:b=src.read()
 if b[:2]==b'\x1f\x8b':b=gzip.decompress(b)
 d=json.loads(b);(r/(bv+'.hq-dash.json')).write_text(json.dumps(d))
 print('playback_code',d.get('code'),'quality',d.get('data',{}).get('quality'))
 for a in (d.get('data',{}).get('dash') or {}).get('video',[]):print('video', {k:a.get(k) for k in ['id','width','height','bandwidth','codecs']})
except Exception as e:print('playback',type(e).__name__,str(e))
