/* Architecture sprites for ASHTIDE. All dimensions are in native game pixels. */
(() => {
  'use strict';

  const ink = '#222b29';
  const deep = '#303b37';
  const soot = '#425049';
  const iron = '#59665e';
  const patina = '#788679';
  const glint = '#a7ac91';
  const brass = '#b59763';
  const orange = '#bc7848';
  const lightRust = '#d3965c';
  const darkRust = '#754a38';
  const moss = ['#465443', '#59694b', '#74805a', '#879064'];
  const types = {
    station:    { size: [169, 156], anchor: [84, 118], floor: [77, 49], paint: station },
    tower:      { size: [98, 154], anchor: [47, 129], floor: [37, 34], paint: tower },
    greenhouse: { size: [114, 95], anchor: [55, 64], floor: [62, 39], paint: greenhouse },
    depot:      { size: [156, 116], anchor: [80, 81], floor: [74, 39], paint: depot },
    relay:      { size: [100, 120], anchor: [50, 92], floor: [49, 36], paint: relay },
    sluice:     { size: [126, 104], anchor: [61, 69], floor: [66, 47], paint: sluice },
    cabin:      { size: [102, 91], anchor: [52, 63], floor: [43, 32], paint: cabin }
  };

  // Scanline fills and Bresenham strokes keep diagonal edges completely unfiltered.
  function renderer(ctx, spec, seed) {
    const [u, v] = spec.floor;
    const [ox, oy] = spec.anchor;
    let state = (seed ^ 0x9e3779b9) >>> 0;
    function random() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    function rect(x, y, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    function line(a, b, c, width = 1) {
      let x = Math.round(a[0]), y = Math.round(a[1]);
      const tx = Math.round(b[0]), ty = Math.round(b[1]);
      const dx = Math.abs(tx - x), dy = -Math.abs(ty - y);
      const sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
      const bias = Math.floor(width / 2);
      let error = dx + dy;
      ctx.fillStyle = c;
      while (true) {
        ctx.fillRect(x - bias, y - bias, width, width);
        if (x === tx && y === ty) break;
        const e = 2 * error;
        if (e >= dy) { error += dy; x += sx; }
        if (e <= dx) { error += dx; y += sy; }
      }
    }
    function poly(points, color, edge) {
      let lo = Infinity, hi = -Infinity;
      for (const point of points) { lo = Math.min(lo, point[1]); hi = Math.max(hi, point[1]); }
      ctx.fillStyle = color;
      for (let y = Math.ceil(lo - 0.5); y < hi; y++) {
        const row = y + 0.5, xs = [];
        for (let i = 0; i < points.length; i++) {
          const a = points[i], b = points[(i + 1) % points.length];
          if ((a[1] <= row && b[1] > row) || (b[1] <= row && a[1] > row)) {
            xs.push(a[0] + (row - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
          }
        }
        xs.sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i += 2) {
          const start = Math.ceil(xs[i - 1] - 0.5), end = Math.ceil(xs[i] - 0.5);
          ctx.fillRect(start, y, Math.max(0, end - start), 1);
        }
      }
      if (edge) points.forEach((p, i) => line(p, points[(i + 1) % points.length], edge));
    }
    function ellipse(x, y, rx, ry, color) {
      ctx.fillStyle = color;
      for (let i = -ry; i <= ry; i++) {
        const n = Math.round(rx * Math.sqrt(Math.max(0, 1 - (i * i) / (ry * ry))));
        ctx.fillRect(Math.round(x) - n, Math.round(y) + i, 2 * n + 1, 1);
      }
    }
    const p = (a, b, h) => [ox + a - b - (u - v) / 2, oy + (a + b - (u + v) / 2) / 2 - h];
    const world = (pts, c, e) => poly(pts.map(t => p(...t)), c, e);
    const wl = (a, b, c, w) => line(p(...a), p(...b), c, w);
    function surface(o, ax, ay) {
      const uv = (x, y) => p(o[0] + ax[0] * x + ay[0] * y, o[1] + ax[1] * x + ay[1] * y, o[2] + ax[2] * x + ay[2] * y);
      return {
        uv,
        box(x, y, w, h, c, e) { poly([uv(x,y), uv(x+w,y), uv(x+w,y+h), uv(x,y+h)], c, e); },
        ln(x, y, x2, y2, c, w) { line(uv(x,y), uv(x2,y2), c, w); },
        shape(coords, c, e) { poly(coords.map(a => uv(...a)), c, e); }
      };
    }
    const front = (a,b,z) => surface([a,b,z], [1,0,0], [0,0,-1]);
    const side = (a,b,z) => surface([a,b,z], [0,-1,0], [0,0,-1]);
    const top = (a,b,z) => surface([a,b,z], [1,0,0], [0,1,0]);
    return {u,v,ox,oy,p,world,wl,rect,line,poly,ellipse,surface,front,side,top,random,
      int: (a,b) => a + Math.floor(random() * (b - a + 1)), pick: arr => arr[Math.floor(random() * arr.length)]};
  }

  function block(g, a, b, w, d, low, high, colors) {
    g.front(a,b+d,high).box(0,0,w,high-low,colors[1],ink);
    g.side(a+w,b+d,high).box(0,0,d,high-low,colors[2],ink);
    g.top(a,b,high).box(0,0,w,d,colors[0],ink);
  }
  function contact(g, x = 0, y = 0, w = g.u, d = g.v) {
    const ground = g.top(x,y,0);
    ground.shape([[-4,1],[w-1,-3],[w+6,0],[w+9,d-5],[w+5,d+2],[w-4,d+4],[1,d+3],[-5,d-4]],'rgba(28,32,23,0.22)');
    ground.shape([[0,1],[w,0],[w+4,3],[w+4,d],[w,d+3],[-1,d+1]],'rgba(23,29,23,0.29)');
  }
  function chips(g, s, x, y, w, h, count, palette, maxW = 3, maxH = 2) {
    for (let i = 0; i < count; i++) {
      const sw = Math.min(w,g.int(1,maxW)), sh = Math.min(h,g.int(1,maxH));
      s.box(x + g.random()*(w-sw), y + g.random()*(h-sh), sw, sh, g.pick(palette));
    }
  }
  function slab(g, a,b,w,d,z=4) {
    block(g,a-1,b-1,w+2,d+2,0,z,['#7a8069','#616a57','#495447']);
    const f=g.front(a-1,b+d+1,z), s=g.side(a+w+1,b+d+1,z);
    for(let t=4;t<w;t+=10) {f.ln(t,0,t,z-1,'#515a4c'); f.ln(t+1,0,t+4,0,glint);}
    chips(g,s,1,0,d-1,z-1,9,[soot,'#69735d'],3,1);
  }
  function masonry(g,s,w,h,shade) {
    const grays=shade ? ['#49574d','#525f53','#596557','#414e46'] : ['#727e67','#7e886f','#828b70','#65725f'];
    for(let row=0;row<h;row+=4) {
      for(let x=(row%8 ? -5 : 0);x<w;x+=10) {
        const l=Math.max(1,x+1), r=Math.min(w-1,x+9);
        if(r>l && g.random()<0.73) s.box(l,row+1,r-l,Math.min(3,h-row-1),g.pick(grays));
      }
    }
    chips(g,s,1,2,w-2,h-3,Math.floor(w*0.5),grays,4,1);
  }
  const glyphs = {
    '0':['111','101','101','101','111'], '7':['111','001','010','010','010'],
    '4':['101','101','111','001','001'], '2':['111','001','111','100','111'],
    'B':['110','101','110','101','110'], 'R':['110','101','110','101','101']
  };
  function mark(s, txt, x,y, cellW,cellH, color) {
    for (const char of txt) {
      const rows=glyphs[char];
      if(rows) rows.forEach((row,j)=>[...row].forEach((bit,i)=>{if(bit==='1')s.box(x+i*cellW,y+j*cellH,cellW,cellH,color);}));
      x+=4*cellW;
    }
  }
  function windowUnit(s,x,y,w,h,warm=true) {
    s.box(x-1,y-1,w+2,h+3,deep);
    s.box(x,y,w,h,ink);
    const gap=2, step=Math.max(4,Math.floor((w-1)/3));
    for(let off=1;off<w-1;off+=step) {
      const gw=Math.min(w-off-1,step-gap+1);
      s.box(x+off,y+1,gw,h-2,warm?'#a36e42':'#566c65');
      s.box(x+off,y+2,gw,Math.max(1,h*0.40),warm?'#e6b56a':'#83968a');
      s.box(x+off,y+h-4,Math.min(2,gw),2,warm?'#c78b4e':'#647b72');
    }
    s.ln(x,y+h/2+1,x+w,y+h/2+1,soot);
    s.ln(x-2,y+h+1,x+w+1,y+h+1,patina);
    s.ln(x-1,y-1,x+w,y-1,glint);
  }
  function vent(s,x,y,w,h) {
    s.box(x,y,w,h,ink); s.ln(x,y,x+w,y,patina);
    for(let j=2;j<h-1;j+=2)s.ln(x+1,y+j,x+w-2,y+j,iron);
  }
  function door(s,x,y,w,h,wood=false) {
    s.box(x-1,y-1,w+2,h+1,ink); s.box(x,y,w,h,wood?'#6d5f48':'#4d6058');
    for(let i=2;i<w;i+=3)s.ln(x+i,y+1,x+i,y+h-1,wood?'#524c3e':'#40524c');
    s.ln(x+1,y,x+w-1,y,patina);s.ln(x+1,y+1,x+1,y+h-1,iron);
    s.box(x+w-3,y+h*0.58,2,1,'#beac79');
  }
  function pipe(g, points, width, base='#69746b', lit='#9ca18a') {
    for(let j=1;j<points.length;j++)g.wl(points[j-1],points[j],ink,width+2);
    for(let j=1;j<points.length;j++)g.wl(points[j-1],points[j],base,width);
    for(let j=1;j<points.length;j++){
      const a=g.p(...points[j-1]),b=g.p(...points[j]);
      const off=Math.floor(width/3);g.line([a[0]-off,a[1]-1],[b[0]-off,b[1]-1],lit);
    }
  }
  function vines(g,s,x,y,w,depth) {
    for(let k=0;k<w;k+=2){
      if(g.random()<0.3)continue;
      const drop=g.int(1,depth), t=x+k+g.int(-1,0);
      s.ln(t,y,t,y+drop,g.pick(moss.slice(0,2)));
      for(let j=0;j<drop;j+=2) s.box(t+g.int(-1,1),y+j,g.int(1,3),1,g.pick(moss));
    }
  }
  function roofPanels(g,s,w,d,colors,count) {
    s.box(0,0,w,d,colors[1],ink);
    let x=0;
    while(x<w) {
      const next=Math.min(w,x+g.int(9,16));
      s.box(x,0,next-x,d,g.pick(colors.slice(1,4)));
      for(let t=x+2;t<next;t+=3) {
        s.ln(t,1,t,d-1,g.pick([colors[1],colors[3],colors[4]]));
        if(g.random()<0.5)s.ln(t+1,2,t+1,g.int(3,Math.max(4,d-3)),colors[4]);
      }
      s.ln(x,0,x,d-1,colors[0]);
      s.ln(x+1,1,x+1,d-1,colors[4]);
      x=next;
    }
    chips(g,s,1,2,w-2,d-3,count,[colors[0],colors[1],colors[3],colors[4]],3,3);
    for(let t=3;t<w;t+=7) {
      s.ln(t,d-2,t+1,d-2,colors[0]); s.ln(t,d-3,t,d-3,colors[4]);
    }
    s.ln(0,d,w,d,ink);s.ln(0,d-1,w,d-1,colors[4]);
  }
  function chimney(g,x,y,z,h) {
    block(g,x-2,y-2,7,7,z,z+3,[iron,soot,deep]);
    block(g,x,y,4,4,z+2,z+h,['#a78b6d','#9d7557','#665443']);
    block(g,x-1,y-1,6,6,z+h-3,z+h+1,[iron,'#a08261','#594d41']);
    g.top(x,y,z+h+1).box(0,0,4,4,ink);
    g.front(x,y+4,z+h-5).ln(0,0,3,0,glint);
  }

  function station(g) {
    const {u,v}=g;
    contact(g); slab(g,0,0,u,v,5);
    block(g,0,0,u,v,5,34,['#646e5d','#687460','#49574c']);
    const f=g.front(0,v,34), s=g.side(u,v,34);
    masonry(g,f,u,28,false);masonry(g,s,v,28,true);
    f.box(0,22,u,5,'#535f4e');s.box(0,22,v,5,'#414f43');
    for(let x=0;x<u;x+=19){ f.box(x,0,2.5,28,'#58634f');f.ln(x,2,x,22,'#8c9273');}
    // A worn stencil and glass workshop bays fill the long street facade.
    f.shape([[1,2],[20,2],[22,5],[22,23],[3,23],[1,21]],'#eadbb4');
    mark(f,'07',3,5,2.5,3.0,'#7d4d3e');
    f.ln(3,21,20,21,'#a87d56');f.box(7,13,2,1,'#d2b788');
    windowUnit(f,25,4,33,13);
    for(let i=0;i<5;i++){
      const x=27+i*6;
      f.shape([[x,6],[x+4,6],[x,10]],'#ead3a0');
      f.ln(x+4,5,x+4,16,deep);
    }
    door(f,62,7,10,21);
    f.box(24,19,19,2,soot); f.ln(25,19,42,19,patina);
    for(let x=26;x<41;x+=4)f.ln(x,21,x,24,deep);
    f.box(61,4,13,2,deep);f.box(64,3,5,2,'#bf9b62');f.box(65,3,3,1,'#edc77a');
    windowUnit(s,15,4,16,9,false); vent(s,34,6,10,9);
    s.box(3,6,7,9,'#35433e');s.box(4,7,5,5,iron);s.box(5,8,2,1,brass);
    g.world([[u,0,34],[u,v/2,53],[u,v,34]],'#566052',ink);
    for(let d=5;d<v-4;d+=4) {
      const h=34+19*(1-Math.abs(d-v/2)/(v/2));
      g.wl([u,d,35],[u,d,h-2],'#69715e');
    }
    const sideGable=g.side(u,v,46);
    vent(sideGable,19,2,12,8);
    const rear=g.surface([-3,-3,33],[1,0,0],[0,1,20/(v/2+3)]);
    roofPanels(g,rear,u+6,v/2+3,['#60483a','#856545','#916c49','#9d7049','#b18a5d'],27);
    const roof=g.surface([-3,v/2,53],[1,0,0],[0,1,-20/(v/2+3)]);
    const reds=['#6d4938','#946047','#a96d49','#b77b54','#d09563'];
    roofPanels(g,roof,u+6,v/2+3,reds,85);
    roof.ln(0,0,u+6,0,'#e0ac79',2);
    // An old flood-service plate: the crest is cut through the vermilion roof ink.
    const crest=[[19,24],[24,21],[28,17],[31,12],[35,9],[40,9],[44,12],[45,15],
      [41,12],[39,12],[41,15],[38,14],[38,17],[35,15],[32,17],[30,21],
      [34,20],[38,17],[35,22],[30,25]];
    roof.shape(crest.map(([a,b])=>[a+1,b+1]),'#313e45');
    roof.shape(crest,'#f5e9c4');
    roof.shape([[15,24],[21,22],[27,18],[23,23],[19,25]],'#e9dab4');
    roof.ln(35,11,39,10,'#d39b62');roof.ln(27,25,34,24,'#efdcb0');

    // Side access patch, folded sheet repairs and oxidized fasteners.
    roof.box(5,10,11,9,'#6f7463','#514f43');
    for(let i=2;i<11;i+=3)roof.ln(5+i,11,5+i,18,'#9a9980');
    roof.box(55,6,9,13,'#805d46');roof.ln(56,6,63,6,'#bc9167');
    vines(g,roof,7,24,15,4);vines(g,f,2,1,9,8);vines(g,s,37,1,10,6);
    g.wl([-3,v+3,32],[u+3,v+3,32],'#3e4941',3);
    g.wl([-3,v+3,33],[u+3,v+3,33],'#a69675');
    for(const truss of [1,21,43,63,76]) {
      g.wl([truss,v+1,25],[truss,v+5,31],deep,3);
      g.wl([truss,v+1,26],[truss,v+5,32],'#b7ad8e');
    }

    // Raised ridge monitor with a row of narrow, smoked clerestory lights.
    block(g,18,17,34,10,48,58,['#706d56','#56645a','#425149']);
    const upper=g.front(18,27,58);
    for(let x=2;x<32;x+=6){upper.box(x,2,4,4,deep);upper.ln(x,3,x+3,3,'#c1ad73');}
    const cap=g.surface([16,15,60],[1,0,0],[0,1,-0.17]);
    roofPanels(g,cap,38,14,['#575949','#7d7b5e','#83856b','#989579','#b0a686'],17);
    // A flared salt-air intake hood, with a dark open throat and five carved flutes.
    const hood=g.p(9,17,48), hx=hood[0],hy=hood[1];
    g.poly([[hx-4,hy],[hx-4,hy-14],[hx-11,hy-17],[hx-13,hy-25],[hx-8,hy-29],
      [hx+2,hy-30],[hx+8,hy-25],[hx+9,hy-18],[hx+5,hy-11],[hx+5,hy]],'#897b60',ink);
    g.poly([[hx-13,hy-24],[hx-8,hy-29],[hx+1,hy-29],[hx+3,hy-26],
      [hx-2,hy-18],[hx-8,hy-17]],deep,ink);
    for(let i=0;i<5;i++)g.line([hx-9+i*2,hy-25],[hx-9+i*2,hy-20-i%2],'#81938a');
    g.line([hx-12,hy-24],[hx-8,hy-28],'#e2d1a5',2);
    g.line([hx-8,hy-28],[hx+1,hy-29],'#ead9b3',2);
    g.line([hx+4,hy-23],[hx+6,hy-19],'#d59263',2);
    g.rect(hx-5,hy-6,11,2,'#4d554a');g.rect(hx-3,hy-6,5,1,'#b5a181');
    // Riveted furnace exhaust with offset cap and an access ladder on the ridge end.
    const stack=g.p(59,19,51);
    g.ellipse(stack[0],stack[1],6,3,deep);
    g.rect(stack[0]-3,stack[1]-21,7,21,'#6f6150');
    g.rect(stack[0]-2,stack[1]-21,2,21,'#b08a65');
    g.rect(stack[0]+2,stack[1]-21,2,21,'#4f5144');
    for(const ly of [2,8,16,20]) {
      g.rect(stack[0]-4,stack[1]-ly,9,2,'#58584b');
      g.rect(stack[0]-3,stack[1]-ly,5,1,'#a99575');
    }
    g.ellipse(stack[0],stack[1]-22,5,2,'#b09b79');
    g.ellipse(stack[0],stack[1]-22,3,1,ink);
    g.wl([56,16,52],[56,16,64],'#6a7060');
    for(let h=54;h<65;h+=3)g.wl([56,16,h],[59,17,h],patina);
    // Salt-rag windstreamer and the ridge-end tuning fork interrupt the roof line.
    const pole=g.p(11,18,55);
    g.line(pole,[pole[0],pole[1]-34],ink,2);
    g.line([pole[0]-1,pole[1]-17],[pole[0]-1,pole[1]-34],'#c7c0a0');
    g.poly([[pole[0],pole[1]-33],[pole[0]-7,pole[1]-35],[pole[0]-15,pole[1]-32],
      [pole[0]-24,pole[1]-33],[pole[0]-19,pole[1]-30],[pole[0]-24,pole[1]-28],
      [pole[0]-14,pole[1]-28],[pole[0]-7,pole[1]-31],[pole[0],pole[1]-28]],'#d86946',ink);
    g.line([pole[0]-14,pole[1]-30],[pole[0]-8,pole[1]-32],'#e9dcae');
    // Rain leader, large external pump pipe and bracket straps.
    pipe(g,[[u+2,2,31],[u+2,2,5],[u+4,4,3]],3,'#747e6c','#abb29a');
    pipe(g,[[u+1,8,12],[u+3,9,12],[u+3,30,12],[u+3,34,9],[u+3,34,5]],5,'#867a60','#b5a17b');
    for(let d=12;d<32;d+=8)g.wl([u+3,d,10],[u+3,d,15],'#4e5346',2);
    // Entrance step and the bolted side compressor on its own plinth.
    block(g,60,v,15,4,0,3,['#969781','#6a715f',iron]);
    block(g,u+1,10,9,16,0,3,['#7b806c',iron,soot]);
    block(g,u+2,12,7,11,3,10,['#82907c','#677968','#465a50']);
    vent(g.side(u+9,23,10),1,1,8,5);
    // Offset drive wheel, viewed from the pump end with an elliptical rim.
    const wheel=g.p(u+5,34,15);
    for(const [rx,ry,col] of [[9,12,ink],[8,11,'#c3804e'],[6,9,'#334542']])g.ellipse(...wheel,rx,ry,col);
    for(let n=0;n<8;n++){
      const t=n*Math.PI/4;
      g.line(wheel,[wheel[0]+6*Math.cos(t),wheel[1]+9*Math.sin(t)],n%2?'#b48357':'#d2ad79',2);
    }
    g.ellipse(...wheel,3,4,'#534c3e');g.rect(wheel[0]-1,wheel[1]-2,2,2,'#e6cd9a');
    vines(g,f,0,23,10,4);
    // The two supply drums sit off the left loading corner.
    block(g,0,v+3,14,9,0,2,['#79715a','#575746','#454d42']);
    for(const [ua,va,col] of [[9,v+7,'#786a4c'],[2,v+6,'#876548']]) {
      const b=g.p(ua,va,2), x=b[0], y=b[1];
      g.ellipse(x,y,4,2,ink);g.rect(x-4,y-8,9,8,col);
      g.rect(x-3,y-7,2,6,'#a1845d');g.rect(x+2,y-7,2,6,'#655b48');
      for(const yy of [y-2,y-6])g.rect(x-4,yy,9,1,'#525a49');
      g.ellipse(x,y-8,4,2,'#a19573');g.rect(x-2,y-9,2,1,'#c3ac81');g.rect(x+1,y-8,1,1,deep);
    }
    f.ln(21,24,22,22,brass);f.ln(24,25,26,22,brass);
  }

  function tower(g) {
    const cx=g.ox, cy=g.oy;
    contact(g,-1,-1,39,37);
    const supports=[[2,1],[34,1],[2,31],[34,31]];
    function at(u,v,h) {
      const scale=1-0.18*h/53;
      return g.p(18+(u-18)*scale,16+(v-16)*scale,h);
    }
    function steel(a,b,lit,width=2) {
      g.line(a,b,ink,width+2);g.line(a,b,lit,width);
      if(width>2)g.line([a[0]-1,a[1]],[b[0]-1,b[1]],patina);
    }
    function braced(a,b) {
      for(const [low,hi] of [[5,25],[26,49]]) {
        steel(at(...a,low),at(...b,hi),'#697565',1);
        steel(at(...b,low),at(...a,hi),'#59685c',1);
        steel(at(...a,hi),at(...b,hi),'#777c68',2);
      }
    }
    for(const [u,v] of supports)block(g,u-3,v-3,6,6,0,3,['#989780','#6b7360','#4f5b50']);
    braced(supports[0],supports[1]);braced(supports[0],supports[2]);
    for(const [u,v] of supports) steel(at(u,v,3),at(u,v,54),'#657363',3);
    pipe(g,[[17,17,2],[17,17,59]],4,'#7b7160','#9b9278');
    braced(supports[1],supports[3]);braced(supports[2],supports[3]);
    for(const [u,v] of supports.slice(1)){
      const q=at(u,v,27);g.rect(q[0]-2,q[1]-1,4,3,'#8f795b');g.rect(q[0]-1,q[1],1,1,glint);
    }
    // Collar below the riveted bowl, and the bulging bottom plate.
    g.poly([[cx-26,cy-61],[cx+27,cy-61],[cx+23,cy-53],[cx+11,cy-48],[cx-7,cy-48],[cx-21,cy-52]],'#6b5443',ink);
    g.line([cx-22,cy-54],[cx-7,cy-50],'#9c7855',2);
    const tx=cx, topY=cy-87, bottomY=cy-62, rx=28;
    const bands=['#a66349','#b67552','#ae6b4a','#a15e44','#92553d','#7f4d39','#694438'];
    for(let x=-rx;x<=rx;x++){
      const arc=Math.round(8*Math.sqrt(Math.max(0,1-x*x/(rx*rx))));
      const ix=Math.min(bands.length-1,Math.floor((x+rx)/(2*rx+1)*bands.length));
      g.rect(tx+x,topY+arc,1,bottomY-topY+1,bands[ix]);
      if(x===-rx || x===rx)g.rect(tx+x,topY,1,bottomY-topY+1,ink);
    }
    function arcLine(y,col,width=1) {
      let prev=[tx-rx,y];
      for(let x=-rx+1;x<=rx;x++) {
        const n=[tx+x,y+8*Math.sqrt(Math.max(0,1-x*x/(rx*rx)))];
        g.line(prev,n,col,width);prev=n;
      }
    }
    for(let i=0;i<92;i++) {
      const x=g.int(-25,25), arc=Math.round(8*Math.sqrt(1-x*x/(rx*rx)));
      const y=g.int(topY+arc+2,bottomY+arc-5);
      g.rect(tx+x,y,g.int(1,3),g.int(1,2),g.pick(['#8b5841','#a46a49','#ab6748','#bc7a51','#784b39']));
    }
    for(let x=-23;x<24;x+=9) {
      const arc=Math.round(8*Math.sqrt(1-x*x/(rx*rx)));
      g.rect(tx+x,topY+arc,1,24,'#815742');
      g.rect(tx+x+1,topY+arc+1,1,g.int(3,12),'#c38b60');
      for(let y=topY+arc+3;y<bottomY+arc-1;y+=6)g.rect(tx+x,y,1,1,'#d1996a');
    }
    arcLine(bottomY+1,ink,2); arcLine(bottomY-1,'#ada083',2);
    arcLine(topY+13,'#7d5c47'); arcLine(topY+14,'#b48b67');
    // Chipped municipal number painted directly onto the tank.
    const stamp={box(x,y,w,h,col){g.rect(tx-12+x,cy-78+y,w,h,col);}};
    mark(stamp,'04',0,0,2,2,'#d7c8a1');g.rect(tx-11,cy-73,2,1,'#a47050');
    g.ellipse(tx,topY,28,8,'#514839');
    g.poly([[tx-28,topY],[tx-23,topY-4],[tx-6,topY-12],[tx,topY-13],[tx+26,topY-3],[tx+28,topY],[tx+19,topY+4],[tx,topY+7],[tx-14,topY+6]],'#a57451',ink);
    g.poly([[tx-26,topY-1],[tx-5,topY-12],[tx-12,topY+4],[tx-21,topY+2]],'#bd895f');
    g.poly([[tx-4,topY-12],[tx+6,topY+5],[tx+19,topY+3]],'#89664d');
    for(const dx of [-19,-9,7,20])g.line([tx-4,topY-12],[tx+dx,topY+(Math.abs(dx)>14?3:6)],'#78654e');
    arcLine(topY,'#5c5547',2);arcLine(topY-1,'#c6a57d');
    g.ellipse(tx-3,topY-12,5,2,'#625e4c');g.rect(tx-4,topY-16,3,4,deep);
    g.line([tx-2,topY-16],[tx-2,topY-22],iron);g.rect(tx-3,topY-22,2,1,glint);
    // Safety gallery, alternating depth staff, and the long wind vane above the tank.
    const gallery=[];
    for(let i=0;i<=16;i++){
      const t=i*Math.PI/16;
      gallery.push([cx-32*Math.cos(t),bottomY+8*Math.sin(t)+3]);
    }
    for(let i=1;i<gallery.length;i++) {
      g.line(gallery[i-1],gallery[i],ink,3);
      g.line([gallery[i-1][0],gallery[i-1][1]-5],[gallery[i][0],gallery[i][1]-5],'#bbaf8a');
      if(i%3===1)g.line([gallery[i][0],gallery[i][1]-5],gallery[i],ink,2);
    }
    // Long expansion joint and vertical enamel municipal water gauge.
    const gaugeX=cx-24;
    g.rect(gaugeX-1,bottomY+1,4,18,ink);
    for(let i=0;i<6;i++) {
      g.rect(gaugeX,bottomY+2+i*3,2,3,i%2?'#e8d4a4':'#ba6847');
      g.rect(gaugeX+2,bottomY+2+i*3,1,1,'#e9dcb7');
    }
    const staff=cx-23;
    for(let i=0;i<7;i++){
      g.rect(staff,topY+2+i*3,3,3,i%2?'#dda951':'#e8e1bd');
      g.rect(staff+3,topY+2+i*3,2,1,'#2d393b');
    }
    const vx=cx-2,vy=topY-25;
    g.line([vx,topY-13],[vx,vy-4],'#8d927d',2);
    g.line([vx-13,vy+2],[vx+13,vy-2],'#a58155');
    g.poly([[vx-15,vy+2],[vx-7,vy-3],[vx-5,vy+3]],'#d4774c',ink);
    g.poly([[vx+6,vy-2],[vx+13,vy-6],[vx+12,vy-1],[vx+6,vy+1]],'#dbcca0',ink);
    const lx=cx+22, yt=topY+2, yb=cy+2;
    for(const x of [lx,lx+5]){
      g.line([x,yt-2],[x,yb],ink,2);g.line([x,yt-3],[x,yb-1],'#929780');
    }
    for(let y=yt+1;y<yb;y+=4)g.line([lx,y],[lx+5,y-1],patina);
    for(let y=yt+4;y<yt+24;y+=7){
      g.line([lx-1,y],[lx+1,y+2],iron);g.line([lx+1,y+2],[lx+6,y+1],glint);
    }
  }

  function greenhouse(g) {
    const {u,v}=g, ridge=v/2, wall=19, peak=34;
    contact(g);slab(g,0,0,u,v,4);
    g.top(0,0,4).box(0,0,u,v,'#35463b',ink);
    const f=g.front(0,v,wall), s=g.side(u,v,wall);
    f.box(0,0,u,15,'#415b50',ink);s.box(0,0,v,15,'#3b5147',ink);
    const glass=['#627d70','#6c8172','#728779','#7c9585','#6f897e'];
    for(let x=0;x<u;x+=10) {
      const w=Math.min(10,u-x);
      if(w<3) continue;
      f.box(x+1,1,w-2,12,g.pick(glass));
      f.shape([[x+2,2],[x+w-2,2],[x+2,8]],'#91a194');
      f.box(x+1,11,w-2,3,'#435b48');
      f.ln(x,0,x,15,'#293f37',2); f.ln(x+1,1,x+1,15,'#a0a58b');
    }
    for(let j=1;j<85;j++){
      const x=g.int(2,u-2),y=g.int(7,15);
      f.ln(x,y,x+g.int(-2,2),y-g.int(0,3),g.pick(['#758866','#637b59','#455e49','#80906b']));
    }
    f.ln(0,8,u,8,'#536b5d');f.ln(0,14,u,14,glint);
    f.box(0,14,u,3,'#716b54');
    s.shape([[0,0],[ridge,-15],[v,0]],'#677e70',ink);
    for(let x=0;x<v;x+=8){
      const up=15*(1-Math.abs(x-ridge)/ridge);
      s.ln(x,-up,x,14,'#3e5347',2);s.ln(x+1,-up+1,x+1,14,'#8e9c82');
    }
    door(s,13,0,13,15,true);windowUnit(s,15,1,9,7,false);
    // Both roof pitches are glazed. Broken panes reveal the shaded climbers inside.
    const back=g.surface([-1,-1,wall],[1,0,0],[0,1,15/(ridge+1)]);
    back.box(0,0,u+2,ridge+1,'#6b8070',ink);
    const roof=g.surface([-1,ridge,peak],[1,0,0],[0,1,-15/(ridge+1)]);
    roof.box(0,0,u+2,ridge+1,'#3f5549',ink);
    for(let i=0;i<6;i++)for(let j=0;j<2;j++){
      const x=i*10.5+1,y=j*10+0.6;
      if((i===2&&j===0)||(i===4&&j===1)){
        roof.box(x,y,9,9,'#334b41');
        roof.shape([[x,y],[x+9,y],[x+9,y+3],[x+6,y+2],[x+5,y+6],[x+2,y+3],[x,y+5]],'#8e9f8d');
        roof.ln(x+2,y+3,x+5,y+6,'#bbc2a9');
        for(let k=0;k<7;k++)roof.box(x+g.int(1,6),y+g.int(5,8),2,1,g.pick(moss));
      }else {
        roof.box(x,y,9,9,g.pick(glass));
        if((i+j)%2===0)roof.shape([[x+1,y+1],[x+8,y+1],[x+2,y+6],[x+1,y+6]],'#93a698');
        roof.ln(x+1,y+8,x+7,y+8,'#5d7669');
        if((i+2*j)%3===0) {
          roof.ln(x+2,y+6,x+6,y+2,'#a8b4a4');
          roof.ln(x+5,y+6,x+7,y+4,'#97aa9a');
        }
      }
    }
    for(let i=0;i<=6;i++) {
      const x=i*10.5; roof.ln(x,0,x,ridge+1,'#384d42',2);
      roof.ln(x,1,x,ridge,'#9aa58b');back.ln(x,0,x,ridge+1,'#9aa58b');
    }
    roof.ln(0,10,u+2,10,'#566d5e');roof.ln(0,0,u+2,0,'#b1b59a',2);
    roof.ln(0,ridge+1,u+2,ridge+1,'#494f41',2);
    roof.ln(0,ridge,u+2,ridge,'#9aa38a');
    vines(g,roof,0,3,12,10);vines(g,f,1,-1,13,13);vines(g,roof,46,15,14,5);
    vines(g,s,1,4,9,9);
    // Two broken ridge lights are propped open: a salt-white fin above the glass.
    for(const x of [10,35]) {
      const a=g.p(x,ridge+3,peak-2), b=g.p(x+12,ridge+3,peak-2);
      g.poly([a,b,[b[0]-3,b[1]-11],[a[0]-3,a[1]-11]],'#617c78',ink);
      g.poly([[a[0]-2,a[1]-10],[b[0]-4,b[1]-10],[a[0]-1,a[1]-4]],'#c4d0b7');
      g.line([a[0]-3,a[1]-11],[b[0]-3,b[1]-11],'#d8d5af',2);
      g.line([b[0],b[1]],[b[0]+3,b[1]-4],deep);
    }
    block(g,u+1,10,5,16,0,2,['#787e66',iron,soot]);
    for(let i=0;i<3;i++){
      const pp=g.p(4+i*5,v+3,2);
      g.ellipse(...pp,3,2,'#6f6550');g.rect(pp[0],pp[1]-2,2,1,'#87906a');
    }
  }

  function depot(g) {
    const {u,v}=g;
    contact(g);slab(g,0,0,u,v);
    block(g,0,0,u,v,4,25,[iron,'#657a76','#465c59']);
    const f=g.front(0,v,25),s=g.side(u,v,25);
    const cool=['#526866','#617572','#718580','#81928a','#384f4d'];
    for(let x=1;x<u;x+=3){f.ln(x,1,x,20,cool[0]);f.ln(x+1,2,x+1,20,cool[2]);}
    for(let x=2;x<v;x+=3){s.ln(x,1,x,20,cool[4]);s.ln(x+1,2,x+1,19,cool[0]);}
    chips(g,f,1,2,u-2,16,48,[cool[1],cool[2],'#857c64','#886b52'],3,2);
    chips(g,s,1,2,v-2,15,23,[cool[0],cool[1],darkRust]);
    // Broad rolling freight shutter and diagonally striped curb.
    f.box(6,2,29,19,deep);f.box(8,4,25,17,'#65716a');
    for(let j=5;j<21;j+=2){f.ln(9,j,32,j,'#424f49');f.ln(9,j+1,32,j+1,'#7c8375');}
    f.ln(6,2,35,2,glint);f.box(18,17,4,1,ink);
    f.box(37,4,2,4,deep);f.box(37,4,2,1,'#e0a363');
    windowUnit(f,45,3,19,8,false);
    f.box(46,14,10,5,'#c3b890');f.box(48,15,5,1,soot);f.box(48,17,6,1,soot);
    door(s,9,2,11,19);vent(s,26,5,9,8);
    for(let k=0;k<2;k++){
      const a=k*u/2, w=u/2;
      f.shape([[a,0],[a,-12],[a+w,0]],k?'#6f817a':'#788983',ink);
      for(let j=3;j<w-2;j+=3){
        const h=12*(1-j/w);
        f.ln(a+j,-h+1,a+j,-1,'#586d69');
      }
      const sheet=g.surface([a-1,-2,38],[1,0,-12/(w+2)],[0,1,0]);
      roofPanels(g,sheet,w+2,v+4,['#465b59','#657a77','#758885','#81928b','#a1aba0'],37);
      sheet.ln(0,0,0,v+4,'#afb3a2',2);
      const strips=g.front(a,v+2,38);
      strips.ln(-1,0,w+1,12,'#526058',2);
      strips.ln(-1,-1,w+1,11,'#a0a694');
    }
    const skylight=g.surface([44,8,35],[1,0,-12/(u/2+2)],[0,1,0]);
    skylight.box(0,0,17,14,'#374c4a',ink);
    for(let xx=1;xx<17;xx+=5){
      skylight.box(xx,1,3,12,'#7c9690');skylight.box(xx,2,3,3,'#a4b3a7');
    }
    g.wl([-1,v+2,25],[u+1,v+2,25],'#515e55',2);
    pipe(g,[[u-2,v+2,25],[u-2,v+2,6],[u,v+3,3]],2,'#76857b',glint);
    block(g,4,v,33,8,0,3,['#868977','#66705e','#4b574c']);
    const lip=g.front(4,v+8,3);
    for(let x=1;x<32;x+=5)lip.shape([[x,0],[x+2,0],[x+1,2],[x-1,2]],'#c2a068');
    // Timber packing cases alongside the loading bay.
    for(const [a,b,w,d,h] of [[57,v+1,9,7,6],[49,v+2,9,8,8],[51,v+3,6,5,12]]) {
      const base=h===12?8:0;
      block(g,a,b,w,d,base,h,['#958364','#79684e','#5f5946']);
      const face=g.front(a,b+d,h);
      face.ln(1,1,w-1,h-base-1,'#a08c67');face.ln(0,h-base-1,w,h-base-1,'#534e40');
    }
    vines(g,f,1,2,5,7);
    // A dockside chain hoist hangs from the bifurcated lifting jib.
    const foot=g.p(7,v+1,4), sx=foot[0],sy=foot[1];
    g.line(foot,[sx,sy-41],ink,4);g.line(foot,[sx-1,sy-41],'#8c8f74',2);
    g.line([sx,sy-26],[sx-18,sy-40],ink,3);
    g.line([sx,sy-40],[sx-19,sy-44],'#775947',4);
    g.line([sx,sy-42],[sx-19,sy-46],'#d1aa78',2);
    g.line([sx-18,sy-44],[sx-18,sy-29],ink);
    g.line([sx-18,sy-30],[sx-20,sy-27],'#e1c48f',2);
    g.line([sx-20,sy-27],[sx-23,sy-29],iron,2);
  }

  function relay(g) {
    const {u,v}=g;
    contact(g);slab(g,0,0,u,v,4);
    block(g,0,0,u,v,4,24,['#798777','#69766a','#495a52']);
    const f=g.front(0,v,24),s=g.side(u,v,24);
    masonry(g,f,u,19,false);masonry(g,s,v,19,true);
    door(f,5,3,10,17);windowUnit(f,21,3,17,9,true);vent(s,9,4,12,10);
    f.box(40,7,6,8,'#414f46');f.ln(41,9,44,9,brass);
    for(let j=1;j<=3;j++)s.box(26,2+j*3,4,1,patina);
    g.wl([0,v,23],[u,v,23],'#a9a58a');g.wl([u,v,23],[u,0,23],patina);
    block(g,-2,-2,u+4,v+4,24,27,['#788579','#45584e','#3b4e46']);
    const top=g.top(-2,-2,27);
    chips(g,top,2,2,u,v,65,['#68796b','#818b78','#91947b'],4,2);
    for(let i=0;i<3;i++)top.ln(4,8+i*9,u,8+i*9,'#637466');
    // Insulated conduit bends around the doorway to the exterior receiver.
    pipe(g,[[u+1,3,23],[u+1,3,7],[u+1,7,7]],2,iron,patina);
    block(g,u,1,5,8,0,10,[patina,iron,soot]);
    // A breather and a separate, guyed whip on the far end of the cabin.
    block(g,32,3,8,6,27,31,[glint,iron,soot]);
    const whip=g.p(36,4,28);
    g.line([whip[0]-5,whip[1]],[whip[0],whip[1]-21],iron);
    g.line([whip[0]+7,whip[1]+1],[whip[0],whip[1]-21],iron);
    g.line(whip,[whip[0],whip[1]-42],'#879084');
    for(let j=0;j<3;j++)g.line([whip[0]-3,whip[1]-32+j*5],[whip[0]+3,whip[1]-35+j*5],glint);
    g.rect(whip[0],whip[1]-42,1,2,'#c58c65');
    block(g,12,10,13,12,27,31,[glint,'#6a7464','#526255']);
    const base=g.p(18,15,31), hub=[base[0]-1,base[1]-27];
    for(const off of [-8,7]){
      g.line([base[0]+off,base[1]+1],hub,ink,4);
      g.line([base[0]+off,base[1]],hub,off<0?patina:iron,2);
    }
    g.line([base[0]-5,base[1]-8],[base[0]+4,base[1]-15],glint,2);
    // Tilted aperture, radial seams and the three-strut feed antenna.
    const cx=hub[0]-6,cy=hub[1]-8,theta=-0.54, co=Math.cos(theta),si=Math.sin(theta);
    const local=(a,b)=>[cx+a*co-b*si,cy+a*si+b*co];
    const rim=[];
    for(let i=0;i<28;i++){const ang=i*Math.PI/14;rim.push(local(27*Math.cos(ang),12*Math.sin(ang)));}
    g.poly([rim[0],local(16,14),local(0,20),local(-12,17),rim[14]],'#536158',ink);
    g.poly(rim,'#a9ab91',ink);
    const focus=local(0,4);
    const sectors=['#afb39b','#c0bda0','#b7b8a0','#a2a791','#969e8b','#8a9685','#a0a48c'];
    for(let i=0;i<28;i+=4){
      g.poly([focus,...rim.slice(i,i+4),rim[(i+4)%28]],sectors[i/4]);
      g.line(focus,rim[i],'#828e7e');
    }
    for(let i=0;i<28;i++)g.line(rim[i],rim[(i+1)%28],i>13?'#d2ccb0':'#69786a',2);
    const feed=local(-8,-23);
    for(const i of [0,12,21]){g.line(rim[i],feed,deep,2);g.line(rim[i],feed,i===0?glint:patina);}
    g.line(local(-6,-19),feed,'#b4996e',3);g.rect(feed[0]-2,feed[1]-2,4,3,'#c8af7b');
    vines(g,s,27,2,7,7);
    const stitch=[rim[1],rim[2],rim[3],local(11,7)];
    g.poly(stitch,'#bb7650',ink);
    for(let t=0;t<3;t++){
      const xx=14+t*3;g.line(local(xx,6),local(xx+1,9),'#e1c999');
    }
    g.line(local(-22,-5),local(-12,-9),'#ede5c2',2);
  }

  function sluice(g) {
    const {u,v}=g;
    contact(g);
    block(g,-1,-1,u+2,v+2,-1,3,['#4e665c','#646d5b','#48564c']);
    const water=g.top(0,0,3);
    water.box(0,0,u,v,'#3c5a51',deep);
    for(let j=0;j<115;j++)water.box(g.int(1,u-5),g.int(1,v-2),g.int(2,6),1,g.pick(['#506f64','#48675e','#618076','#344f49']));
    // Parallel concrete embankments flank the dark channel.
    for(const [b,d] of [[1,9],[v-9,9]]){
      block(g,0,b,u,d,3,9,['#8a9078','#65715e','#4e5e51']);
      const cap=g.top(0,b,9);
      chips(g,cap,1,1,u-2,d-2,35,['#75826b','#9a9c81','#697760'],4,2);
      const wall=g.front(0,b+d,9);
      for(let j=5;j<u;j+=13)wall.ln(j,0,j,5,'#505f51');
    }
    // Vertical gate guides and the greasy sliding gate lifted by the screw spindle.
    const gateU=22;
    block(g,gateU,9,4,30,4,17,[patina,'#4f6155','#566e61']);
    const gate=g.side(gateU+4,39,17);
    for(let i=2;i<13;i+=3)gate.ln(1,i,29,i,'#82917b');
    for(const b of [6,34]) {
      block(g,gateU-3,b,9,8,8,32,['#969a81','#78816b','#596952']);
      const f=g.front(gateU-3,b+8,32);
      chips(g,f,1,2,7,19,13,['#687861','#8c9276','#5e705d']);
      f.ln(1,3,1,10,'#a4a488');
    }
    block(g,gateU-4,6,11,36,31,34,['#a59c7e','#717463','#515b4e']);
    const post=g.p(gateU+1,23,34);
    g.line(post,[post[0],post[1]-12],ink,3);
    g.line(post,[post[0],post[1]-13],glint);
    for(let i=1;i<11;i+=3)g.rect(post[0]-1,post[1]-i,3,1,'#7c715a');
    const wx=post[0],wy=post[1]-13;
    g.ellipse(wx,wy,8,4,ink);g.ellipse(wx,wy,7,3,orange);g.ellipse(wx,wy,5,2,'#455a4c');
    g.line([wx-6,wy-1],[wx+6,wy+1],'#c18a5e');g.line([wx-3,wy+2],[wx+3,wy-2],orange);
    g.rect(wx-1,wy-1,3,2,'#b7a782');
    // Large horizontal turbine housing with a flanged, bolted end cap.
    const h=g.p(32,28,17), j=g.p(57,28,17);
    const r=10;
    g.poly([[h[0]-4,h[1]-r],[j[0],j[1]-r],[j[0],j[1]+r],[h[0]-4,h[1]+r]],'#60766b',ink);
    g.ellipse(h[0]-2,h[1],8,r,'#677b6e');
    for(let k=0;k<25;k+=4) {
      const p=g.p(32+k,28,17);
      g.ellipse(p[0],p[1],5,10,'#435b50');g.ellipse(p[0]+1,p[1]-1,5,9,'#819383');
    }
    g.ellipse(j[0],j[1],8,12,ink);g.ellipse(j[0]+1,j[1]-1,7,11,'#8e9278');
    g.ellipse(j[0]+2,j[1]-1,5,8,'#566d60');g.ellipse(j[0]+3,j[1],3,5,'#384f46');
    for(const [dx,dy] of [[0,-9],[4,-6],[5,4],[1,8],[-4,5],[-4,-4]])g.rect(j[0]+dx,j[1]+dy,2,1,'#b8b398');
    block(g,36,34,22,6,8,10,['#8b8f73',iron,soot]);
    pipe(g,[[57,28,17],[61,28,17],[65,24,14],[65,16,14],[62,13,9],[62,13,5]],5,'#8b8270','#b1aa8e');
    // Aperture grating, oil reservoir and moss tracing the wet concrete lip.
    for(let a=5;a<18;a+=3)g.wl([a,11,5],[a,37,5],'#828d77',2);
    g.wl([4,19,5],[18,19,5],iron);g.wl([4,30,5],[18,30,5],iron);
    block(g,43,3,11,7,9,16,['#97987b','#778574','#516656']);
    const gauge=g.front(43,10,16);
    gauge.box(2,1,5,3,ink);gauge.box(3,1,3,1,'#d1c598');gauge.box(8,3,1,1,'#c69056');
    const lip=g.front(0,v,9);vines(g,lip,2,0,17,4);vines(g,lip,43,0,11,3);
    // A staff attached to the front pier carries the flood high-water notches.
    const ruler=g.p(gateU-2,40,9);
    g.rect(ruler[0]-2,ruler[1]-37,5,37,ink);
    g.rect(ruler[0]-1,ruler[1]-37,3,37,'#d6caa4');
    for(let j=0;j<9;j++)g.rect(ruler[0]-1,ruler[1]-35+j*4,j%3===0?3:2,1,j%3===0?'#a95d43':deep);
    g.poly([[ruler[0]-5,ruler[1]-39],[ruler[0]+4,ruler[1]-39],[ruler[0]+2,ruler[1]-35],[ruler[0]-3,ruler[1]-35]],'#be7450',ink);
  }

  function cabin(g) {
    const {u,v}=g;
    contact(g,0,0,u,v+5);slab(g,0,0,u,v,3);
    block(g,0,0,u,v,3,22,['#756d55','#796b51','#5a5747']);
    const f=g.front(0,v,22),s=g.side(u,v,22);
    for(let j=0;j<19;j+=3) {
      f.box(0,j,u,2,g.pick(['#807055','#8c7b5f','#72674e']));
      s.box(0,j,v,2,g.pick(['#66624e','#64604d','#5b5a48']));
      f.ln(1,j+2,u-1,j+2,'#5c5745');s.ln(1,j+2,v-1,j+2,'#4c5041');
      const joint=g.int(10,u-6);f.ln(joint,j,joint,j+1,deep);
    }
    for(let x=1;x<u;x+=20){f.box(x,0,2,19,'#514f3e');f.ln(x,1,x,16,'#8e7d5f');}
    windowUnit(f,6,4,13,10,true);door(f,26,1,10,18,true);
    f.box(28,3,5,5,deep);f.box(29,4,3,3,'#ab8753');
    windowUnit(s,11,4,11,8,false);
    // A small timber gable, patchwork zinc roof and crooked stove flue.
    const ridge=v*0.44;
    g.world([[u,0,22],[u,ridge,34],[u,v,22]],'#6f6851',ink);
    const gable=g.side(u,v,28);vent(gable,14,1,7,4);
    const back=g.surface([-2,-2,21],[1,0,0],[0,1,13/(ridge+2)]);
    roofPanels(g,back,u+4,ridge+2,['#636653','#797963','#8a8b70','#8f8c70','#aba684'],17);
    const roof=g.surface([-2,ridge,34],[1,0,0],[0,1,-13/(v-ridge+2)]);
    roofPanels(g,roof,u+4,v-ridge+2,['#4d5a50','#6b796b','#7a8674','#83907b','#a2a68b'],36);
    roof.box(4,8,13,9,'#9b7758','#6f5f48');
    for(let x=5;x<16;x+=3)roof.ln(x,9,x,16,'#af8a69');
    roof.ln(0,0,u+4,0,'#c0b79a',2);
    chimney(g,6,10,31,12);
    // A pair of crossed antlers and a reed bundle mark the trappers' roof ridge.
    const knot=g.p(38,ridge,35);
    for(const m of [-1,1]){
      const a=[knot[0]+m*5,knot[1]-7];
      g.line(knot,a,'#4e5144',3);
      g.line(a,[knot[0]+m*9,knot[1]-9],'#dac69b',2);
      g.line(a,[knot[0]+m*6,knot[1]-13],'#b19b74',2);
      g.line([knot[0]+m*3,knot[1]-5],[knot[0]+m*2,knot[1]-9],'#c3b58c');
    }
    vines(g,roof,29,13,12,5);
    // Sagging canvas porch balanced on mismatched wooden poles.
    for(const a of [22,42]){
      g.wl([a,v+9,1],[a,v+9,15],ink,3);
      g.wl([a,v+9,1],[a,v+9,15],'#897954');
    }
    const tarp=g.surface([20,v,20],[1,0,0],[0,1,-0.53]);
    tarp.shape([[0,0],[23,0],[24,9],[17,10],[13,9],[8,11],[-1,9]],'#a79a71',ink);
    tarp.shape([[1,1],[5,2],[8,10],[-1,9]],'#c0ad7b');
    tarp.shape([[12,1],[15,2],[17,9],[13,9]],'#887c5c');
    tarp.ln(1,0,22,0,'#c4b28b');tarp.ln(7,1,8,8,'#8d8463');
    const lamp=g.p(23,v+7,14);
    g.rect(lamp[0],lamp[1]-1,1,3,ink);g.rect(lamp[0]-1,lamp[1]+2,3,4,'#715d42');
    g.rect(lamp[0]-1,lamp[1]+2,2,2,'#ebbd71');g.rect(lamp[0],lamp[1]+2,1,1,'#f6d798');
    block(g,25,v+1,12,5,0,2,['#8f8b71',iron,soot]);
    const barrel=g.p(u+3,5,0);
    g.ellipse(barrel[0],barrel[1],4,2,deep);
    g.rect(barrel[0]-4,barrel[1]-9,9,9,'#716e53');
    g.rect(barrel[0]+2,barrel[1]-8,2,8,'#505947');
    g.ellipse(barrel[0],barrel[1]-8,4,2,'#96947a');
    g.rect(barrel[0]-4,barrel[1]-4,9,1,'#485646');
    vines(g,s,23,2,7,9);
  }

  const inks = {
    blue:['#14283c','#1d374e','#29485e','#40636f','#71888a','#a1aaa0','#c9c6aa','#e7dcba','#fff1ce'],
    rust:['#302c3a','#493743','#714344','#965041','#b4543b','#ce5a3b','#e57648','#eba26a','#f2c18a'],
    ochre:['#202f40','#3b4148','#545452','#706656','#95815f','#b69b71','#ceb387','#e4cd9d','#f6e5b5']
  };
  const mappedPigments = new Map();
  function printPlate(ctx, width, height) {
    const image=ctx.getImageData(0,0,width,height), rgba=image.data;
    for(let i=0;i<rgba.length;i+=4){
      if(!rgba[i+3])continue;
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2],key=(r<<16)|(g<<8)|b;
      let plate=mappedPigments.get(key);
      if(!plate){
        const palette=r-g>26 && r-b>43 ? inks.rust : r-g>7 && r-b>24 ? inks.ochre : inks.blue;
        const value=.34*r+.52*g+.14*b;
        const level=value<42?0:value<58?1:value<75?2:value<94?3:value<110?4:value<130?5:value<150?6:value<181?7:8;
        const hex=palette[level];
        plate=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5),16),level];
        mappedPigments.set(key,plate);
      }
      const x=(i/4)%width,y=Math.floor(i/4/width);
      // Fine directional drypoint is concentrated in the middle inks.
      const rib=(x+2*y)%17===0 && ((Math.floor(x/8)+Math.floor(y/7))%5===0) && plate[3]>1&&plate[3]<6;
      for(let k=0;k<3;k++)rgba[i+k]=Math.min(255,plate[k]+(rib?16:0));
    }
    ctx.putImageData(image,0,0);
  }

  function seedValue(seed) {
    if(typeof seed==='number')return seed|0;
    let hash=0;
    for(const c of String(seed ?? ''))hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;
    return hash;
  }
  function spriteLibrary(catalog,finish) {
    const cache=new Map();
    return {
      draw(ctx,type,x,y,seed=0,fade=1) {
        if(globalThis.PrintArt?.draw(ctx,type,x,y,seed,fade))return;
        if(!Object.hasOwn(catalog,type)||!ctx||fade<=0)return;
        const spec=catalog[type], value=seedValue(seed), key=type+'/'+value;
        let sprite=cache.get(key);
        if(!sprite){
          const [w,h]=spec.size;
          sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
          sprite.width=w;sprite.height=h;
          const sheet=sprite.getContext('2d',{willReadFrequently:!!finish});
          spec.paint(renderer(sheet,spec,value));
          if(finish)finish(sheet,w,h,value);
          if(cache.size>=128)cache.delete(cache.keys().next().value);
          cache.set(key,sprite);
        }
        const alpha=ctx.globalAlpha;
        ctx.globalAlpha=alpha*Math.min(1,fade);
        ctx.drawImage(sprite,Math.round(x)-spec.anchor[0],Math.round(y)-spec.anchor[1]);
        ctx.globalAlpha=alpha;
      },
      bounds(type){return Object.hasOwn(catalog,type)?catalog[type].size.slice():[0,0];}
    };
  }
  globalThis.AshtidePrint = {spriteLibrary};
  globalThis.BuildingArt=spriteLibrary(types,printPlate);
})();
