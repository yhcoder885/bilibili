/* Four independently surveyed landscapes. All authoring coordinates are native isometric pixels. */
(() => {
  'use strict';
  const basin=globalThis.World;
  const L=-920,R=920,T=-510,B=510,W=R-L,H=B-T;
  const tile=(u,v)=>({x:44+u/32+v/16,y:44-u/32+v/16});
  const project=basin.project;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const distance=(x,y,u,v)=>Math.hypot(x-u,(y-v)*2);
  function random(seed){let n=seed>>>0;return()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);}
  function hash(x,y){
    let h=Math.imul(x+319,374761393)^Math.imul(y-121,668265263);
    h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
  }
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y);let a=x-ix,b=y-iy;
    a=a*a*(3-2*a);b=b*b*(3-2*b);
    return (hash(ix,iy)*(1-a)+hash(ix+1,iy)*a)*(1-b)+(hash(ix,iy+1)*(1-a)+hash(ix+1,iy+1)*a)*b;
  }
  function smooth(pts,step=7){
    const result=[];
    for(let k=0;k<pts.length-1;k++){
      const a=pts[Math.max(k-1,0)],b=pts[k],c=pts[k+1],d=pts[Math.min(k+2,pts.length-1)];
      const n=Math.max(1,Math.ceil(distance(...b,...c)/step));
      for(let i=0;i<n;i++){const t=i/n,f=t*t,g=f*t;
        result.push([0,1].map(j=>(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*f+(-a[j]+3*b[j]-3*c[j]+d[j])*g)/2));}
    }result.push(pts.at(-1));return result;
  }
  function normals(pts){return pts.map(([x,y],i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],d=distance(...a,...b)||1;
    return {x,y,nx:(a[1]-b[1])*2/d,ny:(b[0]-a[0])/(d*2)};
  });}
  function offset(path,width){
    return path.map((p,i)=>{const d=typeof width==='number'?width:width(p,i);return [p.x+p.nx*d,p.y+p.ny*d];});
  }
  function strip(path,w){return [...offset(path,-w),...offset(path,w).reverse()];}
  function polygon(c,points,color){
    c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i++){
      const [x,y]=points[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));
    }c.closePath();c.fill();
  }
  function line(c,points,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let i=0;i<points.length;i++){
      const [x,y]=points[i];if(i)c.lineTo(Math.round(x)+.5,Math.round(y)+.5);else c.moveTo(Math.round(x)+.5,Math.round(y)+.5);
    }c.stroke();
  }
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
  function oval(c,x,y,rx,ry,color){
    for(let j=-Math.floor(ry);j<=ry;j++){const n=Math.round(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));rect(c,x-n,y+j,n*2+1,1,color);}
  }
  function bounds(points){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    return {l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)};
  }
  function inside(x,y,shape){
    const b=shape.box;if(x<b.l||x>b.r||y<b.t||y>b.b)return false;
    let yes=false;
    for(const [ax,ay,bx,by] of shape.rows.get(Math.floor(y/16))||[]){
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)yes=!yes;
    }return yes;
  }
  function footprint(x,y,a,b){return [[x-a+b,y-(a+b)/2],[x+a+b,y+(a-b)/2],[x+a-b,y+(a+b)/2],[x-a-b,y+(b-a)/2]];}
  const configs={
    coast:{name:'盐镜海堤',description:'白盐田、潮汐暗沟与迎风的海岬灯火。',seed:91,ground:['#a19883','#b0a48f','#b8b19c','#c0b5a2','#c9c3ad','#d9cdb4'],ink:'#746e68',shine:'#e0d5bf',path:'#b9aa90',
      names:['潮尺码头','晒盐棚','骸船湾','淡水风车','雾角灯台'],places:[[-36,-25,-9,5],[-428,45,-396,61],[277,-110,289,-79],[-264,-248,-245,-208],[579,-245,562,-207]],
      habitat:'滨岸盐田',entry:[0,10]},
    kiln:{name:'赤陶窑场',description:'烧窑烟囱俯瞰露天陶坑，矿车线贴着赭红岩层盘旋。',seed:232,ground:['#82574b','#9a6650','#ad7658','#b9815d','#c48d67','#d29d77'],ink:'#785647',shine:'#dfac79',path:'#be9169',
      names:['窑门岗','沉釉池','连拱烧窑','煤车栈台','红土水槽'],places:[[-32,-23,-6,5],[-397,80,-372,109],[128,-109,116,-74],[487,45,480,78],[-276,-250,-251,-218]],
      habitat:'红土采区',entry:[0,11]},
    forest:{name:'蓝杉雨林',description:'巨杉和苔石遮住山泉，一道悬索桥横跨深林水道。',seed:771,ground:['#394c4b','#425953','#4a6057','#52675b','#5e7461','#6b7e66'],ink:'#354b47',shine:'#80947a',path:'#797d66',
      names:['守林篷','镜潭','菌木苗圃','悬索桥','山泉祠'],places:[[-36,-23,-8,5],[220,13,236,40],[-439,-229,-418,-197],[-285,11,-248,41],[404,-261,420,-227]],
      habitat:'杉木水源林',entry:[0,11]},
    rail:{name:'断轨高原',description:'荒原铁道穿过风蚀台地，断谷两岸保留着道岔和信号塔。',seed:481,ground:['#827760','#93856c','#a09173','#ad9b79','#bba985','#c5b693'],ink:'#786f63',shine:'#d5bd92',path:'#b6a07c',
      names:['高地车站','道岔楼','废车编组场','风切峡桥','山口信号塔'],places:[[-44,-29,-9,5],[-381,-156,-369,-121],[-421,225,-398,259],[198,18,231,56],[504,-219,515,-180]],
      habitat:'高原铁路段',entry:[0,11]}
  };
  const regions=[{id:'basin',name:'河口盆地',description:'七号泵站守着聚落和芦苇湿地之间的旧水路。'},...Object.entries(configs).map(([id,c])=>({id,name:c.name,description:c.description}))];
  const allSites=basin.sites.map(s=>Object.assign(s,{region:'basin'}));
  function feature(m,kind,points){
    const s={kind,points,box:bounds(points),rows:new Map()};
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],edge=[...a,...b];
      if(a[1]===b[1])continue;
      for(let y=Math.floor(Math.min(a[1],b[1])/16);y<=Math.floor(Math.max(a[1],b[1])/16);y++){
        if(!s.rows.has(y))s.rows.set(y,[]);s.rows.get(y).push(edge);
      }
    }
    m.features.push(s);return s;
  }
  function route(m,kind,points,width){m.routes.push({kind,points:normals(smooth(points)),width});}
  function bridge(m,a,b,w,kind='wood'){m.bridges.push({a,b,w,kind});}
  function object(m,type,u,v,extra={}){m.objects.push({type,u,v,seed:Math.floor(m.rand()*990),...extra});}
  function polygonLake(cx,cy,rx,ry,seed){
    const r=random(seed),pts=[];for(let i=0;i<21;i++){const a=i*Math.PI*2/21,k=.84+.18*r();pts.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);}
    return pts;
  }
  function ribbons(m,kind,points,width){
    const normalsPath=normals(smooth(points)),s=feature(m,kind,strip(normalsPath,width));s.center=normalsPath;s.width=width;return s;
  }
  function items(m,array){array.forEach(([type,u,v,opt])=>object(m,type,u,v,opt));}
  function grove(m,type,x,y,rx,ry,n){
    for(let i=0;i<n;i++){
      const a=m.rand()*6.283,d=Math.sqrt(m.rand()),u=Math.round(x+Math.cos(a)*d*rx),v=Math.round(y+Math.sin(a)*d*ry);
      if(m.sites.some(s=>distance(u,v,s.u,s.v)<36||distance(u,v,s.au,s.av)<75)||m.features.some(f=>inside(u,v,f)))continue;
      if(m.routes.some(r=>r.points.some((p,j)=>j%3===0&&distance(u,v,p.x,p.y)<r.width+7)))continue;
      object(m,type[Math.floor(m.rand()*type.length)],u,v);
    }
  }
  function coast(m){
    const shore=smooth([[-990,-144],[-793,-114],[-650,-151],[-504,-192],[-415,-231],[-299,-320],[-226,-338],[-157,-266],[-119,-174],[-79,-125],[-61,-76],[-52,-32],[-32,-18],[-18,-33],[-35,-79],[-22,-98],[56,-92],[119,-59],[182,-47],[223,-78],[287,-144],[384,-171],[429,-170],[466,-230],[483,-316],[542,-360],[619,-316],[681,-278],[980,-244]]);
    feature(m,'sea',[[L-150,T-100],[R+150,T-100],...shore.slice().reverse()]).edge=shore;
    const pans=[
      [[-576,94],[-462,42],[-314,101],[-408,158]], [[-630,133],[-584,104],[-419,169],[-466,199]],
      [[-459,202],[-402,174],[-228,241],[-296,271]], [[-398,164],[-303,108],[-141,171],[-230,229]],
      [[32,110],[145,53],[263,103],[160,161]], [[161,171],[270,111],[378,157],[283,220]],
      [[-42,159],[24,119],[151,173],[84,215]], [[89,221],[157,181],[277,228],[194,270]]
    ];
    pans.forEach((p,i)=>{const f=feature(m,'salt',p);f.variant=i;});
    route(m,'embankment',[[-975,-25],[-690,-58],[-516,-131],[-387,-153],[-258,-198],[-163,-133],[-77,-62],[-16,3],[91,-1],[189,-13],[291,-77],[404,-97],[491,-151],[576,-202],[713,-206],[968,-177]],19);
    route(m,'trail',[[-720,181],[-602,89],[-484,50],[-399,70],[-300,74],[-182,111],[-102,85],[-30,39],[2,8]],11);
    route(m,'trail',[[0,12],[72,47],[141,43],[224,72],[300,81],[396,125],[480,148]],8);
    route(m,'trail',[[-187,-143],[-235,-175],[-247,-209]],8);
    bridge(m,[-67,-77],[-15,-77],15);
    items(m,[['mast',-80,-37],['crate',-94,-22],['barrel',-93,-30],['net',-112,-25],['boat',-88,-101],['boat',122,-84],['saltrock',48,37],['cart',-315,71],['mast',251,-94],['fence',503,-184],['reeds',-120,-81],['windcloth',64,-7]]);
    for(const h of [[-610,-41,86,33],[-320,-140,65,25],[25,63,62,32],[337,23,89,39],[617,-122,67,32],[-83,275,120,57],[-653,298,108,60],[606,284,135,72]])
      grove(m,['saltrock','saltrock','bush','reeds','shell'],...h,19);
    items(m,[
      ['netrack',-106,-11],['fishbasket',-83,-7],['fishbasket',-77,-8],['net',-90,-2],
      ['fishbasket',-64,-11],['fishbasket',-57,-13],['saltmound',-179,115],['saltmound',-210,100],
      ['saltmound',-229,94],['windcloth',-212,78],['saltmound',207,43],['fishbasket',82,3],
      ['netrack',269,-125],['fishbasket',299,-115],['netrack',-396,32],['saltmound',-369,52],
      ['mast',-155,-121],['mast',-189,-136],['mast',-217,-150],['mast',-239,-160]
    ]);
    m.animals=[['bird',-81,-83],['bird',90,-84],['bird',217,-67],['hare',-139,61]];
  }
  function kiln(m){
    const shelves=[
      [[-776,-351],[-573,-390],[-373,-355],[-177,-346],[-101,-288],[-177,-238],[-221,-227],[-333,-260],[-446,-258],[-555,-212],[-639,-232],[-723,-273]],
      [[-809,7],[-737,-79],[-642,-99],[-536,-73],[-474,-34],[-387,-41],[-342,4],[-394,37],[-503,45],[-558,89],[-696,91]],
      [[-35,181],[64,142],[186,141],[292,108],[399,124],[463,184],[418,234],[310,252],[241,304],[101,283],[20,229]],
      [[455,-227],[574,-287],[748,-277],[846,-205],[811,-151],[739,-148],[651,-169],[553,-135],[496,-166]]
    ];
    shelves.forEach((p,i)=>{const s=feature(m,'quarry',p);s.variant=i;});
    feature(m,'glaze',[[-526,132],[-441,91],[-338,137],[-302,163],[-363,180],[-438,175],[-497,162]]);
    feature(m,'glaze',polygonLake(285,-287,65,34,382));
    route(m,'slagroad',[[-978,219],[-727,174],[-561,121],[-426,75],[-299,77],[-178,54],[-83,39],[-6,21],[61,-16],[140,-53],[229,-58],[321,-24],[407,6],[505,44],[671,53],[967,-21]],21);
    route(m,'trail',[[-367,94],[-293,43],[-230,-17],[-260,-68],[-312,-118],[-286,-165],[-251,-218]],11);
    route(m,'trail',[[106,-46],[160,-125],[110,-168],[21,-166],[-98,-206],[-181,-224],[-253,-218]],10);
    route(m,'narrowrail',[[-810,159],[-558,117],[-371,47],[-218,22],[-79,7],[38,-40],[120,-83],[229,-99],[350,-74],[457,-11],[504,37],[662,71],[879,82]],9);
    items(m,[['flue',-109,-53],['claystack',-99,-27],['claystack',-108,-22],['cart',-79,2],['barrel',-56,-48],['flue',84,-137],['flue',159,-141],['coal',200,-83],['slag',56,18],['claystack',42,-67],['car',499,77],['flue',-460,24],['crate',-252,-197],['windcloth',29,21]]);
    for(const h of [[-83,93,68,35],[247,76,92,38],[-182,-89,77,44],[-341,180,57,25],[626,-70,115,55],[-619,-198,135,50],[60,-250,92,52],[510,288,158,65]])
      grove(m,['slag','slag','snag','coal','scrap','claystack'],...h,17);
    items(m,[
      ['brickwall',-67,-31],['brickwall',-89,-42],['brickwall',-111,-53],['brickwall',-134,-64],
      ['bottlekiln',-160,-74],['claystack',-155,-55],['claystack',-148,-52],['claystack',-138,-49],
      ['claystack',-129,-45],['coalhopper',199,-95],['claystack',143,-65],['claystack',153,-61],
      ['coal',206,-76],['brickwall',245,-74],['coalhopper',-483,83],['bottlekiln',-443,39],
      ['coalhopper',520,42],['brickwall',-311,-246],['claystack',-241,-220],
      ['claystack',-57,72],['claystack',-47,76],['claystack',-38,80],['cart',-71,59]
    ]);
    m.animals=[['bird',77,-73],['fox',-141,78],['hare',-152,101]];
  }
  function forest(m){
    const lake=[[-2,-143],[54,-174],[124,-178],[213,-214],[303,-188],[354,-168],[437,-134],[492,-84],[461,-47],[395,-34],[339,7],[280,11],[214,-3],[158,5],[108,-11],[85,-55],[40,-74],[-1,-91]];
    const lakeCurve=smooth([lake.at(-1),...lake,lake[0],lake[1]],5);
    const start=lakeCurve.findIndex(p=>p[0]===lake[0][0]&&p[1]===lake[0][1]);
    const end=lakeCurve.findIndex((p,i)=>i>start&&p[0]===lake[0][0]&&p[1]===lake[0][1]);
    feature(m,'mirror',lakeCurve.slice(start,end));
    ribbons(m,'stream',[[-1110,294],[-830,274],[-627,227],[-490,157],[-408,87],[-353,57],[-285,11],[-219,-33],[-132,-70],[-38,-99],[72,-103]],26);
    ribbons(m,'stream',[[335,-510],[351,-406],[387,-345],[370,-298],[310,-244],[270,-183]],15);
    feature(m,'mirror',polygonLake(-652,-119,102,48,329));
    route(m,'rootpath',[[-916,-9],[-730,-41],[-599,-33],[-508,-91],[-433,-174],[-418,-197]],13);
    route(m,'rootpath',[[-415,-192],[-363,-160],[-284,-127],[-235,-91],[-213,-45],[-184,-16],[-89,10],[-8,13],[67,36],[155,40],[235,41],[307,52],[382,29],[468,-17],[498,-82],[467,-154],[421,-226]],12);
    route(m,'rootpath',[[-9,12],[-88,40],[-152,63],[-211,54],[-249,38],[-285,11],[-321,-15],[-380,-51],[-491,-82]],9);
    bridge(m,[-323,-17],[-246,41],28,'rope');bridge(m,[-237,-64],[-185,-9],18,'log');bridge(m,[339,-350],[406,-327],18,'log');
    items(m,[['giant',-126,-51],['fern',-108,-45],['bole',-89,32],['mushroom',-69,28],['giant',83,4],['fern',94,10],['cedar',-161,74],['mossrock',68,-36],['stump',32,33],['fern',19,28],['windcloth',-83,-15],['crate',-75,-8],['mushroom',-395,-182]]);
    const clusters=[[-158,-106,88,46,29],[-170,110,89,46,32],[31,98,85,37,26],[192,109,72,42,19],[-460,-272,117,63,37],[-511,-175,73,43,23],[-102,-281,150,65,39],[390,-239,98,69,32],[518,-37,129,58,38],[-503,81,111,58,30],[-681,172,98,50,35],[325,271,133,70,48],[706,176,136,99,58],[-475,322,149,72,55],[675,-350,143,66,41],[-724,-357,143,68,48],[-72,351,146,75,49]];
    for(const [x,y,w,h,n] of clusters)grove(m,['cedar','cedar','giant','fern','fern','mossrock','mushroom','bole'],x,y,w,h,n);
    items(m,[
      ['rootbank',-85,1],['rootbank',115,12],['mushroom',109,13],['fern',-100,-2],['bole',-50,35],
      ['mossrock',-150,-39],['mossrock',-140,-36],['bole',-233,39],['fern',-236,42],
      ['rootbank',-398,-210],['mushroom',-392,-203],['rootbank',389,-234]
    ]);
    m.animals=[['fox',-128,42],['hare',-154,76],['bird',118,-11],['bird',153,3]];
  }
  function rail(m){
    const canyon=ribbons(m,'gorge',[[-1065,313],[-775,253],[-632,214],[-469,171],[-287,141],[-142,123],[-34,99],[79,69],[196,18],[316,-13],[467,-62],[716,-144],[996,-167]],43);
    canyon.ridge=true;
    for(const pts of [
      [[-694,-237],[-593,-302],[-421,-327],[-290,-294],[-272,-237],[-357,-207],[-444,-229],[-557,-190],[-655,-184]],
      [[43,-250],[147,-292],[240,-269],[285,-232],[231,-197],[129,-190],[78,-208]],
      [[322,159],[436,111],[609,118],[684,161],[630,220],[505,235],[417,211],[356,213]],
      [[-741,356],[-665,304],[-589,301],[-511,333],[-538,390],[-660,407]]
    ])feature(m,'mesa',pts);
    route(m,'rail',[[-1018,244],[-738,154],[-539,99],[-350,48],[-183,16],[-62,-11],[58,-38],[139,-36],[176,-5],[200,26],[230,57],[294,93],[446,76],[654,32],[941,5]],12);
    route(m,'rail',[[-963,205],[-698,128],[-485,77],[-302,28],[-141,-4],[21,-40],[111,-49],[185,-86],[318,-126],[514,-170],[688,-213],[980,-276]],10);
    route(m,'rail',[[-684,304],[-536,278],[-393,238],[-249,206],[-111,182],[36,155],[148,118],[231,57]],9);
    route(m,'rail',[[-628,309],[-486,287],[-351,249],[-183,210],[-96,188]],8);
    route(m,'ballast',[[-739,-177],[-561,-175],[-428,-145],[-369,-122],[-279,-89],[-149,-57],[-34,-9],[0,11],[97,-4],[163,-14],[201,22],[230,57],[325,64],[441,46],[566,18]],13);
    route(m,'trail',[[110,-9],[185,-68],[278,-97],[377,-116],[433,-149],[515,-180]],8);
    route(m,'trail',[[229,57],[143,113],[36,154],[-115,190],[-249,216],[-401,261]],10);
    bridge(m,[160,-23],[232,58],32,'iron');bridge(m,[-601,188],[-554,249],18,'iron');
    items(m,[['tank',-116,-35],['telegraph',-148,-3],['telegraph',76,-56],['telegraph',301,-132],['telegraph',-363,44],['sleeper',38,18],['cart',69,-43],['car',-196,28],['crate',-69,-6],['barrel',-77,-11],['windcloth',26,0],['carriage',-467,240],['carriage',-520,253],['carriage',-355,242],['waterstop',-326,-126],['telegraph',443,-170],['saltrock',241,78]]);
    for(const h of [[55,42,70,27],[-188,-109,89,32],[-332,97,124,34],[365,-159,100,38],[-535,326,76,29],[567,72,103,34],[61,274,108,51],[-691,-64,123,48],[-117,-304,146,55]])
      grove(m,['tuft','tuft','saltrock','snag','bush','scrap'],...h,18);
    items(m,[
      ['carriage',-141,-10],['carriage',-185,-1],['carriage',-226,8],['signal',-98,-3],
      ['waterstop',-91,-55],['sleeper',-66,-47],['sleeper',-56,-43],['sleeper',-46,-39],
      ['railrock',61,64],['railrock',81,52],['railrock',110,43],['telegraph',-537,86],
      ['railrock',-177,121],['railrock',-196,130],['railrock',-66,149],['signal',147,-27],
      ['railrock',331,-24],['signal',462,-162],['sleeper',-405,260],['carriage',-551,263]
    ]);
    m.animals=[['fox',-112,51],['hare',-72,67],['bird',113,45]];
  }
  const maps=Object.create(null);
  for(const [id,conf] of Object.entries(configs)){
    const m={...conf,id,rand:random(conf.seed),features:[],routes:[],bridges:[],objects:[],sites:[],animals:[]};
    conf.places.forEach(([au,av,u,v],i)=>m.sites.push({
      id:id+(i+1),name:conf.names[i],region:id,district:conf.habitat,u,v,au,av,...tile(u,v)
    }));
    ({coast,kiln,forest,rail})[id](m);
    for(const site of m.sites)object(m,'landmark',site.au,site.av,{site});
    m.objects.sort((a,b)=>a.v-b.v);maps[id]=m;allSites.push(...m.sites);
  }
  const lookup=Object.fromEntries(allSites.map(s=>[s.id,s]));
  function texture(c,m){
    const img=c.createImageData(W,H),data=new Uint32Array(img.data.buffer),palette=m.ground.map(k=>{
      const n=parseInt(k.slice(1),16);return (255<<24)|((n&255)<<16)|(n&0xff00)|(n>>>16);
    });
    for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
      const u=x+L,v=y+T,s=m.seed;
      const broad=noise(u/124+s,v/77),edge=noise(u/33+v/89,v/21+s*.02),stroke=noise(u/11,v/6);
      const k=clamp(Math.floor(1.22+3.2*broad+2.24*(edge-.5)+1.1*(stroke-.5)),0,5);
      const p=y*W+x;data[p]=data[p+1]=data[p+W]=data[p+W+1]=palette[k];
    }c.putImageData(img,0,0);
  }
  function engravedGround(c,m,r){
    for(let i=0;i<5200;i++){
      const x=L+r()*W,y=T+r()*H,k=noise(x/70+m.seed,y/33);
      if(k<.28)continue;
      const n=2+Math.floor(r()*9),size=4+13*r();
      for(let j=0;j<n;j++){
        const a=r()*6.283,d=Math.sqrt(r()),u=x+Math.cos(a)*d*size,v=y+Math.sin(a)*d*size*.5;
        if(m.id==='forest'){
          line(c,[[u-4,v+1],[u,v],[u+2,v-2]],j%3?m.ink:m.shine);
          if(j%3===1)rect(c,u-1,v-2,2,1,'#879379');
        }else if(m.id==='coast'){
          rect(c,u,v,2+r()*8,1,j%3?m.shine:m.ink);if(j%4===0)rect(c,u+3,v-1,2,1,'#e9ddc5');
        }else{
          line(c,[[u-2,v+1],[u+2,v],[u+3+r()*4,v-1]],j%3?m.shine:m.ink);
          if(m.id==='rail'&&j%3===0){rect(c,u,v-2,1,3,'#8e8767');rect(c,u+1,v-3,1,2,'#c4b887');}
        }
      }
    }
  }
  const centroid=p=>p.reduce(([x,y],[u,v])=>[x+u/p.length,y+v/p.length],[0,0]);
  function shrink(p,amount,cx,cy,oy=0){return p.map(([x,y])=>[cx+(x-cx)*amount,cy+(y-cy)*amount+oy]);}
  function close(p){return [...p,p[0]];}
  function clip(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();}
  function rockCut(c,f,r,mesa){
    const pts=f.points,[cx,cy]=centroid(pts),colors=mesa?
      ['#d0b68b','#71675e','#8b7868','#ad9477','#ccb18b','#8e7c68','#a49177','#b29f80']:
      ['#d69c75','#865945','#984f3f','#ba7153','#d39468','#83533f','#b37351','#aa684e'];
    polygon(c,pts,colors[0]);polygon(c,shrink(pts,.98,cx,cy,2),colors[1]);
    const levels=mesa?[.94,.86,.81]:[.92,.78,.64,.53];
    for(const [i,k] of levels.entries()){
      const terrace=shrink(pts,k,cx,cy,2+i*2);
      polygon(c,terrace,colors[(i+2)%8]);
      const lip=shrink(pts,k-.018,cx,cy,2+i*2);line(c,close(lip),colors[0],2);
      const wall=shrink(pts,k-.055,cx,cy,4+i*2);polygon(c,wall,colors[5]);line(c,close(wall),colors[3],2);
      for(let j=1;j<terrace.length;j++){
        const a=terrace[j-1],b=terrace[j],n=Math.ceil(Math.abs(b[0]-a[0])/9);
        for(let q=0;q<n;q++){const t=q/n,u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t;
          line(c,[[u,v+1],[u-2,v+2+r()*3]],colors[1]);}
      }
    }
    const floor=shrink(pts,mesa?.73:.43,cx,cy,mesa?3:9);
    polygon(c,floor,colors[7]);c.save();clip(c,floor);
    for(let i=0;i<150;i++){
      const u=f.box.l+r()*(f.box.r-f.box.l),v=f.box.t+r()*(f.box.b-f.box.t);
      line(c,[[u,v],[u+4+r()*11,v-2],[u+12+r()*10,v-2]],i%3?colors[6]:colors[1]);
    }c.restore();
  }
  function waterSurface(c,m,f,r){
    const pts=f.points,kind=f.kind,b=f.box;
    if(kind==='sea'){
      polygon(c,pts,'#638a87');
      c.save();clip(c,pts);
      for(let i=0;i<115;i++){
        const y=T+i*4,x=L+Math.sin(i*.47)*79;const layer=[];
        for(let u=x;u<R+120;u+=15)layer.push([u,y+Math.sin(u/63+i*.35)*3+Math.sin(u/27+i*.8)]);
        if(i%3===1)line(c,layer,i%4?'#729795':'#83a6a0',1);
      }
      const edges=normals(f.edge);
      for(const [d,k,col] of [[-57,12,'#769e97'],[-38,8,'#8faba0'],[-24,5,'#a8bdb1'],[-15,5,'#c8d1bb'],[-7,3,'#e6dfc4'],[-2,2,'#a4ad99']]){
        const edge=offset(edges,(p,i)=>d+Math.sin(i*.47)*k*.53+Math.sin(i*.13)*k);
        if(d<-20){for(let i=0;i<edge.length-3;i+=5+Math.floor(r()*4)){const n=2+Math.floor(r()*6);line(c,edge.slice(i,i+n),col,2);}}
        else line(c,edge,col,d===-7?3:2);
      }
      for(let i=0;i<3100;i++){
        const x=L+r()*W,y=T+r()*H,len=3+r()*15;
        line(c,[[x,y],[x+len*.4,y-1],[x+len,y-1]],i%9===0?'#ced3bd':i%3===0?'#94b1a9':'#779b96');
      }c.restore();line(c,f.edge,'#9c9981',2);return;
    }
    if(kind==='salt'){
      const [cx,cy]=centroid(pts);
      polygon(c,shrink(pts,1.045,cx,cy),'#8c8e7f');polygon(c,shrink(pts,1.025,cx,cy),'#ded2b7');
      polygon(c,pts,'#a4a994');const ink=['#9eafa3','#c4b7a8','#b6b49f','#aaae9a'][f.variant%4];
      polygon(c,shrink(pts,.93,cx,cy),ink);c.save();clip(c,pts);
      for(let i=0;i<65;i++){
        const x=b.l+r()*(b.r-b.l),y=b.t+r()*(b.b-b.t),l=3+r()*19;
        line(c,[[x,y],[x+l,y-2],[x+l+3,y-2]],i%3?'#d4cbb4':'#e5dac1');
      }c.restore();line(c,close(shrink(pts,.91,cx,cy)),'#ddd2b9',2);
      line(c,close(shrink(pts,.77,cx,cy)),'#d0c7b1');
      for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length];const n=Math.floor(distance(...a,...b)/37);
        for(let i=0;i<n;i++){const p=i/n,x=a[0]+(b[0]-a[0])*p,y=a[1]+(b[1]-a[1])*p;rect(c,x,y-3,2,4,'#867e6d');}}
      return;
    }
    if(kind==='quarry'||kind==='mesa'){rockCut(c,f,r,kind==='mesa');return;}
    if(kind==='gorge'){
      const p=f.center,w=f.width;
      polygon(c,f.points,'#6f655f');
      for(const [a,b,col] of [[-w,-w+5,'#d0ad83'],[-w+5,-w+14,'#986f57'],[-w+14,-w+24,'#765b51'],[-w+24,-w+34,'#5d5250'],[-w+34,w-20,'#49494e'],[w-23,w-18,'#817065'],[w-18,w-6,'#a48b72'],[w-6,w,'#c4af89']]){
        polygon(c,[...offset(p,(q,i)=>a+Math.sin(i*.74)*1.7),...offset(p,(q,i)=>b+Math.sin(i*.74)*1.7).reverse()],col);
      }
      for(let i=0;i<p.length;i++){const q=p[i],z=offset([q],-w+9)[0];line(c,[z,[z[0]+1,z[1]+3],[z[0]+6,z[1]+8]],'#6d574c');}
      return;
    }
    const marsh=kind==='glaze',mirror=kind==='mirror';
    const colors=marsh?['#5e5a45','#8c9776','#757f68','#647265','#a9aa89']:['#334b45','#657f6b','#476d64','#345b57','#91a591'];
    polygon(c,pts,colors[0]);line(c,close(pts),marsh?'#ce9b70':'#7a896f',4);polygon(c,pts,colors[2]);
    if(f.center){
      const path=f.center,w=f.width;polygon(c,strip(path,w*.75),colors[3]);
      for(const side of [-1,1])line(c,offset(path,side*(w-3)),colors[1],2);
    }else{
      const [x,y]=centroid(pts);polygon(c,shrink(pts,.86,x,y),colors[3]);line(c,close(shrink(pts,.95,x,y)),colors[1],2);
    }
    c.save();clip(c,pts);
    if(mirror&&!marsh){
      const w=b.r-b.l;
      for(let i=0;i<34;i++){
        const x=b.l+w*i/32,y=b.t+Math.sin(i*.4)*11+r()*7,h=21+r()*47;
        polygon(c,[[x-13,y],[x+12,y],[x+7,y+h*.45],[x+3,y+h*.44],[x,y+h],[x-7,y+h*.5]],'rgba(34,65,58,.27)');
      }
    }
    for(let i=0;i<(b.r-b.l)*(b.b-b.t)/48;i++){
      const x=b.l+r()*(b.r-b.l),y=b.t+r()*(b.b-b.t),l=2+r()*12;
      rect(c,x,y,l,1,i%8===0?colors[4]:i%3===0?colors[1]:colors[2]);
      if(i%17===0)rect(c,x+4,y+2,4,1,colors[4]);
    }c.restore();
  }
  function railTrack(c,path,width,r){
    polygon(c,strip(path,width+5),'#857b69');
    for(let i=0;i<path.length;i++){
      const p=path[i],a=offset([p],-width)[0],b=offset([p],width)[0];
      line(c,[a,b],'#584f44',3);line(c,[[a[0],a[1]-1],[b[0],b[1]-1]],i%3?'#80705c':'#ad9171');
      for(let j=0;j<5;j++){const [x,y]=offset([p],(r()-.5)*(width*2+9))[0];rect(c,x+r()*2,y,2,1,'#978e79');}
    }
    for(const d of [-width*.72,width*.72]){
      line(c,offset(path,d),'#544e49',3);line(c,offset(path,d).map(([x,y])=>[x,y-1]),'#b5a58e');
    }
  }
  function groundRoute(c,m,road,r){
    const {kind,points:p,width:w}=road;if(kind==='rail'||kind==='narrowrail'){railTrack(c,p,w,r);return;}
    if(kind==='embankment'){
      polygon(c,strip(p,w+4),'#8b8977');
      line(c,offset(p,w+1),'#746f66',3);line(c,offset(p,-w-2),'#d8d0b6',2);
      polygon(c,strip(p,w*.87),'#b3a993');line(c,offset(p,-w*.72),'#c8bfa7',2);
      for(let i=0;i<p.length;i+=2){
        const q=p[i],a=offset([q],-w-1)[0],b=offset([q],-w+4)[0];line(c,[a,b],'#868977');
      }
    }else{
      polygon(c,strip(p,w+2),m.id==='forest'?'#535f50':m.ink);
      polygon(c,strip(p,w),m.path);line(c,offset(p,(q,i)=>-w*.52+Math.sin(i*.28)*1.1),m.id==='forest'?'#8b8e73':m.shine,1);
      if(kind==='slagroad')for(const d of [-8,8])line(c,offset(p,d),'#9d7255',2);
    }
    for(let i=0;i<p.length;i++)for(let j=0;j<3;j++){const [x,y]=offset([p[i]],(r()-.5)*w*2)[0];rect(c,x,y,2+r()*4,1,j===2?m.shine:m.ink);}
  }
  function deck(c,br){
    const p=normals(smooth([br.a,br.b],5)),w=br.w/2;
    const iron=br.kind==='iron',wood=br.kind==='log';
    polygon(c,strip(p,w+2),iron?'#3f494a':'#3d4941');
    for(let i=0;i<p.length-1;i++){
      polygon(c,strip(p.slice(i,i+2),w),iron?(i%3?'#837b6a':'#9c9079'):wood?'#8d8263':(i%3?'#aa9877':'#968568'));
      line(c,[offset([p[i]],-w)[0],offset([p[i]],w)[0]],iron?'#564e4a':'#615d4c');
    }
    for(const side of [-1,1]){
      const pts=offset(p,w*side);
      for(let i=0;i<pts.length;i+=3){const [x,y]=pts[i];rect(c,x,y-7,2,9,iron?'#4a5351':'#645946');}
      line(c,pts.map(([x,y])=>[x,y-6]),iron?'#8b8d77':'#b0a187');
    }
  }
  const custom=new Set(['mast','net','boat','saltrock','shell','cart','windcloth','flue','claystack','coal','slag','cedar','giant','fern','bole','mushroom','mossrock','stump','telegraph','sleeper','carriage','tank','waterstop','tuft','netrack','fishbasket','saltmound','brickwall','bottlekiln','coalhopper','rootbank','railrock','signal']);
  const propCache=new Map();
  function propImage(type,seed){
    const key=type+'|'+(seed%7);if(propCache.has(key))return propCache.get(key);
    const c0=document.createElement('canvas');c0.width=128;c0.height=132;const c=c0.getContext('2d');c.translate(64,117);
    const r=random(seed%7*71+29),ink='#35413e',timber='#6b604c',cream='#d0bc8e';
    function box(x,y,w,d,h,top,front,side){
      const pp=(a,b,z)=>[x+a-b,y+(a+b)/2-z];
      polygon(c,[pp(0,0,h),pp(w,0,h),pp(w,d,h),pp(0,d,h)],top);
      polygon(c,[pp(0,d,h),pp(w,d,h),pp(w,d,0),pp(0,d,0)],front);
      polygon(c,[pp(w,0,h),pp(w,d,h),pp(w,d,0),pp(w,0,0)],side);
      line(c,[pp(0,d,h),pp(w,d,h),pp(w,0,h)],top);
    }
    function hedge(x,y,rx,ry,top,side){
      const pts=[];for(let i=0;i<11;i++){const a=i*.571,k=.83+r()*.21;pts.push([x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k]);}
      polygon(c,pts,side);polygon(c,pts.map(([a,b],i)=>[a-1,b-(i%3+1)]),top);
    }
    oval(c,2,1,type==='giant'?16:type==='carriage'?25:7,3,'rgba(32,41,37,.26)');
    if(type==='cedar'||type==='giant'){
      const giant=type==='giant',h=(giant?83:50)+Math.floor(r()*17),wide=giant?24:16;
      polygon(c,[[-8,1],[-3,-16],[-2,-h+12],[2,-h+11],[4,-17],[9,0],[3,-2],[-2,1]],'#393f37');
      polygon(c,[[-6,0],[-2,-23],[-1,-h+13],[1,-h+13],[0,-15],[-2,-1]],giant?'#907258':'#80755b');
      for(let j=0;j<5;j++){const x=(r()-.5)*8;line(c,[[x,-2],[x+2,-7-r()*10]],'#aa8562');}
      const colors=giant?['#2b4142','#3d5451','#4d6963','#749187']:['#304a49','#40605a','#4d716a','#789387'];
      const tiers=giant?8:6;
      for(let i=0;i<tiers;i++){
        const f=i/(tiers-1),z=-h*(.22+.77*f),w=wide*(1-f*.83)*(1+r()*.14),lean=Math.sin(i*.9)*2;
        const shape=[[lean-w,z+4],[lean-w*.66,z-1],[lean-w*.89,z-1],[lean-w*.50,z-4],[lean-w*.58,z-6],[lean-w*.15,z-8],[lean,z-15],[lean+w*.27,z-6],[lean+w*.55,z-3],[lean+w*.84,z],[lean+w*.72,z],[lean+w,z+5],[lean+w*.31,z+3],[lean+w*.42,z+6],[lean,z+3],[lean-w*.5,z+6],[lean-w*.37,z+3]];
        polygon(c,shape,colors[0]);polygon(c,shape.map(([x,y])=>[x*.93,y-2]),colors[1]);
        for(let b=0;b<Math.max(3,w*.55);b++){
          const side=b%2?1:-1,reach=w*(.2+r()*.69),yy=z+r()*5-4;
          line(c,[[lean,yy-5],[lean+side*reach*.48,yy-1],[lean+side*reach,yy+1]],b%4===0?colors[3]:colors[2],b%3===0?2:1);
        }
      }
    }else if(type==='fern'||type==='tuft'){
      const fern=type==='fern';for(let j=0;j<(fern?13:10);j++){
        const x=(r()-.5)*(fern?28:22),h=4+r()*(fern?9:7),col=fern?['#446a58','#648a70','#94a682'][j%3]:['#8f8a66','#aaa678','#d3c493'][j%3];
        line(c,[[0,0],[x*.4,-h*.75],[x,-h]],col);
        if(fern)for(let k=1;k<5;k++){const f=k/5;line(c,[[x*f,-h*f-1],[x*f+x*.12,-h*f-3]],col,2);}
      }
    }else if(['saltrock','mossrock','slag','coal'].includes(type)){
      const pal={saltrock:['#9b9a8a','#b6b7a4','#e0d6bc'],mossrock:['#515f54','#728574','#98a18b'],slag:['#855b4d','#b17655','#d19367'],coal:['#454a47','#5b5b50','#85806a']}[type];
      for(let j=0;j<4;j++){const x=(r()-.5)*17,y=(r()-.5)*4,w=4+r()*8;
        polygon(c,[[x-w,y],[x-w*.65,y-w*.54],[x+w*.22,y-w*.8],[x+w*.63,y-w*.55],[x+w,y-1],[x+w*.45,y+2]],pal[0]);
        polygon(c,[[x-w*.85,y-1],[x-w*.54,y-w*.55],[x+w*.20,y-w*.73],[x+w*.4,y-w*.47],[x+w*.04,y-2]],pal[1]);
        line(c,[[x-w*.5,y-w*.54],[x+w*.13,y-w*.72],[x+w*.3,y-w*.61]],pal[2]);}
    }else if(type==='stump'||type==='bole'){
      if(type==='bole'){
        line(c,[[-14,0],[12,-10]],'#3c493f',8);line(c,[[-14,-2],[12,-12]],'#766851',5);line(c,[[-12,-4],[12,-12]],'#9d8f6a');
        line(c,[[0,-6],[-1,-12],[-5,-15]],timber,2);hedge(-4,-5,6,2,'#718468','#4b624e');
      }else{
        polygon(c,[[-7,0],[-4,-9],[0,-11],[5,-9],[6,0],[9,2],[1,0],[-4,2]],'#625543');oval(c,0,-9,6,3,'#a08a66');rect(c,-2,-10,3,1,'#705f49');
      }
    }else if(type==='mushroom'||type==='shell'){
      for(let j=0;j<7;j++){const x=(r()-.5)*15,y=(r()-.5)*5,h=2+r()*4;
        if(type==='mushroom'){rect(c,x,y-h,1,h,cream);oval(c,x,y-h,2+r()*2,1.5,j%2?'#c38d6c':'#e8b997');}
        else{line(c,[[x-2,y],[x-1,y-1],[x+2,y-1]],j%2?'#dfd6c1':'#a49182');}}
    }else if(type==='mast'||type==='telegraph'||type==='windcloth'){
      const height=type==='telegraph'?47:type==='mast'?35:27;
      line(c,[[0,0],[-1,-height]],ink,3);line(c,[[-1,-2],[-2,-height]],'#ab9373');
      if(type==='telegraph'){
        line(c,[[-12,-height+5],[11,-height-3]],timber,3);
        for(const [x,y] of [[-9,1],[-2,-1],[7,-4]]){rect(c,x,-height+y-2,2,5,'#a8aaa0');rect(c,x-1,-height+y-1,4,1,'#d9c8ac');}
      }else{
        line(c,[[-1,-height+2],[12,-height+5]],timber);
        polygon(c,[[-1,-height+2],[6,-height+3],[13,-height+2],[19,-height+5],[12,-height+7],[6,-height+6],[0,-height+8]],type==='mast'?'#c78c69':'#b77b57');
        rect(c,3,-height+3,3,4,'#d5bc8c');
        if(type==='mast'){line(c,[[-2,-height+2],[-13,1]],'#8a8470');line(c,[[-2,-height+1],[15,0]],'#8a8470');}
      }
    }else if(type==='boat'){
      polygon(c,[[-24,-4],[-17,-9],[6,-7],[20,-4],[24,-1],[11,3],[-13,1]],'#394e4a');
      polygon(c,[[-23,-5],[-16,-10],[7,-8],[21,-4],[7,-2],[-12,-4]],'#9d826b');
      polygon(c,[[-17,-6],[-12,-8],[9,-6],[13,-4],[3,-3]],'#555d50');
      for(const x of [-8,2,10])line(c,[[x-2,-7],[x,-4]],cream,2);
      line(c,[[-10,-6],[10,-11]],'#c3a47a');
    }else if(type==='net'){
      polygon(c,[[-15,-1],[-6,-8],[13,-10],[17,-4],[4,1]],'#75796a');
      for(let i=0;i<6;i++){line(c,[[-13+i*4,-1],[-7+i*4,-8]],'#b3b09a');line(c,[[-12+i*3,-5],[i*3,-4]],'#c2bca0');}
    }else if(type==='claystack'||type==='sleeper'){
      const clay=type==='claystack';for(let j=0;j<3;j++)for(let i=0;i<3-j;i++)box(-5+i*6+j*3,-(i+j)*2-j*4,clay?7:15,4,4,clay?'#d39970':'#a28c70',clay?'#ae7055':'#786958',clay?'#875747':'#5c554b');
    }else if(type==='flue'){
      box(0,-6,9,8,5,'#a0785b','#8f654f','#684f45');
      polygon(c,[[-4,-1],[-3,-36],[-2,-38],[3,-38],[4,-1]],'#654e45');
      for(let j=1;j<10;j++){rect(c,-3,-j*4,3,2,j%3===0?'#ac7858':'#97694f');rect(c,0,-j*4+1,3,1,'#785a47');}
      rect(c,-4,-39,8,3,'#68594c');rect(c,-3,-39,6,1,'#b18e6e');
    }else if(type==='netrack'){
      for(const [x,y] of [[-19,-2],[17,2],[26,-3]]){
        line(c,[[x,y],[x,y-24]],'#3f4844',3);line(c,[[x-1,y],[x-1,y-24]],'#ac9777');
      }
      line(c,[[-20,-26],[17,-22],[27,-26]],'#725f4e',3);
      polygon(c,[[-18,-24],[-8,-22],[3,-18],[16,-21],[16,-8],[5,-5],[-4,-7],[-11,-12],[-18,-13]],'#777e70');
      for(let i=0;i<9;i++){const x=-18+i*4,y=-23+Math.sin(i*.45)*3;line(c,[[x,y],[x+1,y+5],[x-2,y+11]],'#b8b398');}
      for(let i=0;i<3;i++)line(c,[[-17,-21+i*3],[-6,-18+i*3],[3,-16+i*3],[13,-18+i*3]],'#505f57');
      line(c,[[-18,-24],[-6,-22],[4,-19],[16,-22]],'#d2c3a0');rect(c,-7,-20,2,3,'#b4795f');rect(c,8,-19,2,3,'#b4795f');
    }else if(type==='fishbasket'){
      oval(c,0,-2,6,3,'#5c5548');rect(c,-6,-7,12,5,'#967e60');oval(c,0,-7,6,3,'#d4b68c');oval(c,0,-7,4,1.5,'#5d6256');
      for(let i=-4;i<5;i+=3)line(c,[[i,-5],[i+1,-2]],'#b99e76');rect(c,-3,-8,3,1,'#bebfa5');
    }else if(type==='saltmound'){
      polygon(c,[[-24,0],[-16,-5],[-8,-13],[1,-20],[9,-15],[15,-7],[23,-2],[16,2],[-4,4]],'#9b978d');
      polygon(c,[[-23,-1],[-15,-6],[-7,-14],[1,-19],[6,-15],[3,-11],[5,-10],[-2,-6],[-4,-3],[-12,-2]],'#e3d9be');
      polygon(c,[[-13,-4],[-8,-8],[-4,-8],[0,-13],[4,-13],[3,-10],[6,-9],[0,-5],[1,-4],[-7,-1]],'#c9c6b2');
      for(let i=0;i<16;i++){const x=(r()-.5)*24,y=-r()*6;rect(c,x,y,2,1,i%2?'#e0d5ba':'#b5b4a4');}
    }else if(type==='brickwall'){
      box(-9,-4,22,5,13,'#d9a077','#af7056','#7b5348');
      for(let row=0;row<4;row++)for(let j=0;j<5;j++){
        const x=-13+j*4+(row%2)*2,y=-12+row*3+(x+13)*.5;line(c,[[x,y],[x+2,y+1]],'#854f43');
      }
      line(c,[[-14,-14],[8,-3]],'#e3ac7e',2);
    }else if(type==='bottlekiln'){
      oval(c,0,-2,22,8,'#634a40');
      polygon(c,[[-20,-3],[-20,-15],[-15,-23],[-9,-27],[-6,-32],[-5,-46],[4,-48],[6,-31],[12,-25],[18,-21],[21,-13],[21,-3],[8,2],[-7,2]],'#8b5042');
      polygon(c,[[-19,-6],[-17,-17],[-11,-25],[-6,-27],[-4,-42],[0,-44],[0,-30],[4,-25],[-1,-20],[-6,-18],[-9,-9],[-9,-2]],'#c1825c');
      line(c,[[-19,-14],[-12,-11],[0,-9],[12,-11],[19,-14]],'#614a40',2);
      line(c,[[-17,-18],[-11,-16],[-2,-15],[12,-17]],'#d79867');
      polygon(c,[[0,0],[0,-12],[3,-17],[7,-18],[12,-13],[12,-2]],'#363d3c');
      polygon(c,[[2,-2],[2,-9],[5,-13],[6,-5],[9,-9],[11,-3]],'#e3a064');rect(c,-6,-47,12,3,'#625347');rect(c,-5,-47,9,1,'#c4906c');
      for(let i=0;i<13;i++){const x=(r()-.5)*28,y=-8-r()*10;rect(c,x,y,2,1,'#99604b');}
    }else if(type==='coalhopper'){
      for(const x of [-12,11]){rect(c,x,-18,3,19,'#434b46');line(c,[[x,-2],[-x,-16]],'#6e6857',2);}
      polygon(c,[[-18,-29],[3,-34],[19,-27],[13,-13],[0,-9],[-11,-15]],'#5b6056');
      polygon(c,[[-18,-29],[1,-23],[19,-27],[3,-34]],'#b5906d');
      polygon(c,[[-14,-29],[2,-31],[13,-27],[1,-25]],'#404945');line(c,[[-17,-27],[1,-22],[17,-26]],'#c4a680',2);
      for(let i=0;i<5;i++)line(c,[[-12+i*4,-24+i],[-7+i*3,-16+i]],'#7b7965');
    }else if(type==='rootbank'||type==='railrock'){
      const moss=type==='rootbank',pal=moss?['#45574c','#5b6a57','#7d8667','#94a07c']:['#635a53','#927967','#bda185','#d9bc90'];
      polygon(c,[[-27,-2],[-20,-10],[-8,-13],[1,-21],[10,-19],[19,-13],[24,-7],[24,-2],[12,3],[-8,3]],pal[0]);
      polygon(c,[[-27,-3],[-19,-11],[-8,-14],[1,-21],[10,-20],[17,-14],[4,-11],[-1,-6],[-13,-5]],pal[2]);
      polygon(c,[[-7,-6],[1,-12],[15,-15],[22,-10],[23,-6],[11,-6],[4,-2]],pal[1]);
      line(c,[[-19,-10],[-10,-12],[-6,-15],[2,-20],[9,-19]],pal[3],2);
      for(let i=0;i<12;i++){const x=(r()-.5)*35,y=-2-r()*5;line(c,[[x,y],[x+2,y-2]],pal[i%3]);}
      if(moss)for(let i=0;i<4;i++){const x=-8+i*6;line(c,[[x,-12],[x+2,-8],[x-3,-2],[x-8,0]],'#817359',2);}
    }else if(type==='signal'){
      rect(c,-3,-37,3,38,'#4b5350');rect(c,-3,-37,1,35,'#c0b498');
      box(-2,-30,5,4,9,'#777863','#4c5452','#384646');rect(c,-4,-37,2,3,'#d48566');rect(c,-4,-32,2,2,'#a89b6a');
      line(c,[[-3,-25],[10,-33]],'#4f514b',3);line(c,[[-2,-25],[9,-32]],'#cf926a',2);rect(c,6,-31,2,3,'#ddc9a1');
    }else if(type==='cart'){
      box(-2,-5,12,8,9,'#6b6357','#8a7964','#615d52');
      line(c,[[-9,-11],[2,-6],[13,-11]],cream);
      for(const x of [-4,7]){oval(c,x,0,3,3,ink);rect(c,x,-1,1,1,'#9c947f');}
    }else if(type==='tank'||type==='waterstop'){
      for(const x of [-6,5]){rect(c,x,-13,2,14,ink);line(c,[[x,-2],[-x,-12]],timber,2);}
      rect(c,-9,-27,19,13,'#58675e');oval(c,0,-27,9,3,'#97a08a');oval(c,0,-14,9,2,'#505c53');
      for(let i=0;i<3;i++)rect(c,-8,-24+i*4,16,1,'#7d826e');
      line(c,[[8,-20],[14,-20],[14,-14]],'#a79573',2);
    }else if(type==='carriage'){
      box(-10,-9,29,15,18,'#898e78','#7a6756','#505957');
      for(let j=0;j<5;j++){const x=-22+j*5,y=-14+j*2.5;rect(c,x,y,3,5,'#35474a');rect(c,x,y,3,1,'#78938a');}
      line(c,[[-25,-10],[4,4],[19,-4]],'#b08a66',2);for(const [x,y] of [[-18,-1],[1,7],[14,1]])oval(c,x,y,3,2,ink);
    }
    propCache.set(key,c0);return c0;
  }
  function drawObject(c,o,fade=1){
    if(o.type==='landmark'){
      if(globalThis.LandmarkArt)globalThis.LandmarkArt.draw(c,o.site.id,o.u,o.v,o.seed,fade);
      else globalThis.BuildingArt?.draw(c,({coast:'sluice',kiln:'depot',forest:'cabin',rail:'station'})[o.site.region],o.u,o.v,o.seed,fade);
    }else if(custom.has(o.type)){
      if(globalThis.PrintArt?.draw(c,o.type,o.u,o.v,o.seed,fade))return;
      const prior=c.globalAlpha;c.globalAlpha*=fade;c.drawImage(propImage(o.type,o.seed),Math.round(o.u)-64,Math.round(o.v)-117);c.globalAlpha=prior;
    }else globalThis.SpriteArt?.draw(c,o.type,Math.round(o.u),Math.round(o.v),o.seed,o.phase||0,o.facing||1,fade);
  }
  function forestWaters(c,m,r){
    const wetlands=m.features;
    for(const f of wetlands)polygon(c,f.points,'#355b57');
    for(const f of wetlands){
      const p=f.points,box=f.box;
      c.save();clip(c,p);
      if(!f.center){
        for(let i=0;i<40;i++){
          const x=box.l+(box.r-box.l)*i/39,y=box.t+4+Math.sin(i*.42)*13,h=21+r()*49;
          polygon(c,[[x-9,y],[x+11,y],[x+5,y+h*.43],[x+2,y+h*.51],[x,y+h],[x-7,y+h*.42]],'rgba(34,62,58,.38)');
        }
      }
      for(let i=0;i<(box.r-box.l)*(box.b-box.t)/65;i++){
        const x=box.l+r()*(box.r-box.l),y=box.t+r()*(box.b-box.t);rect(c,x,y,2+r()*11,1,i%7===1?'#79958a':i%3?'#446e63':'#547a6b');
      }c.restore();
      const shores=f.center?[-1,1].map(v=>offset(f.center,v*f.width)):[close(p)];
      for(const shore of shores){
        for(let j=1;j<shore.length;j++){
          const a=shore[j-1],b=shore[j],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
          if(wetlands.some(other=>other!==f&&inside(x,y,other)))continue;
          line(c,[a,b],'#768773',4);line(c,[a,b],'#526c5c',2);
          if(j%4===1)rect(c,x,y-1,3,1,'#92a08a');
          if(j%13===4){rect(c,x+1,y+2,5,1,'#78917c');rect(c,x+7,y+4,3,1,'#92a087');}
        }
      }
    }
  }
  function yardDetails(c,m,r){
    if(m.id==='coast'){
      const edge=[[-150,-69],[-125,-49],[-92,-31],[-48,-14]];
      line(c,edge,'#827963',3);line(c,edge.map(([x,y])=>[x,y-1]),'#cbba96');
      for(let j=1;j<edge.length;j++){
        const a=edge[j-1],b=edge[j];for(let k=0;k<4;k++){
          const t=k/4,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
          rect(c,x,y-4,2,6,'#696d5e');rect(c,x,y-4,2,1,'#c6bda2');
        }
      }
      for(const [x,y] of [[-56,-12],[-93,-17],[-90,-13],[272,-90]]){
        for(let k=0;k<4;k++)line(c,[[x-9,y+k*2],[x+5,y-6+k*2]],'#8d806c',2);
      }
      line(c,[[-87,-101],[-83,-85],[-82,-56],[-80,-37]],'#7e8272');
      for(const [u,v] of [[-142,119],[-151,116],[-159,114],[189,31],[205,34],[220,37]]){
        line(c,[[u-10,v],[u-2,v-4],[u+13,v-6]],'#d4cdb6',2);
      }
    }
    if(m.id==='kiln'){
      const floors=[[[-151,-54],[-97,-77],[-47,-55],[-100,-30]],[[77,-110],[128,-134],[193,-107],[143,-83]]];
      for(const pts of floors){
        polygon(c,pts,'#ab795c');line(c,close(pts),'#765d4e',2);c.save();clip(c,pts);
        const b=bounds(pts);for(let y=b.t-9;y<b.b+15;y+=6)line(c,[[b.l,y],[b.r,y+(b.r-b.l)*.43]],'#865f4e');
        for(let x=b.l-50;x<b.r+50;x+=12)line(c,[[x,b.t],[x-2*(b.b-b.t),b.b]],'#926c56');
        c.restore();
      }
      for(const [u,v] of [[-74,59],[-64,64],[-54,69],[-44,74]]){
        for(let i=0;i<3;i++)line(c,[[u+i*3,v+i],[u+i*3+8,v+i-4]],'#9a674d',2);
      }
    }
    if(m.id==='rail'){
      const platform=[[-125,-10],[-21,-44],[18,-31],[-84,3]];
      polygon(c,platform,'#827b6b');line(c,close(platform),'#554f49',2);
      const curb=[[-85,2],[-47,-10],[-6,-24],[17,-31]];line(c,curb,'#c4ad80',2);
      c.save();clip(c,platform);
      for(let x=-150;x<36;x+=13)line(c,[[x,-52],[x+105,1]],'#6c6a5e');
      for(let i=0;i<80;i++){
        const x=-130+r()*155,y=-45+r()*47;rect(c,x,y,1+r()*4,1,'#a69a7d');
      }c.restore();
      const poles=[[-537,86],[-363,44],[-148,-3],[76,-56],[301,-132],[443,-170]];
      for(let i=1;i<poles.length;i++){
        const a=poles[i-1],b=poles[i];for(const d of [-7,8]){
          c.beginPath();c.strokeStyle=d<0?'#50564d':'#6b6555';c.lineWidth=1;c.moveTo(a[0]+d,a[1]-45-d*.25);
          c.quadraticCurveTo((a[0]+b[0])/2+d,(a[1]+b[1])/2-32,(b[0]+d),b[1]-45-d*.25);c.stroke();
        }
      }
      const f=m.features[0],p=f.center;
      for(let i=0;i<p.length;i+=2){
        const q=p[i],point=offset([q],-f.width+11+r()*14)[0],x=point[0],y=point[1];
        line(c,[[x-2,y],[x+1,y+2],[x+3,y+4],[x+7,y+5]],i%3?'#7c6356':'#a5856b');
        if(i%6===0){const b=offset([q],f.width-3)[0];line(c,[[b[0]-4,b[1]],[b[0]+1,b[1]-2],[b[0]+5,b[1]-2]],'#d2bb96');}
      }
    }
  }
  let atlasCache=new Map();
  function atlas(m){
    if(atlasCache.has(m.id))return atlasCache.get(m.id);
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d',{alpha:false}),r=random(m.seed+378);
    texture(c,m);c.translate(-L,-T);engravedGround(c,m,r);
    for(const rd of m.routes)groundRoute(c,m,rd,r);
    if(m.id==='forest')forestWaters(c,m,r);
    else for(const f of m.features)waterSurface(c,m,f,r);
    yardDetails(c,m,r);
    for(const b of m.bridges)deck(c,b);
    for(const o of m.objects){
      const tall=['giant','cedar','telegraph','mast','flue','landmark'].includes(o.type);
      if(!tall)continue;
      const length=o.type==='landmark'?30:o.type==='giant'?28:16;
      polygon(c,[[o.u-5,o.v],[o.u+2,o.v-3],[o.u+length,o.v+5],[o.u+length-2,o.v+8],[o.u+5,o.v+4]],'rgba(38,49,42,.20)');
    }
    if(atlasCache.size>=2)atlasCache.delete(atlasCache.keys().next().value);
    atlasCache.set(m.id,canvas);return canvas;
  }
  const columns=Math.ceil(W/8),rows=Math.ceil(H/4);
  const groundKey=(x,y)=>Math.floor(x/64)+','+Math.floor(y/48);
  for(const m of Object.values(maps)){
    m.grid=new Int8Array(columns*rows);m.obstacles=new Map();
    for(const o of m.objects){
      let rx,ry;
      if(o.type==='landmark'){
        if(o.site.id==='forest4'||o.site.id==='rail4')continue;
        [rx,ry]=o.site.id==='forest2'?[18,7]:[36,12];
      }else if(['giant','cedar','flue','carriage','bottlekiln','coalhopper','brickwall','railrock','saltmound','rootbank'].includes(o.type)){
        const feet={carriage:[14,5],bottlekiln:[17,6],coalhopper:[11,4],brickwall:[12,3],railrock:[18,5],saltmound:[14,4],rootbank:[16,5]};
        [rx,ry]=feet[o.type]||[4,2.4];
      }else continue;
      const obstacle={x:o.u,y:o.v,rx,ry};
      for(let i=Math.floor((o.u-rx-2)/64);i<=Math.floor((o.u+rx+2)/64);i++)for(let j=Math.floor((o.v-ry-2)/48);j<=Math.floor((o.v+ry+2)/48);j++){
        const k=i+','+j;if(!m.obstacles.has(k))m.obstacles.set(k,[]);m.obstacles.get(k).push(obstacle);
      }
    }
  }
  function onDeck(x,y,b,pad){
    const dx=b.b[0]-b.a[0],dy=(b.b[1]-b.a[1])*2,t=((x-b.a[0])*dx+(y-b.a[1])*2*dy)/(dx*dx+dy*dy);
    return t>-.05&&t<1.05&&distance(x,y,b.a[0]+dx*t,b.a[1]+dy*t/2)<b.w/2-pad;
  }
  function valid(m,x,y,pad=0){
    if(!(x>L+8&&x<R-8&&y>T+8&&y<B-8))return false;
    if(m.features.some(f=>inside(x,y,f))&&!m.bridges.some(b=>onDeck(x,y,b,pad)))return false;
    for(const o of m.obstacles.get(groundKey(x,y))||[]){
      if(((x-o.x)/(o.rx+pad))**2+((y-o.y)/(o.ry+pad))**2<1)return false;
    }return true;
  }
  function validPosition(x,y,region='basin'){
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    if(region==='basin')return basin.validPosition(x,y);
    const m=maps[region];if(!m)return false;const p=project(x,y);return valid(m,p.u,p.v);
  }
  function setDirection(p,x,y){
    const dx=p.x-x,dy=p.y-y;if(Math.abs(dx)+Math.abs(dy)<.00001)return;
    p.dir=(Math.round(Math.atan2(dx-dy,-dx-dy)/(Math.PI/4))+8)%8;
    if(Math.abs(dx-dy)>.00001)p.facing=dx>dy?1:-1;
  }
  function walk(m,state,dx,dy,slide){
    const p=state.player,x=p.x,y=p.y,steps=Math.ceil(Math.hypot(dx,dy)/.14);if(!steps)return false;
    const du=(dx-dy)*16/steps,dv=(dx+dy)*8/steps;
    for(let j=0;j<steps;j++){
      const a=project(p.x,p.y);let u=a.u+du,v=a.v+dv;
      if(!valid(m,u,v)){
        if(slide&&Math.abs(du)>.002&&valid(m,u,a.v))v=a.v;
        else if(slide&&Math.abs(dv)>.002&&valid(m,a.u,v))u=a.u;
        else break;
      }
      const q=tile(u,v);p.walk=(p.walk||0)+Math.hypot(q.x-p.x,q.y-p.y)*4.3;p.x=q.x;p.y=q.y;
    }setDirection(p,x,y);return Math.abs(x-p.x)+Math.abs(y-p.y)>.00001;
  }
  const itineraries=new WeakMap();
  function move(state,dx,dy){
    if(!Number.isFinite(dx+dy))return false;
    const m=maps[state.region],p=state.player,x=p.x,y=p.y;itineraries.delete(state);
    if(m)return walk(m,state,dx,dy,true);const moved=basin.move(state,dx,dy);setDirection(p,x,y);return moved;
  }
  const node=(u,v)=>clamp(Math.round((u-L)/8),0,columns-1)+clamp(Math.round((v-T)/4),0,rows-1)*columns;
  const xy=k=>({u:L+(k%columns)*8,v:T+Math.floor(k/columns)*4});
  function free(m,k){
    if(!m.grid[k]){const p=xy(k);m.grid[k]=valid(m,p.u,p.v,.65)?1:-1;}
    return m.grid[k]>0;
  }
  function snap(m,u,v){
    const home=node(u,v);if(free(m,home))return home;
    const a=home%columns,b=Math.floor(home/columns);
    for(let d=1;d<Math.max(columns,rows);d++){
      let best=-1,range=Infinity;
      for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){
        if(Math.abs(i)!==d&&Math.abs(j)!==d)continue;
        const px=a+i,py=b+j;if(px<0||px>=columns||py<0||py>=rows)continue;
        const key=px+py*columns;if(!free(m,key))continue;const pos=xy(key),score=distance(u,v,pos.u,pos.v);
        if(score<range){best=key;range=score;}
      }if(best>=0)return best;
    }return -1;
  }
  function direct(m,a,b){
    const dx=b.u-a.u,dy=b.v-a.v,n=Math.max(1,Math.ceil(Math.hypot(dx,dy*2)/1.65));
    for(let i=1;i<=n;i++)if(!valid(m,a.u+dx*i/n,a.v+dy*i/n,.5))return false;
    return true;
  }
  class Heap{
    constructor(){this.a=[];}
    push(k,n){const a=this.a,p={k,n};let i=a.length;a.push(p);while(i){const j=(i-1)>>1;if(a[j].n<=n)break;a[i]=a[j];i=j;}a[i]=p;}
    pop(){const a=this.a,k=a[0].k,last=a.pop();if(!a.length)return k;let i=0;while(i*2+1<a.length){
      let j=i*2+1;if(j+1<a.length&&a[j+1].n<a[j].n)j++;if(a[j].n>=last.n)break;a[i]=a[j];i=j;}a[i]=last;return k;}
  }
  function pathfind(m,from,to){
    if(direct(m,from,to))return [to];
    const a=snap(m,from.u,from.v),b=snap(m,to.u,to.v);if(a<0||b<0)return [];
    const open=new Heap(),g=new Map([[a,0]]),parent=new Map(),closed=new Set();
    const H=k=>{const x=Math.abs(k%columns-b%columns),y=Math.abs(Math.floor(k/columns)-Math.floor(b/columns));return Math.max(x,y)+.4142*Math.min(x,y);};
    open.push(a,H(a));while(open.a.length){
      const k=open.pop();if(k===b)break;if(closed.has(k))continue;closed.add(k);
      const x=k%columns,y=Math.floor(k/columns),p=xy(k);
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        if(!i&&!j||x+i<0||x+i>=columns||y+j<0||y+j>=rows)continue;
        const n=k+i+j*columns;if(closed.has(n)||!free(m,n))continue;
        if(i&&j&&(!free(m,k+i)||!free(m,k+j*columns)))continue;
        const score=g.get(k)+(i&&j?Math.SQRT2:1);
        if(score>=(g.get(n)??Infinity)||!direct(m,p,xy(n)))continue;
        parent.set(n,k);g.set(n,score);open.push(n,score+H(n));
      }
    }
    if(a!==b&&!parent.has(b))return [];
    const raw=[];let k=b;while(k!==a){raw.push(xy(k));k=parent.get(k);}raw.push(xy(a));raw.reverse();
    if(direct(m,raw.at(-1),to))raw.push(to);
    const fine=[];let prev=from;for(let i=0;i<raw.length;i++){while(i+1<raw.length&&direct(m,prev,raw[i+1]))i++;fine.push(raw[i]);prev=raw[i];}return fine;
  }
  function stepTo(state,target,dt){
    const p=state.player,m=maps[state.region];if(!target||!Number.isFinite(target.x+target.y))return true;
    if(!m){const {x,y}=p,done=basin.stepTo(state,target,dt);setDirection(p,x,y);return done;}
    let record=itineraries.get(state);
    if(!record||record.m!==m||record.x!==target.x||record.y!==target.y){
      record={m,x:target.x,y:target.y,path:pathfind(m,project(p.x,p.y),project(target.x,target.y)),at:0};itineraries.set(state,record);
    }
    let budget=clamp(dt,0,.3)*3.9;
    while(record.at<record.path.length){
      const u=record.path[record.at],q=tile(u.u,u.v),dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
      if(d<.012){record.at++;continue;}if(budget<=0)return false;
      const step=Math.min(d,budget);if(!walk(m,state,dx*step/d,dy*step/d,false)){itineraries.delete(state);return true;}
      if(step<d-.0001)return false;budget-=step;record.at++;
    }itineraries.delete(state);return true;
  }
  function nearest(state){
    const m=maps[state.region];if(!m)return basin.nearest(state);
    let best=null,range=2.6;for(const s of m.sites){const d=Math.hypot(s.x-state.player.x,s.y-state.player.y);if(d<range){best=s;range=d;}}return best;
  }
  function sitesFor(id='basin'){return maps[id]?.sites||(id==='basin'?basin.sites:[]);}
  function startFor(id='basin'){return maps[id]?tile(...maps[id].entry):{...basin.start};}
  function enterRegion(state,id){
    if(id!=='basin'&&!maps[id])return false;
    itineraries.delete(state);basin.move(state,0,0);state.region=id;Object.assign(state.player,startFor(id),{dir:4,facing:1,walk:0});return true;
  }
  const heights={coast:[64,47,68,86,99],kiln:[69,40,71,55,50],forest:[54,52,32,41,47],rail:[69,58,43,42,98]};
  const cams=new WeakMap(),charts=new WeakMap();
  const localData=(s,id)=>globalThis.Game?.ecologyAt&&s.field?globalThis.Game.ecologyAt(s,id):{...(s.eco||{}),weather:s.weather||'晴朗',tideLevel:45};
  function weather(c,m,state,eco,t,box,actors){
    const {left,top,w,h}=box,clock=(Number(state.clock)||600)%1440;
    const night=clock<280||clock>1260?1:clock<390?(390-clock)/110:clock>1080?(clock-1080)/180:0;
    if(night){
      c.fillStyle='rgba(26,33,58,'+night*.59+')';c.fillRect(left,top,w,h);
      for(const o of actors){
        let x=o.u,y=o.v,rad=0;
        if(o.type==='flue'){y-=34;rad=10;}
        if(o.site?.id==='coast5'){y-=83;rad=20;}
        if(o.site?.id==='kiln3'){y-=10;rad=26;}
        if(o.site?.id==='rail5'){y-=70;rad=10;}
        if(o.site?.id==='forest1'){x+=13;y-=12;rad=11;}
        if(!rad)continue;
        const g=c.createRadialGradient(x,y,1,x,y,rad);
        g.addColorStop(0,'rgba(255,183,101,'+night*.67+')');g.addColorStop(1,'rgba(251,165,87,0)');
        c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);rect(c,x-1,y-1,2,2,'#edc693');
      }
    }
    const wth=eco.weather;
    if(wth==='小雨'){
      c.fillStyle='rgba(50,68,78,.13)';c.fillRect(left,top,w,h);
      for(let i=0;i<45;i++){const x=left+(i*137+t*23)%w,y=top+(i*79+t*77)%h;line(c,[[x,y],[x-2,y+4]],'rgba(192,213,192,.43)');}
    }
    if(wth==='薄雾'||m.id==='forest'){
      for(let i=0;i<10;i++){
        const x=left-53+((i*151+t*1.1)%(w+102)),y=top+(i*97+14)%h;
        line(c,[[x-31,y],[x-7,y-1],[x+13,y-1],[x+34,y-2]],'rgba(199,212,180,.14)',2);
      }
    }
    if(wth==='灰风'||m.id==='rail'){
      for(let i=0;i<(wth==='灰风'?28:11);i++){const x=left+(i*103+t*24)%w,y=top+(i*73+t*.5)%h;
        line(c,[[x,y],[x+5+i%7,y-1]],'rgba(227,202,163,.35)');}
    }
    if(wth==='干热'){c.fillStyle='rgba(222,144,68,.08)';c.fillRect(left,top,w,h);}
    if(wth==='低云'){c.fillStyle='rgba(52,63,74,.07)';c.fillRect(left,top,w,h);}
  }
  function waterMotion(c,m,time,eco,box){
    const {left,top,w,h}=box,right=left+w,bottom=top+h;
    if(m.id==='coast'){
      const sea=m.features[0],shore=sea.edge,level=clamp(eco.tideLevel??45,0,100);
      for(let i=1;i<shore.length-2;i+=3){
        const [u,v]=shore[i],coverage=(time*.10+i*.13)%1;if(u<left-25||u>right+14||v<top-20||v>bottom+35||coverage>.76)continue;
        const y=v-4-(100-level)*.066-coverage*4;
        line(c,[[u-3,y],[u,y-1],[u+4+coverage*6,y-1]],'#dedec5');
      }
    }
    if(m.id==='forest'||m.id==='kiln'){
      for(const f of m.features){
        if(!['mirror','stream','glaze'].includes(f.kind)||f.box.l>right||f.box.r<left||f.box.b<top||f.box.t>bottom)continue;
        const x0=Math.max(left,f.box.l),y0=Math.max(top,f.box.t),x1=Math.min(right,f.box.r),y1=Math.min(bottom,f.box.b);
        for(let y=Math.floor(y0/20)*20;y<=y1;y+=20)for(let x=Math.floor(x0/37)*37;x<=x1;x+=37){
          const n=hash(x,y),px=x+n*17,py=y+hash(y,x)*12;if(!inside(px,py,f))continue;
          const beat=(time*.16+n)%1;if(beat>.65)continue;
          const col=(eco.pollution??38)>66?'#a19c76':m.id==='forest'?'#8ea79a':'#adac89';
          rect(c,px+beat*4,py,2+beat*9,1,col);if(n>.67)rect(c,px+3,py+2,3,1,col);
        }
      }
    }
  }
  function smoke(c,x,y,time,seed){
    for(let i=0;i<6;i++){
      const t=(time*.24+i/6+seed*.009)%1,u=x+t*19+Math.sin(t*7)*3,v=y-27*t;
      oval(c,u,v,2+t*6,1+t*2,'rgba(120,112,95,'+(.34*(1-t))+')');
    }
  }
  function diamond(c,x,y,focus){
    const k=focus?5:3;polygon(c,[[x,y-k],[x+k,y],[x,y+k],[x-k,y]],'#574e3f');
    line(c,[[x,y-k],[x+k,y],[x,y+k],[x-k,y],[x,y-k]],focus?'#f7cf7f':'#ddcfa2');
    if(focus)rect(c,x-1,y-1,2,2,'#f2d393');
  }
  function render(canvas,state,view={}){
    const m=maps[state.region];
    if(!m){cams.set(canvas,{basin:true});return basin.render(canvas,state,view);}
    const cw=canvas.clientWidth||canvas.width,ch=canvas.clientHeight||canvas.height,scale=(cw<550?1.55:cw<850?1.85:cw<1150?2.05:2.21)*(Number(view.zoom)||1);
    const w=Math.max(1,Math.round(cw/scale)),h=Math.max(1,Math.round(ch/scale));
    if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;canvas.style.imageRendering='pixelated';
    const c=canvas.getContext('2d',{alpha:false}),player=project(state.player.x,state.player.y);
    const left=Math.round(clamp(player.u-w*(w<300?.51:.545),L,Math.max(L,R-w))),top=Math.round(clamp(player.v-h*.55,T,Math.max(T,B-h)));
    const camera={left,top,w,h,m,markers:[]};cams.set(canvas,camera);
    const right=left+w,bottom=top+h,t=view.reducedMotion?0:Number(view.time)||0;
    c.imageSmoothingEnabled=false;c.setTransform(1,0,0,1,-left,-top);rect(c,left,top,w,h,m.ground[1]);
    const x0=Math.max(left,L),y0=Math.max(top,T),dx=Math.min(right,R)-x0,dy=Math.min(bottom,B)-y0;
    if(dx>0&&dy>0){
      const ground=globalThis.PrintArt?.terrain(m.id)||atlas(m);
      c.drawImage(ground,x0-L,y0-T,dx,dy,x0,y0,dx,dy);
    }
    const eco=localData(state,m.id);waterMotion(c,m,t,eco,camera);
    for(const site of m.sites){
      if(site.u>left-20&&site.u<right+20&&site.v>top-12&&site.v<bottom+18){
        globalThis.FieldTraces?.draw(c,state,site.id,site.u,site.v,t,Boolean(view.reducedMotion));
      }
    }
    const actors=[];
    for(const o of m.objects){
      if(o.u<left-80||o.u>right+80||o.v<top-35||o.v>bottom+120)continue;
      if((o.type==='fern'||o.type==='mushroom'||o.type==='reeds')&&(eco.plants??54)<o.seed%39)continue;
      actors.push(o);
    }
    m.animals.forEach(([type,u,v],i)=>{
      if((type==='fox'?(eco.predators??40):(eco.prey??45))<12+i*2)return;
      const near=distance(player.u,player.v,u,v),alarm=near<46?(46-near)*.40:0,shore=(eco.pollution??35)>65&&type==='bird'?-9:0;
      const x=u+Math.sin(t*.19+i)*9+(u>=player.u?alarm:-alarm),y=v+Math.cos(t*.14+i)*2+shore;
      if(x>left-25&&x<right+25&&y>top-10&&y<bottom+25)
        actors.push({type,u:x,v:y,seed:i*3+2,phase:t*(type==='bird'?3:2),facing:Math.cos(t*.19+i)>0?1:-1});
    });
    actors.push({type:'ranger',u:player.u,v:player.v});actors.sort((a,b)=>a.v-b.v);
    for(const o of actors){
      if(o.type==='ranger'){
        if(globalThis.RangerArt)globalThis.RangerArt.draw(c,o.u,o.v,{...state.player,time:t,action:view.action||state.player.action,actionPhase:view.actionPhase??state.player.actionPhase,reducedMotion:view.reducedMotion});
        else globalThis.SpriteArt?.draw(c,'player',Math.round(o.u),Math.round(o.v),4,state.player.walk||0,state.player.facing||1,1);
      }else{
        const leafy=['giant','cedar','landmark'].includes(o.type),wide=o.site?41:16;
        const inkAbove=globalThis.PrintArt?.covers(o.site?.id||o.type,player.u-o.u,player.v-o.v-16,o.seed);
        const nearTrunk=leafy&&player.v>o.v-62&&Math.abs(player.u-o.u)<wide;
        const fade=player.v<o.v&&(inkAbove||nearTrunk)?.55:1;
        drawObject(c,o,fade);
        if(o.type==='flue'||o.type==='bottlekiln')smoke(c,o.u,o.v-(o.type==='flue'?38:48),t,o.seed);
      }
    }
    weather(c,m,state,eco,t,camera,actors);
    if(view.markers!==false){
      const target=lookup[view.targetId],near=nearest(state),selected=new Set([target,near]);
      if(!near&&(!target||target.region!==m.id)){
        let closest=m.sites[0];for(const s of m.sites)if(distance(s.u,s.v,player.u,player.v)<distance(closest.u,closest.v,player.u,player.v))closest=s;
        if(distance(closest.u,closest.v,player.u,player.v)<170)selected.add(closest);
      }
      for(const s of selected){if(!s||s.region!==m.id)continue;const idx=m.sites.indexOf(s),x=s.au,y=s.av-heights[m.id][idx]-4;
        if(x<left+4||x>right-4||y<top+4||y>bottom-4)continue;diamond(c,x,y,s===target);camera.markers.push({x,y,site:s});
      }
    }
    if(view.waypoint&&Number.isFinite(view.waypoint.x+view.waypoint.y)){
      const q=project(view.waypoint.x,view.waypoint.y);
      line(c,[[q.u-5,q.v],[q.u,q.v-3],[q.u+5,q.v],[q.u,q.v+3],[q.u-5,q.v]],'#f3ce82');
    }
    c.setTransform(1,0,0,1,0,0);
  }
  function goalAt(canvas,clientX,clientY){
    const cam=cams.get(canvas);if(!cam||cam.basin)return basin.goalAt(canvas,clientX,clientY);
    const b=canvas.getBoundingClientRect(),u=cam.left+(clientX-b.left)*cam.w/b.width,v=cam.top+(clientY-b.top)*cam.h/b.height,m=cam.m;
    const hit=s=>({x:s.x,y:s.y,siteId:s.id,region:m.id});
    for(const a of cam.markers)if(Math.hypot(u-a.x,v-a.y)<12)return hit(a.site);
    for(const [i,s] of m.sites.entries()){
      if(distance(u,v,s.u,s.v)<15)return hit(s);
      const dx=Math.abs(u-s.au),height=heights[m.id][i];
      if(dx<51&&v<s.av+8-dx*.11&&v>s.av-height+dx*.45)return hit(s);
    }
    if(valid(m,u,v))return tile(u,v);const k=snap(m,u,v);if(k<0)return null;const q=xy(k);return tile(q.u,q.v);
  }
  const chartColors={sea:'#45685c',salt:'#728171',quarry:'#695b47',glaze:'#4c6253',mirror:'#415f56',stream:'#46685e',gorge:'#414245',mesa:'#655f4e'};
  function drawMap(canvas,state,large=false,chosen=null,region=state.region||'basin'){
    const m=maps[region],own=(state.region||'basin')===region;
    if(!m){
      charts.set(canvas,{basin:true});
      return basin.drawMap(canvas,own?state:{...state,player:{...state.player,x:99999,y:99999}},large,chosen);
    }
    const w=canvas.width,h=canvas.height,c=canvas.getContext('2d');
    const player=project(state.player.x,state.player.y),s=large?Math.min((w-12)/1430,(h-22)/835):Math.min(w/640,h/315);
    const center=large?{u:0,v:-18}:own?player:{u:0,v:0},ox=w/2-center.u*s,oy=h/2-center.v*s;
    const mp=p=>[ox+p[0]*s,oy+p[1]*s],cur=p=>p.map(mp);
    charts.set(canvas,{m,s,ox,oy});c.setTransform(1,0,0,1,0,0);rect(c,0,0,w,h,'#253029');
    for(const rt of m.routes){
      const p=rt.points.filter((v,i)=>i%3===0).map(v=>mp([v.x,v.y]));
      const railroad=rt.kind.includes('rail');line(c,p,railroad?'#b6a985':'#8f9276',railroad?1.7:1);
      if(railroad)for(let j=0;j<rt.points.length;j+=7){
        const q=rt.points[j],a=offset([q],-rt.width)[0],b=offset([q],rt.width)[0];line(c,[mp(a),mp(b)],'#ab9c7e');
      }
    }
    for(const f of m.features){
      polygon(c,cur(f.points),chartColors[f.kind]);line(c,cur(close(f.points)),'#828974',large?.9:.6);
      if(['mesa','quarry','salt','mirror'].includes(f.kind)){
        const [x,y]=centroid(f.points);for(const k of [.82,.65])line(c,cur(close(shrink(f.points,k,x,y))),'#858679',.7);
      }
      if(f.center)line(c,f.center.filter((q,i)=>i%4===0).map(q=>mp([q.x,q.y])),f.kind==='gorge'?'#847569':'#738b7c');
    }
    for(const b of m.bridges)line(c,cur([b.a,b.b]),'#d0b687',large?2.2:1.2);
    for(const o of m.objects)if(o.type==='giant'||o.type==='cedar'){const [x,y]=mp([o.u,o.v]);rect(c,x,y,large?2:1,1,'#687d62');}
    const step=large?39:26;
    for(let x=ox%step;x<w;x+=step)line(c,[[x,0],[x,h]],'rgba(156,171,143,.12)',.7);
    for(let y=oy%step;y<h;y+=step)line(c,[[0,y],[w,y]],'rgba(156,171,143,.12)',.7);
    let active=state.targetId;
    if(!active&&state.flags&&globalThis.Game?.objective)active=globalThis.Game.objective(state)?.targetId;
    c.textAlign='left';for(const site of m.sites){
      const [x,y]=mp([site.u,site.v]);if(x<-3||x>w+3||y<-3||y>h+3)continue;
      const focus=active===site.id,k=large?3:2;
      if(large&&chosen===site.id){
        for(const a of [-1,1])for(const b of [-1,1])line(c,[[x+a*4,y+b*7],[x+a*7,y+b*7],[x+a*7,y+b*4]],'#e6c58b');
      }
      polygon(c,[[x,y-k],[x+k,y],[x,y+k],[x-k,y]],focus?'#e9be70':'#bdbd9d');
      if(large){c.font='10px "Noto Sans CJK SC",sans-serif';c.strokeStyle='#29352c';c.lineWidth=3;c.strokeText(site.name,x+6,y-3);c.fillStyle='#ddd8b8';c.fillText(site.name,x+6,y-3);}
    }
    if(own){
      const [x,y]=mp([player.u,player.v]);c.fillStyle='#2b3a30';c.beginPath();c.arc(x,y,4.4,0,Math.PI*2);c.fill();
      polygon(c,[[x,y-5],[x+3.5,y+3],[x,y+1],[x-3.5,y+3]],'#f3d18a');
      if(!large&&lookup[active]?.region===m.id){const [tx,ty]=mp([lookup[active].u,lookup[active].v]);if(Math.hypot(tx-x,ty-y)<9)line(c,[[tx,ty-6],[tx+6,ty],[tx,ty+6],[tx-6,ty],[tx,ty-6]],'#d8b579');}
    }
    if(large){c.fillStyle='#a2a891';c.font='9px monospace';c.fillText('N',w-16,15);line(c,[[w-13,19],[w-13,32]],'#a2a891');}
  }
  function siteAtMap(canvas,clientX,clientY){
    const f=charts.get(canvas);if(!f||f.basin)return basin.siteAtMap(canvas,clientX,clientY);
    const b=canvas.getBoundingClientRect(),x=(clientX-b.left)*canvas.width/b.width,y=(clientY-b.top)*canvas.height/b.height;
    let best=null,d=16;for(const s of f.m.sites){const n=Math.hypot(x-f.ox-s.u*f.s,y-f.oy-s.v*f.s);if(n<d){best=s;d=n;}}return best;
  }
  function bakeTerrain(id='basin'){
    return id==='basin'?basin.bakeTerrain?.():maps[id]?atlas(maps[id]):null;
  }
  globalThis.World={...basin,regions,bakeTerrain,sites:allSites,siteById:lookup,sitesFor,startFor,enterRegion,validPosition,move,stepTo,nearest,render,goalAt,drawMap,siteAtMap};
})();
