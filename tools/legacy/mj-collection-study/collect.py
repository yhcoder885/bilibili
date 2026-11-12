import urllib.request,urllib.error,gzip,json,re,concurrent.futures
from pathlib import Path
root=Path('/workspace/mj-collection-study')
links=['https://b23.tv/YmmIrjP','https://b23.tv/eymDgsk','https://b23.tv/mh5hKg1','https://b23.tv/JFX432j','https://b23.tv/XAU7QvN']
def request(u,ref=None):
 h={'User-Agent':'Mozilla/5.0'}
 if ref:h['Referer']=ref
 with urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=25) as r:b=r.read();url=r.url
 if b[:2]==b'\x1f\x8b':b=gzip.decompress(b)
 return b,url
def f(u):
 try:
  b,url=request(u);s=b.decode();m=re.search(r'window\.__INITIAL_STATE__\s*=\s*',s)
  if not m:
   print(u,url,'no state',s[:120],flush=True);return
  d,end=json.JSONDecoder().raw_decode(s[m.end():]);v=d['videoData'];bv=v['bvid'];(root/(bv+'.state.json')).write_text(json.dumps(d,ensure_ascii=False));(root/(bv+'.html')).write_text(s)
  print(json.dumps({'short':u,'bv':bv,'title':v['title'],'duration':v['duration'],'owner':v['owner'],'desc':v['desc'],'cid':v['cid'],'pic':v['pic'],'pages':v['pages']},ensure_ascii=False),flush=True)
 except Exception as e:print(u,type(e).__name__,str(e),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(f,links))
