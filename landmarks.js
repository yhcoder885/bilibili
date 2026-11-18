/* Twenty hand-cut water survey plates. Coordinates are relative to the ground anchor. */
(() => {
  'use strict';
  const I='#152b40', D='#233e54', B='#3e6270', T='#628986', S='#9caca0';
  const F='#e6d7ae', W='#fff0c9', G='#c4a46d', O='#9b7655';
  const C='#803f3d', R='#bd543c', V='#e3744c', P='#f3aa6a';
  const M='#536e68', L='#9fa680';

  function tools(g) {
    const pos=([x,y])=>[x+g.ox,y+g.oy];
    const line=(a,b,c=I,w=1)=>g.line(pos(a),pos(b),c,w);
    const poly=(pts,c,e=I)=>g.poly(pts.map(pos),c,e);
    const chain=(pts,c=I,w=1)=>{for(let i=1;i<pts.length;i++)line(pts[i-1],pts[i],c,w);};
    const rect=(x,y,w,h,c)=>g.rect(x+g.ox,y+g.oy,w,h,c);
    const oval=(x,y,rx,ry,c)=>g.ellipse(x+g.ox,y+g.oy,rx,ry,c);
    // Intersect the burin path with the contour so every cut belongs to a surface.
    function engrave(pts,c,step=5,slope=.65) {
      const t=pts.map(([x,y])=>x+slope*y);
      for(let k=Math.ceil(Math.min(...t)/step)*step;k<Math.max(...t);k+=step) {
        const hits=[];
        for(let j=0;j<pts.length;j++){
          const n=(j+1)%pts.length;
          if(!((t[j]<=k&&t[n]>k)||(t[n]<=k&&t[j]>k)))continue;
          const v=(k-t[j])/(t[n]-t[j]);
          hits.push(pts[j][1]+v*(pts[n][1]-pts[j][1]));
        }
        hits.sort((a,b)=>a-b);
        for(let j=0;j+1<hits.length;j+=2){
          const a=hits[j]+1,b=hits[j+1]-1;
          if(b>a)line([k-slope*a,a],[k-slope*b,b],c);
        }
      }
    }
    function face(pts,c,hatch,step=6,slope=.65) {
      poly(pts,c);
      if(hatch)engrave(pts,hatch,step,slope);
    }
    function beam(a,b,w=3,lit=G) {
      line(a,b,I,w+2);line(a,b,lit,w);line([a[0]-1,a[1]],[b[0]-1,b[1]],lit===F?W:lit===O?G:S);
    }
    function rope(a,b,sag,c=F,width=1) {
      const pts=[];for(let n=0;n<=14;n++){const t=n/14;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+4*sag*t*(1-t)]);}
      chain(pts,c,width);
    }
    function pennant(x,y,len=16,col=R,dir=-1) {
      const p=(a,b)=>[x+dir*a,y+b];
      poly([p(0,0),p(6,-2),p(12,0),p(len,-2),p(len-4,2),p(len,3),p(10,4),p(6,2),p(0,5)],col);
      line(p(2,1),p(6,0),P);
    }
    function rock(x,y,w,h,base=D,light=S) {
      const pts=[[x-w,y],[x-w+3,y-h*.45],[x-w*.3,y-h],[x+w*.55,y-h*.75],[x+w,y-2],[x+w*.5,y+2],[x-w*.55,y+3]];
      face(pts,base,B,5,.55);
      poly([pts[0],pts[1],pts[2],pts[3],[x+w*.14,y-h*.35],[x-w*.5,y-1]],light,null);
      line(pts[1],pts[2],F);
    }
    function swash(x,y,w,water=B,light=F) {
      const outline=[[x-w,y],[x-w+6,y-3],[x-w*.45,y-3],[x-w*.23,y-6],[x+w*.23,y-6],[x+w*.52,y-3],[x+w-3,y-4],[x+w,y-1],[x+w*.5,y+2],[x+w*.34,y+4],[x-w*.4,y+4]];
      poly(outline,water,null);
      chain([[x-w+3,y],[x-w*.7,y-1],[x-w*.46,y-1],[x-w*.32,y-3]],light);
      chain([[x+w*.08,y+2],[x+w*.4,y+1],[x+w*.57,y-1],[x+w*.8,y-1]],light);
    }
    function shadow(x,y,rx,ry) {
      const edge=[[-1,-.12],[-.80,-.62],[-.32,-.9],[.18,-1],[.76,-.62],[1,-.12],[.89,.34],[.52,.74],[.24,.78],[.06,1],[-.42,.9],[-.81,.36]];
      poly(edge.map(([a,b])=>[x+a*rx,y+b*ry]),'rgba(17,36,46,0.25)',null);
      line([x-rx*.45,y+ry*.68],[x-rx*.13,y+ry*.74],'rgba(29,49,55,0.22)');
    }
    const plank=(x,y,w,d)=>face([[x,y],[x+w,y+w*.42],[x+w-d,y+w*.42+d*.4],[x-d,y+d*.4]],G,O,4,.75);
    function ring(x,y,rx,ry,c,edge=F) {
      oval(x,y,rx+1,ry+1,I);oval(x,y,rx,ry,edge);oval(x,y,Math.max(1,rx-2),Math.max(1,ry-2),c);
    }
    function reeds(x,y,n=7,scale=1){
      for(let j=0;j<n;j++){
        const dx=(j-(n-1)/2)*2, h=(6+(j*7)%11)*scale;
        const q=[x+dx*1.7,y-h];
        line([x+dx*.4,y],q,j%3===0?G:M);if(j%3===0)line(q,[q[0]+1,q[1]-3],F,2);
      }
    }
    return {line,poly,chain,rect,oval,face,engrave,beam,rope,pennant,rock,swash,shadow,plank,ring,reeds};
  }

  function tideDock(k) {
    const {swash,beam,face,line,plank,rope,rect,pennant,ring,reeds}=k;
    swash(-5,12,48);swash(17,15,30,T,S);reeds(-45,-3,6);
    for(const [x,y] of [[-29,-7],[30,14],[-9,-15],[46,6]])beam([x,y-7],[x,y+10],3,O);
    face([[-48,-14],[-31,-22],[52,6],[37,16]],O,C,4,.8);
    for(let i=0;i<15;i++){const x=-45+i*5.6,y=-14+i*1.94;plank(x,y,5,13);}
    for(const [x,y] of [[-35,-12],[35,12],[-13,-19],[46,3]]){
      beam([x,y],[x,y-9],3,O);ring(x,y-9,3,1,D,F);
    }
    rope([-35,-19],[35,5],10,I,2);rope([-35,-20],[35,4],9,F);
    beam([0,2],[0,-54],5,F);rect(-2,-52,5,52,F);
    for(let j=0;j<12;j++){rect(-2,-49+j*4, j%3===0?5:3,1,I);if(j%4===0)rect(2,-50+j*4,2,4,R);}
    line([1,-52],[1,-59],I);pennant(1,-59,18,R);
    ring(24,3,5,3,C,G);line([20,3],[16,0],F);
    for(let n=0;n<3;n++)k.oval(-23+n*3,-12+n,2,1,n===1?F:O);
    k.chain([[-19,-11],[-18,-6],[-15,-4],[-14,0]],I);
    const buoy=[[-30,9],[-27,6],[-24,8],[-23,12],[-26,15],[-30,13]];
    k.poly(buoy,R);line([-29,10],[-25,11],F,2);rope([-27,7],[-35,-9],3,O);
  }

  function saltAwning(k) {
    const {shadow,poly,face,line,beam,rope,plank,swash,rect}=k;shadow(0,5,46,12);
    const pile=(x,y,w,h)=>{
      face([[x-w,y],[x-5,y-h+1],[x+1,y-h],[x+w,y+1],[x+4,y+5]],F,G,5,.6);
      poly([[x-w,y],[x-5,y-h+1],[x+1,y-h],[x-2,y-3],[x-7,y+1]],W,null);
      line([x+1,y-h+1],[x+8,y-2],S);
    };
    plank(-26,-4,65,27);
    for(let x=-32;x<32;x+=15)line([x,7+(x+20)*.42],[x+21,-2+(x+20)*.42],I);
    for(const [x,y,h] of [[-34,-2,28],[-9,-15,27],[36,17,29],[49,2,31]])beam([x,y],[x,y-h],2,O);
    pile(-15,1,17,16);pile(7,9,20,21);pile(28,14,9,10);
    const sail=[[-36,-28],[-11,-43],[47,-30],[50,-26],[35,-12],[19,-11],[-7,-17],[-18,-18]];
    face(sail,F,G,8,-.8);
    poly([[-36,-28],[-11,-43],[8,-39],[-18,-19]],W,null);
    poly([[8,-39],[27,-35],[7,-14],[-7,-17]],S,null);
    k.chain([[-36,-28],[-18,-18],[-7,-17],[19,-11],[35,-12],[50,-26]],I,2);
    rope([-36,-28],[-49,7],3,O);rope([50,-26],[52,13],2,O);
    swash(-29,13,15,T,F);rect(-28,7,3,1,W);
    const tray=[[-4,13],[4,9],[20,15],[12,19]];
    poly(tray,D);poly([[-1,13],[4,11],[16,15],[12,17]],W,null);
    line([21,4],[31,-10],O,2);line([17,4],[24,7],F,2);
  }

  function wreck(k) {
    const {swash,face,poly,line,chain,beam,rope,rock,pennant}=k;
    swash(-14,8,49);swash(19,12,48,D,S);swash(-36,12,23,B,F);
    rock(44,4,13,12,D,S);
    const hull=[[-61,-27],[-47,-23],[-34,-16],[-16,-11],[8,-8],[30,-10],[51,-20],[61,-33],[60,-12],[43,3],[16,13],[-13,10],[-40,0],[-52,-11]];
    face(hull,C,R,5,-.65);
    poly([[-60,-25],[-47,-23],[-29,-15],[0,-9],[29,-11],[58,-28],[45,-13],[29,-4],[-2,3],[-33,-6]],D);
    for(let j=0;j<3;j++)chain([[-55+j,-19+j*3],[-30,-3+j*3],[0,4+j*3],[28,0+j*2],[47,-9+j*2]],j===0?F:O);
    for(const [x,y,h] of [[-45,-10,18],[-33,-5,18],[-21,-2,20],[-7,1,17],[7,1,17],[23,-3,14],[35,-9,13],[48,-14,11]]){
      chain([[x-2,y],[x-5,y-4],[x-9,y-h]],O,4);chain([[x-3,y],[x-7,y-h+2]],F);
    }
    beam([-7,-4],[-21,-60],4,O);
    poly([[-24,-61],[-19,-64],[-20,-59],[-17,-60],[-18,-54]],G);
    beam([-34,-42],[8,-48],2,O);rope([-21,-58],[-47,-15],5,F);rope([-20,-57],[43,-17],9,S);
    face([[-19,-52],[-4,-48],[5,-32],[3,-33],[1,-29],[-5,-34],[-6,-31],[-14,-39]],F,G,6,.9);
    pennant(-21,-59,12,R);swash(15,16,24,B,F);
  }

  function windmill(k) {
    const {shadow,face,poly,line,beam,ring,rect,rope,pennant}=k;shadow(4,5,36,9);
    face([[-20,5],[-13,-43],[-3,-56],[13,-44],[23,7],[4,16]],F,G,6,.5);
    face([[-1,-46],[13,-44],[23,7],[4,16]],B,D,4,.5);
    poly([[-16,-42],[-14,-50],[-2,-57],[13,-50],[17,-43],[3,-38]],C);
    line([-13,-48],[-2,-55],P,2);
    poly([[-9,5],[-9,-8],[-6,-12],[-2,-11],[0,-7],[0,9]],D);
    rect(6,-26,4,6,I);rect(7,-26,2,3,W);
    for(const [a,b] of [[-12,-17],[-13,-7],[-9,-32],[10,-9]]) {
      line([a,b],[a+4,b+1],O);line([a+2,b+2],[a+5,b+2],S);
    }
    k.chain([[15,1],[23,0],[24,3],[28,4]],I,3);
    line([28,5],[29,9],F);k.swash(27,12,9,B,F);
    const hx=-6,hy=-43;
    for(let n=0;n<4;n++){
      const angle=-.40+n*Math.PI/2, ux=Math.cos(angle),uy=Math.sin(angle);
      const pt=(a,b)=>[hx+a*ux-b*uy,hy+a*uy+b*ux];
      beam(pt(-2,0),pt(39,0),2,O);
      const blade=[pt(10,1),pt(38,1),pt(38,10),pt(14,6)];
      face(blade,n%2===0?F:G,O,7,.3);
      for(let a=15;a<39;a+=5)line(pt(a,0),pt(a,6+(a-14)*.15),I);
      line(pt(14,4),pt(38,6),S);
      if(n===0||n===3)poly([pt(24,5),pt(32,7),pt(31,10),pt(25,9)],V,null);
    }
    ring(hx,hy,4,4,R,G);k.rock(-21,7,8,6,D,S);
    rope([14,-35],[31,9],1,O);pennant(2,-55,12,R,1);
  }

  function fogLight(k) {
    const {swash,rock,face,poly,line,beam,ring,oval,rect,pennant}=k;
    swash(0,12,39,D,F);rock(-10,5,21,10);rock(17,9,15,10,D,G);
    const body=[[-13,4],[-7,-60],[7,-60],[15,7],[1,12]];
    face(body,F,G,6,.3);
    poly([[3,-60],[7,-60],[15,7],[1,12]],B,null);
    for(const [y,w] of [[-40,9],[-16,12]]) {
      poly([[-w,y],[w-1,y-4],[w,y+4],[-w-1,y+9]],R);
      line([-w,y],[0,y-2],V);
    }
    poly([[-6,7],[-5,-2],[-2,-5],[1,-2],[2,8]],I);rect(-1,-52,3,5,D);
    face([[-11,-59],[-14,-62],[-10,-65],[10,-65],[15,-61],[11,-57],[0,-55]],D,B,4);
    for(let x=-12;x<=12;x+=4)line([x,-61],[x,-67],I);
    line([-13,-66],[12,-66],G);
    poly([[-8,-65],[-8,-77],[0,-81],[9,-77],[9,-66],[0,-63]],G);
    rect(-6,-76,13,10,P);oval(0,-71,5,4,W);line([-6,-71],[6,-71],G);
    for(const x of [-8,-3,4,9])line([x,-77],[x,-65],I,2);
    poly([[-13,-77],[-7,-81],[0,-87],[5,-84],[13,-78],[2,-75]],R);
    line([-10,-78],[0,-86],F);beam([0,-85],[0,-93],1,O);pennant(0,-93,14,R);
    for(const dx of [-1,1])for(let j=0;j<2;j++)line([dx*13,-72+j*3],[dx*(20+5*j),-73+j*5],F);
  }

  function kilnGate(k) {
    const {shadow,face,poly,chain,line,rect,beam,pennant}=k;shadow(1,7,37,9);
    face([[-31,-1],[-31,-34],[-23,-49],[7,-45],[14,-35],[16,12],[-4,19]],R,C,5,.55);
    face([[7,-45],[24,-51],[32,-42],[34,1],[16,12],[14,-35]],C,D,5,.4);
    const opening=[[-23,4],[-23,-17],[-20,-23],[-14,-25],[-7,-23],[-4,-16],[-4,15]];
    poly(opening,D);face([[-23,4],[-23,-17],[-19,-23],[-14,-24],[-10,-22],[-15,-19],[-18,-14],[-18,7]],O,G,3);
    chain([[-24,3],[-24,-18],[-20,-25],[-14,-28],[-6,-24],[-2,-16],[-2,15]],F,2);
    for(const [x,y,dx,dy] of [[-24,-18,-4,-2],[-21,-23,-3,-3],[-16,-26,-1,-4],[-11,-26,1,-3],[-6,-23,4,-3],[-3,-18,4,-1]])line([x,y],[x+dx,y+dy],I,2);
    for(let i=0;i<6;i++){let y=-34+i*7;line([18,y],[31,y-6],O);rect(20+(i%2)*5,y-3,2,2,R);}
    face([[-33,-34],[-26,-49],[-24,-50],[4,-45],[15,-35],[11,-33],[-5,-40]],V,O,5,.7);
    beam([-24,-46],[-24,-64],2,O);pennant(-24,-63,21,R);
    poly([[2,-37],[11,-34],[12,-12],[7,-16],[3,-15]],F);
    for(let i=0;i<3;i++)line([4,-33+i*4],[10,-31+i*4],R,2);
    k.rock(22,7,7,5,D,O);line([-32,5],[-36,8],G);
  }

  function glazePool(k) {
    const {shadow,face,poly,chain,line,oval,ring,beam,rope,rect}=k;shadow(0,8,47,10);
    const pool=(x,y,rx,ry)=>{
      oval(x,y+2,rx,ry+2,I);oval(x,y,rx,ry,G);oval(x,y-2,rx-2,ry-1,F);
      oval(x,y-2,rx-5,ry-3,B);oval(x-2,y-3,rx-8,ry-4,T);
      chain([[x-rx+7,y-2],[x-rx/2,y-5],[x-3,y-4],[x+7,y-6]],W);
      chain([[x+4,y+2],[x+12,y+1],[x+rx-8,y-2]],F);
      for(let t=0;t<8;t++){let a=t*Math.PI/7;line([x+rx*Math.cos(a),y+ry*Math.sin(a)],[x+(rx-4)*Math.cos(a),y+(ry-3)*Math.sin(a)],O);}
    };
    pool(-16,-7,31,11);pool(16,6,32,14);
    beam([-31,-8],[-32,-35],3,O);beam([30,5],[29,-23],3,O);beam([-36,-35],[34,-22],3,G);
    rope([-32,-34],[29,-22],5,D);line([7,-27],[4,3],I,2);line([6,-24],[3,2],F);
    face([[2,-3],[6,-1],[7,6],[3,7],[-1,4]],R,C,3);
    face([[-37,0],[-30,2],[-31,11],[-34,14],[-38,11]],C,O,3);
    ring(-34,1,4,2,D,F);rect(23,11,5,1,W);
  }

  function kilnArcade(k) {
    const {shadow,face,poly,line,chain,oval,rect,rock}=k;shadow(4,8,54,14);
    const stack=(x,y,h,w)=>{
      face([[x-w,y],[x-w+3,y-h],[x+w-2,y-h],[x+w,y+1]],R,C,4,.4);
      poly([[x+1,y-h],[x+w-2,y-h],[x+w,y+1],[x+2,y+1]],C,null);
      for(let j=6;j<h;j+=7)line([x-w+2,y-j],[x+w-2,y-j-1],G);
      oval(x,y-h,w-1,2,I);line([x-w,y-h],[x-1,y-h+1],F);
    };
    stack(-25,-19,34,6);stack(0,-23,43,5);stack(28,-19,30,5);
    for(const [x,y,w,h] of [[-32,-5,19,24],[-3,4,20,31],[28,10,22,29]]){
      const shell=[[x-w,y],[x-w+1,y-h*.45],[x-w*.67,y-h*.82],[x-2,y-h],
        [x+w*.56,y-h+3],[x+w-2,y-h*.56],[x+w,y+1],[x+4,y+7]];
      face(shell,R,C,5,.55);
      poly([shell[0],shell[1],shell[2],shell[3],shell[4],[x+3,y-h+9],[x-8,y-h+11]],V,null);
      const mouth=[[x-9,y+2],[x-9,y-5],[x-7,y-12],[x-3,y-16],[x+2,y-15],[x+6,y-10],[x+7,y+5]];
      poly(mouth,I);chain(mouth.slice(0,-1),G,2);
      for(let j=0;j<4;j++)line([x-7+j*3,y+1],[x-7+j*3,y-(j*5%7)-1],j%2?V:P,2);
      for(let j=0;j<3;j++)line([x+9+j*2,y-h+7+j*4],[x+15+j,y-h+9+j*5],C,2);
      line([x-w+3,y-h*.47],[x-w+6,y-h*.65],F,2);
    }
    for(const [x,y] of [[-32,-5],[-3,4],[28,10]]) {
      for(let j=0;j<5;j++){
        const a=Math.PI*(1+j/4),dx=9*Math.cos(a),dy=12*Math.sin(a);
        line([x-1+dx,y-3+dy],[x-1+dx*1.28,y-3+dy*1.28],C,2);
      }
      chain([[x-6,y],[x-4,y-4],[x-2,y-2],[x,y-6],[x+2,y-4],[x+3,y]],P);
    }
    rock(-42,3,7,4,C,G);rect(20,17,10,1,C);
  }

  function coalTram(k) {
    const {shadow,beam,face,line,ring,poly,rock}=k;shadow(0,9,50,10);
    const pillars=[[-42,-8],[-15,0],[15,9],[43,18]];
    for(const [x,y] of pillars)beam([x,y-16],[x-2,y+2],4,O);
    for(let i=1;i<pillars.length;i++){
      const [x,y]=pillars[i-1],[xx,yy]=pillars[i];
      beam([x,y-14],[xx-2,yy+1],2,O);beam([x-2,y+2],[xx,yy-14],2,G);
    }
    face([[-52,-24],[-38,-31],[53,-3],[42,3]],G,O,4,.5);
    line([-51,-25],[42,2],I,3);line([-50,-26],[42,1],F);
    line([-37,-31],[54,-4],I,3);line([-37,-32],[54,-5],F);
    for(const [x,y] of [[-31,-24],[-2,-15]]){
      const tub=[[x-9,y-17],[x+14,y-11],[x+10,y-2],[x-6,y-6]];
      face(tub,R,C,4,-.5);
      poly([[x+14,y-11],[x+22,y-16],[x+18,y-8],[x+10,y-2]],C);
      poly([[x-9,y-17],[x-3,y-22],[x+4,y-24],[x+9,y-20],[x+15,y-20],[x+22,y-16],[x+14,y-11]],D);
      for(const [dx,dy] of [[1,-21],[5,-22],[13,-18]])line([x+dx,y+dy],[x+dx+2,y+dy-2],B);
      line([x-8,y-17],[x+14,y-11],F,2);
      for(const off of [-4,9])ring(x+off,y-5+off*.3,3,3,D,G);
    }
    beam([42,-3],[42,-22],3,O);k.pennant(42,-22,12,R);rock(37,14,8,5,D,B);
  }

  function clayTrough(k) {
    const {shadow,face,poly,line,beam,oval,ring,swash}=k;shadow(0,8,48,10);
    for(const [x,y] of [[-32,-4],[-12,-11],[29,14],[41,5]])beam([x,y-13],[x-2,y+3],4,O);
    const rim=[[-48,-25],[-32,-33],[48,-5],[29,5]];
    face([rim[0],rim[3],[27,14],[-42,-12]],R,C,4,.6);
    face([rim[3],rim[2],[44,4],[27,14]],C,I,4);
    poly(rim,G);poly([[-42,-24],[-31,-29],[41,-6],[28,1]],B);
    line([-38,-24],[-24,-26],W);line([8,-7],[23,-3],S);
    for(const x of [-31,-6,16]){let y=-18+(x+31)*.37;beam([x,y-1],[x+1,y+9],2,O);}
    const jar=(x,y)=>{
      face([[x-3,y-12],[x+3,y-12],[x+4,y-9],[x+7,y-6],[x+6,y],[x+3,y+4],[x-3,y+3],[x-6,y],[x-6,y-6],[x-3,y-9]],V,C,4,.65);
      ring(x,y-12,4,2,D,G);line([x-5,y-5],[x-5,y-1],P);
    };
    jar(-37,1);jar(-26,5);
    beam([-29,-24],[-28,-44],3,O);k.chain([[-28,-44],[-19,-42],[-16,-39],[-17,-31]],D,4);
    k.chain([[-17,-31],[-17,-24],[-16,-21]],F,2);swash(29,17,12,B,S);
  }

  function rangerTent(k) {
    const {shadow,face,poly,beam,line,rope,rock,rect,oval}=k;shadow(2,9,44,10);
    const posts=[[-35,5,-40],[-7,-13,-49],[30,15,-31]];
    for(const [x,y,top] of posts){
      beam([x,y],[x+2,top],3,O);beam([x+2,top+2],[x-2,top-4],2,O);
    }
    const cloth=[[-35,-40],[-6,-48],[32,-31],[19,-4],[4,-8],[-3,-6],[-16,-13],[-30,-12]];
    face(cloth,L,M,7,.8);
    face([[-35,-40],[-6,-48],[-18,-17],[-30,-12]],F,G,8,.45);
    poly([[-6,-48],[32,-31],[19,-4],[12,-7],[13,-17],[0,-29]],M);
    poly([[-19,-13],[-6,-37],[9,-7],[-1,-9],[-9,-4]],D);
    k.chain([[-19,-13],[-6,-37],[9,-7]],G,2);
    for(let i=0;i<5;i++)line([-30+i*4,-38-i],[-29+i*4,-36-i],I);
    rope([-34,-39],[-47,9],3,F);rope([32,-31],[43,15],3,G);
    rock(-46,10,4,3,D,S);rock(43,15,4,3,D,S);k.reeds(32,10,8);
    line([25,-24],[25,-16],I);rect(22,-16,7,8,D);rect(24,-15,3,5,P);oval(25,-13,1,2,W);
    const roll=[[-19,2],[-16,-1],[-4,2],[1,4],[-2,8],[-7,8],[-18,5]];
    face(roll,O,D,4,.6);k.ring(-3,5,4,3,D,G);
    for(const x of [-15,-10])line([x,1],[x-1,5],F);
    k.oval(11,5,5,3,I);k.oval(11,3,4,2,B);line([8,1],[9,-3],G);line([9,-3],[14,0],G);
    k.pennant(-5,-48,12,R,1);
  }

  function mirrorPool(k) {
    const {poly,face,line,chain,rock,reeds,swash}=k;
    const shore=[[-52,0],[-49,-8],[-33,-16],[-18,-15],[-7,-21],[12,-20],[23,-16],[35,-14],[50,-6],[48,3],[37,8],[23,10],[13,15],[-8,16],[-18,12],[-35,11]];
    face(shore,S,M,5,.75);
    const surface=shore.map(([x,y])=>[x*.89,y*.78]);
    poly(surface,B);poly(surface.map(([x,y])=>[x*.92,y*.78]),D,null);
    chain([[-44,-2],[-34,-7],[-20,-7],[-13,-10],[-4,-10]],S);
    chain([[-36,4],[-23,7],[-15,6]],F);chain([[13,9],[23,6],[32,6],[41,2]],T);
    const tree=[[-30,-5],[-29,-13],[-33,-23],[-45,-30],[-45,-33],[-36,-29],[-38,-39],[-35,-37],
      [-32,-27],[-28,-24],[-29,-37],[-25,-47],[-23,-48],[-25,-39],[-25,-35],[-19,-39],[-13,-40],
      [-19,-36],[-24,-32],[-23,-23],[-16,-28],[-8,-29],[-13,-25],[-18,-24],[-23,-18],[-23,-10],[-19,-5]];
    // The drowned tree has an inverted, shortened impression in the water.
    const reflected=tree.map(([x,y])=>[x+4+Math.sin(y*.8)*2,(-y-6)*.32-3]);
    poly(reflected,T,null);face(tree,O,G,5,.4);
    chain([[-27,-7],[-25,-17],[-27,-25],[-27,-36],[-24,-45]],F);
    rock(23,-12,10,5,D,S);reeds(35,-8,9);reeds(-35,9,6,.75);
    for(const [x,y] of [[-26,3],[-20,5],[-17,7],[1,-7],[11,3]])line([x,y],[x+5,y],F);
    swash(4,9,8,B,F);
  }

  function fungusNursery(k) {
    const {shadow,face,poly,line,oval,beam,ring,rect}=k;shadow(1,8,42,10);
    const log=(x,y,len)=>{
      face([[x,y-5],[x+len,y-5+len*.28],[x+len,y+len*.28],[x,y+1]],O,D,6,.85);
      ring(x+len,y-2+len*.28,3,4,C,G);
      line([x+3,y-4],[x+len-3,y-5+len*.28],G);
    };
    log(-32,-4,48);log(-41,3,60);log(-26,9,52);
    const fungus=(x,y,r,h,col)=>{
      poly([[x-1,y],[x-2,y-h],[x+1,y-h],[x+2,y-1],[x+4,y]],F);
      const cap=[[x-r,y-h],[x-r*.75,y-h-r*.45],[x-r*.3,y-h-r*.75],[x+r*.2,y-h-r*.8],[x+r*.75,y-h-r*.45],[x+r,y-h],[x+3,y-h+2],[x-r*.7,y-h+1]];
      face(cap,col,col===R?C:G,5,.75);
      line([x-r+1,y-h],[x+r*.4,y-h+1],W);
      if(r>5){rect(x-r*.3,y-h-r*.5,3,1,W);rect(x+r*.35,y-h-r*.35,2,1,F);}
    };
    for(const a of [[-23,-4,9,8,R],[3,-3,13,16,L],[16,0,7,8,G],[-30,4,7,6,L],[-8,5,12,13,R],[12,9,9,10,G],[-19,10,5,5,G],[22,13,6,5,R]])fungus(...a);
    beam([-37,0],[-37,-26],2,O);beam([32,12],[32,-16],2,O);
    k.rope([-37,-25],[32,-16],5,G);
    for(const [x,y] of [[-23,-20],[7,-15],[24,-15]]){line([x,y],[x,y+4],I);poly([[x-2,y+4],[x+2,y+4],[x+2,y+10],[x-2,y+9]],F);}
    k.reeds(29,10,6,.8);
  }

  function ropeBridge(k) {
    const {rock,beam,line,rope,face,reeds,pennant,chain}=k;
    rock(-45,0,18,15,D,M);rock(45,12,20,17,D,S);rock(-51,3,10,8,B,L);
    const at=(t,b)=>[-47+t*92+b*7,-12+t*11+b*-8+Math.sin(t*Math.PI)*15];
    for(let z=0;z<2;z++){
      const a=at(0,z),b=at(1,z);
      beam([a[0],a[1]+9],[a[0]-1,a[1]-15],3,O);
      beam([b[0],b[1]+8],[b[0]+1,b[1]-16],3,O);
      rope([a[0],a[1]-14],[b[0],b[1]-15],15,z===1?G:F,2);
    }
    for(let j=0;j<18;j++){
      if(j===11)continue;
      const t=j/18,n=(j+.83)/18;
      face([at(t,0),at(n,0),at(n,1),at(t,1)],j%4?G:F,O,4,.85);
      line(at(t,0),at(n,0),I,2);
      if(j%3===0||j===17)for(let b=0;b<2;b++){
        const q=at(t,b);line(q,[q[0],q[1]-13],b===0?F:O);
      }
    }
    const p=at(.58,0);chain([[p[0],p[1]-12],[p[0]-2,p[1]-5],[p[0],p[1]+3],[p[0]-1,p[1]+8]],R,2);
    reeds(-47,-8,6,.8);reeds(49,5,5,.7);pennant(53,-24,10,R,1);
  }

  function springShrine(k) {
    const {rock,swash,face,poly,line,beam,rope,chain}=k;
    swash(1,11,32,B,F);rock(0,0,32,21,D,S);rock(17,3,15,18,D,L);
    face([[-17,1],[-17,-19],[-12,-30],[-3,-34],[8,-30],[13,-21],[13,0]],M,D,5,.6);
    poly([[-10,-2],[-10,-19],[-5,-25],[2,-26],[8,-21],[8,-2]],I);
    for(let i=0;i<4;i++)chain([[-5+i*2,-12],[-6+i*2,-4],[-4+i*2,0],[-7+i*2,5],[-1+i*2,8]],i%2?W:T,2);
    beam([-23,1],[-23,-39],4,O);beam([21,10],[21,-30],4,O);
    const lintel=[[-32,-43],[-24,-41],[9,-35],[28,-34],[31,-37],[30,-31],[23,-28],[-24,-36],[-30,-38]];
    face(lintel,R,C,6,.7);line([-25,-42],[18,-34],P);
    beam([-27,-31],[25,-21],3,O);rope([-22,-31],[21,-23],5,G,2);
    for(const [x,y] of [[-15,-27],[-4,-23],[8,-22],[16,-21]]){
      poly([[x,y],[x+3,y],[x+1,y+4],[x+3,y+4],[x-1,y+9],[x-1,y+5],[x-3,y+5]],F);
    }
    k.reeds(-25,6,7,.75);rock(21,14,8,5,D,G);k.ring(9,8,4,2,C,G);
    line([-3,12],[8,12],W);
  }

  function railStop(k) {
    const {shadow,face,poly,beam,chain,line,rect,ring,oval}=k;shadow(0,10,52,12);
    face([[-56,-5],[-38,-14],[54,15],[35,26]],G,O,5,.7);
    for(const off of [0,4])line([-49,-1+off],[38,26+off],off?F:I,off?1:2);
    face([[-32,-10],[-32,-35],[-9,-47],[16,-35],[16,6]],F,G,5,.65);
    face([[16,-35],[36,-45],[36,-4],[16,6]],B,D,5);
    for(const x of [-25,-11,3]) {
      const y=-21+(x+25)*.3;
      poly([[x,y],[x+2,y-4],[x+6,y-4],[x+8,y-1],[x+8,y+9],[x,y+7]],D);
      line([x+2,y+1],[x+5,y+2],P,2);
    }
    const roof=[[-38,-34],[-21,-49],[-10,-51],[38,-45],[43,-40],[17,-28]];
    face(roof,D,B,4,.7);line([-38,-35],[-21,-49],F,2);line([-20,-49],[-9,-51],F);
    // Clock gable projects above the long platform canopy.
    const clockhouse=[[-15,-40],[-15,-53],[-7,-63],[4,-55],[4,-36]];
    face(clockhouse,R,C,4,.6);chain([[-18,-52],[-7,-65],[7,-55]],F,2);
    ring(-5,-51,6,6,F,G);line([-5,-51],[-5,-55],I);line([-5,-51],[-1,-50],I);
    for(const [x,y] of [[-5,-56],[-1,-52],[-5,-46],[-10,-51]])rect(x,y,1,1,I);
    for(const [x,y] of [[-39,-7],[2,6],[33,15]])beam([x,y],[x,y-18],2,O);
    const canopy=[[-47,-25],[-32,-32],[42,-10],[31,-5]];
    face(canopy,R,C,5,.6);line([-47,-25],[31,-4],F,2);
    for(const [x,y] of [[-38,-20],[3,-8],[32,-1]])line([x,y+7],[x+4,y+1],G,2);
    rect(-29,-15,6,3,G);oval(17,14,2,1,I);
    line([15,-7],[15,-1],I);line([25,-4],[25,2],I);
    face([[11,-2],[27,2],[27,7],[11,3]],F,O,7,.6);
    for(let j=0;j<4;j++)line([14+j*3,j-1],[15+j*3,j+1],I);
    for(const [x,y] of [[-24,2],[-15,5]]){beam([x,y],[x,y-4],1,O);}
    line([-27,-3],[-12,1],O,3);
  }

  function switchHouse(k) {
    const {shadow,face,poly,beam,rect,line,rope}=k;shadow(2,8,35,9);
    face([[-18,2],[-18,-23],[6,-15],[6,12]],G,O,4,.65);
    face([[6,12],[6,-15],[23,-22],[23,4]],B,D,4);
    poly([[-12,-2],[-12,-16],[-5,-14],[-5,1]],D);rect(-9,-7,2,1,F);
    face([[-24,-22],[-24,-39],[6,-29],[6,-12]],F,O,6,.5);
    face([[6,-29],[28,-39],[28,-22],[6,-12]],B,D,4);
    poly([[-21,-36],[3,-28],[3,-18],[-21,-25]],I);
    for(let i=0;i<4;i++){
      const x=-20+i*6,y=-35+i*2;
      poly([[x,y],[x+4,y+1],[x+4,y+8],[x,y+7]],i%2?S:P,null);
      line([x,y+1],[x+3,y+2],F);
    }
    for(let i=0;i<3;i++){let x=9+i*6,y=-28-i*2.6;poly([[x,y],[x+4,y-2],[x+4,y+5],[x,y+7]],S);}
    face([[-28,-39],[-15,-51],[7,-54],[32,-41],[6,-27]],D,B,5,.7);
    line([-27,-40],[-15,-51],F,2);line([6,-29],[31,-41],G,2);
    const stair=[[-22,6],[-22,2],[-19,3],[-19,-2],[-16,-1],[-16,-6],[-13,-5],[-13,-10],[-10,-9],[-10,-14],[-5,-14],[-5,-11],[-18,9]];
    poly(stair,G);beam([-25,0],[-9,-20],1,O);
    for(const [x,y] of [[19,13],[29,10]]){beam([x,y],[x-4,y-9],2,O);k.oval(x-5,y-10,2,2,R);}
    rope([19,13],[28,10],1, I);
  }

  function freightYard(k) {
    const {shadow,line,face,poly,beam,ring,rect,oval}=k;shadow(1,12,62,11);
    for(const off of [-8,7]) {
      for(let i=0;i<16;i++){
        const x=-59+i*7,y=-12+i*2+off;beam([x,y],[x+8,y-5],2,O);
      }
      for(const j of [0,5]){line([-61+j,-12+off-j*.5],[58+j,21+off-j*.5],I,2);line([-61+j,-13+off-j*.5],[58+j,20+off-j*.5],S);}
    }
    const car=(x,y,w)=>{
      face([[x,y-18],[x+w,y-18+w*.28],[x+w,y+w*.28],[x,y]],R,C,5,.3);
      face([[x+w,y-18+w*.28],[x+w+11,y-23+w*.28],[x+w+11,y-5+w*.28],[x+w,y+w*.28]],C,I,4);
      face([[x,y-18],[x+5,y-23],[x+11,y-24],[x+w+11,y-23+w*.28],[x+w,y-18+w*.28]],D,B,5);
      for(let i=2;i<w;i+=6)line([x+i,y-16+i*.28],[x+i,y-2+i*.28],O);
      for(const i of [4,w-4])ring(x+i,y+i*.28+2,3,3,I,G);
      line([x+1,y-9],[x+w-2,y-9+w*.28],F,2);
      const a=x+w*.4,b=y+w*.11;face([[a,b-15],[a+9,b-12],[a+9,b],[a,b-3]],D,B,4);
    };
    car(-32,-14,31);car(-49,1,28);
    // A dismantled shunting engine has an unmistakable boiler and cut-down cab.
    const x=10,y=9;
    for(const dx of [2,13,24])ring(x+dx,y+dx*.28+2,5,5,D,G);
    beam([x-4,y-3],[x+32,y+6],3,O);
    face([[x-4,y-25],[x+8,y-21],[x+8,y],[x-4,y-5]],B,D,4);
    poly([[x-6,y-25],[x+1,y-29],[x+16,y-25],[x+8,y-20]],G);
    poly([[x-2,y-22],[x+5,y-20],[x+5,y-13],[x-2,y-15]],I);line([x-1,y-21],[x+4,y-19],S);
    face([[x+9,y-17],[x+31,y-10],[x+31,y+2],[x+9,y-4]],B,D,5,.5);
    ring(x+31,y-4,5,7,D,F);ring(x+31,y-4,2,3,I,O);
    rect(x+23,y-19,4,10,I);oval(x+25,y-19,4,2,G);k.chain([[x+7,y+1],[x+16,y+5],[x+26,y+6]],V,2);
  }

  function canyonViaduct(k) {
    const {rock,beam,face,line,chain,rect}=k;
    const gorge=[[-62,3],[-53,-11],[-37,-8],[-29,0],[-39,12],[-45,17],[-54,13]];
    face(gorge,C,O,4,.8);rock(45,14,18,17,D,S);
    const left=[-52,-15],right=[48,10], ridgeY=x=>left[1]+(x-left[0])*.25;
    for(const side of [1,0]){
      const dx=side*11,dy=-side*6;
      const pt=(x,off)=>[x+dx,ridgeY(x)+dy+off];
      chain([pt(-53,0),pt(49,0)],I,4);chain([pt(-53,-1),pt(49,-1)],side?B:F,2);
      chain([pt(-51,0),pt(-37,-18),pt(32,-18),pt(47,0)],I,4);
      chain([pt(-51,0),pt(-37,-18),pt(32,-18),pt(47,0)],side?B:R,2);
      for(let j=0;j<5;j++){
        const x=-37+j*14;beam(pt(x,-17),pt(x+14,0),2,side?B:O);
        beam(pt(x,0),pt(x+14,-17),2,side?B:G);
        if(!side){const q=pt(x,-17);rect(q[0],q[1],2,1,W);}
      }
      if(side){
        for(let i=0;i<16;i++){const x=-52+i*6.4;line(pt(x,0),[x,ridgeY(x)],O,3);}
      }
    }
    for(const x of [-41,32]){beam([x,ridgeY(x)+1],[x,ridgeY(x)+12],3,D);beam([x-4,ridgeY(x)+10],[x+5,ridgeY(x)+12],2,G);}
    k.reeds(-48,1,4,.5);k.rock(49,18,9,5,D,G);
  }

  function signalTower(k) {
    const {shadow,rock,beam,line,poly,face,rect,ring,pennant}=k;shadow(3,6,23,7);
    rock(-9,5,8,4,D,S);rock(12,9,8,5,D,S);
    for(const [x,y] of [[-10,5],[12,8],[3,-2]])beam([x,y],[2,-61],3,x<0?G:B);
    for(let j=0;j<5;j++){
      const y=4-j*12,w=10-j*1.5;
      beam([-w,y],[w-1,y-11],2,O);line([w,y+1],[-w+1,y-11],B,2);
      beam([-w,y],[w+1,y+2],1,G);
    }
    face([[-11,-52],[2,-57],[14,-53],[1,-47]],G,O,4);
    for(const x of [-10,-3,5,13])line([x,-51],[x,-58],I,2);
    line([-11,-58],[1,-56],F);line([1,-56],[14,-59],F);
    beam([2,-54],[2,-83],3,O);
    const arm=(x,y,dx,dy)=>{
      const pts=[[x,y-2],[x+dx,y+dy-3],[x+dx+1,y+dy+2],[x+1,y+3]];
      poly(pts,R);const q=.65;
      line([x+dx*q,y+dy*q-1],[x+dx*q,y+dy*q+1],W,3);
      ring(x,y,3,3,D,G);
    };
    arm(1,-76,-23,-10);arm(2,-63,22,-8);
    face([[6,-80],[12,-81],[14,-78],[14,-64],[9,-61],[6,-64]],D,B,4);
    for(const [a,c] of [[-76,V],[-70,G],[-65,T]]){k.oval(10,a,2,2,I);rect(9,a-1,2,2,c);}
    const foot=[-6,1],head=[0,-53];
    for(const off of [0,4])line([foot[0]+off,foot[1]],[head[0]+off,head[1]],F);
    for(let i=0;i<13;i++){const t=i/13;line([-6+6*t,1-54*t],[-2+6*t,1-54*t],B);}
    line([2,-82],[2,-93],I);pennant(2,-93,14,R,1);
  }

  const catalog={};
  const region=(prefix,plates)=>{
    plates.forEach(([paint,half,up,down],index)=>{
      catalog[prefix+(index+1)]={floor:[0,0],size:[half*2+6,up+down+6],anchor:[half+3,up+3],paint:g=>paint(tools(g))};
    });
  };
  region('coast',[[tideDock,57,64,26],[saltAwning,57,47,37],[wreck,66,68,22],[windmill,50,86,19],[fogLight,45,99,20]]);
  region('kiln',[[kilnGate,47,69,22],[glazePool,51,40,24],[kilnArcade,58,71,22],[coalTram,58,55,25],[clayTrough,53,50,23]]);
  region('forest',[[rangerTent,53,54,22],[mirrorPool,56,52,20],[fungusNursery,46,32,28],[ropeBridge,69,41,23],[springShrine,39,47,22]]);
  region('rail',[[railStop,59,69,34],[switchHouse,37,58,20],[freightYard,68,43,33],[canyonViaduct,67,42,25],[signalTower,34,98,17]]);

  // A thin, broken salt impression on opaque ink makes each pulled print slightly different.
  function saltImpression(ctx,w,h,seed) {
    const frame=ctx.getImageData(0,0,w,h), a=frame.data;
    let state=(seed^0x1760459)>>>0;
    for(let n=0;n<w*h/60;n++) {
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const j=4*(state%(w*h));
      if(a[j+3]!==255 || a[j]+a[j+1]+a[j+2]<155)continue;
      const light=state%3===0?22:-10;
      for(let k=0;k<3;k++)a[j+k]+=light;
      if(j>=4&&a[j-1]===255 && state%4===0)for(let k=0;k<3;k++)a[j-4+k]+=light;
    }
    // The vermilion block sits a hair southeast of the dark key block on a few edges.
    for(let y=1;y<h;y++){
      for(let x=1;x<w;x++){
        const i=4*(y*w+x),before=i-4*(w+1);
        if(((x+3*y)>>3)%5!==0 || a[i+3]!==255 || a[before+3]!==255)continue;
        if(a[i]<54 && a[before]>158 && a[before]-a[before+1]>65){
          a[i]=111;a[i+1]=66;a[i+2]=63;
        }
      }
    }
    ctx.putImageData(frame,0,0);
  }
  globalThis.LandmarkArt=globalThis.AshtidePrint.spriteLibrary(catalog,saltImpression);
})();
