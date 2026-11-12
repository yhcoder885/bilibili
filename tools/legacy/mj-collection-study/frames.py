from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
import subprocess,json,math,sys
root=Path(__file__).parent
def make(p):
 probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
 duration=float(probe['format']['duration']);v=probe['streams'][0];bv=p.stem
 step=2 if duration<65 else 3
 dest=root/(bv+'-frames');dest.mkdir(exist_ok=True)
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),'-vf',f'fps=1/{step}','-q:v','2','-y',str(dest/'%03d.jpg')],check=True)
 files=sorted(dest.glob('*.jpg'));cw=430 if v['width']>=v['height'] else 280;ch=270 if v['width']>=v['height'] else 510;cols=4;per=16
 for page in range(math.ceil(len(files)/per)):
  group=files[page*per:(page+1)*per];out=Image.new('RGB',(cw*cols,30+ch*math.ceil(len(group)/cols)),(22,22,22));d=ImageDraw.Draw(out);d.text((6,5),f'{bv} | {duration:.1f}s | sample interval {step}s | decoded {v["width"]}x{v["height"]}',fill='white')
  for i,f in enumerate(group):
   t=(page*per+i)*step+step/2;im=Image.open(f);im.thumbnail((cw-8,ch-24));x=(i%cols)*cw;y=30+(i//cols)*ch;out.paste(im,(x+(cw-im.width)//2,y+20));d.text((x+6,y+4),f'{t:05.1f}s',fill='white')
  o=root/f'{bv}-sheet-{page+1}.jpg';out.save(o,quality=92);print(str(o),flush=True)
if __name__=='__main__':
 for p in ([Path(x) for x in sys.argv[1:]] or root.glob('*.mp4')):make(p)
