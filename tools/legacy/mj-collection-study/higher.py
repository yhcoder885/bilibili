from collect import *
from download import get_file
import subprocess
main=['BV1Qhp96cEyL','BV1sBpb6JEvC','BV1bXeF6iEgT','BV1QbduBSEc8','BV1KY3R6bExg']
def run(bv):
 out=root/(bv+'-higher.mp4')
 if out.exists():return
 try:
  v=json.loads((root/(bv+'.state.json')).read_text())['videoData'];ref=f'https://www.bilibili.com/video/{bv}/'
  raw,_=request(f'https://api.bilibili.com/x/player/playurl?bvid={bv}&cid={v["cid"]}&qn=64&fnval=1',ref);d=json.loads(raw);(root/(bv+'.q64f1.json')).write_text(json.dumps(d));s=d['data']['durl'][0]
  urls=[s['url']]+(s.get('backup_url') or []);urls.sort(key=lambda u:'akamaized' not in u)
  for u in urls:
   temp=out.with_suffix('.part');temp.unlink(missing_ok=True)
   try:
    get_file(u,temp,ref)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=width,height','-of','json',str(temp)]))
    temp.rename(out);print(bv,probe,flush=True);break
   except Exception as e:print(bv,type(e).__name__,flush=True)
 except Exception as e:print(bv,type(e).__name__,str(e),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:list(ex.map(run,main))
