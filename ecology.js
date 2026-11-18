// 灰潮 · 河岸五地巡护档案
(() => {
  'use strict';

  const day = 1440;
  const clamp = (v, low = 0, high = 100) => Math.min(high, Math.max(low, v));
  const ids = ['basin', 'coast', 'kiln', 'forest', 'rail'];
  const names = {basin: '河口盆地', coast: '盐镜海堤', kiln: '赤陶窑场', forest: '蓝杉雨林', rail: '断轨高原'};
  const sites = {
    coast1: '潮尺码头', coast2: '晒盐棚', coast3: '骸船湾', coast4: '淡水风车', coast5: '雾角灯台',
    kiln1: '窑门岗', kiln2: '沉釉池', kiln3: '连拱烧窑', kiln4: '煤车栈台', kiln5: '红土水槽',
    forest1: '守林篷', forest2: '镜潭', forest3: '菌木苗圃', forest4: '悬索桥', forest5: '山泉祠',
    rail1: '高地车站', rail2: '道岔楼', rail3: '废车编组场', rail4: '风切峡桥', rail5: '山口信号塔'
  };
  const placeNames = {...sites, camp: '营火营地', spring: '渗水井', grove: '芦苇湾'};
  const regionOf = site => Object.hasOwn(sites, site) ? site.slice(0, -1) : 'basin';
  const fields = ['water','salinity','pollution','soil','plants','food','prey','predators'];
  const base = {
    basin: [63,19,46,53,54,50,42,21], coast: [57,73,29,38,42,48,48,29],
    kiln: [36,21,66,31,29,34,33,17], forest: [77,6,19,79,83,76,69,42], rail: [33,12,34,40,36,37,43,25]
  };
  const terrain = {
    basin:'芦根拦下泥沙，草籽和水虫养活秧鸡，岸上的黄鼬循着它们留下的气味走。',
    coast:'海水来去两次，盐留在盐角草脚下。退潮露出的泥面先归小蟹，再归涉禽。',
    kiln:'红土蓄热快，雨水会把旧釉带进沟里。沉淀池留下的清水决定苔床能养多少虫。',
    forest:'杉冠截住山雨，腐木留住水。落果喂饱小兽，林鸮跟着它们来到桥边。',
    rail:'风把薄土从轨枕间吹走。背风坡里，草籽养田鼠，红隼在桥腹等待。'
  };
  const weatherCycles = {
    basin: '低云 薄雾 晴朗 干热 薄雾 小雨 低云 灰风 小雨 晴朗 薄雾 低云',
    coast: '低云 薄雾 晴朗 灰风 小雨 薄雾 低云 晴朗 小雨 低云 灰风 薄雾',
    kiln: '低云 晴朗 干热 灰风 晴朗 小雨 低云 干热 灰风 晴朗 小雨 薄雾',
    forest: '薄雾 薄雾 小雨 低云 小雨 晴朗 低云 薄雾 小雨 晴朗 低云 薄雾',
    rail: '灰风 晴朗 低云 干热 灰风 小雨 薄雾 晴朗 灰风 低云 小雨 晴朗'
  };
  for (const id of ids) weatherCycles[id] = weatherCycles[id].split(' ');
  const seasons = ['平水期','少雨期','回雨期'];
  const seasonAt = clock => seasons[Math.floor(clock / (3 * day)) % seasons.length];
  function weatherAt(r,clock) {
    const weather = weatherCycles[r][Math.floor(clock / 360) % 12];
    const season = seasonAt(clock);
    if (season === '少雨期' && weather === '小雨') return r === 'kiln' || r === 'rail' ? '干热' : '晴朗';
    if (season === '回雨期' && (weather === '干热' || weather === '低云')) return '小雨';
    return weather;
  }
  function tides(r, clock) {
    const phase = ((clock + (r === 'basin' ? 72 : 0)) % 745) / 745 * 2 * Math.PI;
    const tideLevel = Math.round(50 + 48 * Math.sin(phase));
    const marine = r === 'coast' || r === 'basin';
    const tide = !marine ? '内陆无潮' : tideLevel > 83 ? '高潮' : tideLevel < 17 ? '低潮' : Math.cos(phase) > 0 ? '涨潮' : '落潮';
    return {tide, tideLevel: marine ? tideLevel : 0};
  }

  // The four reports follow people and material evidence across district borders.
  // Each step is committed once, after its time and survival costs have been paid.
  const stories = {
    coast: {title: '替船留一盏灯', description: '阿阮每天把盐堤的灯转向无人浅湾。她要找的那条船，在铁道的旧票册里也留过名字。', result: '风车恢复淡水冲洗，盐堤盐分的长期平衡降低，灯台开始给渡船报潮。', steps: [
      ['coast1','抄下反写的潮数','把潮尺旁的小字拓到纸上。第一行从右往左：那是船上的人隔着水面写给岸上看的。阿阮收起纸，叫你找一口从不结盐的锅。'],
      ['coast2','寻找没有盐霜的锅','棚里十三口锅，最后一口装着旧船票。票面上有个缺了角的燕子章，船名被雨泡淡，只剩一个「梨」字。'],
      ['coast3','辨认船肋的燕印','你翻过搁浅的舢板，在船肋内侧找到同一枚燕印。船底没有破洞，缆绳却被整齐收起。船上的人当年自己上了岸。'],
      ['rail2','翻验避风调车簿','道岔员在一张货票背后记着：「梨花渡全员上车，灯工留在海堤。」阿阮终于知道母亲那晚等的是谁。夹页还写着风车轴承的存放处。'],
      ['coast4','给咸住的风车复位','你按图找回备用轴瓦。第一圈水带着盐，第二圈已经能冲掉灯镜上的白翳。阿阮用袖口把玻璃擦亮。'],
      ['coast5','调亮返航的侧灯','灯原先只照远海。阿阮转出第二道窄光，正好照到小船回家的浅沟。「我妈留灯那晚，岸上也该有人回一盏。」雾中传来两短一长的回应。']
    ]},
    kiln: {title: '青釉不是天色', description: '窑门的木牌还写着「雨后天青」。守门师傅却说，池边的蛙声已经三年没有回来。', result: '窑场开始分流沉釉水，污染输入永久下降，下游河岸也少了一股灰浆。', steps: [
      ['kiln1','听守门人认蛙','老邵让你闭眼。水槽那头每隔一阵就响一声，他说那是滴水，不是蛙。关窑前最吵的那池子，如今连水纹都很少。'],
      ['kiln2','分开池底两层泥','竹铲提起了青灰和红褐两层细泥。旧画册把它们都叫好泥，池边的草却只在红褐的那头长根。你把两层的界线标在池壁。'],
      ['forest3','对照苗圃的试土盘','护林人把两只旧陶盘摆到苗床前。一只铺着窑场筛过的红土，发出细绿；另一只仍是空盘。她教你沿旧陶管的白垢找到漏口。'],
      ['kiln3','追查拱窑后面的漏管','你掀开拱后的一块空心砖。釉水管和雨水管早就碰在一起，工人曾用一只破碗接漏。碗底是个孩子描的蓝太阳。'],
      ['kiln4','将旧滤匣推回水路','栈台积灰下面还有一节铺好轮轨的沉淀匣。你和老邵把它推过最后一道弯，车轮在静下来的窑里响了很久。'],
      ['kiln5','给两道水槽分流','清水从高槽流走，带釉的水落进低池。老邵在槽边坐到天黑，先听到的还是滴水声。这回另有一声短促的应答，从草根下面传来。']
    ]},
    forest: {title: '一座桥的树龄', description: '巡林簿上有三十七棵树，山坡上只有三十六棵。守林人保留着多出来的那一块树牌。', result: '苗圃保住了母树的根系，活土拦住山雨，森林与下游的旱季失水减缓。', steps: [
      ['forest1','领取第三十七块树牌','木牌的孔磨得很长。守林人说树上年年换绳，这块却十几年没有挂过。「你把它带到听得见桥响的地方。」'],
      ['forest2','在镜潭比对根纹','潭倒映两棵杉，水下却只有一丛根。你摸到一道旧绳结，顺着它找见被泥盖住的引水口。口沿嵌着旧窑场的红陶片。'],
      ['kiln5','补齐陶管上的圃号','你把纸贴到红土槽底，拓出「北圃七行」。看槽的工人记得，旧苗圃每年都来领一段陶套管，护着运苗车上的活根。'],
      ['forest3','认下母根抽出的新芽','苗圃第七行不是栽下的。幼杉在一条弯线上冒头，弯线一直通到悬索桥头。守林人蹲下，把其中一片针叶夹回巡林簿。'],
      ['forest4','给桥头根系让出雨路','桥板下塞着防涨水的旧木条。挪开它们，山雨便能重新渗进贴坡的根沟。第三十七棵树当年被做成桥板，根却一直活着。'],
      ['forest5','将树牌挂回泉边','你没把名牌钉上桥板，而是用一截松绳挂在幼杉上。守林人在名册那一行划掉「缺」，写了「新梢三寸」。']
    ]},
    rail: {title: '没有终点的车票', description: '车站收发室叠着一沓只盖了一半章的车票。最后那班货车的去向，要从海湾的一条缆绳问起。', result: '山线驿路接回四地，野外作业的轮换时间缩短，巡护人能更早拿到下一批物资。', steps: [
      ['rail1','领取未销的末班票','售票窗后挂着一只布手套，掌心夹着半张票。终点栏空白，背面却挤着十几种字迹，每个人都写了一个「到」。'],
      ['rail2','逐格核对道岔记录','末班车先往北，再退回南线，最后却停在原来的轨道旁。道岔员没有抄错，他在等从海堤上来的乘客。'],
      ['coast3','从绳眼读出泊位号','搁浅船的缆绳打的是铁路工人才用的活套。你解开后才看见里面的铝牌：「三号篷车」。湾里的人把最后一班车当成了家。'],
      ['rail3','打开三号篷车的行李架','篷车里还挂着五排碗钩。孩子在最下面那排画了一座桥，两端都画了灯。车上人留下的工具正好能装回峡桥风标。'],
      ['rail4','扶正横风标尺','你把松动的风标扶回垂直。峡口的两面旗第一次同时朝东，高处的人终于能知道什么时候可以推着物资下坡。'],
      ['rail5','补发最后一班平安信','信号塔给四个方向各发一声钟。回复里有人叫出当年车上的小名。你在空白的终点栏写下「已到」，把那张票留在窗口。']
    ]}
  };

  // Yield and disturbance are paired. Vigorous food webs improve edible harvests.
  const work = {
    coast1: ['打捞漂木上的旧接环','拆下漂木上的旧接环，保留贝群附着的木面。','scrap',1,{pollution:-1},120],
    coast2: ['清出盐棚截雨沟','把盐粒扫回晒盘，接一壶棚顶净水。淡水顺着边沟淋过盐地。','water',1,{salinity:-3,water:1},180],
    coast3: ['理开缠在船肋的旧绳','拆下松落的绳头。退潮后，螃蟹能穿过原先被堵住的水路。','fiber',2,{prey:1,pollution:-1},140],
    coast4: ['转起淡水风车','将背风的叶片转向风口，取一壶储存的净水，余水冲淡浅沟。','water',1,{water:2,salinity:-4},160],
    coast5: ['照看灯台的滨草苗','灯台盆栽留出嫩苗，你取走一束老茎，把幼株移回滩边。','fiber',1,{plants:3,soil:2},145],
    kiln1: ['收拢散落的陶管接头','把沟边的碎铁与陶片分开，找出一只尚好的接头。','scrap',1,{pollution:-1},110],
    kiln2: ['清疏沉釉池的浅格','把堵在格栅上的沉泥收进旧陶盆，让清水越过高槽。','raw',2,{pollution:-5,water:2},160],
    kiln3: ['整理窑后的透水砖床','回收一只连接环，用透水的碎砖盖住裸露红土。','scrap',1,{soil:3,water:1},150],
    kiln4: ['收回栈台下的筛网','把积炭扫回防雨棚，拆下两块筛网边条留作零件。','scrap',2,{pollution:-2},180],
    kiln5: ['采收水槽边的薯串','挑出已经成熟的薯串，留住土里细弱的芽。','roots',1,{food:-3,plants:-1},130],
    forest1: ['轮换守林人的山粮','带走今天的口粮，顺手把散在踏道上的种壳扫回林下。','ration',1,{soil:1,food:-1},225],
    forest2: ['取一壶镜潭山泉','绕开新产的蛙卵，从遮阴的进水嘴装满净水。','water',1,{water:-1},100],
    forest3: ['翻护育苗的腐木','取走一小束老韧皮，把湿木轻轻翻回幼苗的迎雨面。','fiber',2,{soil:4,plants:2},140],
    forest4: ['归拢桥脚野果','摘下够得着的果串，把高枝留给林里的山雀。','roots',1,{food:-3,prey:-0.5},125],
    forest5: ['清开泉祠根沟','拾开落叶，只清理泉口，留下坡下蓄水的腐殖层。装满一壶净水。','water',1,{water:2,soil:1},130],
    rail1: ['分领山线驿站干粮','值班箱里留着轮换的口粮，取一份，在木牌上翻过今天的记号。','ration',1,{food:-1},210],
    rail2: ['回收废弃道岔扣件','把折弯的旧扣件拆下，留下朝风的一排挡草板。','scrap',2,{pollution:-1},170],
    rail3: ['打捆篷车外的草秆','收起干秆，再把带种子的穗撒回背风坡。','fiber',2,{soil:1,plants:1},135],
    rail4: ['护住风切坡的草带','把吹落的草皮按回浅沟，取一捧可食块根。坡上多留了一层土。','roots',1,{soil:3,plants:2},150],
    rail5: ['转动塔顶的集露片','把集露片转向阴面，从昨天收好的细管里装一壶水。','water',1,{water:1},165]
  };
  const species = {
    basin: [['荇菜','plants','根茎为浅水动物提供产卵处。'],['黑水鸡','prey','沿芦边取食种子和水虫。'],['黄鼬','predators','沿苇根寻找小兽足迹。']],
    coast: [['盐角草','plants','耐盐肉质茎截留潮泥。'],['招潮蟹','prey','退潮后筛食泥面有机物。'],['白鹭','predators','等低潮的短脚鱼和小蟹。']],
    kiln: [['墙藓','plants','从旧窑缝里蓄住第一层雨水。'],['泽蛙','prey','在沉淀后的浅池取食飞虫。'],['普通翠鸟','predators','清水和充足小鱼会引它停在渠边。']],
    forest: [['蓝杉幼苗','plants','腐木像湿海绵一样护住浅根。'],['赤腹松鼠','prey','留意果实和种子成熟的地方。'],['领角鸮','predators','夜间用短促鸣声联络同伴。']],
    rail: [['针茅','plants','交错的根丝接住飞土和草籽。'],['高原田鼠','prey','在草丛底部开细小的风洞。'],['红隼','predators','停在风里定位活动的田鼠。']]
  };

  // The clue is visible before the event. The field note is revealed only on observation.
  const discoveries = [
    ['basin','camp','tinseed','铁皮里的嫩芽','翻看雨棚边的旧水罐','白天，留心一只总比别处干得慢的旧罐。','罐底只有一指厚的泥，一粒芦籽却把锈皮顶开了。你用指甲在铁皮上划出今天的芽高。',g => g.daylight && g.water > 24],
    ['basin','grove','rings','两圈水纹','顺着芦影低头看','水鸟有食可寻时，水面会同时出现两圈不同大小的纹。','一只成鸟把水虫放在第二圈里。小鸟终于敢离开岸上的脚印，向前游了一点。',g => g.prey > 29],
    ['basin','spring','wellstars','井里的倒星','遮住井口的余光','入夜后，等井壁没有风，留意水下忽明忽暗的点。','你以为是星光，却看见一粒光沿井壁爬上去。那是一只萤，另外几只刚从苔缝里钻出来。',g => g.night && g.weather !== '灰风'],
    ['coast','coast1','leftclaw','向左的旗语','低身看第一排蟹洞','潮尺露出最低两格的时候，泥面会举起一排小旗。','成群招潮蟹把单螯举得很高。只有一只用左螯，没跟着邻居的节奏，反倒第一个等到了同伴。',g => g.tideLevel < 28 && g.prey > 18],
    ['coast','coast2','saltleaf','红盐叶','举起棚脚的肉叶','晴天的盐棚脚下，有叶子把盐收进自己身体里。','叶片迎光几乎透明，红色脉络里裹着细盐。棚后无人浇水的那一排，每一株都向落潮处倾斜。',g => g.daylight && g.salinity > 40],
    ['coast','coast3','barnacle','船壳日历','看船腹最浅的白圈','认过蟹洞的潮线，再来数低水时露出的贝壳圈。','旧船壳上的藤壶一层盖着一层。你将最白的一圈和蟹洞的低潮线叠在一起，空了十年的船也有自己的日历。',(g,f) => f.found.leftclaw && g.tideLevel < 50],
    ['coast','coast4','glassfish','风车下的玻璃鱼','等水翼停在亮处','风车开始冲淡旧沟后，白昼里从水翼影子旁边看。','鱼苗游过叶片投下的窄影，只有眼睛留下两枚墨点。阿阮用手盖住阳光，十几条透明鱼忽然同时显出了轮廓。',(g,f) => f.progress.coast >= 5 && g.daylight],
    ['coast','coast5','foghalo','灯下的第二道月','隔着水滴望向灯圈','修好的侧灯碰上夜雾或雨丝时，多等几息。','灯外还有一道淡白的环。阿阮说海雾把灯借去了一会儿。环里一只夜蛾落到灯罩上，翅边的水滴映着两个月亮。',(g,f) => f.progress.coast === 6 && g.night && ['薄雾','小雨','低云'].includes(g.weather)],
    ['kiln','kiln1','warmprints','温砖脚印','摸一下门槛的背阴面','日头升起后，土温比清晨高出一截的时候摸门砖。','阴面门砖仍有一点温，四枚趾印从砖上转进草里。一只蜥蜴刚把昨天的窑火借去暖了肚皮。',g => g.daylight && g.temperature > 17],
    ['kiln','kiln2','caddis','会走的小窑','看看格栅后的细砂','清过浅格，找会逆着缓流挪动的陶粒。','几颗红砂正在向上游走。石蛾幼虫把砂粒和碎釉粘成一座能带着走的小窑，在石缝里翻了个身。',(g,f) => !!f.worked.kiln2 && g.pollution < 74],
    ['kiln','kiln3','lichen','拱里的地图','用侧光照旧窑缝','光照得到又不会晒干的砖缝，有一张慢慢长大的图。','黄绿地衣沿着砖缝分出五条河汊。你认出烧窑师傅画在门口的河道，半晌才意识到他当年临摹的是它。',g => g.daylight && g.soil > 16],
    ['kiln','kiln4','mudwasp','细腰泥匠','候在废车轮后','温暖的白天，煤车轮缘下面会有泥匠往返。','细腰蜂衔一小团红泥，落在旧车轮内侧。它盖的巢像一串缩小的货罐，每只都留着一个圆门。',g => g.daylight && g.temperature > 21 && g.weather !== '小雨'],
    ['kiln','kiln5','chorus','两岸的蛙声','俯耳听两道槽口','等红土水槽分流，再在天黑时听另一岸。','先是一声，隔着石沿又是一声。两只泽蛙从上下游交替鸣叫。老邵拿着半碗冷粥，在水边一直坐到第三只加入。',(g,f) => f.progress.kiln === 6 && g.night],
    ['forest','forest1','conescale','倒着咬的松塔','翻看木桌下的球果','白天松鼠出门，木桌底下会留下一地鳞片。','两只松塔从相反的方向被啃开。老巡林人辨出一只松鼠习惯抱在左爪，另一只是刚学会剥壳的幼仔。',g => g.daylight && g.food > 35],
    ['forest','forest2','pondvoice','潭中三声','闭眼辨认潭边回声','潮湿的天气里，先闭眼再靠近镜潭。','咚、咚，第三声稍轻。不是落果，是蛙先跳进潭里，水珠又从一片杉针上弹到了另一片。',g => ['薄雾','小雨','低云'].includes(g.weather) && g.water > 42],
    ['forest','forest3','lanternwood','腐木冷灯','用手围住腐木裂口','翻护过腐木，夜里沿湿木的背光面找。','发亮的是木纹，不是露珠。你让眼睛适应了一会儿，千百根真菌细丝在倒木里勾出一条很浅的绿河。',(g,f) => !!f.worked.forest3 && g.night && g.soil > 40],
    ['forest','forest4','owlpocket','桥板下的口袋','沿桥索倾听低声应答','看过被咬过的松塔，再于夜里留心食物充足的林冠。','桥下传来一长两短的呼声。幼鸮缩在索桥尽头的树洞里，等来亲鸟，一团毛茸茸的林子顿时安静下来。',(g,f) => !!f.found.conescale && g.night && g.predators > 15],
    ['forest','forest5','twoneedles','一枝两年','比一比树牌两侧的新针','树牌归位的白天，在水边找两种颜色的针叶。','去年留下的针叶深蓝，今年的新梢几乎是白绿。树牌挂在两簇之间，你在木牌背面添了两道不同的彩线。',(g,f) => f.progress.forest === 6 && g.daylight],
    ['rail','rail1','windowgrass','车窗里的草坡','从候车室窗缝往下看','天亮之后，从空车窗看茅草把种子送进哪一道缝。','草籽钻进了售票窗下的木轨。风一过，几十个白穗向同一侧低了低头，像在等一句迟来的开车铃。',g => g.daylight && g.plants > 17],
    ['rail','rail2','switchmouse','道岔之间','抬起道边一片草帘','平静的清晨或傍晚，拨开草帘只看一眼。','铁轨分成两股，田鼠的小路也在这里一分为二。一支通向草仓，一支通向几个还带着绒毛的小脑袋。',g => (g.hour < 9 || g.hour >= 17) && g.prey > 19],
    ['rail','rail3','wingcase','空车厢里的铠甲','找篷布下最干的一角','整理过篷车草秆，等到白天去看看干燥边角。','一排金龟子蜕壳整齐挂在篷布边缘，背甲被晨光照成铜色。你只取了落在地上的那一枚，把其余的留在原处。',(g,f) => !!f.worked.rail3 && g.daylight],
    ['rail','rail4','kestrel','停在风上的影子','跟着草窝外的影子抬头','先认过道岔旁的鼠路，再到峡桥等一阵有风的白昼。','桥下的田鼠没有抬头，影子却在草上停了很久。红隼迎风振翅，整个峡谷都在动，只有它像被钉在蓝天上。',(g,f) => !!f.found.switchmouse && g.daylight && ['灰风','晴朗','低云'].includes(g.weather)],
    ['rail','rail5','nightflight','信号塔借宿簿','熄掉手灯听夜行翅声','恢复山线之后，夜里到塔脚，留出一块黑暗。','塔顶三声钟后，有翅膀擦过金属横梁。夜迁的雀群在山口稍作停留；你听见一只先飞，余下的才一齐跟上。',(g,f) => f.progress.rail === 6 && g.night]
  ].map(([region,siteId,id,title,verb,hint,text,test]) => ({region,siteId,id,title,verb,hint,text,test}));

  const discoveriesByRegion = Object.fromEntries(ids.map(r => [r, discoveries.filter(d => d.region === r)]));
  function visibleSigns(s, region = s.region) {
    const current = ecologyAt(s, region), signs = Object.create(null);
    for (const d of discoveriesByRegion[current.region]) {
      if (d.test(current, s.field)) signs[d.siteId] = d.id;
    }
    return Object.freeze(signs);
  }

  function fresh() {
    const regions = {};
    for (const r of ids) regions[r] = Object.fromEntries(fields.map((key,i) => [key,base[r][i]]));
    return {regions, progress: {coast:0,kiln:0,forest:0,rail:0}, found:{}, worked:{}, readyAt:{}};
  }
  function restore(raw, clock) {
    const f = fresh();
    if (!raw || typeof raw !== 'object') return f;
    for (const r of ids) for (const key of fields) {
      const v = raw.regions?.[r]?.[key];
      if (Number.isFinite(v)) f.regions[r][key] = clamp(v);
    }
    for (const [r,story] of Object.entries(stories)) {
      const v = raw.progress?.[r];
      if (Number.isFinite(v)) f.progress[r] = Math.floor(clamp(v,0,story.steps.length));
    }
    for (const {id} of discoveries) if (raw.found?.[id] === true) f.found[id] = true;
    for (const id of Object.keys(sites)) {
      if (raw.worked?.[id] === true) f.worked[id] = true;
      for (const key of [id, id + '_pantry']) {
        const v = raw.readyAt?.[key];
        if (Number.isFinite(v)) f.readyAt[key] = clamp(v,0,clock + day);
      }
    }
    return f;
  }

  const tempBase = {basin:17, coast:16, kiln:24, forest:14, rail:11};
  function ecologyAt(s, requested = s.region) {
    const region = ids.includes(requested) ? requested : 'basin';
    const local = {...s.field.regions[region]};
    if (region === 'basin') Object.assign(local,{water:s.eco.water, plants:s.eco.plants,pollution:s.eco.pollution});
    const hour = Math.floor(s.clock % day / 60), daylight = hour >= 6 && hour < 18;
    const weather = weatherAt(region,s.clock);
    const thermal = Math.cos(((s.clock % day / 60) - 15) * Math.PI / 12);
    const temperature = Math.round((tempBase[region] + thermal * (region === 'coast' ? 2.1 : 4.4) +
      (weather === '干热' ? 3 : weather === '小雨' ? -1.8 : 0) + (50 - local.water) * 0.027) * 10) / 10;
    return {...local,region,name:names[region],weather,season:seasonAt(s.clock),hour,daylight,night:hour < 5 || hour >= 19,temperature,
      wildlife: region === 'basin' ? s.eco.wildlife : local.prey * 0.68 + local.predators * 0.32, ...tides(region,s.clock)};
  }

  // Water carries salt and upstream sediment. Moist ground and clean water feed the
  // vegetation, which feeds small animals. Predators respond more slowly than prey.
  function drift(s, minutes) {
    const h = minutes / 60, f = s.field;
    const completed = r => f.progress[r] === stories[r].steps.length;
    const approach = (current,target,rate) => clamp(current + (target - current) * (1 - Math.exp(-rate*h)));
    for (const r of ids) {
      const state = f.regions[r], native = base[r], g = ecologyAt(s,r);
      const rain = g.weather === '小雨', dry = g.weather === '干热' || g.weather === '灰风';
      const catchment = completed('forest') && ['forest','basin'].includes(r);
      const sediment = completed('kiln') && ['kiln','coast','basin'].includes(r);
      const coast = r === 'coast';
      const river = r === 'basin';
      const humid = (rain ? 30 : dry ? -16 : 0) + (g.season === '少雨期' ? -12 : g.season === '回雨期' ? 9 : 0);
      const flush = coast && completed('coast') ? 18 : 0;
      if (river) {
        if (catchment) s.eco.water = clamp(s.eco.water + .13*h);
        if (sediment) s.eco.pollution = clamp(s.eco.pollution - .12*h);
        state.water = s.eco.water; state.pollution = s.eco.pollution; state.plants = s.eco.plants;
      } else {
        state.water = approach(state.water,native[0]+humid+(catchment ? 10 : 0)+(coast ? (g.tideLevel-50)*.13 : 0),.052);
        const runoff = coast ? (f.regions.kiln.pollution - base.kiln[2]) * .15 : 0;
        state.pollution = approach(state.pollution,native[2]+runoff+(rain ? -8 : dry ? 4 : 0)-(sediment ? 19 : 0),.028);
      }
      state.salinity = approach(state.salinity,native[1] + (coast ? (g.tideLevel-50)*.23 : 0)
        + (native[0]-state.water)*.26 - (rain ? 8 : 0) - flush,.072);
      state.soil = approach(state.soil,native[3] + (state.water-native[0])*.48 + (native[2]-state.pollution)*.22 +
        (state.plants-native[4])*.17 + (catchment ? 9 : 0),.044);
      if (!river) state.plants = approach(state.plants,native[4]+(state.soil-native[3])*.75 +
        (native[2]-state.pollution)*.3 + (native[1]-state.salinity)*.13,.034);
      state.food = approach(state.food,native[5]+(state.plants-native[4])*.78+(state.water-native[0])*.14-
        (state.prey-native[6])*.17,.058);
      state.prey = approach(state.prey,native[6]+(state.food-native[5])*.69+(native[2]-state.pollution)*.19-
        (state.predators-native[7])*.23,.038);
      state.predators = approach(state.predators,native[7]+(state.prey-native[6])*.74+
        (state.plants-native[4])*.11,.024);
    }
  }

  const requisites = {
    exp_coast_4: {work:'coast4',item:'scrap',source:'coast1',material:'旧接环'},
    exp_kiln_1: {work:'kiln2'},
    exp_kiln_2: {item:'raw',source:'kiln2',material:'一份沉釉水样'},
    exp_forest_3: {work:'forest3'},
    exp_rail_3: {work:'rail3'},
    exp_rail_4: {item:'fiber',source:'rail3',material:'一束绳纤维'}
  };
  function preparation(s, actionId) {
    const req = requisites[actionId];
    if (req?.work && !s.field.worked[req.work]) {
      return {site:req.work,text:'先到'+sites[req.work]+'，'+work[req.work][0]+'。'};
    }
    if (req?.item && !s.bag[req.item]) {
      return {site:req.source,text:'需带上'+req.material+'。可在'+sites[req.source]+'进行野外作业取得。'};
    }
    return null;
  }
  function expedition(s, r) {
    const story = stories[r], count = s.field.progress[r], next = story.steps[count];
    const steps = story.steps.map(([siteId,name],i) => ({
      text: placeNames[siteId] + ' · ' + name, done:i<count, siteId, region:regionOf(siteId)
    }));
    const actionId = next ? 'exp_' + r + '_' + count : null;
    const prep = preparation(s,actionId);
    const targetId = prep?.site || next?.[0] || null;
    if (prep) steps.splice(count,0,{text:prep.text,done:false,siteId:prep.site,region:regionOf(prep.site)});
    return {id:r,title:story.title,description:next ? story.description + (prep ? ' ' + prep.text : '') : story.result,done:!next,
      targetId,targetRegion:targetId ? regionOf(targetId) : r, actionId:prep ? 'work_'+prep.site : actionId,
      progress:count,total:story.steps.length,steps};
  }
  const gauges = [
    ['water','可用水量','%','降雨补进浅层水库，干热和风使岸土失水。'],
    ['temperature','水温','℃','午后升温，水量大的地方昼夜温差较小。'],
    ['salinity','含盐指数','%','盐潮与蒸发提高盐分，淡水能冲开盐壳。'],
    ['pollution','污染负荷','%','雨水冲洗表层，窑场的上游沉积还会向下游传递。'],
    ['soil','土壤肥力','%','湿润净土与根系共同留住腐殖质。'],
    ['plants','植被覆盖','%','肥力、清水和适宜盐度决定枝叶能否复生。'],
    ['food','野生食源','%','果实、水虫与种子随植被增加，会被小动物消耗。'],
    ['prey','小动物活动','%','食源增加后才会出现更多鼠、蟹和小鱼。'],
    ['predators','天敌活动','%','红隼、林鸮等依赖充足猎物，回归需要更长时间。']
  ];
  function guide(s, requested = s.region) {
    const g = ecologyAt(s,requested), r = g.region;
    const expeditions = Object.keys(stories).map(id => expedition(s,id)).filter(q =>
      r === 'basin' || q.id === r || (q.progress > 0 && !q.done && q.targetRegion === r));
    const waterNote = g.season === '少雨期' ? ' 连日少雨，浅水退去，盐分渐渐浓缩。' :
      g.season === '回雨期' ? ' 新一轮山雨已到，洼地回水，表土开始蓄湿。' : ' 眼下是平水期，晴雨交替。';
    let summary = terrain[r] + waterNote;
    if (stories[r] && s.field.progress[r] === stories[r].steps.length) summary += stories[r].result;
    return {region:r,name:names[r],summary,season:g.season,tide:g.tide,tideLevel:g.tideLevel,weather:g.weather,
      species:species[r].map(([name,key,description]) => ({name,description,
        status:g[key] > 62 ? '活跃' : g[key] > 32 ? '可寻' : '稀疏'})),
      habitats:gauges.map(([key,name,unit,description]) => ({key,name,unit,description,
        value:key === 'temperature' ? g[key] : Math.round(g[key])})),
      discoveries:discoveriesByRegion[r].map(d => ({id:d.id,title:d.title,siteId:d.siteId,
        region:r,hint:placeNames[d.siteId] + ' · ' + d.hint,found:!!s.field.found[d.id],text:s.field.found[d.id] ? d.text : ''})),
      expeditions};
  }

  function localActions(s, site) {
    const r = regionOf(site), list = [], f = s.field;
    if (r !== s.region) return list;
    const g = ecologyAt(s,r);
    function add(id,name,description,type,minutes,reason = '',extra = {}) {
      if (s.downed) reason = '先接受营地救援';
      list.push({id,name,description,type,minutes,available:!reason,reason,regional:true,...extra});
    }
    if (r !== 'basin') {
      for (const [origin,story] of Object.entries(stories)) {
        const count = f.progress[origin], next = story.steps[count];
        if (next?.[0] !== site) continue;
        const id = 'exp_'+origin+'_'+count;
        const prep = preparation(s,id);
        add(id,next[1],story.title + ' · 第 ' + (count+1) + ' 段线索。' + (prep?.text || ''),
          '地区调查',18 + (count === story.steps.length-1 ? 12 : 0),prep?.text || '',{origin});
      }
      const w = work[site];
      const waiting = key => f.readyAt[key] > s.clock ? '轮换还需 ' + Math.ceil(f.readyAt[key]-s.clock) + ' 分钟' : '';
      add('work_'+site,w[0],w[1],'野外作业',12,waiting(site));
      if (site.endsWith('1')) {
        add('field_rest','在驿站歇脚','借用帆布床歇两小时，恢复体力，等风雨或潮水换向。','生存',120);
        add('field_pantry','领取巡线补给','领取一壶水和一包口粮。驿站每六小时轮换一份。','补给',8,waiting(site+'_pantry'));
      }
    }
    for (const d of discoveries) {
      if (d.siteId === site && !f.found[d.id]) add(d.id,d.verb,d.hint,'自然观察',5,
        d.test(g,f) ? '' : d.hint,{discovery:true});
    }
    return list;
  }
  function apply(s,site,action,record,addItem,items) {
    const f = s.field, r = regionOf(site);
    if (action.origin) {
      const story = stories[action.origin], count = f.progress[action.origin], step = story.steps[count];
      const ingredient = requisites[action.id]?.item;
      if (ingredient) addItem(s,ingredient,-1);
      f.progress[action.origin]++;
      let message = step[2];
      if (f.progress[action.origin] === story.steps.length) message += ' ' + story.result;
      record(s,story.title + ' · ' + step[1],message,'地区调查');
      return message;
    }
    if (action.discovery) {
      const d = discoveries.find(d => d.id === action.id);
      f.found[d.id] = true;
      record(s,d.title,d.text,'自然发现');
      return d.text;
    }
    if (action.id === 'field_rest') {
      s.stats.energy = clamp(s.stats.energy+36); s.stats.health = clamp(s.stats.health+7);
      return '你在驿站睡了两小时，交班的人替你在炉边留了一张凳子。';
    }
    if (action.id === 'field_pantry') {
      addItem(s,'water',1); addItem(s,'ration',1);
      f.readyAt[site+'_pantry'] = s.clock + 360;
      return '取得一壶水和一包口粮。驿站会在六小时后再补一份。';
    }
    const [name,description,item,n,impact,interval] = work[site];
    const bonus = item === 'roots' && f.regions[r].food >= 55 ? 1 : 0;
    addItem(s,item,n+bonus);
    for (const [key,v] of Object.entries(impact)) f.regions[r][key] = clamp(f.regions[r][key]+v);
    f.worked[site] = true;
    f.readyAt[site] = s.clock + interval * (f.progress.rail === stories.rail.steps.length ? .72 : 1);
    const message = description + ' 获得' + items[item].name + ' ×' + (n+bonus) + '。';
    record(s,name,message,'野外作业',false);
    return message;
  }
  globalThis.FieldEcology = {sites,ids,regionOf,fresh,restore,drift,ecologyAt,guide,localActions,apply,weatherAt,visibleSigns};
})();
