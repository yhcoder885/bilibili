// A field hydrologist in a patched rain cape. Coordinates are ground-anchored logical pixels.
(() => {
  'use strict';

  const colors = {
    i:'#252d30', n:'#353b3e', e:'#25272b', k:'#59473e',
    m:'#85633e', o:'#b8864f', y:'#dfad64', p:'#f2c77c', w:'#eee0b9',
    A:'#a67759', F:'#d7ac83', H:'#f3dfba', r:'#924638', s:'#d55437', t:'#f28351',
    D:'#354650', C:'#495c66', L:'#657b80', G:'#84958e', X:'#a0a796',
    h:'#4d493b', b:'#725840', a:'#9c7b53', c:'#c08c59', g:'#9ba89c',
    T:'#486660', U:'#76a698', W:'#b5d3b8'
  };

  // Each cap and head is pixelled from its own viewpoint. North-facing views show the nape.
  const heads = [
    [
      '.....iiii.....','...imoyyyi....','..imoyypyyi...',
      '.imoyyyoyoyi..','.imyoooyoooi..','iimyoooooommi.',
      '.iwwppwoommi..','..ikmmmwwpi...','...ikkkkkki...',
      '...inknnkni...','....inndni....','.....irrri....'
    ],[
      '....iiiii.....','..imoypyyi....','.imoyyoyyyi...',
      '.iyyooyyoyoi..','imyyooooyoomi.','imoommmmwoooi.',
      '.iwwpwwoomwwi.','..ikmmmwwppi..','...inkkkkmni..',
      '...innkkkki...','....innkni....','.....irri.....'
    ],[
      '.....iiii.....','...imoypyi....','..imoyyyoyi...',
      '.imoyyoooyyi..','.iyyooyoomoyi.','.imommmwwpppwi',
      '..iwwpwwmkkki.','...innkAHFeei.','...inkAFFHHHHi',
      '....ikAFFHHi..','.....ikFFHi...','.....irrrri...'
    ],[
      '.....iiiii....','...imopyyyi...','..imoyyoyyyi..',
      '.impyyoooyoyi.','.iyyyooommoomi','.iomwwwpppwwpi',
      '..iwwkmwwkkki.','...ikAFHeAHeFi','...ikAHHFFHHi.',
      '....ikAFFAHHi.','.....ikFHHHi..','.....irrrri...'
    ],[
      '....iiiiii....','..imoyppyyi...','.imoyyyooyoi..',
      '.iyyyooooooyi.','imyyoooyooommi','iwwppwwwpwwpwi',
      '.ikkkmmmkkkki.','..ikAHeAHHei..','..ikFHHFFHHi..',
      '...ikFAFAHFi..','....ikFHHHi...','....irrrrri...'
    ],[
      '....iiii......','...iyppyoi....','..iyyyyyomi...',
      '.iyoyyyooomi..','iyyyomooommi..','iwppwwwmmmmi..',
      '.iwwkkwwpwmi..','.iFHeAHeAkni..','.iHHFFHHFkni..',
      '..iHFHFAkki...','...iHHFFki....','...irrrrri....'
    ],[
      '....iiiii.....','...iypyyoi....','..iyyyyooyi...',
      '.iyoyyoooomi..','.iymmmoooyomi.','iwpppwwwooomi.',
      '.iwwkkkwwpwi..','..ieeHFAkkni..','.iHHHHFAknni..',
      '...iHHFAkni...','....iHFkki....','....irrrri....'
    ],[
      '....iiiii.....','...iypyyoi....','..iyyyoyomi...',
      '.iyoyyoooomi..','ipyyooyooommi.','iypwwwmomommi.',
      '.iwwpomwwppwi.','..immwwwmmki..','...ikmmmmnki..',
      '...inkknnnki..','....innnnki...','....irrrii....'
    ]
  ];
  const forward = [[0,-1],[.72,-.7],[1,0],[.72,.7],[0,1],[-.72,.7],[-1,0],[-.72,-.7]];
  const right = [[1,0],[.76,.36],[.12,.55],[-.73,.36],[-1,0],[-.73,-.36],[-.12,-.55],[.76,-.36]];
  const side = [1,1,1,1,-1,-1,-1,-1];
  const headShift = [0,0,0,0,0,-1,-1,-1];
  const pelvis = [0,1,0,-1,0,1,0,-1];
  const stride = [1,.75,.2,-.52,-1,-.72,-.15,.52];
  const lift = [0,0,0,0,0,1,3,2];
  const cache = new Map();
  const actions = new Set(['gather','repair','drink','bandage','rest','observe']);

  function pixelBrush(ctx) {
    const round = Math.round;
    function dot(c,x,y,w=1,h=1) {
      ctx.fillStyle=colors[c] || c; ctx.fillRect(round(x),round(y),w,h);
    }
    function line(c, points, width=1) {
      ctx.fillStyle=colors[c] || c;
      for(let j=2;j<points.length;j+=2) {
        let x=round(points[j-2]), y=round(points[j-1]);
        const x1=round(points[j]),y1=round(points[j+1]);
        const dx=Math.abs(x1-x), dy=-Math.abs(y1-y), sx=x<x1?1:-1,sy=y<y1?1:-1;
        let err=dx+dy;
        for(;;) {
          ctx.fillRect(x,y,width,width);
          if(x===x1&&y===y1)break;
          const twice=2*err;
          if(twice>=dy){err+=dy;x+=sx;}
          if(twice<=dx){err+=dx;y+=sy;}
        }
      }
    }
    function shape(c,points) {
      const p=points.map(round);
      const ys=p.filter((v,i)=>i%2===1);
      ctx.fillStyle=colors[c] || c;
      for(let y=Math.min(...ys);y<Math.max(...ys);y++) {
        const intersections=[], v=y+.5;
        for(let j=0,k=p.length-2;j<p.length;k=j,j+=2) {
          if((p[j+1]>v)!==(p[k+1]>v))intersections.push(p[j]+(p[k]-p[j])*(v-p[j+1])/(p[k+1]-p[j+1]));
        }
        intersections.sort((a,b)=>a-b);
        for(let j=0;j+1<intersections.length;j+=2){
          const x=Math.ceil(intersections[j]-.5);
          ctx.fillRect(x,y,Math.ceil(intersections[j+1]-.5)-x,1);
        }
      }
    }
    function stamp(rows,x,y) {
      rows.forEach((row,dy)=>{
        for(let j=0;j<row.length;) {
          const c=row[j];let k=j+1;
          while(k<row.length&&row[k]===c)k++;
          if(colors[c])dot(c,x+j,y+dy,k-j);
          j=k;
        }
      });
    }
    return {dot,line,shape,stamp};
  }

  function leg(b,leg,dir,near) {
    const {hip,knee,foot}=leg;
    const [hx,hy]=hip,[kx,ky]=knee,[x,y]=foot;
    const dx=forward[dir][0], toe=dx>.4?3:dx<-.4?-3:0;
    b.line('i',[hx-2,hy,kx-2,ky,x-2,y-4],5);
    b.line(near?'C':'D',[hx-1,hy,kx-1,ky],3);
    b.line(near?'L':'C',[hx-1,hy,kx-1,ky-1]);
    b.line('h',[kx-1,ky,x-1,y-3],3);
    b.line(near?'a':'b',[kx-1,ky,x+1,ky+1]);
    b.dot(near?'g':'L',x-1,y-4,2);
    b.shape('i',[x-2,y-4,x+2,y-4,x+2,y-2,x+toe+2,y-1,x+toe+2,y+1,x+toe-2,y+1,x-2,y]);
    b.line(near?'a':'b',[x-1,y-3,x,y-1,x+toe,y-1]);
    b.dot(near?'g':'L',x+toe-1,y-1,2);
  }

  function sleeve(b,shoulder,elbow,hand,near) {
    const [sx,sy]=shoulder,[ex,ey]=elbow,[hx,hy]=hand;
    b.line('i',[sx-2,sy-2,ex-2,ey-2,hx-2,hy-2],4);
    b.line(near?'C':'D',[sx-1,sy-1,ex-1,ey-1,hx-1,hy-2],2);
    b.line(near?'L':'C',[ex-1,ey-2,hx-1,hy-3]);
    b.dot('b',hx-2,hy-2,4,2);
    b.dot(near?'F':'a',hx-1,hy-1,3,2);b.dot(near?'H':'F',hx,hy-1);
  }
  function sampleTube(b,x,y) {
    b.shape('i',[x-1,y-5,x+2,y-6,x+4,y-4,x+4,y+4,x+2,y+6,x-1,y+5,x-2,y+2]);
    b.dot('m',x-1,y-3,4,7);b.dot('c',x-1,y-3,2,6);
    b.dot('p',x-1,y-3,1,4);b.dot('w',x,y-4,3);b.dot('k',x-1,y+2,4);
    b.dot('a',x,y+3,3);b.dot('g',x+1,y+4,2);
  }

  function body(b,dir,tug) {
    const [fx,fy]=forward[dir], rear=fy<-.4, profile=Math.abs(fx)>.9;
    const x=Math.round(fx);
    // Short shoulder cape with a scalloped rain-shedding hem and long, engraved reed quills.
    const slant=Math.round(fx), leftHem=-8-slant+Math.min(tug,0), rightHem=8-slant+Math.max(tug,0);
    b.shape('i',[-4+x,-23,3+x,-23,6+x,-21,7+x,-18,rightHem,-13,rightHem+1,-11,6,-12,5,-10,
      2,-11,0,-9,-3,-11,-5,-10,-6,-12,leftHem-1,-11,leftHem,-14,-6,-20]);
    b.shape('D',[-4+x,-22,3+x,-22,6,-19,rightHem-1,-14,rightHem,-12,5,-14,5,-11,1,-12,
      -1,-11,-4,-13,-5,-12,leftHem+1,-13,-5,-18]);
    b.shape('C',[-4+x,-22,1+x,-22,4,-20,3,-17,2,-13,0,-12,-1,-14,-3,-13,-5,-12,
      leftHem,-12,leftHem+1,-15,-6,-18]);
    b.shape('L',[-4+x,-21,-1+x,-22,1,-21,-2,-18,-5,-14,leftHem+1,-13,-5,-17,-6,-16]);
    b.line('G',[-5,-18,-3,-20,-1,-21]);b.line('L',[1,-20,0,-17,-1,-14]);
    b.line('n',[4,-19,3,-17,3,-14]);b.line('L',[5,-18,6,-15,rightHem-1,-13]);
    b.line('G',[-5,-17,-5,-16,leftHem+1,-14]);b.dot('X',-5,-17);
    if(rear) {
      b.shape('L',[-5,-21,-2,-22,3,-22,5,-20,2,-18,-2,-18,-6,-19]);
      b.line('G',[-5,-20,-2,-21,1,-21]);
      b.line('n',[-4,-19,-1,-18,2,-18,4,-20]);
      b.line('G',[-4,-16,-5,-13]);b.line('C',[1,-16,1,-13]);
    } else {
      b.line('b',[-4+x,-20,4+x,-12],2);
      b.line('a',[-4+x,-20,2+x,-14]);b.dot('w',x,-17,2);
      b.line('n',[-3,-12,0,-11,5,-13]);
      b.dot('a',2,-13,3);b.dot('c',2,-13);
    }
    const pocket=profile?-x*3:dir===4||dir===0?3:Math.round(-fx*3);
    b.shape('k',[pocket-2,-12,pocket+2,-13,pocket+3,-11,pocket+3,-8,pocket+1,-7,pocket-2,-8]);
    b.dot('b',pocket-1,-11,3,3);b.dot('a',pocket-1,-12,3);b.dot('p',pocket,-11);
    const scarfSide=dir===0?-1:fx===0?1:-Math.sign(fx);
    const s=scarfSide, end=13+(tug<0?0:1), tip=-23+tug*2;
    b.shape('r',[0,-23,s*4,-23,s*7,-24,s*10,-23,s*end,tip-1,s*(end+1),tip,s*10,-21,
      s*7,-22,s*5,-21,s*8,-20+tug,s*6,-19+tug,s*3,-20,0,-20]);
    b.line('s',[s,-22,s*5,-22,s*7,-23,s*10,-22,s*end,tip]);
    b.line('t',[s*4,-23,s*7,-24,s*9,-23]);b.dot('t',s*end,tip-1);
    b.shape('s',[-5,-24,-1,-24,4+x,-23,4+x,-21,2,-20,0,-19,-4,-21]);
    b.line('t',[-5,-23,-3,-22,0,-21]);b.dot('r',-1,-20,2);

  }

  const crouchCurve = [1,3,5,7,7,6,4,2];
  const reachCurve = [0,.3,.65,.9,1,.88,.55,.18];
  function workPose(action,f,dir) {
    const sign=side[dir], [fx,fy]=forward[dir], r=reachCurve[f];
    const swing=[0,2,4,3,0,3,1,0][f];
    const p={bodyX:0,bodyY:0,headX:0,headY:0,lead:null,leadElbow:null,
      support:null,supportElbow:null,tool:null};
    switch(action) {
      case 'gather':
        p.bodyX=Math.round(sign*2*r);p.bodyY=crouchCurve[f];
        p.headX=Math.round(sign*r);p.headY=Math.round(r);
        p.lead=[sign*(8+3*r),-15+8*r];
        p.leadElbow=[sign*(8+r),-17+9*r];p.support=[-sign*3,-11+6*r];
        p.tool='gather';break;
      case 'repair':
        p.bodyY=2+Math.round(swing/2);p.bodyX=Math.round(sign*r);
        p.headX=sign;p.lead=[sign*(7+swing),-24+swing*2];
        p.leadElbow=[sign*(8+swing/2),-15+swing/2];
        p.support=[sign*5,-14+Math.round(swing/3)];p.tool='repair';break;
      case 'drink':
        p.headX=-Math.round(sign*r);p.headY=-Math.round(r);
        p.bodyY=f===2||f===5?-1:0;
        p.lead=[sign*(7-r*2),-14-r*12];p.leadElbow=[sign*(8+r*2),-15-r*5];
        p.support=[-sign*2,-12];p.tool='drink';break;
      case 'bandage':
        p.bodyY=1;p.headY=1;p.headX=sign;
        p.support=[sign*6,-17];p.supportElbow=[-sign*3,-14];
        p.lead=[sign*[1,3,6,8,7,4,2,1][f],[-18,-21,-21,-19,-16,-15,-15,-17][f]];
        p.leadElbow=[sign*7,-13];p.tool='bandage';break;
      case 'rest':
        p.bodyY=4+Math.round(r*4);p.bodyX=-Math.round(sign*r*2);
        p.headY=Math.round(r);p.headX=-Math.round(sign*r);
        p.lead=[sign*5,-10+Math.round(r*4)];p.support=[-sign*3,-11+Math.round(r*5)];
        p.tool='rest';break;
      case 'observe':
        p.bodyX=Math.round(fx*r);p.headX=Math.round(sign*r);
        p.lead=[sign*(4+Math.round(r)),-14-12*r];p.leadElbow=[sign*(7+2*r),-11-9*r];
        p.support=[sign*(1+2*r),-14-11*r];p.supportElbow=[-sign*4,-13-6*r];
        p.tool='observe';break;
    }
    return p;
  }

  function tool(b,kind,hand,dir,frame) {
    if(!hand)return;
    const x=Math.round(hand[0]),y=Math.round(hand[1]),s=side[dir];
    if(kind==='gather') {
      b.line('w',[x-s,y,x+s,y]);
      b.shape('i',[x-2,y+1,x+2,y+1,x+3,y+3,x+3,y+6,x+2,y+7,x-3,y+7,x-3,y+3]);
      b.dot('g',x-2,y+3,4,3);b.dot('T',x-2,y+4,4,2);b.dot('U',x-2,y+4,2,2);
      b.dot('w',x-1,y+2,3);b.dot('W',x-2,y+3);
    } else if(kind==='repair') {
      const a=[-2,-1,2,5,6,1,4,1][frame], tx=x+s*a,ty=y-6+Math.floor(Math.abs(a)/2);
      b.line('i',[x,y,tx,ty],2);
      b.line('g',[x,y-1,tx,ty]);
      b.line('G',[tx-s,ty,tx-s*2,ty-1,tx-s*2,ty-3],2);
      b.line('g',[tx+s,ty,tx+s*2,ty-2],2);b.dot('w',tx-s*2,ty-3,2);
      if(frame===3||frame===4) {b.dot('p',tx+s*3,ty-5);b.dot('c',tx+s*5,ty-2);}
    } else if(kind==='drink') {
      const raised=frame>=2&&frame<=6;
      const tx=x+(raised?s*3:-s),ty=y+(raised?-2:3);
      b.shape('i',[x-1,y-2,x+1,y-2,tx+3,ty-2,tx+3,ty+2,tx+1,ty+3,tx-2,ty+2,tx-2,ty-1]);
      b.dot('T',tx-1,ty-1,3,3);b.dot('U',tx-1,ty-1,2,2);
      b.dot('W',tx-1,ty-1);b.dot('c',x-1,y-2,2);b.dot('w',x-1,y-3,2);
    } else if(kind==='bandage') {
      const cx=s*6,cy=-17;
      b.line('w',[cx-2,cy-1,cx+1,cy+1],2);
      b.line('G',[cx,cy-1,cx+2,cy+1]);
      b.line('w',[cx,cy+1,x,y+2]);b.dot('G',x-2,y-1,4,4);
      b.dot('w',x-2,y-1,3,3);b.dot('b',x-1,y);
    } else if(kind==='observe') {
      const tx=x+s,ty=y-2;
      b.line('k',[x,y+2,tx-s*3,y+6,tx-s*5,y+3]);
      b.line('i',[tx-s*2,ty+1,tx+s*4,ty],3);
      for(const n of [-1,3]) {
        b.dot('i',tx+s*n-2,ty-2,4,5);
        b.dot('a',tx+s*n-2,ty-2,4,3);b.dot('T',tx+s*n-1,ty-2,2,2);b.dot('W',tx+s*n-1,ty-2);
      }
    } else if(kind==='rest') {
      const tx=-s*7;
      b.shape('i',[tx-4,-5,tx,-7,tx+4,-5,tx+5,-1,tx+3,0,tx-4,0]);
      b.dot('b',tx-3,-4,7,3);b.dot('a',tx-2,-5,5,2);b.dot('w',tx,-4);
    }
  }

  function buildPose(dir,action,frame) {
    const [fx,fy]=forward[dir], [rx,ry]=right[dir], s=side[dir];
    const moving=action==='walk', doing=actions.has(action);
    const pose=workPose(action,frame,dir);
    const idleBob=[0,0,-1,0][frame%4];
    const by=doing?pose.bodyY:moving?pelvis[frame]:idleBob;
    const bx=doing?pose.bodyX:moving?Math.round(rx*stride[frame]*(Math.abs(rx)>.9?1.1:.6)):0;
    const limbs=[-1,1].map(i=>{
      const f=i>0?frame:(frame+4)%8;
      const step=moving?stride[f]:0, up=moving?lift[f]:0;
      let footX=rx*i*2.6+fx*step*4.4;
      let footY=ry*i*2+fy*step*1.8-up;
      let kneeX=rx*i*2.2+fx*(step*2.6+up*.65);
      let kneeY=-6+ry*i+fy*step-up*.6+by*.35;
      if(doing&&by>2) {
        const bend=(by-2)*.65;
        footX+=i*bend*.55;kneeX+=s*bend+i*bend*.5;kneeY+=bend*.72;
      }
      if(action==='rest'){footX+=s*2+(-i)*2;kneeX+=s*2.5;kneeY-=1;footY-=i<0?1:0;}
      const shoulder=[bx+rx*i*4.9,by-19+ry*i*2];
      const handSwing=moving?-step:0;
      const hand=[bx+rx*i*5.7+fx*handSwing*4,by-12+ry*i*2+fy*handSwing*1.5-Math.max(0,handSwing)*2.5];
      const elbow=[shoulder[0]+fx*(handSwing*1.3-.5)+rx*i,shoulder[1]+4+ry*i];
      return {i,depth:ry*i,hip:[bx+rx*i*2,by-11+ry*i],
        knee:[kneeX,kneeY],foot:[footX,footY],shoulder,elbow,hand};
    }).sort((a,b)=>a.depth-b.depth);
    const floor=Math.max(...limbs.map(l=>l.foot[1]));
    for(const l of limbs){l.foot[1]-=floor;l.knee[1]=Math.min(-4,l.knee[1]-floor*.48);l.hip[1]=Math.min(-4,l.hip[1]);}
    const far=limbs[0],near=limbs[1];
    if(doing) {
      // A bent elbow stays readable even when both shoulders overlap in profile.
      near.hand=pose.lead;far.hand=pose.support;
      if(near.hand)near.elbow=pose.leadElbow||[bx+s*7,by-14];
      if(far.hand)far.elbow=pose.supportElbow||[bx-s*5,by-14];
    }
    return {near,far,bx,by,pose,moving,doing};
  }

  const cellSize=52,ground=42,center=26;
  function paint(canvas,dir,action,frame) {
    const ctx=canvas.getContext('2d'); ctx.translate(center,ground);
    const b=pixelBrush(ctx), {near,far,bx,by,pose,moving,doing}=buildPose(dir,action,frame);
    const [fx,fy]=forward[dir], s=side[dir];
    b.shape('rgba(25,35,32,.29)',[-8,0,-5,-2,1,-3,6,-1,8,0,6,2,-2,3,-7,2]);
    b.line('rgba(23,32,29,.32)',[-4,0,3,0]);
    leg(b,far,dir,false);leg(b,near,dir,true);
    if(far.hand)sleeve(b,far.shoulder,far.elbow,far.hand,false);
    ctx.save();ctx.translate(bx,by);
    const tubeX=dir===0?7:dir===4?-7:Math.round(-fx*8);
    sampleTube(b,tubeX,-13);
    body(b,dir,moving?Math.round(stride[(frame+7)%8]):0);
    ctx.restore();
    const back=fy<-.4;
    if(!doing||back) {
      if(near.hand)sleeve(b,near.shoulder,near.elbow,near.hand,true);
      if(doing&&back)tool(b,pose.tool,near.hand,dir,frame);
    }
    const headX=bx+headShift[dir]+pose.headX,headY=by+pose.headY;
    b.stamp(heads[dir],headX-6,headY-33);
    if(doing&&!back) {
      // Raised foreground hands can cross the face to lift a bottle or the binocular eyepieces.
      if(far.hand&&['observe','bandage'].includes(action))sleeve(b,far.shoulder,far.elbow,far.hand,false);
      if(near.hand)sleeve(b,near.shoulder,near.elbow,near.hand,true);
      tool(b,pose.tool,near.hand,dir,frame);
    }
    // The brass tube rides the left hip and is most exposed on the back and westward views.
    if(back||dir===6||dir===5) {
      const tx=bx+tubeX;
      b.line('a',[tx-1,by-18,tx+1,by-19,tx+3,by-18]);
      b.dot('p',tx-1,by-16,1,4);b.dot('c',tx,by-14,1,3);b.dot('g',tx,by-10,2);
    }
    if(action==='idle'&&frame===3&&fy>=0) {
      const blinkX=dir===4?-2:fx>0?4:-3;
      b.dot('k',headX+blinkX,headY-26);
    }
  }

  const compass={n:0,ne:1,e:2,se:3,s:4,sw:5,w:6,nw:7,
    north:0,northeast:1,east:2,southeast:3,south:4,southwest:5,west:6,northwest:7};
  function draw(ctx,x,y,opts={}) {
    let dir=opts.dir;
    if(typeof dir==='string')dir=compass[dir.toLowerCase()];
    if(!Number.isInteger(dir)) {
      const f=opts.facing;
      dir=compass[String(f).toLowerCase()]??(f===-1?6:2);
    }
    dir=((dir%8)+8)%8;
    const walk=Number.isFinite(opts.walk)?opts.walk:0;
    let action=opts.action;
    if(!actions.has(action))action=action==='walk'||(!action&&walk!==0)?'walk':'idle';
    let frame;
    if(action==='walk')frame=opts.reducedMotion?0:((Math.floor(walk*4/Math.PI)%8)+8)%8;
    else if(action==='idle')frame=opts.reducedMotion?0:((Math.floor((Number(opts.time)||0)*2)%4)+4)%4;
    else frame=opts.reducedMotion?4:Math.min(7,Math.max(0,Math.floor((Number(opts.actionPhase)||0)*8)));
    const key=dir+'|'+action+'|'+frame;
    let canvas=cache.get(key);
    if(!canvas) {
      canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(cellSize,cellSize):document.createElement('canvas');
      canvas.width=cellSize;canvas.height=cellSize;
      paint(canvas,dir,action,frame);cache.set(key,canvas);
    }
    ctx.drawImage(canvas,Math.round(x)-center,Math.round(y)-ground);
  }
  globalThis.RangerArt=Object.freeze({draw});
})();
