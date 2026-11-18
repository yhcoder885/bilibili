/* The Rill, an authored isometric floodplain. Coordinates in the atlas are native pixels. */
(() => {
  'use strict';

  const limits = { left: -930, top: -535, right: 930, bottom: 530 };
  const start = { x: 44, y: 44 };
  const uv = (x, y) => ({ u: (x - y) * 16, v: (x + y - 88) * 8 });
  const tile = (u, v) => ({ x: 44 + u / 32 + v / 16, y: 44 - u / 32 + v / 16 });
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const dist = (u, v, x, y) => Math.hypot(u - x, (v - y) * 2);
  const sites = [
    ['camp', '营火营地', -13, 6, '泵站前院'],
    ['station', '七号泵站', -36, -13, '泵站前院'],
    ['spring', '渗水井', -334, -126, '枯林西坡'],
    ['grove', '芦苇湾', 155, 145, '南岸湿地'],
    ['yard', '拆解场', -409, 83, '西线货场'],
    ['greenhouse', '旧温室', -164, -242, '北坡农圃'],
    ['relay', '中继塔', 328, -181, '东岭高地'],
    ['sluice', '河口闸', 463, 37, '东部泄洪渠'],
    ['clinic', '巡护屋', -539, -248, '枯林西坡']
  ].map(([id, name, u, v, district]) => ({ id, name, ...tile(u, v), district, u, v }));
  const siteById = Object.fromEntries(sites.map(s => [s.id, s]));
  function rng(seed) {
    let n = seed >>> 0;
    return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
  }
  function hash(x, y) {
    let h = Math.imul(x + 438, 374761393) ^ Math.imul(y - 71, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y);
    let f = x - a, g = y - b;
    f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    return (hash(a,b) * (1-f) + hash(a+1,b)*f) * (1-g) +
      (hash(a,b+1) * (1-f) + hash(a+1,b+1)*f) * g;
  }
  // Each ribbon is drawn in ground space. Its width contracts toward the horizon.
  function curve(points) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[Math.max(0,i-1)], b = points[i], c = points[i+1], d = points[Math.min(i+2,points.length-1)];
      const count = Math.max(2,Math.ceil(dist(...b,...c) / 6));
      for (let j=0;j<count;j++) {
        const t=j/count, tt=t*t, ttt=tt*t;
        out.push([0,1].map(k => .5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*tt+(-a[k]+3*b[k]-3*c[k]+d[k])*ttt)));
      }
    }
    out.push(points[points.length-1]);
    let length = 0;
    return out.map(([u,v],i) => {
      const a=out[Math.max(0,i-1)], b=out[Math.min(out.length-1,i+1)];
      const dx=b[0]-a[0], dy=(b[1]-a[1])*2, l=Math.hypot(dx,dy) || 1;
      if(i) length+=dist(u,v,...out[i-1]);
      return {u,v,nx:-dy/l,ny:dx/l/2,s:length};
    });
  }
  const road = curve([[-1070,185],[-791,185],[-614,203],[-475,183],[-345,137],[-240,99],[-148,67],[-50,45],[29,25],[87,8],[143,-29],[196,-58],[282,-82],[376,-107],[469,-151],[602,-179],[780,-181],[1070,-289]]);
  const river = curve([[-1060,362],[-776,335],[-569,289],[-410,229],[-293,219],[-205,206],[-132,170],[-68,143],[15,126],[86,111],[160,84],[235,66],[306,54],[386,21],[449,-36],[535,-72],[678,-126],[811,-139],[1050,-128]]);
  const trails = [
    [[-40,24],[-80,-7],[-129,-30],[-191,-52],[-252,-98],[-329,-125],[-414,-159],[-461,-216],[-536,-247]],
    [[-129,-29],[-148,-82],[-169,-125],[-163,-193],[-164,-244],[-221,-294],[-250,-353]],
    [[-413,154],[-425,136],[-419,111],[-410,82],[-427,55],[-462,28]],
    [[247,-76],[252,-104],[281,-134],[324,-176],[361,-226],[401,-259]],
    [[-85,55],[-47,79],[-21,108],[6,146],[48,169],[98,166],[153,144],[210,140],[257,133],[304,117],[368,98],[422,69],[461,37]],
    [[151,-32],[177,-11],[194,19],[201,48],[219,79],[243,104],[258,132]],
    [[399,-112],[416,-87],[437,-66],[454,-40],[462,-13],[469,15],[463,38]],
    [[-298,117],[-310,74],[-330,39],[-340,2],[-339,-64],[-334,-123]]
  ].map(curve);
  const bridges = [
    { a:[-20,102], b:[12,154], w:17 },
    { a:[192,34], b:[228,94], w:18 },
    { a:[436,-66], b:[472,-7], w:27 },
    { a:[-560,257], b:[-529,321], w:20 }
  ];
  function riverWidth(p) { return 40 + 8*Math.sin(p.s/54) + 6*Math.sin(p.s/127+2) + 4*Math.sin(p.s/27); }
  function roadWidth(p) { return 33 + 2.2*Math.sin(p.s/73) + 1.1*Math.sin(p.s/16); }
  const at = (p, offset) => [p.u+p.nx*offset,p.v+p.ny*offset];
  function bank(p, side) {return side*(riverWidth(p)+2*Math.sin(p.s/7+side)+1.7*Math.sin(p.s/15));}
  function ribbon(ctx, points, low, high, color) {
    const path = points.map((p,i)=>at(p, typeof low==='function'?low(p,i):low));
    for(let i=points.length-1;i>=0;i--)path.push(at(points[i],typeof high==='function'?high(points[i],i):high));
    poly(ctx,path,color);
  }
  function poly(c, pts, fill) {
    c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));
    c.closePath();c.fill();
  }
  function line(c,pts,color,width=1) {
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x)+.5,Math.round(y)+.5):c.moveTo(Math.round(x)+.5,Math.round(y)+.5));c.stroke();
  }
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function ellipse(c,x,y,rx,ry,color){
    for(let i=-Math.round(ry);i<=ry;i++){
      const n=Math.round(rx*Math.sqrt(Math.max(0,1-i*i/(ry*ry))));
      if(n)rect(c,x-n,y+i,n*2+1,1,color);
    }
  }
  function blob(c,u,v,w,h,fill,r) {
    const p=[];for(let i=0;i<13;i++){const a=Math.PI*2*i/13, k=.73+r()*.35;p.push([u+Math.cos(a)*w*k,v+Math.sin(a)*h*k]);}poly(c,p,fill);
  }
  const buildings=[], props=[], obstacles=[], wires=[];
  function structure(type,u,v,a,b,site,seed) {
    buildings.push({type,u,v,a,b,site,seed,building:true});
    obstacles.push({u,v,a:a/2+1,b:b/2+1,iso:true});
  }
  structure('station',-54,-51,77,49,'station',37);
  structure('tower',53,-73,37,34,'station',13);
  structure('greenhouse',-183,-268,62,39,'greenhouse',25);
  structure('depot',-428,54,74,39,'yard',91);
  structure('relay',325,-208,49,36,'relay',33);
  structure('sluice',489,9,66,47,'sluice',64);
  structure('cabin',-551,-270,43,32,'clinic',26);
  function prop(type,u,v,seed,settings={}) {
    const o={type,u,v,seed, ...settings};props.push(o);
    if(o.block) obstacles.push({u,v,a:o.block[0],b:o.block[1]});
    return o;
  }
  function group(entries,seed) {
    const r=rng(seed); entries.forEach(([t,u,v,opt])=>prop(t,u,v,Math.floor(r()*997),opt));
  }
  group([
    ['fire',-24,4,{site:'camp'}],['tent',-65,9],['crate',-70,15],['barrel',-83,9],['stash',-41,10],
    ['npc',-40,-1],['lamp',-102,-9],['pole',-125,3],['pole',90,-53],['pole',249,-97],
    ['pole',-289,61],['pole',-436,98],['pole',493,-187],
    ['barrel',-106,-25],['barrel',-115,-27],['crate',-121,-31],['scrap',-137,-24],
    ['barrel',11,-62],['crate',20,-58],['fence',-120,-45],['fence',-144,-55],
    ['car',72,26,{block:[13,4]}],['rocks',104,39],['bush',111,43],['scrap',86,31],
    ['snag',-196,38],['car',-208,71,{block:[14,4]}],['barrel',-232,60],['scrap',-220,73],
    ['fence',-151,60],['fence',-174,69],['bush',-179,73],
    ['rocks',80,-67],['bush',92,-70],['barrel',93,-78],
    ['fence',90,-104],['fence',116,-113],['crate',-79,-111],
    ['tree',-193,-68],['snag',-174,-43],['bush',-147,-48],
    ['tree',-207,135],['rocks',-173,104],['bush',-158,104],
    ['spring',-343,-135,{site:'spring'}],['rocks',-359,-138],['herb',-319,-135],['reeds',-352,-127],
    ['lamp',-359,-123],['crate',-320,-145],
    ['seedbed',-134,-263],['seedbed',-125,-257],['seedbed',-115,-251],['barrel',-143,-276],['lamp',-212,-246],
    ['barrel',-394,60],['scrap',-380,69],['crate',-396,83],['car',-471,76],['car',-504,86],
    ['scrap',-506,74],['barrel',-458,85],['barrel',-465,86],['fence',-484,56],['lamp',-390,42],
    ['bush',307,-189],['scrap',354,-206],['crate',351,-192],['pole',369,-213],
    ['lamp',447,36],['crate',452,48],['barrel',502,47],['car',527,40],
    ['stash',-530,-259],['lamp',-523,-264],['herb',-565,-247],['barrel',-572,-254],
    ['snag',160,130],['herb',165,143,{site:'grove'}],['rocks',140,153],['reeds',182,136],
    ['skiff',58,107],['floodmast',-12,96],['canebrake',132,89],['canebrake',116,94],['canebrake',-84,132],['canebrake',-112,140],['canebrake',82,84],['snag',-30,138],['rocks',-9,157],['barrel',16,162],['rocks',102,132],
    ['pine',190,-103],['pine',219,-116],['bush',207,-98],['snag',124,-82],
    ['hare',-77,72,{animal:true}],['fox',181,154,{animal:true}],['bird',98,78,{animal:true}],['bird',135,65,{animal:true}],
    ['hare',157,168,{animal:true}],['hare',194,158,{animal:true,minLife:55}],['bird',-80,129,{animal:true,minLife:57}],['bird',219,79,{animal:true,minLife:66}],['hare',-290,-114,{animal:true}],['fox',-605,-205,{animal:true}],['bird',-197,226,{animal:true}]
  ],27);
  wires.push([[-436,98],[-289,61],[-125,3],[90,-53],[249,-97],[493,-187]]);
  // Habitat patches follow field boundaries and bluff edges, leaving sightlines and lanes open.
  const woods=[
    [-207,-132,93,39,29],[-88,-165,88,44,31],[64,-182,85,41,28],[216,-113,68,31,19],
    [-359,-219,47,53,24],[-499,-85,92,53,44],[-333,2,48,23,14],[-404,-325,125,51,37],
    [-686,-184,91,81,54],[-664,48,111,53,38],[-105,242,81,40,16],[176,245,108,47,30],
    [389,-257,85,41,20],[594,-193,118,78,43],[683,53,93,54,44],[418,196,72,64,26],
    [84,-358,98,65,37],[-742,359,120,50,36],[703,289,171,111,83],[-319,371,133,52,35],
    [-792,-374,154,89,59],[558,-395,131,72,48],[-88,-450,143,60,51],[9,412,122,60,39]
  ];
  const clearings=[...sites.map(s=>[s.u,s.v,24]), ...buildings.map(b=>[b.u,b.v,72])];
  function pathNear(path,u,v,width) {
    // Sparse authored paths have a six-pixel sample spacing.
    for(let i=0;i<path.length;i+=2){
      const p=path[i]; if(Math.abs(p.u-u)>width+8 || Math.abs(p.v-v)>(width+8)/2)continue;
      if(dist(u,v,p.u,p.v)<width+2)return true;
    } return false;
  }
  function onBridge(u,v) {
    return bridges.some(({a,b,w})=>{
      const dx=b[0]-a[0],dy=(b[1]-a[1])*2,l=dx*dx+dy*dy;
      const t=((u-a[0])*dx+(v-a[1])*2*dy)/l;
      return t>-.09&&t<1.09&&dist(u,v,a[0]+dx*t,a[1]+dy*t/2)<w/2+2;
    });
  }
  const riverIndex=new Map();
  function column(u){return Math.floor(u/64);}
  river.forEach(p=>{for(let b=column(p.u-64);b<=column(p.u+64);b++){if(!riverIndex.has(b))riverIndex.set(b,[]); riverIndex.get(b).push(p);}});
  function water(u,v,margin=0){
    const points=riverIndex.get(column(u))||[];
    for(const p of points){const w=riverWidth(p)+margin;if(Math.abs(v-p.v)*2>=w||Math.abs(u-p.u)>=w)continue;
      if((u-p.u)**2+4*(v-p.v)**2<w*w)return true;
    }return false;
  }
  function placeHabitats(){
    const r=rng(457);
    for(const [u,v,w,h,n] of woods) {
      for(let j=0;j<n;j++) {
        const a=r()*Math.PI*2,d=Math.sqrt(r()),x=Math.round(u+Math.cos(a)*w*d),y=Math.round(v+Math.sin(a)*h*d);
        if(clearings.some(([cx,cy,rad])=>dist(x,y,cx,cy)<rad)||water(x,y,5)||pathNear(road,x,y,42)||trails.some(t=>pathNear(t,x,y,11)))continue;
        const t=r(),kind=t<.40?'pine':t<.56?'tree':t<.73?'bush':t<.85?'rocks':t<.92?'snag':'flowers';
        prop(kind,x,y,Math.floor(r()*999),kind==='pine'||kind==='tree'?{block:[3,2]}:{});
      }
    }
    // Rushes, stones and shells mark the waterline in small irregular colonies.
    for(let i=7;i<river.length-5;i+=3+Math.floor(r()*9)){
      const p=river[i],side=r()<.48?-1:1, count=2+Math.floor(r()*7);
      for(let j=0;j<count;j++){
        const k=river[Math.min(river.length-1,i+Math.floor(r()*5))],pos=at(k,bank(k,side)+side*(r()*11-3));
        if(onBridge(...pos)||clearings.some(([u,v,rad])=>dist(...pos,u,v)<rad*.6))continue;
        const t=r();prop(t<.68?'reeds':t<.83?'rocks':t<.96?'bush':'snag',Math.round(pos[0]),Math.round(pos[1]),Math.floor(r()*700));
      }
    }
    const meadows=[[-155,23,49,17],[-78,95,63,15],[4,77,36,17],[123,-15,35,12],[29,-126,55,17],[-269,-63,53,22],[-307,83,75,30],[358,0,45,19],[124,170,51,22],[-568,-169,49,22],[95,-264,83,31],[317,255,88,39]];
    for(const [u,v,w,h] of meadows)for(let j=0;j<17;j++){
      const x=u+(r()-.5)*w*2,y=v+(r()-.5)*h*2;
      if(water(x,y,3)||pathNear(road,x,y,37)||trails.some(t=>pathNear(t,x,y,8))||clearings.some(([a,b,rad])=>dist(x,y,a,b)<rad*.65))continue;
      const t=r();prop(t<.34?'flowers':t<.56?'bush':t<.80?'rocks':t<.92?'herb':'reeds',Math.round(x),Math.round(y),Math.floor(r()*39));
    }
  }
  placeHabitats();
  const staticObjects=[...buildings,...props].sort((a,b)=>a.v-b.v);
  const W=limits.right-limits.left,H=limits.bottom-limits.top;
  let atlas;
  function terrain(c) {
    const image=c.createImageData(W,H),pixels=new Uint32Array(image.data.buffer);
    const colors=[
      ['#6d8680','#91a091','#a3ad96','#b7bba0','#c8c5a4','#d1c9a9','#e0d3ad'],
      ['#82928a','#9ba493','#acb19b','#c1b99d','#cebea0','#d7c7a4','#dfcdae'],
      ['#516f71','#708b82','#879b8d','#a1ad95','#b2b89d','#bdc2a4','#c7c6a8']
    ].map(row=>row.map(s=>{const n=parseInt(s.slice(1),16);return (255<<24)|((n&255)<<16)|(n&0xff00)|(n>>>16);}));
    for(let y=0;y<H;y+=2){
      const v=y+limits.top;for(let x=0;x<W;x+=2){
        const u=x+limits.left, big=noise(u/157+7,v/96-14), drift=noise(u/47+v/105,v/31);
        const patch=noise(u/16+v/65,v/8), fleck=hash(x>>1,y>>1);
        const warmth=noise(u/141+18.4,v/76-11)+.22*(drift-.5);
        const family=warmth>.55?1:warmth<.41?2:0;
        const tone=clamp(Math.floor(.6+3.8*big+2.25*(drift-.5)+.72*(patch-.5)+.12*(fleck-.5)),0,6);
        const col=colors[family][tone],i=y*W+x; pixels[i]=col;pixels[i+1]=col;
        if(y+1<H){pixels[i+W]=col;pixels[i+W+1]=col;}
      }
    }c.putImageData(image,0,0);
  }
  function groundTexture(c,r){
    const dark=['#6f8c80','#879784','#8b987f','#9b9b82','#7a9286'];
    const pale=['#d8ceaa','#d7cba8','#c5c5a6','#ccd0ae','#ddcfab'];
    for(let i=0;i<2700;i++){
      const u=limits.left+r()*W,v=limits.top+r()*H;
      const strength=noise(u/54+9,v/31);
      if(strength<.30)continue;
      const n=2+Math.floor(r()*strength*13),reach=4+r()*17, k=Math.floor(r()*5);
      for(let j=0;j<n;j++){
        const a=r()*6.283,d=Math.sqrt(r()),x=Math.round(u+Math.cos(a)*d*reach),y=Math.round(v+Math.sin(a)*d*reach*.46);
        const h=1+(r()>.45?1:0)+(r()>.81?1:0);
        rect(c,x,y,2+Math.floor(r()*4),1,dark[k]);rect(c,x+1,y-h,1,h,pale[k]);
        if(h>1&&j%2===0){rect(c,x+3,y-h+1,1,h-1,pale[k]);rect(c,x-1,y-1,2,1,dark[k]);}
      }
    }
    for(let i=0;i<820;i++) {
      const x=limits.left+r()*W,y=limits.top+r()*H;
      if(noise(x/80,y/35)>.42)continue;
      const n=2+r()*8;
      for(let j=0;j<n;j++){const px=x+(r()-.5)*30,py=y+(r()-.5)*12;
        rect(c,px,py,2+r()*4,1,'#666952');rect(c,px+1,py-1,1+r()*3,1,'#a49f83');}
    }
  }
  // Carved grass marks follow low swales in groups and leave the salt flats open.
  function cutGrass(c,r) {
    for(let k=0;k<700;k++){
      const x=limits.left+r()*W, y=limits.top+r()*H;
      if(noise(x/88,y/45)<.42)continue;
      const slope=-.13+noise(x/120,y/70)*.24, length=6+r()*27;
      for(let row=0;row<3+Math.floor(r()*5);row++){
        const shift=row*1.6+r()*3, span=length*(.4+r()*.7), px=x+shift+r()*7,py=y+row*2;
        line(c,[[px,py],[px+span*.54,py+span*slope],[px+span,py+span*slope-1]],row%3?'#91a28d':'#c7c9a8');
      }
    }
  }
  function paths(c,r) {
    for(const path of trails){
      ribbon(c,path,p=>-11-3*Math.sin(p.s*.17),p=>12+2*Math.sin(p.s*.17),'#878260');
      ribbon(c,path,p=>-9+2*Math.sin(p.s*.11),p=>9+2*Math.cos(p.s*.19),'#a29670');
      ribbon(c,path,p=>-5+2*Math.sin(p.s*.17),p=>3+2*Math.cos(p.s*.19),'#a99b73');
      for(const p of path)for(let j=0;j<3;j++){
        const pos=at(p,(r()-.5)*24);rect(c,...pos,1+r()*3,1,r()>.42?'#d9c7a4':'#b2a88a');
      }
    }
  }
  function estuary(c,r) {
    ribbon(c,river,p=>bank(p,-1)-15,p=>bank(p,1)+16,'#799487');
    ribbon(c,river,p=>bank(p,-1)-9,p=>bank(p,1)+8,'#a4ac93');
    ribbon(c,river,p=>bank(p,-1)-4,p=>bank(p,1)+6,'#d4c5a0');
    ribbon(c,river,p=>bank(p,-1)-2,p=>bank(p,1)+2,'#778c83');
    ribbon(c,river,p=>bank(p,-1)+2,p=>bank(p,1),'#69938d');
    ribbon(c,river,p=>bank(p,-1)+9+2*Math.sin(p.s/6),p=>bank(p,1)-7+3*Math.sin(p.s/9),'#4e797b');
    ribbon(c,river,p=>bank(p,-1)+19+4*Math.sin(p.s/13),p=>bank(p,1)-15+3*Math.sin(p.s/11),'#335e69');
    for(const side of [-1,1])for(let k=0;k<6;k++){
      for(let i=k*8+3;i<river.length-14;i+=21+k*3){
        const pts=river.slice(i,i+12).map((p,j)=>at(p,bank(p,side)-side*(3+k*3.6+Math.sin(j*.5)*1.5)));
        line(c,pts,k%3===0?'#a6bca8':'#7fa39a');
      }
    }
    for(let i=1;i<river.length-2;i++){
      const p=river[i],w=riverWidth(p);
      for(let j=0;j<9;j++){
        const ofs=(r()-.5)*(w*2-5),[x,y]=at(p,ofs),len=1+r()*6;
        rect(c,x+r()*3,y,len,1,Math.abs(ofs)>w*.73?(r()>.55?'#b5c6ac':'#81a79c'):(r()>.68?'#749e96':'#416e75'));
      }
      for(const side of [-1,1]){
        const pos=at(p,bank(p,side)+side*(r()*8+2));
        rect(c,...pos,r()*5+2,1,r()>.45?'#aaa383':'#657453');
        if(r()<.42){const [x,y]=at(p,bank(p,side)-side*2);rect(c,x,y,4+r()*6,1,'#afc2ab');}
      }
      if(i%13===4){
        const [x,y]=at(p,(r()-.5)*w);
        rect(c,x,y,7+r()*9,1,'#72988b');rect(c,x-4,y+2,5,1,'#507d77');rect(c,x+3,y-2,4,1,'#6e9589');
      }
    }
  }
  function asphalt(c,r) {
    ribbon(c,road,p=>-roadWidth(p)-8-2*Math.sin(p.s/5),p=>roadWidth(p)+9+3*Math.cos(p.s/6),'#bdb499');
    ribbon(c,road,p=>-roadWidth(p)-5,p=>roadWidth(p)+5,'#a2a48e');
    ribbon(c,road,p=>-roadWidth(p)-1,p=>roadWidth(p)+2,'#5d726e');
    ribbon(c,road,p=>-roadWidth(p),p=>roadWidth(p),'#506b6b');
    for(const p of road){
      const w=roadWidth(p);
      for(let j=0;j<19;j++){
        const ofs=(r()-.5)*w*2,[x,y]=at(p,ofs),len=r()>.85?5:1+r()*3;
        const val=r();rect(c,x,y,len,1,val<.14?'#96a397':val<.43?'#647e79':val<.72?'#49666a':'#547170');
      }
      for(let j=0;j<8;j++){const side=r()<.5?-1:1,[x,y]=at(p,side*(w-2+r()*11));
        rect(c,x,y,1+r()*5,1,r()>.55?'#92917a':'#6a6e60');}
    }
    for(let i=3;i<road.length-4;i+=4+Math.floor(r()*10)){
      const p=road[i],span=5+r()*18,ofs=(r()-.5)*roadWidth(p)*1.65,[x,y]=at(p,ofs);
      blob(c,x,y,span,span*.35,r()>.5?'#565c55':'#60665d',r);
      const arr=[[x-span,y+2],[x-span*.53,y],[x-span*.3,y+1],[x,y-2],[x+span*.36,y-1],[x+span,y-5]];
      line(c,arr,'#424b45');if(r()<.68)line(c,[[x,y-2],[x+1,y+2],[x+5,y+4],[x+7,y+8]],'#454e47');
      if(r()<.48)line(c,[[x-span*.5,y+1],[x-span*.3,y+2],[x,y-1]],'#7c7d6a');
    }
    for(let i=0;i<road.length-1;i++){
      const p=road[i],q=road[i+1];if((p.s+18)%47>29)continue;
      ribbon(c,[p,q],-1.8,1.2,i%9===0?'#c3b084':'#dfc59a');
      if(i%7===2){const [x,y]=at(p,0);rect(c,x,y,2,1,'#60665b');}
    }
    // Shoulder paint survives only in sheltered stretches along the former two-lane road.
    for(let i=0;i<road.length-2;i++){
      const p=road[i];if(Math.sin(p.s/48)+Math.sin(p.s/23)>.35){
        const side=Math.sin(p.s/107)>0?1:-1;
        line(c,[at(p,side*(roadWidth(p)-3)),at(road[i+1],side*(roadWidth(road[i+1])-3))],'#979584');
      }
    }
  }
  function platformPoint(cx,cy,a,b){return[cx+a-b,cy+(a+b)/2];}
  function slab(c,cx,cy,w,d,r){
    const p=(a,b)=>platformPoint(cx,cy,a-w/2,b-d/2);
    poly(c,[p(-3,-3),p(w+3,-3),p(w+4,d+4),p(-2,d+5)],'#676b56');
    poly(c,[p(0,0),p(w,0),p(w,d),p(0,d)],'#8b8a74');
    for(let a=3;a<w;a+=19){line(c,[p(a,0),p(a,d)],'#6d7363');}
    for(let b=0;b<d;b+=19){line(c,[p(0,b),p(w,b)],'#6d7363');}
    for(let i=0;i<w*d/42;i++){
      const a=r()*w,b=r()*d,[x,y]=p(a,b);
      rect(c,x,y,2+r()*3,1,r()>.4?'#9e9b81':'#797d69');
    }
    for(let i=0;i<7;i++){const a=r()*w*.8,b=r()*d*.7;line(c,[p(a,b),p(a+3,b+3),p(a+6,b+3),p(a+7,b+7)],'#656d5c');}
  }
  function services(c,r){
    slab(c,-53,-53,96,65,r);slab(c,53,-73,44,43,r);
    slab(c,-429,55,89,57,r);slab(c,490,8,77,57,r);slab(c,323,-211,60,44,r);
    slab(c,-181,-269,72,48,r);slab(c,-551,-270,52,40,r);
    // Unburied water main, retaining couplers and concrete saddles.
    const pipe=[[-127,-74],[-103,-85],[-78,-98],[-28,-75],[1,-89],[29,-76],[43,-81]];
    line(c,pipe.map(([x,y])=>[x+3,y+4]),'#545c48',7);
    line(c,pipe,'#454c44',7);line(c,pipe,'#836f50',5);
    line(c,pipe.map(([x,y])=>[x,y-1]),'#ac9471',2);
    for(let j=1;j<pipe.length;j++){
      const [ax,ay]=pipe[j-1],[bx,by]=pipe[j],n=Math.ceil(dist(ax,ay,bx,by)/22);
      for(let k=0;k<n;k++){const q=k/n,x=ax+(bx-ax)*q,y=ay+(by-ay)*q,s=Math.sign((bx-ax)*(by-ay));line(c,[[x-2,y+s*2],[x+2,y-s*2]],'#4a5144',2);}
    }
    // Lines of sleepers and surviving rusty rail around the salvage depot.
    const rails=curve([[-872,112],[-698,116],[-601,116],[-516,101],[-446,81],[-383,47],[-333,29]]);
    ribbon(c,rails,-12,12,'#767960');
    for(let i=0;i<rails.length;i+=2){const p=rails[i];line(c,[at(p,-10),at(p,10)],'#665a46',3);}
    for(const d of [-7,7])line(c,rails.map(p=>at(p,d)),'#b3946f',2);
    for(let i=0;i<rails.length;i+=3){const p=rails[i];for(const d of [-7,7])rect(c,...at(p,d),2,1,'#646250');}
    // Old culvert stones and boards laid down around the campsite.
    for(const [x,y] of [[-89,-5],[-69,22],[-96,-13],[18,-15],[-37,-3],[-116,-21]]) {
      const s=4+r()*8;poly(c,[[x-s,y],[x-1,y-3],[x+s,y+1],[x+1,y+4]],'#737360');
      line(c,[[x-s,y],[x-1,y-3],[x+s,y+1]],'#a8a186');
    }
    ellipse(c,-24,5,18,7,'#8d805b');ellipse(c,-24,5,10,4,'#716c50');
    for(const [x,y] of [[-45,13],[-42,15],[-12,13]]){
      line(c,[[x,y],[x+9,y-4]],'#534e3c',3);line(c,[[x,y-1],[x+9,y-5]],'#b39364');
    }
  }
  function bridgesArt(c){
    for(const {a,b,w} of bridges){
      const path=curve([a,b]);
      ribbon(c,path,-w*.5-2,w*.5+2,'#374d46');
      ribbon(c,path,-w*.5,w*.5,'#6e6651');
      const planks=['#a29470','#afa17c','#96876b','#a99a75','#a5977a','#92826b'];
      for(let i=0;i<path.length-1;i++){
        const p=path[i],q=path[i+1];ribbon(c,[p,q],-w*.5,w*.5,planks[i%planks.length]);
        line(c,[at(p,-w*.5),at(p,w*.5)],'#615f50');
        const [x,y]=at(p,1);rect(c,x,y,w*.22,1,'#83785f');
      }
      for(const side of [-1,1]){
        const posts=path.filter((p,i)=>i%4===0||i===path.length-1);
        for(const p of posts){const [x,y]=at(p,side*w*.53);rect(c,x+1,y+1,4,2,'#45594c');rect(c,x,y-7,2,10,'#655b48');rect(c,x,y-7,2,2,'#b9aa82');}
        line(c,posts.map(p=>{const [x,y]=at(p,side*w*.53);return[x,y-5];}),'#9c9075');
      }
    }
  }
  function groundShadows(c,r){
    for(const o of staticObjects){
      if(o.building){
        const x=o.u,y=o.v,shape=(a,b)=>platformPoint(x,y,a*o.a,b*o.b);
        if(o.type==='tower'){
          for(const [a,b] of [[-.4,-.4],[.4,-.4],[.4,.4],[-.4,.4]]){
            const [px,py]=shape(a,b);line(c,[[px,py],[px+32,py+11]],'rgba(40,47,38,.25)',2);
          }
          ellipse(c,x+30,y+10,20,7,'rgba(41,45,36,.22)');
        }else{
          const [ax,ay]=shape(.5,-.5),[bx,by]=shape(.5,.5),[cx,cy]=shape(-.5,.5);
          const sx=o.type==='relay'?22:17,sy=6;
          poly(c,[shape(-.5,-.5),[ax,ay],[ax+sx,ay+sy],[bx+sx,by+sy],[cx+sx,cy+sy],[cx,cy]],'rgba(44,43,34,.27)');
        }
      }else if(o.type==='pine'||o.type==='tree'){
        const x=o.u,y=o.v,k=o.type==='pine'?1:.80;
        poly(c,[[x-4,y],[x+3,y+3],[x+12*k,y+6],[x+13*k,y+5],[x+22*k,y+7],[x+23*k,y+5],[x+29*k,y+6],[x+22*k,y+2],[x+17*k,y],[x+10*k,y-1],[x+8*k,y-3]],'rgba(44,52,37,.25)');
      }else if(o.type==='pole'){line(c,[[o.u,o.v],[o.u+24,o.v+8]],'rgba(55,51,38,.27)',2);}
    }
    // Two roadside drains and fractured inspection covers lie flush with the shoulder.
    for(const [x,y] of [[2,11],[98,-11],[-149,49],[-414,135]]){
      poly(c,[[x-6,y],[x+2,y-3],[x+7,y-1],[x-1,y+3]],'#464f44');
      for(let i=0;i<5;i++)line(c,[[x-4+i*2,y-i*.65],[x-1+i*2,y+1-i*.65]],'#929282');
    }
    // The weathered concrete abutments sit under the timber deck.
    for(const {a,b,w} of bridges)for(const [x,y] of [a,b]){
      poly(c,[[x-w*.53,y-1],[x-2,y-5],[x+w*.54,y-1],[x+3,y+5]],'#777962');
      line(c,[[x-w*.53,y-1],[x-2,y-5],[x+w*.54,y-1]],'#aeaa8d');
    }
    for(const [x,y] of [[-91,51],[146,-32],[-229,91],[280,-78],[16,31]]){
      const len=4+r()*5;
      for(let i=0;i<2;i++){const px=x-5+i*12;
        line(c,[[px,y+2],[px+len,y],[px+len+3,y-2]],'#4d544e');
        rect(c,px+2,y+1,3,1,'#6c7065');}
    }
  }
  function makeAtlas(){
    atlas=document.createElement('canvas');atlas.width=W;atlas.height=H;
    const c=atlas.getContext('2d',{alpha:false}),r=rng(777221);
    terrain(c);c.translate(-limits.left,-limits.top);groundTexture(c,r);cutGrass(c,r);paths(c,r);estuary(c,r);asphalt(c,r);services(c,r);groundShadows(c,r);bridgesArt(c);
    return atlas;
  }
  const obstacleGrid=new Map();
  const obstacleKey=(u,v)=>Math.floor(u/64)+','+Math.floor(v/48);
  for(const o of obstacles){
    const ru=o.iso?o.a+o.b:o.a,rv=o.iso?(o.a+o.b)/2:o.b;
    for(let x=Math.floor((o.u-ru)/64);x<=Math.floor((o.u+ru)/64);x++)
      for(let y=Math.floor((o.v-rv)/48);y<=Math.floor((o.v+rv)/48);y++){
        const k=x+','+y;if(!obstacleGrid.has(k))obstacleGrid.set(k,[]);obstacleGrid.get(k).push(o);
      }
  }
  function walkable(u,v,padding=0){
    if(u<limits.left+12||u>limits.right-12||v<limits.top+12||v>limits.bottom-12)return false;
    if(water(u,v,-2+padding)&&!onBridge(u,v))return false;
    for(const o of obstacleGrid.get(obstacleKey(u,v))||[]){
      const dx=u-o.u,dy=v-o.v;
      if(o.iso ? Math.abs(dy+dx/2)<o.a+padding&&Math.abs(dy-dx/2)<o.b+padding : dx*dx/(o.a+padding)**2+dy*dy/(o.b+padding)**2<1)return false;
    }return true;
  }
  const routes=new WeakMap();
  function motion(state,dx,dy,slide) {
    if(!Number.isFinite(dx+dy)||(!dx&&!dy))return false;
    const p=state.player,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.18));
    let moved=false;
    for(let i=0;i<steps;i++){
      const a=dx/steps,b=dy/steps,origin=uv(p.x,p.y);
      const sx=16*(a-b),sy=8*(a+b);
      let u=origin.u+sx,v=origin.v+sy;
      if(!walkable(u,v)){
        if(!slide)break;
        if(walkable(u,origin.v)&&Math.abs(sx)>.01)v=origin.v;
        else if(walkable(origin.u,v)&&Math.abs(sy)>.01)u=origin.u;
        else break;
      }
      const next=tile(u,v);p.walk=(Number.isFinite(p.walk)?p.walk:0)+Math.hypot(next.x-p.x,next.y-p.y)*4.3;
      if(Math.abs(u-origin.u)>.01)p.facing=u>origin.u?1:-1;
      p.x=next.x;p.y=next.y;moved=true;
    }
    return moved;
  }
  function move(state,dx,dy){routes.delete(state);return motion(state,dx,dy,true);}
  const gw=Math.ceil(W/8),gh=Math.ceil(H/4),grid=new Int8Array(gw*gh);
  const nodeKey=(u,v)=>clamp(Math.round((u-limits.left)/8),0,gw-1)+clamp(Math.round((v-limits.top)/4),0,gh-1)*gw;
  const nodePos=k=>({u:limits.left+(k%gw)*8,v:limits.top+Math.floor(k/gw)*4});
  function nodeOK(k){
    if(!grid[k]){const p=nodePos(k);grid[k]=walkable(p.u,p.v,.65)?1:-1;}
    return grid[k]>0;
  }
  function nearNode(u,v){
    const key=nodeKey(u,v),gx=key%gw,gy=Math.floor(key/gw);
    if(nodeOK(key))return key;
    for(let rad=1;rad<31;rad++){
      let best=-1,score=Infinity;
      for(let y=-rad;y<=rad;y++)for(let x=-rad;x<=rad;x++){
        if(Math.abs(x)!==rad&&Math.abs(y)!==rad)continue;
        const col=gx+x,row=gy+y;if(col<0||col>=gw||row<0||row>=gh)continue;
        const k=col+row*gw;if(!nodeOK(k))continue;
        const p=nodePos(k),d=dist(u,v,p.u,p.v);if(d<score){score=d;best=k;}
      }if(best>=0)return best;
    }return -1;
  }
  function clearLine(a,b){
    const dx=b.u-a.u,dy=b.v-a.v,n=Math.max(1,Math.ceil(Math.hypot(dx,dy*2)/1.6));
    for(let j=1;j<=n;j++){if(!walkable(a.u+dx*j/n,a.v+dy*j/n,.5))return false;}return true;
  }
  class OpenSet {
    constructor(){this.items=[];}
    put(key,score){
      const entry={key,score},a=this.items;let j=a.length;a.push(entry);
      while(j>0){const p=(j-1)>>1;if(a[p].score<=score)break;a[j]=a[p];j=p;}a[j]=entry;
    }
    take(){
      const a=this.items,result=a[0],last=a.pop();if(!a.length)return result.key;
      let i=0;while(2*i+1<a.length){
        let j=i*2+1;if(j+1<a.length&&a[j+1].score<a[j].score)j++;
        if(a[j].score>=last.score)break;a[i]=a[j];i=j;
      }a[i]=last;return result.key;
    }
  }
  function findRoute(from,to){
    if(walkable(to.u,to.v)&&clearLine(from,to))return [to];
    const first=nearNode(from.u,from.v),last=nearNode(to.u,to.v);
    if(first<0||last<0)return [];
    const h=k=>{const x=Math.abs(k%gw-last%gw),y=Math.abs(Math.floor(k/gw)-Math.floor(last/gw));return Math.max(x,y)+.41421356237*Math.min(x,y);};
    const open=new OpenSet(),parent=new Map(),cost=new Map([[first,0]]),closed=new Set();
    open.put(first,h(first));
    while(open.items.length){
      const k=open.take();if(k===last)break;if(closed.has(k))continue;closed.add(k);
      const x=k%gw,y=Math.floor(k/gw);
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        if(!i&&!j||x+i<0||x+i>=gw||y+j<0||y+j>=gh)continue;
        const n=k+i+j*gw;if(closed.has(n)||!nodeOK(n))continue;
        if(i&&j&&(!nodeOK(k+i)||!nodeOK(k+j*gw)))continue;
        const g=cost.get(k)+(i&&j?Math.SQRT2:1);if(g>=(cost.get(n)??Infinity))continue;
        const a=nodePos(k),b=nodePos(n);
        if(!clearLine(a,b))continue;
        cost.set(n,g);parent.set(n,k);open.put(n,g+h(n));
      }
    }
    if(first!==last&&!parent.has(last))return [];
    const points=[];let k=last;while(k!==first){points.push(nodePos(k));k=parent.get(k);}points.push(nodePos(first));points.reverse();
    if(walkable(to.u,to.v)&&clearLine(points[points.length-1],to))points.push(to);
    const smooth=[];let anchor=from,i=0;
    while(i<points.length){
      let j=i;while(j+1<points.length&&clearLine(anchor,points[j+1]))j++;
      smooth.push(points[j]);anchor=points[j];i=j+1;
    }return smooth;
  }
  function stepTo(state,target,dt){
    if(!target||!Number.isFinite(target.x+target.y))return true;
    const p=state.player;let r=routes.get(state);
    if(!r||r.x!==target.x||r.y!==target.y){
      r={x:target.x,y:target.y,path:findRoute(uv(p.x,p.y),uv(target.x,target.y)),i:0};routes.set(state,r);
    }
    let budget=Math.max(0,Math.min(dt,.3))*3.9;
    while(r.i<r.path.length){
      const point=r.path[r.i],q=tile(point.u,point.v),dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
      if(d<.012){r.i++;continue;}if(budget<=0)return false;
      const use=Math.min(budget,d);
      if(!motion(state,dx*use/d,dy*use/d,false)){routes.delete(state);return true;}
      if(use+.001<d)return false;
      budget-=use;r.i++;
    }
    routes.delete(state);return true;
  }
  function nearest(state){
    const {x,y}=state.player;
    let best=null,range=2.45;for(const s of sites){const d=Math.hypot(x-s.x,y-s.y);if(d<range){range=d;best=s;}}
    return best;
  }
  function validPosition(x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    const p=uv(x,y);return walkable(p.u,p.v);
  }
  const cameras=new WeakMap();
  const anchors={
    camp:[-24,-19],station:[-51,-123],spring:[-342,-153],grove:[165,122],
    yard:[-426,-12],greenhouse:[-182,-319],relay:[325,-311],sluice:[490,-45],clinic:[-550,-331]
  };
  function marker(c,u,v,active,t){
    const x=Math.round(u),y=Math.round(v)+(active?Math.round(Math.sin(t*2)) : 0),r=active?5:3;
    const diamond=[[x,y-r-1],[x+r,y],[x,y+r+1],[x-r,y]];
    poly(c,diamond,active?'#554833':'#38453a');line(c,[...diamond,diamond[0]],active?'#efc06a':'#d8c58e');
    if(active){rect(c,x-1,y-1,3,3,'#f4d18c');rect(c,x,y+r+3,1,2,'#c09c66');}
  }
  function sign(c,u,v,kind){
    const x=Math.round(u),y=Math.round(v);
    line(c,[[x-7,y],[x-7,y-16]],'#544e3e',2);line(c,[[x+6,y+2],[x+6,y-15]],'#544e3e',2);
    poly(c,[[x-11,y-21],[x+10,y-20],[x+10,y-10],[x-11,y-11]],'#394942');
    line(c,[[x-10,y-20],[x+9,y-19]],'#a6a285');line(c,[[x-10,y-12],[x+9,y-11]],'#7d826d');
    const chars=kind==='07'?['111','101','101','101','111']:['100','110','111','110','100'];
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)if(chars[i][j]==='1')rect(c,x-6+j,y-18+i,1,1,'#d4c69a');
    if(kind==='07'){rect(c,x-1,y-18,4,1,'#d4c69a');rect(c,x+2,y-17,1,2,'#d4c69a');rect(c,x+1,y-15,1,2,'#d4c69a');}
    else {rect(c,x,y-17,6,1,'#b9bd9d');rect(c,x,y-15,4,1,'#b9bd9d');}
    rect(c,x+8,y-13,2,2,'#966e4c');
  }
  function drawWires(c){
    for(const route of wires){
      for(let j=1;j<route.length;j++){
        const a=route[j-1],b=route[j];
        for(const [off,up] of [[-8,46],[9,49]]){
          const ax=a[0]+off,ay=a[1]-up,bx=b[0]+off,by=b[1]-up,mx=(ax+bx)/2,my=(ay+by)/2+Math.abs(bx-ax)*.06;
          c.strokeStyle=off<0?'#373d35':'#515446';c.lineWidth=1;c.beginPath();c.moveTo(ax+.5,ay+.5);c.quadraticCurveTo(mx,my,bx+.5,by+.5);c.stroke();
        }
      }
    }
  }
  function current(c,time,left,top,right,bottom,eco={}){
    for(let i=3;i<river.length;i+=4){
      const p=river[i];if(p.u<left-55||p.u>right+55||p.v<top-28||p.v>bottom+28)continue;
      const cycle=(time*.18+i*.371)%1,side=Math.sin(i*41)*riverWidth(p)*.67;
      const [x,y]=at(p,side);if(onBridge(x,y))continue;
      if((eco.pollution??46)>56&&i%12===3){
        const x=p.u-8,y=p.v+2;ellipse(c,x,y,8,2,'#716f51');rect(c,x-7,y,9,1,'#96916a');
        rect(c,x+4,y+1,4,1,'#7c8170');
      }else if((eco.water??63)<38&&i%8===3){
        const [x,y]=at(p,bank(p,1)-3);ellipse(c,x,y,8,2,'#85896c');
      }
      if(cycle<.58){
        const xp=x+cycle*12,len=3+Math.sin(cycle/.58*Math.PI)*8;
        rect(c,xp,y,len,1,(eco.pollution??46)<29?'#a2c2aa':'#8da797');rect(c,xp-4,y+2,len*.45,1,'#6e9387');
      }
    }
  }
  const animals=props.filter(o=>o.animal),habitats=new WeakMap();
  function wildlife(state,t,reduced){
    let field=habitats.get(state);
    if(!field){
      field={time:t,critters:animals.map(home=>({...home,home,face:1,phase:0}))};habitats.set(state,field);
    }
    const dt=reduced?0:clamp(t-field.time,0,.12);field.time=t;
    const life=state.eco?.wildlife??38,dirty=(state.eco?.pollution??46)>62,plants=state.eco?.plants??54;
    const visible=field.critters.filter(o=>life>=(o.minLife||((o.seed%2===0)?16:0)));
    if(!dt)return visible;
    const player=uv(state.player.x,state.player.y);
    for(const o of visible){
      const h=o.home,near=dist(o.u,o.v,player.u,player.v),period=t*.08+h.seed*.6;
      let goalU=h.u+Math.sin(period)*14,goalV=h.v+Math.cos(period*.71)*6,speed=3.5;
      if(o.type==='bird'&&dirty)goalV+=h.v>110?14:-15;
      if(o.type==='hare'&&plants<32){goalU-=13;goalV-=7;}
      const prey=o.type==='fox'?visible.find(a=>a.type==='hare'&&dist(a.u,a.v,o.u,o.v)<72):null;
      const fox=o.type==='hare'?visible.find(a=>a.type==='fox'&&dist(a.u,a.v,o.u,o.v)<65):null;
      if(prey){goalU=prey.u;goalV=prey.v;speed=9;}
      if(fox){goalU=o.u+(o.u-fox.u)*2;goalV=o.v+(o.v-fox.v)*2;speed=16;}
      if(near<(o.type==='bird'?43:51)){goalU=o.u+(o.u-player.u)*2;goalV=o.v+(o.v-player.v)*2;speed=o.type==='fox'?20:26;}
      if(dist(o.u,o.v,h.u,h.v)>110&&near>36){goalU=h.u;goalV=h.v;speed=6;}
      const dx=goalU-o.u,dy=goalV-o.v,len=Math.max(1,Math.hypot(dx,dy*2)),step=Math.min(len,dt*speed);
      const du=dx/len*step,dv=dy/len*step;
      if(o.type==='bird'||walkable(o.u+du,o.v+dv)){o.u+=du;o.v+=dv;}
      else if(walkable(o.u+du,o.v))o.u+=du;
      else if(walkable(o.u,o.v+dv))o.v+=dv;
      if(Math.abs(du)>.009)o.face=du<0?-1:1;
      o.phase+=step*(o.type==='bird'?.38:.31);
    }
    return visible;
  }
  function glow(c,x,y,r,strength){
    const g=c.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,'rgba(255,181,81,'+strength+')');g.addColorStop(.4,'rgba(233,147,65,'+strength*.46+')');g.addColorStop(1,'rgba(230,144,65,0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function atmosphere(c,state,t,box,actors,reduced){
    const {left,top,w,h}=box,clock=((Number(state.clock)||0)%1440+1440)%1440;
    const night=clock<295||clock>1260?1:clock<390?(390-clock)/95:clock>1090?(clock-1090)/170:0;
    const warm=clock>370&&clock<1130?Math.min(.068,Math.abs(clock-760)*.00019+.014):0;
    if(warm){c.fillStyle='rgba(245,194,104,'+warm+')';c.fillRect(left,top,w,h);}
    if(night){
      c.fillStyle='rgba(23,37,61,'+night*.64+')';c.fillRect(left,top,w,h);
      for(const o of actors){
        if(o.type==='lamp'){
          glow(c,o.u+8,o.v-16,13,night*.46);rect(c,o.u+7,o.v-18,2,2,'rgba(255,221,151,'+night+')');
          glow(c,o.u+8,o.v+1,17,night*.20);
        }else if(o.type==='fire'){
          glow(c,o.u,o.v-4,23+Math.sin(t*3)*2,night*.61);
          globalThis.SpriteArt?.draw(c,'fire',o.u,o.v,o.seed,t*4+o.seed,1,night*.81);
        }else if(o.type==='station' && globalThis.PrintArt?.hasSheet()){
          // Five arched windows on the river-facing brick elevation.
          for(let bay=0;bay<5;bay++){
            const x=o.u-59+bay*17,y=o.v-31+bay*2.5;
            c.fillStyle='rgba(246,194,116,'+night*.70+')';
            c.fillRect(Math.round(x),Math.round(y),2,5);c.fillRect(Math.round(x+4),Math.round(y+1),2,5);
            glow(c,x+2,y+3,10,night*.24);
          }
        }else if(o.type==='station'||o.type==='cabin'){
          const banks=o.type==='station'?[[26,16,34],[47,11,34]]:[[7,12,22]];
          for(const [a,len,wall] of banks){
            for(let i=0;i<len;i+=5){
              const [x,y]=platformPoint(o.u,o.v,a+i-o.a/2,o.b/2);
              const yy=y-wall+7;line(c,[[x,yy],[x+2,yy+1]],'rgba(255,202,119,'+night*.95+')',2);
              glow(c,x+1,yy,7,night*.24);
            }
          }
        }
      }
    }
    const weather=String(state.weather||'');
    if(/雨|rain|storm/i.test(weather)){
      c.fillStyle='rgba(56,79,87,.15)';c.fillRect(left,top,w,h);
      if(!reduced)for(let i=0;i<50;i++){
        const x=left+(i*131+(t*37))%w,y=top+(i*69+t*119)%h;
        line(c,[[x+2,y],[x,y+4]],'rgba(180,197,181,.46)');
      }
    }else if(weather==='薄雾'){
      for(let i=0;i<9;i++){
        const x=left-w*.23+(i*157+(reduced?0:t*1.3))%(w*1.48),y=top+(i*83+29)%h,span=28+i%3*13;
        line(c,[[x-span,y+1],[x-9,y],[x+7,y],[x+span,y-1]],'rgba(208,209,174,.11)',2);
      }
    }else if(weather==='灰风'){
      c.fillStyle='rgba(134,114,85,.14)';c.fillRect(left,top,w,h);
      for(let i=0;i<35;i++){
        const x=left+(i*71+t*29)%w,y=top+(i*73+t*2)%h;line(c,[[x,y],[x+3+i%4,y-1]],'rgba(210,194,155,.43)');
      }
    }else if(weather==='干热'){
      c.fillStyle='rgba(213,145,73,.11)';c.fillRect(left,top,w,h);
    }else if(weather==='低云'){
      c.fillStyle='rgba(64,79,77,.09)';c.fillRect(left,top,w,h);
    }
  }
  function render(canvas,state,view={}){
    const cssW=canvas.clientWidth||canvas.width||800,cssH=canvas.clientHeight||canvas.height||500;
    const scale=(cssW<560?1.58:cssW<820?1.85:cssW<1150?2.04:2.22)*(Number(view.zoom)||1);
    const w=Math.max(1,Math.round(cssW/scale)),h=Math.max(1,Math.round(cssH/scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    canvas.style.imageRendering='pixelated';
    const c=canvas.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;
    const {u,v}=uv(state.player.x,state.player.y),left=Math.round(clamp(u-w*(w<300?.51:.545),limits.left,Math.max(limits.left,limits.right-w))),top=Math.round(clamp(v-h*.55,limits.top,Math.max(limits.top,limits.bottom-h)));
    const right=left+w,bottom=top+h,t=view.reducedMotion?0:Number(view.time)||0;
    cameras.set(canvas,{u:left,v:top,w,h,markers:[]});
    const cam=cameras.get(canvas);
    const art=globalThis.PrintArt?.terrain("basin")||atlas||makeAtlas();c.setTransform(1,0,0,1,-left,-top);rect(c,left,top,w,h,'#595f49');
    const x0=Math.max(left,limits.left),x1=Math.min(right,limits.right),y0=Math.max(top,limits.top),y1=Math.min(bottom,limits.bottom);
    if(x1>x0&&y1>y0)c.drawImage(art,x0-limits.left,y0-limits.top,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
    current(c,t,left,top,right,bottom,state.eco);
    for(const site of sites)if(site.u>left-20 && site.u<right+20 && site.v>top-10 && site.v<bottom+12)
      globalThis.FieldTraces?.draw(c,state,site.id,site.u,site.v,t,view.reducedMotion);
    sign(c,23,4,'07');sign(c,-386,107,'salvage');sign(c,116,153,'marsh');
    const actors=[];
    const critters=wildlife(state,t,Boolean(view.reducedMotion));
    for(const o of staticObjects){
      if(o.v<top-37||o.v>bottom+145||o.u<left-92||o.u>right+92)continue;
      if(o.animal)continue;
      if((o.type==='flowers'||o.type==='herb'||o.type==='reeds')&&!o.site && (state.eco?.plants??54)<Math.min(50,(o.seed%9)*5))continue;
      actors.push(o);
    }
    for(const o of critters)if(o.u>=left-24&&o.u<=right+24&&o.v>=top-4&&o.v<=bottom+20)actors.push(o);
    if((state.eco?.plants??54)>64||state.lastPlant>=0){
      for(const [i,[x,y]] of [[129,151],[134,147],[149,149],[160,151],[173,147],[151,137]].entries()){
        if(x>left-12&&x<right+12&&y>top&&y<bottom+16)actors.push({type:i%3?'reeds':'flowers',u:x,v:y,seed:i+3});
      }
    }
    if(state.flags?.cistern)actors.push({type:'cistern',u:42,v:-25,seed:1});
    if(state.flags?.hide)actors.push({type:'hide',u:34,v:67,seed:1});
    actors.push({type:'player',u,v,seed:4,phase:state.player.walk||0,face:state.player.facing||1});
    actors.sort((a,b)=>a.v-b.v);
    let didWire=false;
    for(const o of actors){
      if(!didWire&&o.v>5){drawWires(c);didWire=true;}
      const x=Math.round(o.u),y=Math.round(o.v);
      if(o.type==='player' && globalThis.RangerArt){
        RangerArt.draw(c,x,y,{...state.player,time:t,action:view.action,actionPhase:view.actionPhase,reducedMotion:view.reducedMotion});
      }else if(o.building){
        const behind=v<o.v+2 && ((v>o.v-70 && Math.abs(u-o.u)<(o.a+o.b)*.45) || globalThis.PrintArt?.covers(o.type,u-o.u,v-o.v-18,o.seed));
        globalThis.BuildingArt?.draw(c,o.type,x,y,o.seed,behind?.44:1);
      }else{
        const overhead=(o.type==='tree'||o.type==='pine'||o.type==='snag') && v<o.v && (globalThis.PrintArt?.covers(o.type,u-o.u,v-o.v-18,o.seed) || (v>o.v-34 && Math.abs(u-o.u)<13));
        const fade=overhead?.50:1;
        const phase=o.phase??((o.type==='fire'||o.type==='lamp'||o.type==='spring')?t*4+o.seed:0);
        globalThis.SpriteArt?.draw(c,o.type,x,y,o.seed,phase,o.face??1,fade);
      }
    }
    if(!didWire)drawWires(c);
    atmosphere(c,state,t,{left,top,w,h},actors,Boolean(view.reducedMotion));
    if(view.markers!==false){
      const target=typeof view.targetId==='string'?view.targetId:view.targetId?.id;
      const local=nearest(state);
      const visible=sites.filter(s=>s.id===target||s.id===local?.id||dist(s.u,s.v,u,v)<158);
      visible.sort((a,b)=>dist(a.u,a.v,u,v)-dist(b.u,b.v,u,v));
      const selected=visible.slice(0,2);
      if(target&&siteById[target]&&!selected.some(s=>s.id===target))selected.push(siteById[target]);
      for(const s of selected){
        const [x,y]=anchors[s.id];if(x<left+4||x>right-4||y<top+6||y>bottom-5)continue;
        marker(c,x,y,s.id===target,t);cam.markers.push({x,y,site:s});
      }
    }
    if(view.waypoint&&Number.isFinite(view.waypoint.x+view.waypoint.y)){
      const p=uv(view.waypoint.x,view.waypoint.y),x=Math.round(p.u),y=Math.round(p.v);
      line(c,[[x-5,y],[x,y-3],[x+5,y],[x,y+3],[x-5,y]],'#eac278');
    }
    c.setTransform(1,0,0,1,0,0);
  }
  function goalAt(canvas,clientX,clientY){
    const box=canvas.getBoundingClientRect(),cam=cameras.get(canvas);if(!cam||!box.width||!box.height)return null;
    const u=cam.u+(clientX-box.left)*cam.w/box.width,v=cam.v+(clientY-box.top)*cam.h/box.height;
    const siteGoal=s=>({x:s.x,y:s.y,siteId:s.id});
    for(const m of cam.markers)if(Math.hypot(m.x-u,m.y-v)<11)return siteGoal(m.site);
    for(const s of sites)if(dist(u,v,s.u,s.v)<15)return siteGoal(s);
    for(const o of props){
      if(o.type==='tent'||o.type==='stash'&&o.u===-41||o.type==='npc'&&o.u===-40){
        if(Math.abs(u-o.u)<(o.type==='tent'?17:7)&&v>o.v-18&&v<o.v+3)return siteGoal(siteById.camp);
      }
    }
    for(const o of [...buildings].reverse()){
      const aw=(o.a+o.b)*.48,ah=o.type==='relay'||o.type==='tower'?90:52;
      const dx=Math.abs(u-o.u)/aw,dy=v-o.v;
      if(dx<.9&&dy<4-dx*3&&dy>-ah+dx*ah*.44)return siteGoal(siteById[o.site]);
    }
    if(walkable(u,v))return tile(u,v);
    const k=nearNode(u,v);if(k<0)return null;const p=nodePos(k);return tile(p.u,p.v);
  }
  const mapFrames=new WeakMap();
  function drawMap(canvas,state,large=false,selectedId=null){
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const player=uv(state.player.x,state.player.y);
    const scale=large?Math.min((w-30)/1270,(h-24)/638):Math.min(w/620,h/298);
    const center=large?{u:-41,v:-48}:player;
    const ox=w/2-center.u*scale,oy=h/2-center.v*scale,mp=(u,v)=>[u*scale+ox,v*scale+oy];
    mapFrames.set(canvas,{scale,ox,oy});
    c.setTransform(1,0,0,1,0,0);rect(c,0,0,w,h,'#222c26');
    // Contours are surveyed around the same wooded rises used to populate the atlas.
    for(let k=0;k<woods.length;k++){
      const [u,v,rx,ry]=woods[k];if(u*scale+ox<-rx*scale||u*scale+ox>w+rx*scale||v*scale+oy<-ry*scale||v*scale+oy>h+ry*scale)continue;
      for(let j=3;j>0;j--){const pts=[];
        for(let i=0;i<=36;i++){const a=i*Math.PI/18,z=(.3+j*.25)*(1+.095*Math.sin(a*3+k)+.07*Math.sin(a*5+k*.7));pts.push(mp(u+Math.cos(a)*rx*z,v+Math.sin(a)*ry*z));}
        if(j===3)poly(c,pts,'#2b382c');line(c,pts,j===1?'#394938':'#354234',large?.8:.58);
      }
    }
    const waterline=river.map(p=>mp(...at(p,bank(p,-1))));
    for(let i=river.length-1;i>=0;i--)waterline.push(mp(...at(river[i],bank(river[i],1))));
    poly(c,waterline,'#334a41');line(c,waterline,'#617264',large?.9:.6);
    for(const path of trails)line(c,path.filter((p,i)=>i%3===0).map(p=>mp(p.u,p.v)),'#62664c',large?1.1:.7);
    const rt=road.filter((p,i)=>i%2===0).map(p=>mp(p.u,p.v));
    line(c,rt,'#96967a',large?3:2);line(c,rt,'#4d5545',large?1.4:.8);
    for(const {a,b} of bridges){line(c,[mp(...a),mp(...b)],'#a49d7d',large?2:1);}
    for(const b of buildings){
      const pts=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>mp(...platformPoint(b.u,b.v,x*b.a,y*b.b)));
      poly(c,pts,'#73795d');line(c,[...pts,pts[0]],'#a19c78',large?.8:.6);
    }
    c.save();
    const spacing=large?42:27;
    for(let x=ox%spacing;x<w;x+=spacing)line(c,[[x,0],[x,h]],'rgba(134,146,115,.13)',.7);
    for(let y=oy%spacing;y<h;y+=spacing)line(c,[[0,y],[w,y]],'rgba(134,146,115,.13)',.7);
    c.restore();
    let target=state.targetId||state.trackedSite||state.quest?.targetId;
    if(!target&&globalThis.Game?.objective&&state.flags)target=globalThis.Game.objective(state)?.targetId;
    for(const s of sites){
      const [x,y]=mp(s.u,s.v),focus=s.id===target,k=focus?(large?4:3):(large?2.7:1.8);
      if(x<2||x>w-2||y<2||y>h-2)continue;
      if(s.id==='camp'&&!large&&!focus)continue;
      const pts=[[x,y-k],[x+k,y],[x,y+k],[x-k,y]];poly(c,pts,focus?'#d9b574':'#b8b79a');
      if(large){
        if(s.id===selectedId){
          const arm=3,span=7;
          for(const [xSign,ySign] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            const a=x+xSign*span,b=y+ySign*span;
            line(c,[[a-xSign*arm,b],[a,b],[a,b-ySign*arm]],'#d6c698');
          }
        }
        let tx=x+5,ty=y-3;
        if(s.id==='station'){tx=x-6;ty=y-9;c.textAlign='right';}
        else if(s.id==='camp'){ty=y+10;c.textAlign='left';}
        else c.textAlign='left';
        c.font='10px "Noto Sans CJK SC",sans-serif';c.lineWidth=3;c.strokeStyle='#273027';c.strokeText(s.name,tx,ty);c.fillStyle=focus?'#e5c88a':'#ced0b3';c.fillText(s.name,tx,ty);
      }
    }
    c.textAlign='left';const [x,y]=mp(player.u,player.v),d=large?4.5:3.8;
    c.fillStyle='#dfb367';c.beginPath();c.arc(x,y,d+1.3,0,Math.PI*2);c.fill();c.fillStyle='#344337';c.beginPath();c.arc(x,y,d-.1,0,Math.PI*2);c.fill();
    poly(c,[[x,y-d-1],[x+d*.73,y+d*.65],[x,y+d*.27],[x-d*.73,y+d*.65]],'#f7d68b');
    if(!large&&target&&siteById[target]){
      const [tx,ty]=mp(siteById[target].u,siteById[target].v);
      if(Math.hypot(x-tx,y-ty)<9){
        const span=6;line(c,[[tx,ty-span],[tx+span,ty],[tx,ty+span],[tx-span,ty],[tx,ty-span]],'#dcb978');
      }
    }
    if(large){
      c.fillStyle='#7b876e';c.font='9px monospace';c.fillText('N',w-17,15);
      line(c,[[w-14,19],[w-14,34]],'#a9ae90');
      poly(c,[[w-14,17],[w-17,23],[w-14,22],[w-11,23]],'#b7bba0');
    }
  }
  function siteAtMap(canvas,clientX,clientY){
    const frame=mapFrames.get(canvas),b=canvas.getBoundingClientRect();if(!frame||!b.width)return null;
    const x=(clientX-b.left)*canvas.width/b.width,y=(clientY-b.top)*canvas.height/b.height;
    let best=null,d=15;
    for(const s of sites){const n=Math.hypot(x-frame.ox-s.u*frame.scale,y-frame.oy-s.v*frame.scale);
      if(n<d){d=n;best=s;}}
    return best;
  }
  globalThis.World={bakeTerrain:()=>atlas||makeAtlas(),sites,start,siteById,render,move,nearest,goalAt,stepTo,drawMap,siteAtMap,validPosition,project:uv};
})();
