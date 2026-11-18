"""Verify the hydrologist's rendered frames. Pass --proof to regenerate the animated field sheet."""
import argparse
import base64
import io
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CELL, GROUND = 52, 42
ACTIONS = ['idle', 'walk', 'gather', 'repair', 'drink', 'bandage', 'rest', 'observe']
DIRECTIONS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
SKIN = {(166, 119, 89), (215, 172, 131), (243, 223, 186)}
RENDER = """([action,reducedMotion])=>{
  const sheet=document.createElement('canvas');
  sheet.width=416; sheet.height=416;
  const c=sheet.getContext('2d');
  for(let d=0;d<8;d++) for(let f=0;f<8;f++) {
    RangerArt.draw(c,f*52+26,d*52+42,{dir:d,action,reducedMotion,
      walk:(f+.125)*Math.PI/4,time:f/2,actionPhase:(f+.125)/8});
  }
  return sheet.toDataURL();
}"""


def capture(page, action, reduced=False):
    result = page.evaluate(RENDER, [action, reduced])
    sheet = Image.open(io.BytesIO(base64.b64decode(result.split(',')[1]))).convert('RGBA')
    return [[sheet.crop((f*CELL, d*CELL, (f+1)*CELL, (d+1)*CELL))
             for f in range(8)] for d in range(8)]


def opaque(img):
    return img.getchannel('A').point(lambda a: 255 if a == 255 else 0)


def verify(art, steady):
    for name, directions in art.items():
        for d, frames in enumerate(directions):
            for f, img in enumerate(frames):
                box = opaque(img).getbbox()
                assert box and box[0] > 0 and box[2] < CELL, (name, d, f, box)
                assert 0 < box[1] < GROUND and box[3] == GROUND + 1, (name, d, f, box)
                if name == 'walk':
                    w, h = box[2] - box[0], box[3] - box[1]
                    assert 22 <= w <= 27 and 31 <= h <= 35, (name, d, f, w, h)
                    skin = {color for _,color in img.crop((0, box[1], CELL, box[1]+11)).convert('RGB').getcolors()} & SKIN
                    assert bool(skin) == (d in (2, 3, 4, 5, 6)), (name, d, f, skin)
            cycle = {im.tobytes() for im in frames}
            assert len(cycle) >= (2 if name == 'idle' else 6), (name, d, len(cycle))
            if name == 'walk':
                assert len(cycle) == 8
                assert len({opaque(im).tobytes() for im in frames}) == 8, d
            assert len({im.tobytes() for im in steady[name][d]}) == 1
    for d in range(8):
        poses = [art[name][d][4].tobytes() for name in ACTIONS]
        assert len(set(poses)) == len(poses), d
    for d, opposite in [(1, 7), (2, 6), (3, 5)]:
        left = art['walk'][d][2].transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        right = art['walk'][opposite][2]
        assert left.crop(opaque(left).getbbox()).tobytes() != right.crop(opaque(right).getbbox()).tobytes()


def proof_sheet(art):
    width, height = 1056, 584
    cjk = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
    heavy = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
    mono = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
    title = ImageFont.truetype(heavy, 30, index=2)
    head = ImageFont.truetype(heavy, 16, index=2)
    small = ImageFont.truetype(cjk, 13, index=2)
    digits = ImageFont.truetype(mono, 12)
    frames = []

    def place(canvas, pic, x, y, k):
        img = pic.resize((CELL*k, CELL*k), Image.Resampling.NEAREST)
        canvas.paste(img, (x-CELL*k//2, y-GROUND*k), img)

    for frame in range(8):
        sheet = Image.new('RGB', (width,height), '#1f2c2b')
        pen = ImageDraw.Draw(sheet)
        pen.rectangle((0,0,width,3), fill='#d39957')
        pen.text((26,10),'测水员',font=title,fill='#f1e6cd')
        pen.text((140,28),'灰潮  /  河口巡护站',font=small,fill='#aebbae')
        pen.text((width-27,28),'ASHTIDE   /   FIELD RANGER',font=digits,fill='#d3a66d',anchor='ra')

        def row(top, name, labels, pics, scale, accent):
            pen.text((26,top), name, font=head, fill='#eadfc9')
            pen.line((26,top+28,width-26,top+28),fill='#52615a')
            avail = width-52
            for i, (label, pic) in enumerate(zip(labels,pics)):
                left=26+round(avail*i/len(labels))
                end=26+round(avail*(i+1)/len(labels))-3
                if scale==3:
                    floor=top+143
                else:
                    floor=top+111
                col='#788472' if i%2==0 else '#73806e'
                pen.rectangle((left,top+35,end,floor+7), fill=col)
                center=(left+end)//2
                pen.line((center-21,floor+2,center+20,floor+2),fill='#697566')
                place(sheet,pic,center,floor,scale)
                if accent==i:
                    pen.line((left,top+35,end,top+35),fill='#efba71',width=2)
                pen.text((center,floor+15),label,font=small,fill='#d7d7c4',anchor='mt')

        row(65,'八个朝向',DIRECTIONS,[art['walk'][d][frame] for d in range(8)],3,None)
        phases=['右脚着地','承重下沉','双腿交错','后脚抬起','左脚着地','承重下沉','双腿交错','后脚抬起']
        row(248,'一个步态周期',phases,art['walk'][2],2,frame)
        names=['idle','gather','repair','drink','bandage','rest','observe']
        labels=['呼吸','俯身采样','扳手检修','仰头饮水','缠绕绷带','蹲坐休整','举镜观察']
        row(397,'巡护动作',labels,[art[n][3][frame] for n in names],3,None)
        frames.append(sheet)
    output=ROOT/'docs'/'ranger-motion.webp'
    output.parent.mkdir(exist_ok=True)
    frames[0].save(output,save_all=True,append_images=frames[1:],duration=145,loop=0,lossless=True,method=5)
    with Image.open(output) as result:
        assert result.n_frames == 8 and result.size == (width,height)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--proof',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as runner:
        browser=runner.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        page=browser.new_page()
        page.add_script_tag(content=(ROOT/'ranger.js').read_text())
        art={name:capture(page,name) for name in ACTIONS}
        steady={name:capture(page,name,True) for name in ACTIONS}
        browser.close()
    verify(art,steady)
    if args.proof:
        proof_sheet(art)
    print('512 motion frames and 512 reduced-motion frames passed.')
