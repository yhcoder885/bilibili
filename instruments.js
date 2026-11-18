/* The four working field instruments from the river station. */
(() => {
  'use strict';

  const paper = '#d9c9a0', pale = '#b4cab2', amber = '#efbd78', rust = '#d98058';
  const green = '#8cbaa3', dim = '#5f8070', metal = '#657266', dark = '#29372f';
  const ids = new Map([
    ['station/radio','radio'], ['station/compare','compare'],
    ['relay/tune','tune'], ['station/prime','prime']
  ]);
  const sessions = new WeakMap();

  const jobs = {
    radio: {
      title:'短波值班机', serial:'RX / 07', action:'接入值班线', start:2,
      note:'交接簿夹着一根铜丝。“铜丝两头是邻台；我们的声音，在它们正中间。”',
      min:0, max:12, label:'调谐旋钮', minus:'降低频率', plus:'升高频率',
      reading:v=>(6.80 + v * 0.02).toFixed(2)+' MHz',
      describe:v=>'铜丝两头分别对准 6.88 和 7.00 MHz。当前频率为 '+jobs.radio.reading(v)+'。',
      hint:v=>v===7?'底噪里浮出两声清楚的敲击。':'转动旋钮，观察铜丝记号和绿色示波线。',
      error:v=>v<7?'电台里只有低沉的杂音。往高频转，再听两道铜记号正中。':'高频邻台盖住了敲击声。往低频回调。',
      correct:v=>v===7, draw:radio
    },
    compare: {
      title:'沉积层对照架', serial:'LAB / 03', action:'标记异常记录', start:0,
      note:'把泉眼瓶与芦根切片的两道灰环对准旧记录。两道都在同一深度，才是同一股回水。',
      choices:['雨后巡井','清池当日','卸车次日'], label:'装入记录夹',
      profiles:[[2,7],[4,6],[4,8]],
      describe:v=>'标尺从上向下读。泉眼瓶和芦根切片的灰环都在第 4 和第 8 格。所选记录在第 '+jobs.compare.profiles[v].join(' 和第 ')+' 格。',
      hint:()=> '切换记录夹，用横向虚线核对上下两道灰环。',
      error:v=>v===0?'上层灰环偏浅，下层也没有重合。换一张记录再对照。':'上层灰环吻合，下层仍高了两格。再检查另一张记录。',
      correct:v=>v===2, draw:compare
    },
    tune: {
      title:'堤岸脉冲译码机', serial:'RLY / 04', action:'回送呼号', start:1,
      note:'按药箱上的漆痕接入旧频道。接收纸带留下三段脉冲；照塔内呼号表，回应堤外来船。',
      choices:['堤口渡船','上游测站','河口诊所'], label:'选择回呼对象',
      patterns:[[1,3,1],[3,1,1],[1,1,3]],
      describe:()=> '收到的脉冲为短、长、短。呼号表上，堤口渡船为短、长、短，上游测站为长、短、短，河口诊所为短、短、长。',
      hint:()=> '一格是短脉冲，三格是长脉冲。观察纸带凸起的宽度。',
      error:v=>v===1?'测站呼号以长脉冲起头，来信第一段只有一格。':'诊所的长脉冲在末尾。再看一次来信里最宽的位置。',
      correct:v=>v===0, draw:tune
    },
    prime: {
      title:'引水槽液位台', serial:'PMP / 07', action:'合上泵闸', start:2,
      note:'闸尺拓印上还留着红漆。你在河口量过，真实起泵水位比旧红线低四寸。',
      min:0, max:12, label:'手动引水阀', minus:'放水一寸', plus:'注水一寸',
      reading:v=>v+' 寸',
      describe:v=>'槽体标尺的旧红线在 10 寸，当前水面在 '+v+' 寸。',
      hint:()=> '注水或放水，使水面停在拓印对应的刻度，再合闸。',
      error:v=>v<6?'泵壳里传来空响，水位偏低。继续注水，留出红线下四寸。':'泄水口开始回涌，水位偏高。放一点水，再对闸尺。',
      correct:v=>v===6, draw:pump
    }
  };

  function graphic(canvas) {
    const c = canvas.getContext('2d');
    const box = (x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
    function path(points,color,width=1,fill=false){
      c.beginPath(); c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      if(fill){c.closePath();c.fillStyle=color;c.fill();}
      else{c.strokeStyle=color;c.lineWidth=width;c.lineJoin='miter';c.stroke();}
    }
    function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();}
    function type(x,y,s,color=paper,size=8,align='left'){
      c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
      c.font=`bold ${size}px ui-monospace, monospace`;c.fillText(s,x,y);
    }
    function bezel(x,y,w,h){
      box(x,y,w,h,'#111a17');box(x+1,y+1,w-2,h-2,'#47584a');box(x+2,y+2,w-4,h-4,'#17271f');
      for(let row=y+5;row<y+h-4;row+=3)box(x+3,row,w-6,1,'#1b2c23');
    }
    function base(){
      box(0,0,320,118,'#27332b');
      for(let y=3;y<118;y+=4)for(let x=(y*13)%11;x<320;x+=17){box(x,y,(x*y)%5+1,1,'#2c382e');}
      box(0,0,320,1,'#66715e');box(0,117,320,1,'#162019');
      for(const x of [5,314])for(const y of [5,112]){
        circle(x,y,2.6,'#172019');circle(x-.4,y-.6,1.8,'#74806b');path([x-1,y+1,x+1,y-1],'#394535');
      }
    }
    base();return {box,path,circle,type,bezel};
  }

  function radio(g,v){
    const {box,path,circle,type,bezel}=g;
    bezel(13,9,201,67);
    for(let x=22;x<209;x+=12)path([x,14,x,71],'#304539',.6);
    for(let y=20;y<71;y+=11)path([18,y,209,y],'#304539',.6);
    const points=[];const separation=Math.abs(v-7);
    for(let x=18;x<=209;x++){
      const a=x-18;
      const doubleTap=24*Math.exp(-((a-70)**2)/36)+20*Math.exp(-((a-111)**2)/36);
      const staticWave=(Math.sin(a*2.3+v)*3+Math.sin(a*.76)*2+Math.sin(a*.31)*4)*Math.min(1,separation/3);
      points.push(x,48-doubleTap*Math.max(0,1-separation*.23)+staticWave+Math.sin(a*.4)*.8);
    }
    path(points,'#3d5e48',3.2);path(points,'#a3c896',1.4);
    type(20,19,'RX',green,7);type(205,65,'~',dim,9,'right');
    const at=i=>22+i*15;
    box(16,85,194,4,'#131d18');box(17,85,192,1,metal);
    for(let i=0;i<=12;i++){
      const x=at(i);box(x,83,1,i%2===0?10:7,i%2===0?pale:metal);
      if(i%2===0)type(x,101,(6.8+i*.02).toFixed(2),i===4||i===10?amber:pale,6.5,'center');
    }
    path([at(4),85,at(4),79,at(10),79,at(10),85],amber,1.4);
    path([at(v)-3,73,at(v)+3,73,at(v),78],rust,1,true);
    const cx=265,cy=56;
    circle(cx+1,cy+3,35,'#18221b');circle(cx,cy,35,'#556453');circle(cx,cy,33,'#202c24');
    for(let i=0;i<=24;i++){
      const a=(135+i*11.25)*Math.PI/180;
      path([cx+Math.cos(a)*28,cy+Math.sin(a)*28,cx+Math.cos(a)*32,cy+Math.sin(a)*32],i%2?pale:amber,1);
    }
    circle(cx+1,cy+1,24,'#111b16');circle(cx,cy,23,'#536153');circle(cx,cy,20,'#34463c');circle(cx,cy,15,'#3d5042');
    const ang=(135+v*22.5)*Math.PI/180;
    path([cx+Math.cos(ang)*9,cy+Math.sin(ang)*9,cx+Math.cos(ang)*22,cy+Math.sin(ang)*22],amber,3);
    type(cx,99,jobs.radio.reading(v),amber,8,'center');
  }

  function compare(g,v) {
    const {box,path,circle,type,bezel}=g;
    bezel(12,8,296,101);
    const top=29, step=6.4, base=top+10*step;
    const y=n=>Math.round(top+n*step);
    const samples=[{x:91,id:'01',levels:[4,8]},{x:157,id:'02',levels:[4,8]},{x:239,id:'0'+(v+3),levels:jobs.compare.profiles[v]}];
    for(let n=0;n<=10;n++){
      type(31,y(n),String(n),n%2?dim:pale,6,'right');box(35,y(n),n%2?4:7,1,dim);
      if(n%2===0)for(let x=44;x<282;x+=8)box(x,y(n),3,1,n===4||n===8?'#ad9964':'#394c3d');
    }
    for(const [index,sample] of samples.entries()){
      const {x,id,levels}=sample;
      type(x,19,id,index===2?amber:pale,8,'center');
      box(x-17,25,34,3,'#6d8373');box(x-19,24,38,1,pale);
      path([x-16,28,x-16,91,x-12,97,x+12,97,x+16,91,x+16,28],'#809484',1.5);
      path([x-14,36,x+14,36,x+14,90,x+10,95,x-10,95,x-14,90],index===1?'#3c4d37':'#304d42',1,true);
      box(x-14,36,28,1,index===1?'#758568':'#709784');
      if(index===1){
        for(const dx of [-8,0,6])path([x+dx-3,37,x+dx+1,50,x+dx-2,63,x+dx+3,78,x+dx,91],'#8e9466',1.5);
      }
      for(const [i,n] of levels.entries()){
        const level=y(n);
        path([x-14,level-1,x-7,level,x,level-1,x+7,level+1,x+14,level,x+14,level+3,x-14,level+3],i?'#a49b77':'#98a396',1,true);
        box(x-11,level,8,1,i?paper:pale);
      }
      box(x-13,30,1,55,'#819486');box(x+12,33,1,12,'#627668');
      circle(x+3,base,1.2,dim);
    }
    path([200,26,200,98],metal,1);type(251,104,'ARCHIVE',amber,5.5,'center');
  }

  function tune(g,v){
    const {box,path,circle,type,bezel}=g;
    bezel(13,10,294,96);
    // Paper feed with a 1-cell / 3-cell pulse width and registration grid.
    box(45,24,243,68,'#a59d79');box(47,25,240,64,'#c6bd96');
    for(let y=31;y<89;y+=8)box(47,y,240,1,'#b7ad88');
    for(let x=54;x<286;x+=12)box(x,25,1,64,'#b1a783');
    for(let x=53;x<283;x+=12){box(x,27,3,2,'#716e56');box(x,83,3,2,'#716e56');}
    const trace=[48,66,71,66,71,46,83,46,83,66,107,66,107,46,143,46,143,66,167,66,167,46,179,46,179,66,285,66];
    path(trace,'#514933',2);path([48,66,71,66,71,46,83,46], '#75553b',1);
    type(279,36,'RX / 17', '#5e5945',7,'right');
    circle(31,56,10,'#101c16');circle(31,56,8,metal);circle(31,56,5,'#34443a');circle(31,56,1.5,pale);
    box(205,74,71,3,'#a99f7b');
    type(50,99,'1 DIV / UNIT',dim,6);type(286,99,'TX 0'+(v+1),amber,7,'right');
  }

  function pump(g,v){
    const {box,path,circle,type,bezel}=g;
    bezel(12,8,296,100);
    const bottom=90, top=18, y=bottom-v*6;
    // A transparent sight glass on the priming tank; the red witness mark stays fixed.
    box(51,top,113,73,'#354a3e');box(57,top+1,101,71,'#283c33');
    if(v){box(57,y,101,bottom-y,'#496e62');box(57,y,101,2,'#96bb9d');
      for(let row=y+6;row<bottom;row+=8){for(let x=59+(row%12);x<151;x+=17)box(x,row,6,1,'#577e6d');}
    }
    box(49,top-2,118,3,metal);box(49,bottom,118,4,metal);box(53,top+2,2,66,'#8a9b86');box(159,top,3,73,'#788875');
    for(let i=0;i<=12;i++){
      const sy=bottom-i*6;box(35,sy,i%2?6:12,1,i%2?metal:pale);
      if(i%2===0)type(31,sy,String(i),pale,6.5,'right');
    }
    const redY=bottom-60;
    for(let x=45;x<174;x+=6)box(x,redY,4,2,rust);
    path([171,redY,176,redY-3,176,redY+3],rust,1,true);
    // Cast outlet, wheel, and an analog head gauge share the same scale state.
    path([164,83,196,83,196,67,246,67,246,76,277,76], '#132219',10);
    path([164,82,195,82,195,66,246,66,246,75,277,75], '#63796a',6);
    path([166,80,193,80,193,64,245,64], '#8e9c85',1);
    box(184,63,5,8,'#495b4e');box(224,61,5,9,'#34473a');
    circle(210,66,13,'#17251c');circle(210,65,11, '#925e40');circle(210,65,8,'#2e4135');
    const offset=v*Math.PI/8;
    for(let i=0;i<3;i++){const a=offset+i*Math.PI/3;path([210-Math.cos(a)*9,65-Math.sin(a)*9,210+Math.cos(a)*9,65+Math.sin(a)*9],rust,2);}
    circle(210,65,2.8,paper);
    circle(251,42,20,'#1e2b22');circle(251,41,19,'#697665');circle(251,41,16,'#b4af88');
    for(let i=0;i<=6;i++){const a=(165+i*35)*Math.PI/180;path([251+Math.cos(a)*12,41+Math.sin(a)*12,251+Math.cos(a)*14,41+Math.sin(a)*14],'#4a5141');}
    const a=(165+v*17.5)*Math.PI/180;path([251,41,251+Math.cos(a)*12,41+Math.sin(a)*12],'#8e4c37',2);
    circle(251,41,2,'#444c3c');type(251,50,'H',dark,5,'center');
    type(300,98,'P / 07',dim,6,'right');
  }

  const styles = `
    .ash-instrument {display:block; box-sizing:border-box; width:100%; min-width:0; color:#e8e7d6; font:14px/1.55 system-ui,"Noto Sans CJK SC",sans-serif; text-align:left;}
    .ash-instrument * {box-sizing:border-box;}
    .ash-instrument .ai-note {margin:0 0 11px; color:#dddcc9; font:inherit;}
    .ash-instrument .ai-case {margin:0; border:1px solid #717867; background:#2d382f; box-shadow:0 2px 0 #151c17;}
    .ash-instrument .ai-plate {display:flex; gap:10px; align-items:center; justify-content:space-between; padding:6px 12px; background:#343e32; border-bottom:1px solid #151e18; line-height:1.4;}
    .ash-instrument .ai-name {font-size:13px; letter-spacing:.06em; font-weight:750; color:#e1dfc7;}
    .ash-instrument .ai-serial {font:700 10px ui-monospace,monospace; color:#d4b67d; letter-spacing:1px;}
    .ash-instrument canvas {display:block; width:100%; height:auto; aspect-ratio:320/118; background:#27332b;}
    .ash-instrument canvas.ai-operable {cursor:crosshair; touch-action:none;}
    .ash-instrument .ai-caption {border-top:1px solid #475446; padding:5px 11px; background:#263127; color:#c3cbb6; font-size:11px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:3px 14px;}
    .ash-instrument .ai-control {margin:12px 0 8px; display:grid; gap:5px; min-width:0;}
    .ash-instrument .ai-control-label {display:flex; align-items:baseline; justify-content:space-between; gap:8px; color:#e4e1c8; font-size:12px; font-weight:700;}
    .ash-instrument .ai-value {font:700 13px ui-monospace,monospace; color:#efc383;}
    .ash-instrument .ai-adjust {display:grid;grid-template-columns:40px 1fr 40px;align-items:center;gap:12px;}
    .ash-instrument button {position:static; display:inline-flex; align-items:center; justify-content:center; gap:7px; border:1px solid #6b7967; border-radius:1px; padding:6px 10px; margin:0; font:600 13px/1.45 system-ui,"Noto Sans CJK SC",sans-serif; letter-spacing:0; color:#e0e2ce; background:#344135; cursor:pointer; min-height:36px; min-width:0; white-space:normal; touch-action:manipulation;}
    .ash-instrument button:hover:not(:disabled) {border-color:#dcc18b; background:#46503e;}
    .ash-instrument button:focus-visible, .ash-instrument input:focus-visible {outline:2px solid #f1cb89; outline-offset:2px;}
    .ash-instrument button:disabled {opacity:.5;cursor:default;}
    .ash-instrument .ai-adjust button {font:600 21px/1 ui-monospace,monospace; min-height:36px; padding:2px;}
    .ash-instrument input[type=range] {width:100%; height:30px; margin:0; accent-color:#e4b875; cursor:pointer;}
    .ash-instrument .ai-choices {display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px;}
    .ash-instrument .ai-choices button {flex-direction:column; gap:4px; padding:6px 3px;}
    .ash-instrument .ai-choices button[aria-pressed=true] {border-color:#e7bd7a; background:#4b4730; color:#ffdda1; box-shadow:inset 0 -2px #c4995e;}
    .ash-instrument .ai-pulses {height:6px; display:flex; gap:3px; align-items:center; color:inherit;}
    .ash-instrument .ai-pulses i {display:block; height:4px; background:currentColor;}
    .ash-instrument .ai-feedback {margin:8px 0; min-height:1.55em; color:#bdccba; font-size:12px; line-height:1.5;}
    .ash-instrument .ai-feedback[data-state=error] {color:#f1ad83;}
    .ash-instrument .ai-feedback[data-state=success] {color:#c3dfa6;}
    .ash-instrument .ai-footer {display:flex; gap:8px; flex-wrap:wrap; margin:0;}
    .ash-instrument .ai-submit {background:#ddb476; color:#232a20; border-color:#edcb91;}
    .ash-instrument .ai-submit:hover:not(:disabled) {background:#eac58a;}
    @media (max-width:420px){.ash-instrument .ai-caption {font-size:10px; gap:2px 8px;} .ash-instrument .ai-choices button {min-height:38px; font-size:12px;} .ash-instrument .ai-note {font-size:13px;}}
  `;

  const captions = {
    radio:['铜丝两端　6.88 / 7.00 MHz','左 · 示波窗　右 · 手动旋钮'],
    compare:['01　泉眼瓶','02　芦根切片','03—05　旧记录夹'],
    tune:['接收纸带 · 从左向右读','1 格　短脉冲　/　3 格　长脉冲'],
    prime:['左 · 引水槽闸尺（寸）','红色虚线 · 旧河床刻度']
  };

  function resolve(id) {return ids.get(id) || (Object.hasOwn(jobs,id)?id:null);}

  function mount(container,actionId,onSuccess,onCancel){
    const key=resolve(actionId);
    if(!key)throw new RangeError(`Unknown instrument: ${actionId}`);
    const job=jobs[key];
    sessions.get(container)?.();
    const events=new AbortController();
    let value=job.start, closed=false, pointer=null;
    const root=document.createElement('section');
    root.className='ash-instrument';
    root.setAttribute('aria-label',job.title);
    const style=document.createElement('style');style.textContent=styles;
    root.append(style);
    function elem(tag,cls,parent,text){
      const node=document.createElement(tag);
      if(cls)node.className=cls;
      if(text!==undefined)node.textContent=text;
      parent.append(node);
      return node;
    }
    function button(parent,title,fn,cls){
      const node=elem('button',cls,parent,title);node.type='button';
      node.addEventListener('click',fn,{signal:events.signal});return node;
    }
    elem('div','ai-note',root,job.note);
    const instrument=elem('figure','ai-case',root);
    const plate=elem('div','ai-plate',instrument);
    elem('strong','ai-name',plate,job.title);elem('span','ai-serial',plate,job.serial);
    const canvas=elem('canvas','',instrument);
    canvas.width=640;canvas.height=236;canvas.setAttribute('role','img');
    const ctx=canvas.getContext('2d');ctx.scale(2,2);
    const legend=elem('figcaption','ai-caption',instrument);
    for(const label of captions[key])elem('span','',legend,label);
    const controls=elem('div','ai-control',root);
    const heading=elem('div','ai-control-label',controls,job.label);
    const choices=[];
    let readout,slide,minus,plus;
    if(job.choices){
      const group=elem('div','ai-choices',controls);
      group.setAttribute('role','group');group.setAttribute('aria-label',job.label);
      for(const [i,name] of job.choices.entries()){
        const choice=button(group,name,()=>setValue(i));
        choices.push(choice);
        if(job.patterns){
          const marks=elem('span','ai-pulses',choice);marks.setAttribute('aria-hidden','true');
          for(const n of job.patterns[i])elem('i','',marks).style.width=(n*5)+'px';
          choice.setAttribute('aria-label',name+'，'+job.patterns[i].map(n=>n===1?'短':'长').join('、'));
        }
        choice.addEventListener('keydown',e=>{
          const delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:['ArrowRight','ArrowDown'].includes(e.key)?1:0;
          if(!delta)return;
          e.preventDefault();e.stopPropagation();
          const next=(i+delta+job.choices.length)%job.choices.length;
          setValue(next);choices[next].focus();
        },{signal:events.signal});
      }
    }else{
      readout=elem('output','ai-value',heading);
      const group=elem('div','ai-adjust',controls);
      minus=button(group,'−',()=>setValue(value-1));minus.setAttribute('aria-label',job.minus);
      slide=elem('input','',group);slide.type='range';slide.min=job.min;slide.max=job.max;slide.step=1;
      slide.setAttribute('aria-label',job.label);
      slide.addEventListener('input',()=>setValue(Number(slide.value)),{signal:events.signal});
      plus=button(group,'+',()=>setValue(value+1));plus.setAttribute('aria-label',job.plus);
      canvas.className='ai-operable';
      function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*320/r.width,(e.clientY-r.top)*118/r.height];}
      function position(mode,x,y){
        if(mode==='tank')return (90-y)/6;
        if(mode==='scale')return (x-22)/15;
        const dx=x-265,dy=y-56;
        if(Math.hypot(dx,dy)<5)return value;
        const degrees=(Math.atan2(dy,dx)*180/Math.PI-135+360)%360;
        return degrees>315?0:degrees/22.5;
      }
      canvas.addEventListener('pointerdown',e=>{
        const [x,y]=point(e);
        const mode=key==='prime'&&x>=27&&x<=175?'tank':key==='radio'&&x>=218?'dial':key==='radio'&&y>=72&&x<=211?'scale':null;
        if(!mode||pointer||closed)return;
        e.preventDefault();pointer={id:e.pointerId,mode};canvas.setPointerCapture(e.pointerId);
        setValue(Math.round(position(mode,x,y)));
      },{signal:events.signal});
      canvas.addEventListener('pointermove',e=>{
        if(!pointer||pointer.id!==e.pointerId)return;
        const [x,y]=point(e);setValue(Math.round(position(pointer.mode,x,y)));
      },{signal:events.signal});
      canvas.addEventListener('lostpointercapture',()=>{pointer=null;},{signal:events.signal});
    }
    const feedback=elem('div','ai-feedback',root);
    feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
    const footer=elem('div','ai-footer',root);
    button(footer,job.action,()=>{
      if(closed)return;
      if(!job.correct(value)){
        feedback.dataset.state='error';feedback.textContent=job.error(value);return;
      }
      feedback.dataset.state='success';feedback.textContent='操作完成。';
      finish(onSuccess);
    },'ai-submit');
    button(footer,'放下仪器',()=>finish(onCancel));
    function setValue(next){
      if(closed)return;
      value=job.choices?next:Math.max(job.min,Math.min(job.max,next));
      if(slide){
        slide.value=String(value);slide.setAttribute('aria-valuetext',job.reading(value));readout.value=job.reading(value);
        minus.disabled=value===job.min;plus.disabled=value===job.max;
      }else choices.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===value)));
      canvas.setAttribute('aria-label',job.describe(value));
      job.draw(graphic(canvas),value);
      feedback.dataset.state='';feedback.textContent=job.hint(value);
    }
    function finish(callback){
      if(closed)return;
      closed=true;events.abort();
      root.querySelectorAll('input,button').forEach(el=>{el.disabled=true;});
      if(typeof callback==='function')callback();
    }
    function cleanup(){
      closed=true;events.abort();root.remove();
      if(sessions.get(container)===cleanup)sessions.delete(container);
    }
    container.replaceChildren(root);sessions.set(container,cleanup);setValue(value);
    return cleanup;
  }

  globalThis.Instruments={has:id=>Boolean(resolve(id)),mount};
})();
