from pathlib import Path
import subprocess
from PIL import Image,ImageDraw
root=Path('/workspace/mj-research')
for bv,step in [('BV1JWgP6zES7',3),('BV1Hpun6nEHa',2),('BV1Q7bC6DEma',3),('BV1gr421877U',6),('BV1Sp6TYkETL',12)]:
 p=root/(bv+'.mp4')
 if not p.exists():continue
 dest=root/bv;dest.mkdir(exist_ok=True)
 z=subprocess.run(['ffmpeg','-v','error','-i',str(p),'-vf',f'fps=1/{step}','-q:v','2',str(dest/'%03d.jpg')],capture_output=True)
 if z.returncode:print(bv,z.stderr.decode()[:200]);continue
 frames=list(sorted(dest.glob('*.jpg')))
 for chunk in range(0,len(frames),9):
  canvas=Image.new('RGB',(1500,1200),'#151515');draw=ImageDraw.Draw(canvas)
  for j,pic in enumerate(frames[chunk:chunk+9]):
   im=Image.open(pic);im.thumbnail((490,365));x=(j%3)*500;y=(j//3)*400
   canvas.paste(im,(x,y+28));t=(chunk+j+0.5)*step
   draw.text((x+10,y+5),f'{bv} {int(t)//60:02d}:{int(t)%60:02d}',fill='white')
  out=root/f'{bv}-sheet-{chunk//9+1}.jpg';canvas.save(out,quality=92)
 print(bv,len(frames),'frames',flush=True)
