from collect import *
from PIL import Image
from urllib.parse import urlsplit

def run(p):
 d=json.loads(p.read_text());v=d['videoData'];bv=v['bvid'];cid=v['cid'];ref=f'https://www.bilibili.com/video/{bv}/'
 for label,u in [('cover',v['pic']),('first',v['pages'][0]['first_frame']),('play',f'https://api.bilibili.com/x/player/playurl?bvid={bv}&cid={cid}&qn=80&fnval=16'),('shot',f'https://api.bilibili.com/x/player/videoshot?bvid={bv}&cid={cid}&index=1')]:
  try:
   u=u.replace('http:','https:',1);b,_=request(u,ref)
   if label in ['play','shot']:
    data=json.loads(b);(root/(bv+'.'+label+'.json')).write_text(json.dumps(data));print(bv,label,data.get('code'),flush=True)
   else:
    o=root/(bv+'-'+label+'.jpg');o.write_bytes(b);print(bv,label,Image.open(o).size,flush=True)
  except Exception as e:print(bv,label,type(e).__name__,str(e),flush=True)
 print('same-author-related',bv,json.dumps([{'bvid':a.get('bvid'),'title':a.get('title'),'owner':a.get('owner')} for a in d.get('related',[]) if a.get('owner',{}).get('mid')==v['owner']['mid']],ensure_ascii=False),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(run,root.glob('*.state.json')))
