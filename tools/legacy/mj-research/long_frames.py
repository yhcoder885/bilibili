from pathlib import Path
import json
from PIL import Image,ImageDraw
r=Path('/workspace/mj-research');bv='BV1sS2hBVEPy';s=json.loads((r/(bv+'.shot.json')).read_text())['data']
frames=[]
for i in range(0,len(s['index'])-1,10):
 sheet=Image.open(r/f'{bv}-sprite-{i//100}.jpg');col=i%10;row=(i%100)//10
 frame=sheet.crop((col*480,row*270,(col+1)*480,(row+1)*270));frames.append((s['index'][i+1],frame,i))
for st in range(0,len(frames),12):
 out=Image.new('RGB',(1500,1240),'#151515');draw=ImageDraw.Draw(out)
 for j,(t,im,i) in enumerate(frames[st:st+12]):
  x=j%3*500;y=j//3*310;out.paste(im,(x,y+25));draw.text((x+10,y+4),f'{t//60:02d}:{t%60:02d} frame {i}',fill='white')
 out.save(r/f'{bv}-overview-{st//12+1}.jpg',quality=94)
 print(st//12+1,flush=True)
