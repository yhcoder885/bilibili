from collect import *
from PIL import Image
import subprocess

def get_file(u,p,ref):
 if p.exists() and p.stat().st_size>100:return
 if u.startswith('//'):u='https:'+u
 u=u.replace('http:','https:',1)
 req=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Referer':ref})
 with urllib.request.urlopen(req,timeout=25) as src,open(p,'wb') as out:
  while b:=src.read(1024*1024):out.write(b)
def f(p):
 bv=p.name.split('.')[0];ref=f'https://www.bilibili.com/video/{bv}/'
 d=json.loads(p.read_text())['data'];dash=d.get('dash')
 if not dash:return
 streams=sorted(dash['video'],key=lambda a:(a['width']*a['height'],str(a.get('codecs','')).startswith('avc')),reverse=True)
 v=streams[0];urls=[v['baseUrl']]+(v.get('backupUrl') or []);urls.sort(key=lambda u:'akamaized' not in u)
 for u in urls:
  try:get_file(u,root/(bv+'.mp4'),ref);print(bv,'video',v['width'],v['height'],flush=True);break
  except Exception as e:print(bv,'video',type(e).__name__,flush=True)
 if bv in ['BV1QbduBSEc8','BV1KY3R6bExg']:
  a=min(dash['audio'],key=lambda a:a['bandwidth']);urls=[a['baseUrl']]+(a.get('backupUrl') or []);urls.sort(key=lambda u:'akamaized' not in u)
  for u in urls:
   try:get_file(u,root/(bv+'.m4a'),ref);print(bv,'audio downloaded',flush=True);break
   except Exception as e:print(bv,'audio',type(e).__name__,flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(f,root.glob('*.play.json')))
