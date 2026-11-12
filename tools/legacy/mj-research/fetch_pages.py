import urllib.request,gzip,json,re,concurrent.futures
from pathlib import Path
root=Path('/workspace/mj-research')
ids=['BV1gr421877U','BV1Hpun6nEHa','BV1Q7bC6DEma','BV1sS2hBVEPy','BV1Sp6TYkETL','BV1JWgP6zES7']
def fetch(bv):
 try:
  req=urllib.request.Request('https://www.bilibili.com/video/'+bv+'/',headers={'User-Agent':'Mozilla/5.0'})
  r=urllib.request.urlopen(req,timeout=25); raw=r.read()
  if raw[:2]==b'\x1f\x8b':raw=gzip.decompress(raw)
  s=raw.decode();(root/(bv+'.html')).write_text(s)
  out={'bv':bv}
  for key in ['__INITIAL_STATE__','__playinfo__']:
   m=re.search(r'(?:window\.)?'+key+r'\s*=\s*',s)
   if m:
    d,end=json.JSONDecoder().raw_decode(s[m.end():]);(root/(bv+'.'+key+'.json')).write_text(json.dumps(d,ensure_ascii=False))
    out[key]=list(d.keys())
    if key=='__INITIAL_STATE__':
     v=d.get('videoData',{});out.update({k:v.get(k) for k in ['title','cid','duration','desc','pages','pic']})
    else:out['playinfo_data']=list(d.get('data',{}).keys())
  print(json.dumps(out,ensure_ascii=False))
 except Exception as e:print(bv,type(e).__name__,str(e))
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(fetch,ids))
