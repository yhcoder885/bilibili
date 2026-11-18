// Ground-anchored, hand-pixelled objects for the Ash Tide landscape.
(() => {
  'use strict';

  const ink = '#242d2c', deep = '#303b35', barkDark = '#403b30', bark = '#64513a';
  const barkLight = '#997849', straw = '#c3a669', gleam = '#e2c88a';
  const olive = '#7e8653', sage = '#a0a066', moss = '#60764d';
  const iron = '#465453', steel = '#77827a', rust = '#9d5944';
  const shadowColor = 'rgba(27,37,33,0.30)';

  function random(seed) {
    let s = (seed + 73) * 3733;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Scanlines and Bresenham strokes keep diagonal edges on the same pixel grid.
  function brushes(ctx) {
    function rect(color, x, y, width = 1, height = 1) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    }
    function poly(color, points) {
      let top = points[1], bottom = top;
      for (let i = 3; i < points.length; i += 2) {
        top = Math.min(top, points[i]); bottom = Math.max(bottom, points[i]);
      }
      ctx.fillStyle = color;
      for (let y = top; y < bottom; y++) {
        const scan = y + 0.5, cross = [];
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
          const y1 = points[i + 1], y2 = points[j + 1];
          if ((y1 > scan) === (y2 > scan)) continue;
          cross.push(points[i] + (scan - y1) * (points[j] - points[i]) / (y2 - y1));
        }
        cross.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cross.length; i += 2) {
          const x = Math.ceil(cross[i] - 0.5);
          ctx.fillRect(x, y, Math.ceil(cross[i + 1] - 0.5) - x, 1);
        }
      }
    }
    function line(color, points, weight = 1) {
      ctx.fillStyle = color;
      for (let i = 2; i < points.length; i += 2) {
        let x = points[i - 2], y = points[i - 1];
        const x2 = points[i], y2 = points[i + 1];
        const dx = Math.abs(x2 - x), dy = -Math.abs(y2 - y);
        const sx = x < x2 ? 1 : -1, sy = y < y2 ? 1 : -1;
        let e = dx + dy;
        for (;;) {
          ctx.fillRect(x, y, weight, weight);
          if (x === x2 && y === y2) break;
          const ee = 2 * e;
          if (ee >= dy) { e += dy; x += sx; }
          if (ee <= dx) { e += dx; y += sy; }
        }
      }
    }
    function stamp(map, colors, x, y) {
      map.forEach((row, n) => {
        for (let k = 0; k < row.length;) {
          const color = colors[row[k]];
          let end = k + 1;
          while (row[end] === row[k]) end++;
          if (color) rect(color, x + k, y + n, end - k, 1);
          k = end;
        }
      });
    }
    function local(x, y, fn, flip = false) {
      ctx.save();
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      fn();
      ctx.restore();
    }
    function shadow(rx, ry) {
      poly(shadowColor, [-rx,0,-rx+3,-2,0,-ry,rx-3,-2,rx,0,rx-3,2,2,ry,-rx+4,2]);
    }
    return {rect, poly, line, stamp, local, shadow};
  }

  const pinePalettes = [
    ['#183741','#244a52','#35605f','#537f76','#7f9e89','#bfc3a2'],
    ['#1c3941','#2b4e50','#406664','#608374','#93a58a','#c4c3a1'],
    ['#163340','#234854','#37656b','#587e7b','#8ba89a','#b9c5a9'],
  ];

  function roots(b, tall = false) {
    b.poly(barkDark,[-6,0,-3,-3,-3,-16,-5,-25,-2,-31,2,-24,2,-14,4,-5,8,-1,5,0,2,-1,0,2,-3,1]);
    b.poly(bark,[-5,0,-2,-5,-2,-17,-4,-24,-2,-26,0,-17,0,-6,-2,0]);
    b.line(barkLight,[-4,0,-2,-4,-1,-11]);
    b.line('#837055',[1,-17,1,-12,2,-9]);
    b.rect('#b69d70',-3,-14,1,4);
    if (tall) b.line(barkLight,[-2,-18,-3,-23,-2,-29]);
  }

  function pine(b, seed) {
    const rng = random(seed), c = pinePalettes[seed % 3];
    b.shadow(15,4); roots(b,true);
    const height = 54 + (seed % 5) * 2;
    const lean = seed % 3 - 1;
    b.poly(barkDark,[-3,-12,-3,-29,lean-1,-height,lean+1,-height,1,-29,2,-13]);
    // Needle fans follow the sag of the limb, then taper into ragged twig tips.
    function bough(x, y, width, drop, flip, lit) {
      const shape=points=>points.map((v,i)=>Math.round(i%2 ? v*drop/9 : v*width/21));
      b.local(x,y,() => {
        b.poly(c[0],shape([-1,-3,2,-3,5,-1,8,1,10,0,11,2,14,3,15,2,16,4,18,5,21,6,18,8,
          15,7,16,9,12,7,12,9,9,7,7,8,6,5,4,6,2,4,0,5,-1,3]));
        b.poly(c[lit?3:2],shape([-1,-3,2,-4,3,-2,6,0,7,-1,9,1,11,2,12,1,14,3,17,4,19,5,
          16,6,13,4,14,6,10,4,10,5,7,3,6,4,3,2,2,3,0,1]));
        b.poly(c[lit?4:3],shape([0,-3,2,-4,4,-2,6,-1,5,0,8,1,8,2,5,1,3,0,3,1,0,-1]));
        for(let k=0; k<Math.floor(width/2); k++) {
          const t=rng()*.8, xx=Math.round(t*width), yy=Math.round(t*drop*.75-1);
          b.line(c[rng()>.7&&lit?5:lit?4:3],[xx,yy,xx+1,yy+1,xx+2,yy+1]);
        }
      },flip);
    }
    const base=seed%4===1 ? 15 : 19, spread=height-19;
    const layers=seed%4===3 ? 6 : 7;
    const coreLeft=[], coreRight=[];
    for(let n=0;n<layers;n++) {
      const t=n/layers, y=-21-Math.round(t*spread), w=Math.round(base*(1-t)*.65);
      coreLeft.push(-w,y+6,-Math.round(w*.55),y-1);
      coreRight.unshift(w,y+5); coreRight.unshift(Math.round(w*.54),y-2);
    }
    b.poly(c[1],[0,-17,...coreLeft,lean,-height+1,...coreRight]);
    for (let n=0; n<layers; n++) {
      const t=n/layers, y=-21-Math.round(t*spread);
      const w=base*(1-t)+1;
      const bend=Math.round(Math.sin((t+seed)*2.3)*1.8 + t*lean);
      bough(bend+1,y-1,Math.round(w*(.92+rng()*.22)),7-n*.6,false,false);
      bough(bend,y+1,Math.round(w*(.90+rng()*.26)),7-n*.6,true,true);
      if(n<layers-1) bough(bend,y+2,Math.max(3,Math.round(w*.53)),8-n*.6,false,true);
    }
    b.line(c[1],[lean,-height+10,lean,-height+1,lean+1,-height]);
    for(let n=0;n<5;n++) {
      const y=-height+2+n*2, width=1+Math.round(n*.7);
      b.line(c[2],[lean,y-2,lean+width,y+2]);
      b.line(c[4],[lean,y-1,lean-width,y+2]);
      if(n<2) b.rect(c[5],lean,y-2);
    }
  }

  const crownColors = [
    ['#213e45','#315252','#456f64','#739080','#a5b199','#d2ceb0'],
    ['#243e43','#3c5853','#5a7868','#849885','#adb799','#d6cba3'],
    ['#12353d','#325658','#47716b','#769287','#9baf97','#c5caaa'],
  ];
  function foliage(b, x, y, w, h, c, rng) {
    // Irregular scalloped rows form broad leaf masses with open sky between tiers.
    const outline=[0,0,3,-2,4,-5,8,-6,10,-8,15,-8,18,-10,23,-8,26,-8,28,-5,32,-4,
      32,-1,35,1,33,3,30,4,29,6,24,7,21,6,19,8,15,7,12,8,8,7,6,5,3,5,2,3,0,3];
    const face=[1,0,4,-2,4,-4,8,-5,9,-7,15,-7,18,-9,22,-7,25,-7,26,-4,30,-3,
      29,0,25,1,23,4,20,3,17,5,14,3,10,5,8,3,6,4,4,2,1,2];
    const light=[2,0,5,-2,5,-4,9,-4,10,-6,15,-6,18,-8,21,-7,19,-5,16,-5,
      15,-3,12,-2,10,-3,8,-1,6,-1,5,1,2,1];
    const fit = arr => arr.map((v,i) => i%2 ? y+Math.round(v*h/18) : x+Math.round((v-17)*w/35));
    b.poly(c[0],fit(outline)); b.poly(c[2],fit(face)); b.poly(c[4],fit(light));
    const count=Math.round(w*h/33);
    for(let i=0;i<count;i++) {
      const xx=Math.floor(rng()*26)+4, yy=Math.floor(rng()*9)-5;
      if ((xx<9 || xx>25) && (yy < -2 || yy>2)) continue;
      const px=x+Math.round((xx-17)*w/35), py=y+Math.round(yy*h/18);
      const bright = yy < -1 && xx < 23;
      const color=bright ? (rng()>.55?c[5]:c[3]) : (rng()>.55?c[1]:c[3]);
      b.rect(color,px,py,1+Math.floor(rng()*3));
      if(rng()>.6) b.rect(color,px+1,py-1);
    }
  }
  function tree(b,seed) {
    const rng=random(seed), c=crownColors[seed%3], crownY=-40-(seed%4)*2;
    b.shadow(18,5); roots(b,true);
    b.poly(barkDark,[-3,-14,-6,-26,-14,-32,-15,-37,-10,-31,-6,-30,-8,-39,-5,-37,-3,-29,-1,-32,1,-43,3,-46,1,-32,6,-34,12,-42,15,-45,14,-40,8,-31,2,-26,1,-15]);
    b.line(bark,[-3,-18,-4,-28,-10,-33],2);
    b.line(barkLight,[-3,-18,-4,-25,-5,-28,-10,-31]);
    b.line(bark,[0,-26,5,-31,10,-35],2);
    b.line(barkLight,[1,-28,7,-32,10,-36]);
    const layouts=[
      [[12,7,22,16],[-10,5,25,15],[-17,-2,19,14],[9,-3,27,18],[-4,-8,29,18],[-10,0,21,14],[1,3,21,13]],
      [[10,7,20,13],[-11,5,27,15],[-16,1,18,12],[9,-4,25,17],[0,-10,23,14],[-4,-5,24,16],[-5,4,20,12]],
      [[10,8,22,12],[-12,4,22,15],[-18,-1,20,14],[14,-1,23,15],[3,-5,26,16],[-8,-9,25,16],[-5,2,21,13]],
      [[12,6,21,15],[-10,6,25,13],[-16,-2,19,13],[8,-3,27,16],[5,-10,24,16],[-9,-5,23,16],[-3,4,22,14]],
    ];
    const layout=layouts[seed%layouts.length];
    for(const [x,y,w,h] of layout) {
      foliage(b,x+Math.floor(rng()*3)-1,crownY+y,w,h,c,rng);
    }
  }
  function snag(b,seed) {
    b.shadow(12,3);
    b.local(0,0,() => {
      b.poly(barkDark,[-7,1,-3,-4,-2,-14,-5,-23,-5,-33,-3,-29,-1,-32,0,-29,-1,-24,1,-17,3,-20,5,-27,6,-21,13,-29,12,-25,6,-17,3,-13,3,-4,7,0,4,1,1,-1,-1,2]);
      b.line('#84735a',[-5,0,-1,-4,0,-15,-3,-24,-4,-31]);
      b.line('#9b8a70',[-1,-11,1,-15,5,-18,11,-26]);
      b.line(bark,[-2,-16,-9,-21,-13,-23,-15,-27],2);
      b.line('#928169',[-2,-17,-9,-22,-13,-24,-15,-27]);
      b.line(barkDark,[-9,-22,-10,-28,-13,-32]);
      b.line('#b1a183',[-10,-23,-11,-28]);
      b.rect('#b9ab83',-4,-31,1,3);
      b.rect('#b9ab83',5,-27,1,3);
      b.rect('#7c865f',-1,-6,2,3);
    }, !!(seed%2));
  }
  function bush(b,seed) {
    const rng=random(seed), c=crownColors[seed%3];
    b.shadow(11,3); b.line(bark,[-4,0,-1,-4,5,-10]);
    foliage(b,-5,-4,14,9,c,rng); foliage(b,5,-5,15,10,c,rng); foliage(b,0,-9,13,9,c,rng);
    if(seed%3===2) {b.rect('#b77d57',-4,-6,2); b.rect('#c18857',3,-9); b.rect('#a95a44',7,-6,2);}
  }
  function reeds(b,seed) {
    const rng=random(seed);
    b.shadow(9,2);
    for(let i=0;i<23;i++) {
      const x=Math.floor(rng()*14)-7, y=-Math.floor(rng()*3);
      const h=3+Math.floor(rng()*12), dx=Math.floor(rng()*11)-5;
      b.line([barkLight,olive,'#808155',straw][i%4],[x,y,x+Math.trunc(dx/2),y-Math.trunc(h*.66),x+dx,y-h]);
      if(i%4===0) {b.rect('#7d6142',x+dx,y-h-2,2,4); b.rect('#b29763',x+dx,y-h-2);}
    }
  }

  function rock(b,x,y,s,c) {
    b.local(x,y,() => {
      const shape=arr=>arr.map(v=>Math.round(v*s));
      b.poly(c[0],shape([-8,-2,-7,-6,-2,-9,4,-8,9,-4,10,-1,6,1,-2,2]));
      b.poly(c[1],shape([-8,-3,-6,-6,-2,-8,4,-7,8,-4,5,-2,-1,0]));
      b.poly(c[2],shape([-7,-4,-4,-7,0,-8,4,-7,2,-5,-2,-4,-4,-2]));
      b.line(c[3],shape([-5,-6,-2,-7,1,-7]));
      b.line(c[0],shape([3,-6,2,-4,4,-3]));
      b.rect(c[2],Math.round(5*s),Math.round(-3*s),2);
    });
  }
  function rocks(b,seed) {
    b.shadow(13,3);
    const c=seed%3 ? ['#3b423a','#72776a','#929584','#b1b29a']:['#474738','#7f785d','#9b9473','#b9ad87'];
    rock(b,-5,-2,.76,c); rock(b,5,-1,1.04,c); rock(b,-6,1,.49,c); b.rect(c[2],9,2,3);
  }
  function flowers(b,seed,herbal=false) {
    const rng=random(seed);
    b.shadow(7,2);
    for(let i=0;i<(herbal?7:11);i++) {
      const x=Math.floor(rng()*12)-6, y= -Math.floor(rng()*3), h=3+Math.floor(rng()*8), dx=Math.floor(rng()*6)-3;
      b.line(moss,[x,y,x+dx,y-h]);
      b.line(olive,[x,y-2,x-3,y-4]); b.rect(sage,x+1,y-5,2);
      const petals=herbal?['#89a98a','#b7b98a']:['#deb168','#d78c65','#cbb779'];
      b.rect(petals[i%petals.length],x+dx-1,y-h,3);
      b.rect(herbal?'#d7d6a0':'#e4ca8d',x+dx,y-h-1);
    }
  }

  function crate(b,seed,hidden=false) {
    b.shadow(12,3);
    b.poly(ink,[-11,-11,-2,-16,11,-11,11,-2,1,3,-11,-2]);
    b.poly('#776045',[-10,-10,1,-6,1,1,-10,-3]);
    b.poly('#574d39',[2,-6,10,-10,10,-3,2,1]);
    b.poly('#9d8059',[-10,-11,-2,-15,9,-11,1,-7]);
    for(let i=0;i<3;i++) {
      b.line('#6f593f',[-7+i*3,-12-i,3+i*3,-8-i]);
      b.line('#4c4134',[-9,-9+i*2,0,-6+i*2]);
    }
    b.line(straw,[-10,-11,1,-7,10,-11]);
    b.line('#b19267',[-9,-10,-9,-4,0,0]);
    b.line('#ab8d60',[-8,-4,-1,-6],2);
    b.line('#8e7651',[2,-5,8,-4]);
    b.line('#a68c61',[8,-9,8,-4]);
    b.rect(ink,-8,-9); b.rect(ink,-8,-4); b.rect(barkDark,0,-6);
    if(hidden) {
      b.poly('#58634a',[-9,-12,-4,-14,2,-12,6,-12,7,-9,3,-7,0,-8,-2,-6,-4,-7,-5,-10]);
      b.line('#89926b',[-8,-12,-4,-13,-2,-12,0,-12]);
      b.rect('#c9a26a',0,-5,3,2); b.rect(barkDark,1,-5);
    } else if(seed%2) {
      b.rect('#c1b589',-6,-7,3,2); b.rect('#5d6051',-5,-6);
    }
  }
  function barrel(b,seed) {
    const reds=['#512f2d','#744437','#985b42','#bb7a51'];
    const greens=['#37483e','#4c6353','#657c65','#8c9978'];
    const c=seed%3 ? reds : greens;
    b.shadow(7,3);
    b.poly(ink,[-6,-13,-3,-16,3,-16,7,-14,7,-2,4,0,-2,1,-6,-1]);
    b.poly(c[1],[-5,-13,6,-13,6,-2,2,0,-4,-1]);
    b.rect(c[2],-4,-13,4,12); b.rect(c[0],4,-13,2,11);
    b.poly(c[3],[-5,-14,-2,-15,3,-15,6,-14,3,-12,-2,-12]);
    b.line(c[0],[-5,-13,-2,-12,3,-12,6,-14]);
    for(const y of [-10,-4]) {
      b.line(iron,[-5,y,-2,y+1,3,y+1,6,y-1]);
      b.line(steel,[-5,y-1,-2,y,0,y]);
    }
    b.rect('#b6a780',-3,-8,3,3); b.rect(ink,-2,-7); b.rect('#665449',1,-14,2);
  }
  function scrap(b,seed) {
    b.shadow(13,3);
    b.poly('#553f35',[-11,-4,-7,-7,-2,-5,3,-8,10,-5,9,-1,0,2,-6,0]);
    b.poly('#926247',[-10,-4,-6,-6,1,-3,0,0,-7,-1]);
    b.line('#b48860',[-9,-4,-6,-5,0,-3]);
    b.poly(iron,[-5,-6,-3,-11,3,-9,5,-5,3,-2]);
    b.line(steel,[-4,-6,-2,-10,2,-9]);
    b.rect(ink,-1,-8,2,2);
    b.line('#5e6050',[-9,0,-3,-1,5,-4,11,-7],2);
    b.line('#98a08a',[-9,0,-1,-2,5,-4,11,-7]);
    b.line(rust,[4,0,9,-2,12,-1]);
    if(seed%2) {b.rect('#c3a660',1,-4,3,2); b.rect('#d0aa6a',4,-5);}
  }

  function fire(b,seed,frame) {
    b.shadow(10,3);
    const c=['#454a40','#697066','#8d9180','#a8a993'];
    for(const p of [[-5,-2],[0,-4],[5,-2],[7,0]]) rock(b,p[0],p[1],.37,c);
    b.line(barkDark,[-5,-2,4,1],3); b.line(rust,[-5,-2,4,1]);
    b.line(barkDark,[-5,1,6,-3],2); b.line('#bd7950',[-4,1,4,-2]);
    const shift=[0,2,-1,1][frame], h=[-16,-13,-15,-17][frame];
    b.poly('#a94d38',[-6,-2,-6,-7,-4,-6,-5,-12,-2,-10,-1,h,shift,h-2,2,-10,4,-12,3,-8,6,-9,5,-3,2,-1,-2,0]);
    b.poly('#e08b48',[-4,-3,-3,-8,-2,-7,shift,h+3,2,-8,2,-6,4,-8,3,-3,1,-1,-2,-1]);
    b.poly('#f5c464',[-2,-3,-1,-7,0,-6,1,-10,2,-5,2,-3,0,-2]);
    b.rect('#ffe6a0',-1,-4,2,2);
    b.rect('#e6a660',shift+2,h-5,1,2);
    b.rect('#cf7852',shift-3,-14-(frame%2)*3,1);
    for(const p of [[-7,0],[-3,2],[4,2]]) rock(b,p[0],p[1],.3,c);
  }
  function tent(b,seed) {
    b.shadow(24,6);
    b.line('#6f674f',[-14,-15,-27,0]); b.rect('#aa9b76',-28,-1,2,2);
    b.line('#928365',[8,-20,23,-3]); b.rect(iron,23,-4,2,3);
    b.poly(ink,[-23,-4,-18,-14,-11,-24,-8,-25,10,-20,13,-19,21,-2,19,0,5,6,-13,0]);
    b.poly('#5a6049',[-22,-4,-17,-13,-10,-24,-8,-24,6,-19,-5,1,-13,-1]);
    b.poly('#aaa072',[-18,-6,-10,-23,-9,-23,7,-19,0,-6,-4,1,-10,-1]);
    b.poly('#8c875f',[-21,-5,-11,-23,-10,-23,-14,-11,-17,-4]);
    b.poly('#737555',[-13,-1,-9,-10,-6,-12,-8,-3,-5,-1,0,-9,4,-13,-3,1]);
    b.poly('#bea77b',[-10,-24,-7,-25,11,-20,10,-18]);
    b.poly('#8d825b',[-3,1,8,-19,11,-19,20,-2,17,0,5,5]);
    b.poly('#343f35',[1,1,8,-13,10,-17,16,0,5,4]);
    b.poly('#242f2c',[4,3,10,-14,11,-11,11,1,6,3]);
    b.poly('#a3986b',[-4,1,7,-16,9,-18,7,-10,5,-5,0,2]);
    b.poly('#b5a476',[10,-19,12,-18,19,-3,17,-1,14,-5,13,-10]);
    b.line('#d8bd8b',[-9,-24,9,-19,19,-3]);
    b.line('#6e6c52',[-1,-21,-3,-15,-9,-2]);
    b.line('#c2b081',[-2,-20,-4,-14,-9,-3]);
    b.line('#c3ac7f',[-21,-4,-13,-1,-4,2,0,2]);
    b.line('#a19170',[19,-1,25,4]); b.rect(iron,25,3,2,3);
    b.line(bark,[8,-16,8,2]); b.rect('#bba27d',8,-17);
    b.poly('#75795d',[-16,-10,-13,-16,-10,-15,-13,-9]);
    b.line('#b9ac80',[-15,-11,-13,-15,-11,-15]);
    b.rect('#ab6b4d',4,-3,3,1);
  }
  function cistern(b) {
    b.shadow(20,5);
    // Two uprights brace the shallow collector. The low lip runs into a copper elbow.
    b.line(barkDark,[-14,-28,-14,-2],3); b.line('#9e835c',[-14,-28,-14,-3]);
    b.line(iron,[9,-32,9,-7],3); b.line(steel,[9,-32,9,-7]);
    b.line('#646f61',[-12,-8,-4,-21]); b.line('#8b967e',[-12,-9,-4,-22]);
    b.line('#515e51',[-13,-22,8,-28],2);
    b.line(barkDark,[-4,-21,-4,2],3); b.line('#a38e6b',[-4,-21,-4,1]);
    b.poly(ink,[-22,-31,2,-40,20,-29,19,-25,-4,-16,-22,-27]);
    b.poly('#82938a',[-21,-31,2,-39,19,-29,-4,-20]);
    b.poly('#65796f',[-19,-30,-9,-34,6,-25,-4,-21]);
    b.poly('#a38561',[-6,-36,-2,-37,13,-27,8,-25]);
    for(let i=0;i<6;i++){
      const x=-18+i*4, y=-31-Math.floor(i*1.4);
      b.line(i===3?'#e1ac76':'#b1b9a1',[x,y,x+14,y+9]);
      b.line(i===3?'#825f4b':'#596c62',[x+1,y+1,x+15,y+10]);
    }
    b.line('#bec4a8',[-21,-31,2,-39,18,-29]);
    b.line('#445850',[-21,-29,-4,-18,19,-27],2);
    b.line('#a4b1a0',[-21,-29,-4,-19,19,-28]);
    b.line('#634d3e',[18,-27,18,-19,13,-17,13,-12],3);
    b.line('#c39064',[18,-27,18,-20,12,-18,12,-12]);
    // The horizontal hoops, inspection plate and blue sight glass keep the tank readable.
    b.poly(ink,[2,-12,4,-15,11,-17,16,-16,20,-13,20,-2,17,1,9,3,3,1,1,-1]);
    b.poly('#626f69',[3,-12,9,-14,18,-14,19,-2,15,0,9,2,3,0]);
    b.rect('#839188',4,-11,4,11); b.rect('#4b5d59',16,-13,2,13);
    b.poly('#a6afa2',[2,-13,6,-15,11,-16,16,-15,19,-13,15,-11,9,-10,4,-11]);
    b.line('#c0c5ad',[3,-13,7,-15,12,-15]);
    b.rect('#3a514d',10,-15,4,2); b.rect('#b18460',13,-16,2,2);
    for(const y of [-10,-4]) {
      b.line('#384b48',[2,y,7,y+2,12,y+2,19,y-1]);
      b.line('#bac0ad',[3,y,7,y+1,10,y+1]);
    }
    b.rect('#334d4b',10,-8,3,6); b.rect('#78b8ab',11,-7,1,4);
    b.rect('#d2c396',4,-7,3,3); b.rect('#6f7667',5,-6);
    b.line('#5c5345',[16,-2,19,-2,19,0],2);
    b.rect('#b27e52',16,-3,3); b.rect('#abb49e',19,0);
  }
  function hide(b) {
    b.shadow(14,4);
    for(const [x,y] of [[0,-7],[9,-3],[-9,-1],[1,3]]) {
      b.rect(barkDark,x,y-14,3,15);
      b.rect('#9b8157',x,y-14,1,14);
    }
    b.line('#6b6048',[-9,-2,1,-10],2); b.line('#aa9568',[-9,-2,1,-10]);
    b.line('#7d694b',[2,1,9,-10]);
    b.poly(ink,[-13,-25,-2,-31,13,-25,13,-12,2,-6,-12,-12]);
    b.poly('#a1875b',[-12,-24,-1,-28,2,-23,2,-8,-11,-13]);
    b.poly('#7d7854',[2,-24,12,-25,12,-13,2,-8]);
    for(let i=0;i<3;i++) {
      b.line('#735e42',[-11,-21+i*3,1,-17+i*3]);
      b.line('#5c6047',[3,-18+i*3,11,-22+i*3]);
    }
    b.poly('#5e513e',[-12,-24,2,-19,2,-15,-12,-20]);
    b.poly('#293b35',[-10,-23,0,-20,0,-17,-10,-20]);
    b.rect('#577068',-8,-21,3); b.rect('#95ada1',-8,-21);
    b.line('#cbb583',[-12,-20,1,-16]);
    b.poly('#394c41',[4,-20,10,-22,10,-19,4,-17]);
    b.line('#a89b70',[3,-16,10,-19]);
    // Waxed canvas hood, held to the plank walls with a stitched ochre web strap.
    b.poly('#3d493b',[-16,-26,-5,-34,0,-34,15,-28,16,-25,10,-24,7,-23,3,-22,1,-21,-15,-25]);
    b.poly('#89916a',[-15,-27,-4,-33,0,-33,14,-28,2,-23]);
    b.poly('#697d57',[-7,-30,-4,-31,7,-26,3,-24,-4,-27]);
    b.line('#b4b58a',[-15,-27,-4,-33,0,-33,13,-28]);
    b.line('#c0a675',[-6,-31,4,-27,7,-26]);
    b.rect('#6c6350',4,-28,2,2); b.rect('#d3bd8b',4,-28);
    b.line('#cec090',[-10,-18,-8,-17]); b.rect('#d8c89a',-8,-18);
    b.line('#5b5843',[-14,-23,-11,-13]);
  }
  function lamp(b,seed,frame) {
    b.shadow(6,2);
    b.poly(iron,[-4,0,-4,-2,0,-4,3,-2,4,0,1,1]);
    b.rect(ink,-1,-22,3,21); b.rect('#8c8a70',-1,-22,1,20);
    b.line(iron,[-1,-22,-1,-25,0,-27,7,-27,9,-25,9,-21],2);
    b.line('#aaa38a',[-1,-23,0,-26,7,-26]);
    b.rect(ink,5,-20,7,7);
    b.poly('#575a48',[4,-20,7,-23,10,-23,13,-20]);
    b.rect('#8b8059',6,-19,5,5); b.rect(frame%2?'#e2b568':'#e8c477',6,-19,4,4);
    b.rect('#fce2a0',7,-18,2,2); b.rect('#74725b',8,-19,1,4);
    b.rect(ink,5,-15,7,2); b.rect(steel,1,-8,1,2);
  }
  function pole(b,seed) {
    b.shadow(8,3);
    b.poly(barkDark,[-3,1,-2,-42,-1,-46,2,-46,3,-2,2,1]);
    b.poly('#92775a',[-2,-1,-1,-45,1,-45,0,-1]);
    b.line('#b49a72',[-2,-4,-1,-32]);
    b.line('#67513d',[1,-8,2,-20,1,-31]);
    b.line(ink,[-11,-40,12,-46],3); b.line('#977e59',[-11,-40,12,-46]);
    b.line(iron,[-7,-39,0,-33,8,-43]);
    for(const [x,y] of [[-9,-40],[1,-43],[10,-45]]) {
      b.rect(iron,x,y-5,2,6);
      b.rect('#a3aaa0',x-1,y-4,4,2); b.rect('#c7c7aa',x-1,y-4,3);
      b.rect('#81928a',x-1,y-2,4);
    }
    b.line('#384441',[10,-49,13,-44,18,-41,23,-39]);
    b.line('#384441',[-8,-43,-14,-42,-22,-42]);
    b.rect('#b9a275',-2,-17,5,5); b.rect('#715041',-1,-16,3);
    b.line(iron,[-3,-6,2,-7]); b.line(iron,[-3,-8,2,-9]);
  }
  function fence(b,seed) {
    b.shadow(17,3);
    const post=(x,y) => {
      b.poly(barkDark,[x-2,y,x-2,y-12,x,y-15,x+3,y-14,x+3,y-1,x,y+1]);
      b.rect('#927754',x-1,y-13,2,13); b.rect('#b09a70',x-1,y-13,1,8);
      b.rect('#c5a67a',x,y-14,2);
    };
    post(11,-5);
    for(const yy of [-11,-5]) {
      b.poly('#594f3e',[-12,yy+3,12,yy-5,12,yy-2,-12,yy+6]);
      b.line('#9d8865',[-12,yy+3,12,yy-5]);
      b.rect('#788067',5,yy-2,2);
    }
    post(-11,2); b.rect('#414b42',-11,-8,2); b.rect('#414b42',-11,-3);
  }

  const wheelMap=[
    '..iii..','.idddi.','iddssdi','idshsdi','idsmsdi','.idddi.','..iii..'
  ];
  const wheelColors={i:'#242d2c',d:'#38403b',s:'#666c60',h:'#959785',m:'#444c46'};
  function car(b,seed) {
    b.shadow(22,5);
    b.poly(ink,[-21,-9,-18,-13,-10,-16,-4,-22,1,-23,10,-21,14,-16,20,-13,22,-9,21,-5,12,-2,6,-1,-12,-3,-19,-5]);
    b.poly('#795441',[-20,-9,-18,-13,-8,-16,9,-18,18,-14,21,-11,19,-7,8,-3,-12,-4,-19,-6]);
    b.poly('#a96448',[-19,-11,-16,-13,-7,-15,8,-13,1,-9,-8,-8]);
    b.poly('#b7815a',[-17,-13,-9,-16,-1,-15,7,-13,1,-10,-6,-11]);
    b.poly('#926247',[-8,-16,-3,-21,1,-22,9,-20,13,-15,7,-12]);
    b.poly('#b18764',[-6,-18,-2,-21,1,-22,8,-20,5,-17,1,-16]);
    b.poly('#364747',[-7,-16,-2,-20,4,-18,1,-14]);
    b.poly('#78928b',[-6,-16,-2,-19,2,-18,-1,-15]);
    b.line('#a2ad98',[-4,-16,-1,-18,1,-18]);
    b.poly('#374542',[3,-14,6,-18,8,-19,12,-15,7,-13]);
    b.poly('#668079',[4,-15,7,-18,8,-18,10,-16,7,-14]);
    b.line('#a67b52',[7,-18,8,-15]);
    b.poly('#986048',[2,-9,16,-15,20,-13,20,-11,1,-3,-10,-5,-10,-8]);
    b.poly('#7d5141',[2,-7,19,-13,20,-11,18,-8,8,-4,0,-3]);
    b.line('#c28e60',[-19,-11,-8,-8,1,-9,13,-14]);
    b.line('#684738',[9,-12,8,-8,4,-6]);
    b.rect(iron,5,-10,3); b.rect('#ae9c79',5,-10,2);
    b.rect('#bcb28d',-18,-10,4,2); b.rect('#ceb77e',-9,-8,3);
    b.line(steel,[-19,-6,-10,-4,-4,-4]);
    b.rect(iron,-15,-8,6); b.rect(iron,-14,-7,5);
    b.rect('#b55040',18,-11,3,2);
    b.stamp(wheelMap,wheelColors,-5,-6); b.stamp(wheelMap,wheelColors,13,-12);
    b.line('#b27e52',[-6,-5,-4,-7,-1,-7,2,-6]);
    b.line('#a87956',[12,-10,14,-12,17,-12]);
    b.rect('#c29c69',-11,-12,3); b.rect('#714e3a',-12,-11,3);
    b.rect('#c19460',9,-9,3); b.rect('#795143',-4,-11,2);
    b.line('#4c625e',[-4,-16,-3,-17,-2,-17,-1,-19]);
    b.rect('#c49863',-14,-13,3); b.rect('#805544',-13,-12,4);
    b.rect('#797c62',-13,-14,2); b.rect('#ba8c66',-14,-14);
    b.rect('#4e5149',5,-7,2); b.rect('#b39065',5,-8,2);
    if(seed%2) {b.line(olive,[18,-2,17,-4,17,-7]); b.rect(sage,16,-7,2);}
  }

  const travelerPalette = {
    i:'#272f2d', d:'#33423d', g:'#4c6157', l:'#758776', h:'#aab398',
    b:'#574537', m:'#896840', o:'#c18d4f', y:'#e8b669', z:'#ffcf83',
    f:'#b98458', v:'#e4b285', e:'#443b33', r:'#a74635', s:'#df6944',
    t:'#fa915a', a:'#9f7853', k:'#756647', p:'#bba478', w:'#d6ccb1'
  };
  const hood=[
    '....iiii....',
    '..iimoyoi...',
    '.imoyyyzoi..',
    '.imoyyyoyoi.',
    'imoyyooooyoi',
    'imoyoommbbbi',
    'imooomdeevvi',
    '.imomdbevevi',
    '.immmd.bvvvi',
    '..imbb.bvfi.',
    '...ibb.ibbi.',
  ];
  const travelerBody=[
    '...iirrssii..',
    '.iibrstttssi.',
    'immbbrrsssgi.',
    'ikpabbrrgdgli',
    'iakaigbsgdlgi',
    'ibkbiggbggldi',
    'imbbigddggdgi',
    '.ibbiggwwgigi',
    '..iibggpggivvi',
    '....ibbddibfvi',
    '....idgggi.ii',
  ];
  const boots = [
    ['.igggiddi.','.igdgiddi.','.idgdiddi.','.idg.iidi.','.ibb..ibi.','ibabi.ibbi','iiii..iiii'],
    ['..igggiddi','..idggiddi','..idg.iidi','.idg...idi','.ibb...ibi','ibbi..ibabi','iii...iiiii'],
    ['..igggiddi','..idgiddi.','...igdidi.','...ibbidi.','..ibaiidi.','..iii.ibbi','......iiii'],
    ['.igggiddi.','.idggiddi.','idgg..iddi','idg....idi','ibb....ibi','ibbi...ibabi','iiii...iiiii'],
  ];
  function player(b,seed,frame) {
    const bob=frame===2?-1:0;
    b.shadow(6,2);
    b.stamp(boots[frame],travelerPalette,-5,-7);
    b.stamp(travelerBody,travelerPalette,-8,-17+bob);
    b.line('#943f32',[-3,-16+bob,-8,-15+bob,-12,-16+bob+(frame%2),-13,-15+bob]);
    b.line('#ee764b',[-3,-17+bob,-8,-16+bob,-12,-17+bob+(frame%2)]);
    b.stamp(hood,travelerPalette,-4,-26+bob);
    b.rect('#e4b880',6,-20+bob);
  }
  const npcPalette={...travelerPalette,o:'#81988a',y:'#a0ad92',z:'#c5c9a5',m:'#687a68',
    s:'#c09a5f',r:'#947547',t:'#e6bd7d',g:'#716754',l:'#928168',d:'#4d5146'};
  const npcHead=[
    '...iiiii...','..igllhli..','..igllglli.',
    'iiiglllglli','ibghhhllggi','..idffevvi.',
    '..idfvvevi.','..idffvvvi.','...ighvwvi.','...igghhi..','....iggii..',
  ];
  function npc(b,seed,frame) {
    const bob=frame===2?-1:0;
    b.shadow(8,2);
    b.line('#483e33',[7,0,8,-18,10,-21]);
    b.line('#ac9369',[8,-2,9,-18,11,-21]);
    b.stamp(boots[frame],npcPalette,-5,-7);
    b.stamp(travelerBody,npcPalette,-8,-17+bob);
    b.stamp(npcHead,npcPalette,-4,-26+bob);
    b.rect('#bba77d',3,-7+bob,3,2);
  }

  const harePalette={i:ink,d:'#655e4c',m:'#8f8770',l:'#b6aa86',h:'#d3c6a1',e:'#a98272'};
  const hareBody=[
    '..........im..i.',
    '..........ih.ie.',
    '..........ileli.',
    '..........ileli.',
    '..........imeli.',
    '.......iiidllii.',
    '....iimmmlllhi..',
    '..iimllllmlhieh.',
    '.illlmlmlllmlli.',
    'ihmllmmdlmmdii..',
    '.illmmddmdii....',
    '..idmmddli......',
  ];
  function hare(b,seed,frame) {
    const h=[0,-1,-2,-1][frame]; b.shadow(7,2);
    b.stamp(hareBody,harePalette,-9,-13+h);
    b.line('#81765f',[-5,-2+h,-3,-1+h,-3+(frame%2)*2,-1]);
    b.line('#b8aa88',[1,-3+h,2,-1+h,4+(frame%2)*2,-1+h]);
  }
  const foxPalette={i:'#3c3730',d:'#794735',m:'#a95c3d',o:'#cf8050',h:'#e49b62',v:'#d6c49b',w:'#ecd8af',b:'#514538'};
  const foxBody=[
    '..................i..i..','.................idiidi.',
    '.................ihoomii','............iiiiimhhoohi',
    '.........iimohoooommviw.','.......imohhhhoooodvwwi.',
    '.wwii.imhoohooommmvwwi..','wwwhhiooommmoomddvvi....',
    '.vvoohommmdmmddvvvi.....','..iooommdiiddvvi........',
    '...immdi...iddii........','....ii..................'
  ];
  function fox(b,seed,frame) {
    const h=frame===2?-1:0; b.shadow(10,2);
    const stride=[0,2,0,-2][frame];
    b.line('#544235',[-3,-5+h,-3+stride,-2, -4+stride,-1],2);
    b.line('#8c5138',[5,-6+h,4-stride,-3,5-stride,-1],2);
    b.rect(ink,4-stride,-1,3); b.rect(ink,-4+stride,-1,3);
    b.stamp(foxBody,foxPalette,-12,-14+h);
  }
  const birdPalette={i:ink,d:'#3c4944',g:'#5e6d65',l:'#8b9690',w:'#b0b2a1',y:'#c3a477'};
  function bird(b,seed,frame) {
    const map=[
      '........ii..','......idgwi.','.....iglliyi','...idglggii.',
      '.iiglgdddi..','idgdddidi...','idi..idi....','i.....d.....'
    ];
    b.shadow(5,2);
    const h=frame===2?-1:0;
    b.stamp(map,birdPalette,-6,-8+h);
    b.rect('#7e7560',0,-2,1,2); b.rect('#7e7560',3,-2,1,2);
    if(frame===1||frame===3) {
      b.line(iron,[-2,-5,0,-7,0,-9]);
      b.rect(steel,0,-9);
    }
  }

  function spring(b,seed,frame) {
    b.shadow(14,3);
    b.poly('#5a6650',[-15,-3,-11,-6,-4,-7,0,-6,7,-7,13,-5,16,-2,15,1,10,3,4,3,0,5,-6,5,-11,3,-16,1]);
    b.poly('#82917a',[-14,-3,-10,-5,-4,-6,0,-5,8,-6,12,-4,14,-1,12,1,6,2,2,3,-6,4,-11,2,-14,1]);
    b.poly('#375b55',[-12,-2,-9,-4,-4,-5,1,-4,8,-5,12,-3,13,-1,10,1,3,2,-2,3,-7,2,-12,1]);
    b.poly('#4d8177',[-11,-2,-6,-4,0,-3,8,-4,12,-2,10,0,5,1,-2,2,-7,1,-11,0]);
    b.line('#76a99c',[-9,-1,-5,0,-2,0]); b.line('#6e9d92',[5,-3,8,-3,10,-2]);
    b.rect('#c1d7b9',-5+frame,-1,3); b.rect('#98c2af',3+frame,0,3);
    const c=['#464f45','#717c66','#909a79','#b1ae85'];
    rock(b,-6,-4,.43,c); rock(b,9,-3,.36,c); rock(b,12,0,.3,c);
    b.line(olive,[-12,1,-11,-3,-10,-5]); b.line(sage,[-13,1,-14,-5]);
    b.line(moss,[7,3,10,1,12,1]);
  }
  function seedbed(b,seed) {
    b.shadow(13,4);
    b.poly('#494836',[-15,-2,-1,-8,16,-2,16,0,2,7,-15,1]);
    b.poly('#85674c',[-14,-2,-1,-7,15,-2,2,5]);
    for(let k=0;k<3;k++) {
      b.line('#534c38',[-10+k*5,-1+k*2,0+k*5,-5+k*2],2);
      b.line('#ad8a60',[-10+k*5,-2+k*2,0+k*5,-6+k*2]);
      for(let j=0;j<3;j++) {
        const x=-8+k*5+j*3, y= -1+k*2-j;
        b.rect(moss,x,y-2,1,3); b.rect(olive,x-2,y-3,2); b.rect('#afac74',x+1,y-3,2);
      }
    }
    b.rect(barkDark,-10,-6,1,6); b.rect(straw,-13,-8,6,3); b.rect('#7c6b4c',-12,-7,3);
  }

  // Width, height, and ground-anchor row of each snug transparent atlas cell.
  function skiff(b) {
    const ink='#203e48',hull='#4c686a',light='#b3ac8f',rust='#975740';
    b.poly('rgba(27,57,63,.32)',[-31,1,-1,-6,25,-8,33,-6,21,3,-12,8,-26,6]);
    b.poly(ink,[-35,0,-22,-7,15,-14,33,-15,28,-9,17,-3,-15,5,-29,5]);
    b.poly(hull,[-34,-1,-23,-6,16,-13,31,-14,23,-7,-13,1,-26,3]);
    b.poly('#a58965',[-28,-2,-18,-6,14,-12,25,-12,15,-8,-18,0]);
    b.poly('#314c53',[-24,-2,-16,-5,13,-10,18,-10,11,-8,-16,-1]);
    for(let n=0;n<6;n++){const x=-22+n*7,y=-3-n*1.4;b.line(light,[x,Math.round(y),x+5,Math.round(y)+1]);}
    b.line('#e0caa1',[-34,-1,-26,2,-18,2,3,-3,21,-8,31,-14]);
    b.line(ink,[-7,-5,-7,-31,-6,-34]);b.line('#b2ac90',[-6,-5,-6,-32]);
    b.line('#4b6464',[-27,-1,-7,-31,19,-11]);b.line('#39515a',[-7,-30,16,-12]);
    b.poly(rust,[-6,-33,2,-33,6,-32,15,-34,9,-30,2,-29,-6,-30]);
    b.line('#cf8763',[-6,-33,1,-33,5,-32,10,-33]);
    b.line('#658b86',[-22,8,-15,9,-5,7,1,7]);b.line('#abc2ae',[5,4,12,3,19,2]);
  }
  function floodmast(b) {
    b.shadow(5,2);b.poly('#1d3b44',[-2,1,-3,-38,0,-42,3,-39,2,0]);
    b.line('#d8caa4',[-1,-1,-1,-38,0,-39]);
    for(let i=0;i<6;i++)b.rect(i%2?'#c0b696':'#a65c43',0,-7-i*5,2,3);
    b.line('#263f47',[-6,-31,7,-34]);b.rect('#d8caab',-6,-32,3,1);
  }
  function canebrake(b,seed){
    const r=random(seed);
    for(let j=0;j<15;j++){
      const x=Math.round((r()-.5)*34),y=Math.round((r()-.5)*7),h=9+Math.round(r()*19),lean=3+Math.round(r()*9);
      const c=j%3===0?'#3e6265':j%3===1?'#849382':'#bdad86';
      b.line(c,[x,y,x+2,y-Math.floor(h*.43),x+lean,y-h]);
      b.line(c,[x+1,y-5,x-4,y-11,x-6,y-16]);b.line('#e2d0a1',[x+lean-2,y-h+2,x+lean+1,y-h-2,x+lean+4,y-h-3]);
    }
  }
  const kinds = {
    skiff:[skiff,78,51,37], floodmast:[floodmast,16,46,42], canebrake:[canebrake,60,41,35],
    pine:[pine,52,76,68], tree:[tree,64,75,66], snag:[snag,40,42,37],
    bush:[bush,35,23,18], reeds:[reeds,30,25,21], rocks:[rocks,37,19,14],
    flowers:[flowers,25,21,17], herb:[(b,s)=>flowers(b,s,true),25,21,17],
    scrap:[scrap,33,21,16], crate:[crate,29,25,19], barrel:[barrel,20,25,20],
    fire:[fire,27,32,26,true], tent:[tent,62,40,31], lamp:[lamp,36,37,32,true],
    cistern:[cistern,49,51,44], hide:[hide,39,43,37],
    pole:[pole,55,59,54], fence:[fence,41,29,22], car:[car,53,35,29],
    player:[player,33,36,31,true], npc:[npc,33,36,31,true],
    hare:[hare,25,23,18,true], fox:[fox,31,24,19,true], bird:[bird,21,17,12,true],
    spring:[spring,39,21,14,true], stash:[(b,s)=>crate(b,s,true),29,25,19], seedbed:[seedbed,39,26,15]
  };
  const cache = new Map();
  function draw(ctx,type,x,y,seed=1,phase=0,facing=1,fade=1) {
    if(globalThis.PrintArt?.draw(ctx,type,x,y,seed,fade))return;
    const spec=kinds[type];
    if (!spec || fade<=0) return;
    const [paint,width,height,ground,animated] = spec;
    const variant=((Math.trunc(seed)||0)%12+12)%12;
    const tick=animated ? ((Math.floor(phase*2/Math.PI)%4)+4)%4 || 0 : 0;
    const key=type+'|'+variant+'|'+tick;
    const anchor=Math.floor(width/2);
    let canvas=cache.get(key);
    if(!canvas) {
      canvas=typeof OffscreenCanvas==='function' ? new OffscreenCanvas(width,height) : document.createElement('canvas');
      canvas.width=width; canvas.height=height;
      const painter=canvas.getContext('2d');
      painter.translate(anchor,ground);
      paint(brushes(painter),variant,tick);
      cache.set(key,canvas);
    }
    const flip=facing===-1 || /^(w|west|left|nw|sw|northwest|southwest)$/.test(facing);
    const px=Math.round(x), py=Math.round(y);
    if(!flip && fade===1) {ctx.drawImage(canvas,px-anchor,py-ground); return;}
    ctx.save();
    if(fade<1) ctx.globalAlpha*=fade;
    ctx.translate(px,py);
    if(flip) ctx.scale(-1,1);
    ctx.drawImage(canvas,-anchor,-ground);
    ctx.restore();
  }
  globalThis.SpriteArt = Object.freeze({draw});
})();
