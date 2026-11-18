// 灰潮 ASHTIDE · 泵站值班簿
(() => {
  'use strict';

  const Field = globalThis.FieldEcology;
  const VERSION = 3;
  const SAVE_KEY = 'ashtide.field-save';
  const BACKUP_KEY = SAVE_KEY + '.previous';
  const DAY = 1440;
  const START_TIME = 8 * 60 + 20;
  const limit = (value, low = 0, high = 100) => Math.min(high, Math.max(low, value));

  const items = {
    water: {name: '水壶', icon: 'water', usable: true, description: '每份是一壶可饮用的水。饮用恢复 38 水分。'},
    ration: {name: '行军口粮', icon: 'food', usable: true, description: '油纸包的豆饼。恢复 34 饱食和 5 体力。'},
    bandage: {name: '绷带', icon: 'bandage', usable: true, description: '洗净晾干的纤维布。包扎恢复 32 生命。'},
    scrap: {name: '零件', icon: 'scrap', usable: false, description: '从旧机件里拆下的垫片与接头。可制滤芯、修水槽。'},
    fiber: {name: '芦纤维', icon: 'herb', usable: false, description: '从芦丛或温室取来的韧纤维。两束可编一卷绷带。'},
    roots: {name: '食用块根', icon: 'seed', usable: true, description: '湿地里带芽眼的白块根。生食恢复 12 饱食，两份可制口粮，也可补植。'},
    raw: {name: '浑水', icon: 'sample', usable: false, description: '泉边汲取的一份原水。用滤芯净化后才能装进水壶。'},
    filter: {name: '便携滤芯', icon: 'filter', usable: false, description: '用芦纤维封好旧净水接头，可净化两份浑水，也能装回引水泵。'}
  };

  const chapters = [
    {chapter: '第一章', title: '断线值班', description: '七号泵站停摆后的第三天，营地的值班铃响了。先翻开桌上的交接簿，再去泵站接通那台只收得到半句话的电台。', steps: [
      ['camp', 'handover', '营地 · 翻阅交接簿'], ['station', 'radio', '七号泵站 · 接通值班电台']
    ]},
    {chapter: '第二章', title: '水往回流', description: '下游传来敲击空桶的声音。老值守员画过两个取样点，留下的最后一行字是「沿着根看」。查明灰水从哪里进了河。', steps: [
      ['spring', 'sample', '渗水井 · 在刻线处取样'], ['grove', 'trace', '芦苇湾 · 检查逆流的水痕'], ['station', 'compare', '七号泵站 · 对照水样记录']
    ]},
    {chapter: '第三章', title: '第十三车', description: '泵房的旧记录里，沉淀土每月外运十二车。账缝上还压着一张没有签收栏的磅票。货场的铁柜和温室的种植人各有半本账。', steps: [
      ['yard', 'manifest', '拆解场 · 查找封存的磅单'], ['greenhouse', 'testimony', '旧温室 · 听袁姨说完那一夜']
    ]},
    {chapter: '第四章', title: '没有走的人', description: '旧图把下游涂成了无人区。袁姨却还在每周给那边捎种子。巡护屋里有间临时诊所。去那里找到接收人，再借中继塔联络船只，把一壶净水送到河口闸。', steps: [
      ['clinic', 'register', '巡护屋 · 核对下游名册'], ['relay', 'tune', '中继塔 · 呼叫堤外的船'],
      ['sluice', 'ferry', '河口闸 · 把一壶净水送上船']
    ]},
    {chapter: '第五章', title: '红线以下', description: '堤外等水的人要你看清闸尺。水里的灰泥压着一季芦种，闸上的红线标的是旧河床。量出真实水位后，到芦苇湾割取纤维。用一束纤维和一份零件在背包制作台组装滤芯，带回泵站复转。', steps: [
      ['sluice', 'gauge', '河口闸 · 重读水位刻度'], ['station', 'prime', '七号泵站 · 让引水泵复转']
    ]},
    {chapter: '第六章', title: '第一轮水', description: '泵已复转，只够先送一轮水。回营地听完两岸的点名，再去河口闸签下决定。若诊所和温室都有人接班，闸就能昼夜轮开。', steps: [
      ['camp', 'rollcall', '营地 · 在电台点一次名'], ['sluice', 'decision', '河口闸 · 决定第一轮水向']
    ]}
  ];

  const story = {
    handover: ['翻阅交接簿', '翻开营地桌上的值班簿，领下今晚的呼号。', '被水打皱的那页上，前任值守员周禾把「晴」划掉，改成了「河上没下雨，水里下了灰」。你签在她名字下面。夹页里有一把泵房钥匙，钥匙牌背面刻着七号。', 4],
    radio: ['接通值班电台', '用交接簿里的钥匙进到泵房，听完呼叫。', '「七号，听得见就敲两下。」你敲了。扬声器里是一只空桶的回声，接着有人说「井口昨晚还清」。你听出周禾的声音，话音在第三个字后断掉。墙上两只取样瓶一前一后地晃。', 16],
    sample: ['在刻线处取样', '对准碎砖上的旧刻线，看浮灰在水里哪一层。', '泉眼表层清得能数出碎瓦，瓶底却沉下一弯灰月。旧砖被倒着冲亮了。你留下半瓶水，照周禾的记号系好白线。', 32],
    trace: ['检查逆流的水痕', '顺着灰痕去看芦根与昨夜水位。', '芦叶一齐倒向上游。踮脚时你碰掉一枚空卵壳，露出泥里细细的油灰环。你把带灰的草根和一截干净草根分别夹进值班簿。', 46],
    compare: ['对照水样记录', '把泉水和草根的沉积线叠在旧记录旁。', '纸上的三条灰线恰好重合。每次都是货场卸完车的第二天，污泥从旧涵洞顶回泉眼。周禾在最后一栏贴了半张磅票，上面只剩「十三」。', 48],
    manifest: ['查找封存的磅单', '按票角上的车号翻铁柜，找出沉淀土的收货人。', '第十三车没有运出去。磅单背面是十七个工人的饭票存根，他们用这车土垫高了温床。你在盖章处摸到一小块玻璃，玻璃上写着温室的门号。', 50],
    testimony: ['听袁姨讲那一夜', '把第十三车的磅单摊在种植台上。', '袁姨拿出一把黑豆。「那个月只有这垄没冻死。头一锅给了诊所，第二锅给了孩子。」她把一只瘪豆荚塞回土里，指给你看水槽破口。只要补上，床下的回水就能重新绕过灰土。', 34],
    register: ['核对下游名册', '问罗医生谁来领过温室的种子。', '名册第十七行写的不是姓名，是「无门牌，船上两口」。罗医生说：「你们在塔上喊撤离，他们只听见撤。后半句有多远，就有多少人被丢下。」她在药箱上画了中继塔旧频道的旋钮位置。', 39],
    tune: ['呼叫堤外的船', '把旋钮停在两道漆痕之间，等对岸答话。', '接通后先是一阵洗衣服的拍水声。周禾说她把船撑过来了。她报了十九个人的名字，最后才报自己。「先来一桶给娃洗眼。」背景里有人接了一句：「留点水，明年还要有苇子长。」', 42],
    ferry: ['把净水递上船', '交付一壶净水。可去营火营地领取，也可用滤芯和浑水制作。', '你在河口闸的系船环旁等到周禾。她先用你的水壶替孩子冲了眼，又把余下的留给船尾一对老人。她把空壶挂回你腰间，用铅笔圈出闸尺上一块斑驳的红漆。', 28],
    gauge: ['重读水位刻度', '刮开闸尺旧漆，核对两岸真实落差。', '红线下又露出四寸刻度。你把石头丢进旧旁渠，听见第二声回响。泵的旧滤芯却被灰泥糊死，得用芦纤维和净水接头重新装一只。主闸能送水到人家，旁渠能把灰推出芦床，只是两扇闸需要两班人。', 46],
    prime: ['让引水泵复转', '安装一个便携滤芯，再按闸尺水位灌泵。滤芯用一束芦纤维和一份零件在背包制作台组装。', '头一转像有人在铁壳里咳嗽，第二转便接上了。沉寂三天的压力针越过白点。扬声器里响起不整齐的拍手声，你头一次意识到两岸一直都开着机。', 82],
    rollcall: ['在电台点名', '把两岸的声音都记在交接簿上。', '「诊所在。」「温室在。」「堤外船在。」你把这三行念回去。没人催你。值班铃停下时，你才发现那声音一直是船边的铁勺，周禾在替大家报时。闸轮现在交到你手里。', 23]
  };

  const endings = {
    town: {id: 'town', name: '先开聚落主闸', title: '先让灯亮', description: '把头一轮净水送往聚落。诊所立即补水，芦床继续承受沉积。', text: '水龙头吐完最后一口铁锈，十九只搪瓷杯挨个接满。周禾把船缆系在诊所窗边，罗医生给最小的孩子洗净了眼角。入秋时芦滩少了一片鸟窝。你在值班簿上留出整页，写下明年的补水日期。', eco: {water: -6, plants: -7, wildlife: -4, pollution: 4}},
    marsh: {id: 'marsh', name: '先开湿地旁渠', title: '芦根下面', description: '用头一轮水冲洗芦床。污染下降，下游仍需靠运水渡过今晚。', text: '灰泥像一张旧被单，从芦根上慢慢揭开。第二年第一声鸟叫就从这里来。那一晚你和周禾来回撑了四趟船送水，最后一趟，诊所的灯还替你们亮着。罗医生在值班簿旁写了四个正字。', eco: {water: -3, plants: 10, wildlife: 7, pollution: -15}},
    share: {id: 'share', name: '安排两岸轮值', title: '轮到你时，灯亮着', description: '由两岸值守按班交替开闸。诊所和温室都要有人接班。', text: '头一小时，主闸往聚落送水。袁姨提着补好的水槽钥匙来换班，罗医生把绷带挂在闸柄上当白旗。傍晚，旁渠的水贴着芦根流过去。你醒来时，值班簿已翻到新的一页。签名栏里有五种字迹。', eco: {water: 3, plants: 7, wildlife: 4, pollution: -9}}
  };

  const sites = {
    camp: '营火营地', station: '七号泵站', spring: '渗水井', grove: '芦苇湾', yard: '拆解场',
    greenhouse: '旧温室', relay: '中继塔', sluice: '河口闸', clinic: '巡护屋'
  };
  const notes = {
    camp: ['好天气', '帐篷门口挂着一件过小的雨衣，衣襟被人往下接长了两次。第三截布的颜色最亮。'],
    station: ['白色记号', '每只压力表的正常水位旁都有一个白点。有些白点叠了三层，底下的那层写的是周禾父亲的名字。'],
    spring: ['砖缝里的字', '旧泉墙上有四道铅笔印，依次写着肩、耳、眉、头顶。最后一道旁边补了个日期，是水库封闸那年。'],
    grove: ['芦笛', '芦根间插着一支没有吹孔的笛子。风大时它自己会响，过去收工的人用它找回岸的方向。'],
    yard: ['没寄出的信', '过磅亭的抽屉里有一叠写好的挂号单。寄件地址都一样，收件地址都是一条后来改了道的河。'],
    greenhouse: ['八粒种子', '搪瓷盘里有八粒豆子，袁姨每天调换它们的位置。阳光每次只照到盘子的一半。'],
    relay: ['空白频段', '旋钮旁刻着一道很浅的凹槽。值夜的人说，这里曾经可以听见一位母亲每天给孩子念同一本书。'],
    sluice: ['闸上的鞋印', '最高的一道鞋印比你的手掌还小。那年洪水上涨时，有人背着孩子跨过了这道闸。'],
    clinic: ['一本借物册', '药柜底层存着一本借物册，最后归还的是一副老花镜，借出日期和归还日期相隔了十一年。']
  };
  const supplies = {
    refill: {site: 'camp', name: '领取营地净水', description: '从雨棚蓄水桶装满一壶。', item: 'water', amount: 1, max: 3, interval: 250, minutes: 5, eco: {water: -0.6}},
    draw: {site: 'spring', name: '汲取浑水', description: '取两份原水，需制成净水才能饮用。', item: 'raw', amount: 2, max: 3, interval: 130, minutes: 8, eco: {water: -1}},
    forage: {site: 'grove', name: '挖取块根', description: '挖两份块根。留下小株，芦床会慢慢恢复。', item: 'roots', amount: 2, max: 3, interval: 190, minutes: 12, eco: {plants: -2.5, wildlife: -0.6}},
    cut: {site: 'grove', name: '割取芦纤维', description: '取两束成熟芦秆，用来编绷带或做滤芯。', item: 'fiber', amount: 2, max: 3, interval: 170, minutes: 10, eco: {plants: -1.5}},
    salvage: {site: 'yard', name: '拆取旧件', description: '从分拣筐收集两份可用接头。', item: 'scrap', amount: 2, max: 3, interval: 360, minutes: 15, eco: {pollution: -0.7}},
    harvest: {site: 'greenhouse', name: '采收豆薯', description: '取两份成熟块根，水槽修好后成熟得更快。', item: 'roots', amount: 2, max: 4, interval: 230, minutes: 10, eco: {plants: -1.1}},
    reclaim: {site: 'station', name: '回收旧接头', description: '从维修架上取一份泵管零件。', item: 'scrap', amount: 1, max: 2, interval: 430, minutes: 9, eco: {pollution: -0.3}}
  };
  const workbench = [
    {id: 'ration', name: '烘制口粮', description: '把两份块根压成耐放的行军口粮。', cost: {roots: 2}, item: 'ration', amount: 1, minutes: 10},
    {id: 'bandage', name: '编织绷带', description: '将芦纤维梳开、编紧，做成一卷干净绷带。', cost: {fiber: 2}, item: 'bandage', amount: 1, minutes: 8},
    {id: 'filter', name: '组装滤芯', description: '用旧接头固定芦纤维，制成便携滤芯。', cost: {fiber: 1, scrap: 1}, item: 'filter', amount: 1, minutes: 12},
    {id: 'water', name: '过滤饮水', description: '用一个滤芯净化两份浑水，得到两壶饮水。', cost: {raw: 2, filter: 1}, item: 'water', amount: 2, minutes: 8}
  ];

  const facilities = {
    cistern: {title: '扩建集雨棚', cost: {scrap: 4, fiber: 2, filter: 1}, minutes: 55,
      description: '把两片旧棚顶接入净水桶。容量从三壶增至六壶，平日补水快五成，雨中补水速度翻倍。',
      note: '你把最后一段导水槽接进备用桶。夜里下了雨，过去滴在帆布门口的那串水珠，如今一滴滴落进蓄水桶。'},
    hide: {title: '搭建观鸟箱', cost: {scrap: 2, fiber: 4, roots: 2}, minutes: 50,
      description: '在营地搭巡护记录箱，用芦秆和带芽块根在三处水边布下观察点。每天可记一种鸟。',
      note: '袁姨把一本没印字的旧账簿塞进箱子：「河上这些老住户，你总得问问它们过得怎么样。」第一张巡护路线图指向芦苇湾、河口闸和渗水井。'}
  };
  const birds = {
    rail: {site: 'grove', title: '黑水鸡', habitat: '芦苇湾 · 白昼与植被 ≥ 36', note: '芦丛的水线动了两下。一只红额的黑水鸡从叶子下面钻出来，身后跟着三团湿乎乎的黑绒。你在草窝旁留下了一片没有割过的苇秆。',
      condition: s => time(s).hour < 6 || time(s).hour >= 18 ? '等到 06:00 至 18:00 的白天' : s.eco.plants < 36 ? '植被需达 36，可先在芦苇湾补植' : ''},
    sandpiper: {site: 'sluice', title: '矶鹬', habitat: '河口闸 · 黄昏与污染 ≤ 58', note: '鸟的尾巴一起一落，像个校不准的钟摆。闸边露出的湿泥上留着细小爪印，步子从旧油渍前绕了过去。你沿着印子画了一条弯线。',
      condition: s => time(s).hour < 16 || time(s).hour >= 20 ? '等到 16:00 至 20:00 的落潮时分' : s.eco.pollution > 58 ? '污染需降至 58，可清捞闸口' : ''},
    heron: {site: 'spring', title: '池鹭', habitat: '渗水井 · 雾、雨或清晨', note: '你起先只看见一截枯枝。它猛地张开两片雪白的翅膀，低低掠过井墙。笔尖落下，纸上那只鸟还是褐色的，页边却多了两道白线。',
      condition: s => ['薄雾', '小雨'].includes(s.weather) || time(s).period === '清晨' ? '' : '清晨、雨天或薄雾中可观察池鹭'}
  };
  function capacity(s, id) { return id === 'refill' && s.flags.cistern ? 6 : supplies[id].max; }

  function time(s) {
    const minuteOfDay = Math.floor(s.clock % DAY);
    const hour = Math.floor(minuteOfDay / 60);
    const minute = minuteOfDay % 60;
    const period = hour < 5 || hour >= 20 ? '夜间' : hour < 8 ? '清晨' : hour >= 17 ? '黄昏' : '白昼';
    return {day: Math.floor(s.clock / DAY) + 1, hour, minute, period, isNight: period === '夜间',
      label: String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0')};
  }

  function record(s, title, text, type = '值班', lasting = true) {
    const entry = {time: s.clock, title, text, type};
    s.log.unshift(entry);
    if (s.log.length > 64) s.log.pop();
    if (lasting) s.records.unshift({...entry});
  }

  function startPoint(region = 'basin') {
    const start = globalThis.World?.startFor?.(region) || globalThis.World?.start;
    return {x: Number.isFinite(start?.x) ? start.x : 44, y: Number.isFinite(start?.y) ? start.y : 44, walk: 0, facing: 1, dir: 4};
  }

  function create() {
    const bag = Object.fromEntries(Object.keys(items).map(id => [id, 0]));
    Object.assign(bag, {water: 2, ration: 2, bandage: 1, scrap: 2});
    const s = {
      version: VERSION, region: 'basin', field: Field.fresh(), player: startPoint(), clock: START_TIME, weather: '薄雾',
      stats: {health: 86, water: 74, food: 68, energy: 81},
      eco: {water: 63, plants: 54, wildlife: 38, pollution: 46}, bag,
      flags: {}, lastPlant: -DAY, lastSurveyDay: 0, stocks: Object.fromEntries(Object.entries(supplies).map(([id, def]) => [id, def.max])),
      endingId: null, downed: false, log: [], records: []
    };
    record(s, '接班第一天', '营地桌上压着交接簿。靠近地标后查看行动，先读交接簿，再去七号泵站接电台。途中可从背包饮水、吃口粮，回到营地休息。', '引导');
    s.weather = weatherAt(s.clock);
    return s;
  }

  const weatherAt = minutes => Field.weatherAt('basin',minutes);

  function changeEco(s, changes) {
    for (const [id, amount] of Object.entries(changes)) s.eco[id] = limit(s.eco[id] + amount);
  }

  function drift(s, duration, walking) {
    const homeWeather = weatherAt(s.clock);
    const rain = homeWeather === '小雨';
    const heat = homeWeather === '干热';
    const dust = homeWeather === '灰风';
    const localWeather = Field.weatherAt(s.region,s.clock);
    const night = time(s).isNight;
    const hours = duration / 60;
    const active = walking ? 1 : 0;
    const waterRate = 5.1 + active * 1.7 + (localWeather === '干热' ? 2.1 : 0);
    const foodRate = 3.75 + active * 1.05;
    const energyRate = 3.1 + active * (night ? 4.1 : 2.9) + (localWeather === '灰风' ? 0.75 : 0);
    const emptyHours = (value, rate) => Math.max(0, hours - value / rate);
    const damage = 7 * emptyHours(s.stats.water, waterRate) + 4 * emptyHours(s.stats.food, foodRate) +
      1.5 * emptyHours(s.stats.energy, energyRate) + (localWeather === '灰风' && walking ? hours * 0.55 : 0);
    s.stats.health = limit(s.stats.health - damage);
    s.stats.water = limit(s.stats.water - hours * waterRate);
    s.stats.food = limit(s.stats.food - hours * foodRate);
    s.stats.energy = limit(s.stats.energy - hours * energyRate);

    const water = (rain ? 1.5 : heat ? -0.6 : -0.06) * hours;
    const pollution = (rain ? -0.55 : dust ? 0.48 : s.flags.prime ? -0.16 : -0.035) * hours;
    const plants = (s.eco.water >= 20 && s.eco.pollution < 80 ? 0.39 : -0.17) + (rain ? 0.22 : 0) + (s.flags.mend ? 0.13 : 0);
    const wildlife = s.eco.plants >= 28 && s.eco.pollution < 75 ? 0.12 + s.eco.plants / 250 : -0.19;
    changeEco(s, {water, pollution, plants: plants * hours, wildlife: wildlife * hours});
    for (const [id, def] of Object.entries(supplies)) {
      let speed = 1;
      if (id === 'refill' || id === 'draw') speed = rain ? 1.8 : heat ? 0.65 : 1;
      if (id === 'refill' && s.flags.cistern) speed *= rain ? 2 : 1.5;
      if (id === 'harvest' && s.flags.mend) speed = 1.65;
      if ((id === 'forage' || id === 'cut') && s.eco.plants < 25) speed = 0.65;
      s.stocks[id] = Math.min(capacity(s, id), s.stocks[id] + duration * speed / def.interval);
    }
  }

  function tick(s, minutes, walking = false) {
    if (!Number.isFinite(minutes) || minutes <= 0 || s.downed) return s;
    // Simulation intervals end at the hour, including every weather and light transition.
    let remaining = Math.min(minutes, DAY * 365);
    while (remaining > 0 && !s.downed) {
      const boundary = (Math.floor(s.clock / 60) + 1) * 60;
      const span = Math.min(remaining, boundary - s.clock);
      drift(s, span, walking);
      Field.drift(s, span);
      s.clock += span;
      remaining -= span;
      const weather = Field.weatherAt(s.region,s.clock);
      if (weather !== s.weather) {
        s.weather = weather;
        record(s, '天气转变', '风向变了。眼下的天气是' + weather + '。', '天气', false);
      }
      if (s.stats.health <= 0) {
        s.downed = true;
        record(s, '值守中断', '你没能走完这一段。巡线人发现了你留下的路标，把你带回营地。值班簿还在胸前的口袋里。', '救援', false);
      }
    }
    return s;
  }

  function objective(s) {
    if (s.endingId) {
      const e = endings[s.endingId];
      return {chapter: '终章', title: e.title, description: e.text, targetId: null, steps: [{text: '第一轮水已经送出', done: true}]};
    }
    const chapter = chapters.find(ch => ch.steps.some(([, id]) => !s.flags[id]));
    const next = chapter.steps.find(([, id]) => !s.flags[id]);
    const steps = chapter.steps.map(([, id, text]) => ({text, done: !!s.flags[id]}));
    let targetId = next[0];
    if (next[1] === 'ferry' && !s.bag.water) {
      steps.splice(-1, 0, {text: '营火营地 · 领取一壶净水', done: false});
      targetId = 'camp';
    }
    if (next[1] === 'prime' && !s.bag.filter) {
      const prep = [];
      if (!s.bag.fiber) prep.push(['grove', '芦苇湾 · 割取芦纤维']);
      if (!s.bag.scrap) prep.push(['yard', '拆解场 · 收集一份零件']);
      prep.push(['station', '背包制作台 · 组装便携滤芯']);
      targetId = prep[0][0];
      steps.splice(-1, 0, ...prep.map(([, text]) => ({text, done: false})));
    }
    return {...chapter, steps, targetId};
  }

  function sidequests(s) {
    return [
      {id: 'mend', title: '另一条水沟', targetId: 'greenhouse', unlocked: !!s.flags.testimony, done: !!s.flags.mend,
        description: s.flags.mend ? '袁姨接好温室回水槽，应下了闸上的早班。' : '听过袁姨的证词后，带一份零件去旧温室替她修好回水槽。'},
      {id: 'deliver', title: '一卷白线', targetId: 'clinic', unlocked: !!s.flags.register, done: !!s.flags.deliver,
        description: s.flags.deliver ? '罗医生已收下绷带，诊所愿意派人值晚班。' : '核对过名册后，把一卷绷带交给巡护屋的诊所。芦苇湾的两束纤维可以编一卷。'}
    ];
  }

  function inventoryReason(s, cost) {
    const missing = Object.entries(cost).filter(([id, n]) => (s.bag[id] || 0) < n);
    return missing.length ? '还缺' + missing.map(([id, n]) => items[id].name + ' ×' + (n - (s.bag[id] || 0))).join('、') : '';
  }

  function projects(s) {
    return Object.entries(facilities).map(([id, f]) => {
      const built = !!s.flags[id], unlocked = !!s.endingId;
      const steps = [{text: '营火营地 · ' + f.title, targetId: 'camp', done: built}];
      if (id === 'hide') {
        for (const [bird, b] of Object.entries(birds)) {
          steps.push({text: b.title + ' · ' + b.habitat, targetId: b.site, done: !!s.flags[bird]});
        }
      }
      const next = steps.find(step => !step.done);
      const reason = !unlocked ? '完成第一轮分水后开放' : built ? '已建成' : s.downed ? '先接受营地救援' : inventoryReason(s, f.cost);
      return {id, title: f.title, description: f.description, cost: f.cost, unlocked, built, done: !next,
        targetId: next?.targetId || null, available: !reason, reason, steps};
    });
  }

  function action(s, id, name, description, type, minutes, reason = '') {
    if (s.downed) reason = '先接受营地救援';
    return {id, name, description, type, minutes, available: !reason, reason};
  }

  function actions(s, site) {
    if (Field.regionOf(site) !== s.region) return [];
    if (Object.hasOwn(Field.sites,site)) return Field.localActions(s,site);
    if (!Object.hasOwn(sites, site)) return [];
    const list = [];
    if (!s.endingId) {
      const ch = chapters.find(entry => entry.steps.some(([, id]) => !s.flags[id]));
      const [target, id] = ch.steps.find(([, step]) => !s.flags[step]);
      if (target === site) {
        if (id === 'decision') {
          for (const e of Object.values(endings)) {
            const waiting = sidequests(s).filter(q => !q.done);
            const reason = e.id === 'share' && waiting.length ? '轮值还缺' + waiting.map(q => sites[q.targetId] + '的帮手').join('、') : '';
            list.push(action(s, e.id, e.name, e.description, '抉择', 45, reason));
          }
        } else {
          const [name, desc, , minutes] = story[id];
          let reason = '';
          if (id === 'ferry' && !s.bag.water) reason = '需一壶净水，可去营火营地领取';
          if (id === 'prime' && !s.bag.filter) reason = '需一个便携滤芯：芦苇湾取纤维，配零件在背包制作台组装';
          list.push(action(s, id, name, desc, '主线', minutes, reason));
        }
      }
    }
    if (site === 'camp' && s.endingId) {
      for (const p of projects(s).filter(p => !p.built)) {
        const parts = Object.entries(p.cost).map(([id, n]) => items[id].name + ' ×' + n).join('、');
        list.push({...action(s, p.id, p.title, p.description + ' 用料：' + parts + '。', '建设', facilities[p.id].minutes, p.reason), cost: p.cost});
      }
    }
    if (s.flags.hide) {
      for (const [id, b] of Object.entries(birds)) {
        if (b.site !== site || s.flags[id]) continue;
        const reason = s.lastSurveyDay === time(s).day ? '今天的观测已入册，明天可再记录一种' : b.condition(s);
        list.push(action(s, id, '记录' + b.title, b.habitat + '。把现场观察记入手记。', '巡护', 18, reason));
      }
    }
    for (const quest of sidequests(s)) {
      if (quest.targetId !== site || !quest.unlocked || quest.done) continue;
      const mend = quest.id === 'mend';
      const cost = mend ? {scrap: 1} : {bandage: 1};
      list.push(action(s, quest.id, mend ? '修补温室回水槽' : '给诊所送绷带', quest.description, '支线', mend ? 16 : 6, inventoryReason(s, cost)));
    }
    for (const [id, def] of Object.entries(supplies)) {
      if (def.site !== site) continue;
      const left = Math.floor(s.stocks[id] + 0.000001);
      const reason = left ? '' : (id === 'salvage' || id === 'reclaim' ? '这一批已收完，稍后有新料' : '暂已采尽，过些时候再来');
      list.push({...action(s, id, def.name, def.description + ' 现余 ' + left + '/' + capacity(s, id) + ' 份。', '采集', def.minutes, reason), stock: left});
    }
    if (site === 'grove') {
      let reason = inventoryReason(s, {roots: 1});
      if (s.clock - s.lastPlant < 240) reason = '新芽还在扎根，四小时后可补植下一畦';
      else if (s.eco.water < 18) reason = '河床太干，等降雨补水后再栽下';
      list.push(action(s, 'replant', '补植芦床', '取一份带芽块根补栽滩地。芦根稳土，水鸟会回来觅食。', '生态', 25, reason));
    }
    if (site === 'camp') list.push(action(s, 'rest', '回帐篷休息', '安睡两小时，恢复 37 体力和 8 生命。', '生存', 120));
    if (site === 'clinic') list.push(action(s, 'treat', '在诊所留观', '静养一小时，恢复 24 生命和 12 体力。', '生存', 60));
    if (site === 'relay') list.push(action(s, 'forecast', '收听气象播报', '听下一段时刻的天气，为远行做准备。', '生存', 4));
    if (site === 'sluice') list.push(action(s, 'clear', '清捞闸口浮灰', '捞起栅前沉渣，降低流域污染。', '生存', 24,
      s.eco.pollution < 4 ? '眼下闸口已经清净' : ''));
    if (!s.flags['note_' + site]) list.push(action(s, 'inspect', '查看现场痕迹', '细看身边被人留下的物件，把见闻记入日志。', '见闻', 3));
    return list.concat(Field.localActions(s,site));
  }

  function recipes(s) {
    return workbench.map(recipe => {
      const reason = s.downed ? '先接受营地救援' : inventoryReason(s, recipe.cost);
      return {...recipe, available: !reason, reason};
    });
  }

  const success = message => ({ok: true, message});
  const fail = message => ({ok: false, message});
  function addItem(s, id, n) { s.bag[id] = Math.max(0, (s.bag[id] || 0) + n); }
  function pay(s, cost) {
    for (const [id, n] of Object.entries(cost)) addItem(s, id, -n);
  }

  function craft(s, id) {
    const recipe = recipes(s).find(r => r.id === id);
    if (!recipe || !recipe.available) return fail(recipe?.reason || '没有找到这份配方');
    tick(s, recipe.minutes);
    if (s.downed) return fail('制作中断，巡线人已赶到。');
    pay(s, recipe.cost);
    addItem(s, recipe.item, recipe.amount);
    const message = '制得' + items[recipe.item].name + ' ×' + recipe.amount + '。';
    record(s, recipe.name, message, '制作', false);
    return success(message);
  }

  function use(s, id) {
    if (s.downed) return fail('先接受营地救援');
    if (!Object.hasOwn(items, id) || !items[id].usable) return fail('这份物资可用于制作或修缮。');
    if (!s.bag[id]) return fail('背包里已经没有' + items[id].name + '了。');
    const gains = {water: {water: 38}, bandage: {health: 32}, ration: {food: 34, energy: 5}, roots: {food: 12}}[id];
    const names = {water: '水分', health: '生命', food: '饱食', energy: '体力'};
    if (Object.keys(gains).every(stat => s.stats[stat] >= 100)) return fail('现在状态充足，留着这份物资吧。');
    const effects = [];
    for (const [stat, gain] of Object.entries(gains)) {
      const before = s.stats[stat];
      s.stats[stat] = limit(before + gain);
      if (s.stats[stat] > before) effects.push(names[stat] + ' +' + Math.ceil(s.stats[stat] - before));
    }
    addItem(s, id, -1);
    const message = '使用' + items[id].name + '，' + effects.join('、') + '。';
    record(s, items[id].name, message, '补给', false);
    return success(message);
  }

  function act(s, site, id) {
    const entry = actions(s, site).find(a => a.id === id);
    if (!entry || !entry.available) return fail(entry?.reason || '此刻没有这项行动。');
    const fieldWork = ['sample', 'trace', 'manifest', 'gauge', 'prime', 'clear', 'replant'].includes(id) || entry.type === '采集' || entry.type === '野外作业';
    tick(s, entry.minutes, fieldWork);
    if (s.downed) return fail('行动中断，巡线人已赶到。');
    if (entry.regional) return success(Field.apply(s,site,entry,record,addItem,items));
    if (Object.hasOwn(story, id)) {
      s.flags[id] = true;
      const narrative = story[id][2];
      if (id === 'ferry') pay(s, {water: 1});
      if (id === 'prime') {
        pay(s, {filter: 1});
        changeEco(s, {water: 3, pollution: -4});
      }
      record(s, entry.name, narrative, '主线');
      return success(narrative);
    }
    if (Object.hasOwn(endings, id)) {
      const e = endings[id];
      s.endingId = id;
      s.flags.decision = true;
      changeEco(s, e.eco);
      record(s, e.title, e.text, '结局');
      return success(e.text);
    }
    if (Object.hasOwn(facilities, id)) {
      const f = facilities[id];
      pay(s, f.cost);
      s.flags[id] = true;
      record(s, f.title, f.note, '营地建设');
      return success(f.note);
    }
    if (Object.hasOwn(birds, id)) {
      const bird = birds[id];
      s.flags[id] = true;
      s.lastSurveyDay = time(s).day;
      record(s, bird.title, bird.note, '物种调查');
      return success(bird.note);
    }
    if (Object.hasOwn(supplies, id)) {
      const def = supplies[id];
      s.stocks[id] = Math.max(0, s.stocks[id] - 1);
      changeEco(s, def.eco);
      addItem(s, def.item, def.amount);
      const message = '获得' + items[def.item].name + ' ×' + def.amount + '。';
      record(s, entry.name, message, '采集', false);
      return success(message);
    }
    let message;
    let lasting = false;
    if (id === 'mend' || id === 'deliver') {
      const mend = id === 'mend';
      pay(s, mend ? {scrap: 1} : {bandage: 1});
      s.flags[id] = true;
      if (mend) changeEco(s, {water: 2, plants: 4, pollution: -3});
      message = mend ? '水从补好的槽口绕开灰土，落进收集桶。袁姨试了试木凳，说闸上天亮那班可以算她一个。' :
        '罗医生先给撑船的孩子裹好了手，再把剩下半卷收进夜班箱。「等袁姨下工，我来接闸。」';
      lasting = true;
    } else if (id === 'inspect') {
      s.flags['note_' + site] = true;
      const [title, text] = notes[site];
      record(s, title, text, '见闻');
      return success(text);
    } else if (id === 'replant') {
      pay(s, {roots: 1});
      s.lastPlant = s.clock;
      changeEco(s, {plants: 4, wildlife: 1.2, pollution: -1});
      message = '你把带芽的根茎按进湿泥。水流带来的细土留在新畦里，一只秧鸡已经踱到岸边。';
    } else if (id === 'forecast') {
      const nextChange = (Math.floor(s.clock / 360) + 1) * 360;
      message = '堤岸气象台：预计 ' + time({clock: nextChange}).label + ' 转为' + weatherAt(nextChange) + '。';
    } else if (id === 'clear') {
      changeEco(s, {pollution: -3.5, wildlife: 0.6});
      message = '铁栅间重新透出了水光。污染下降，岸边重新有鸟停下来。';
    } else {
      const rest = id === 'rest';
      s.stats.energy = limit(s.stats.energy + (rest ? 37 : 12));
      s.stats.health = limit(s.stats.health + (rest ? 8 : 24));
      message = rest ? '炉子里还有余温。你睡了两小时，双腿又有了力气。' : '罗医生替你检查了伤口。歇过一小时，脉搏已经平稳。';
    }
    record(s, entry.name, message, entry.type, lasting);
    return success(message);
  }

  function recover(s) {
    if (!s.downed) return fail('你仍然可以行动。');
    s.downed = false;
    s.region = 'basin';
    s.stats = {health: 55, water: 55, food: 48, energy: 62};
    tick(s, 180);
    s.player = startPoint();
    const message = '三小时后，你在营地的帆布床上醒来。热水放在手边，交接簿压在枕下。';
    record(s, '回到营地', message, '救援', false);
    return success(message);
  }

  function journal(s) { return s.records.map(entry => ({...entry})); }
  function ending(s) { return endings[s.endingId] || null; }

  function finite(value, fallback, low, high) {
    return Number.isFinite(value) ? limit(value, low, high) : fallback;
  }

  function cleanEntries(input, max) {
    if (!Array.isArray(input)) return [];
    return input.filter(e => e && typeof e.text === 'string').slice(0, max).map(e => ({
      time: finite(e.time, START_TIME, 0, 1e8), title: typeof e.title === 'string' ? e.title.slice(0, 100) : '值班记录',
      text: e.text.slice(0, 1600), type: typeof e.type === 'string' ? e.type.slice(0, 30) : '值班'
    }));
  }

  function restore(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
        !Number.isInteger(raw.version) || raw.version < 1 || raw.version > VERSION) return null;
    const s = create();
    s.clock = finite(raw.clock, START_TIME, 0, 1e8);
    s.region = Field.ids.includes(raw.region) ? raw.region : 'basin';
    s.field = Field.restore(raw.field,s.clock);
    s.player = startPoint(s.region);
    s.lastPlant = finite(raw.lastPlant, -DAY, -DAY, s.clock);
    s.lastSurveyDay = Math.floor(finite(raw.lastSurveyDay, 0, 0, time(s).day));
    for (const key of [...Object.keys(facilities), ...Object.keys(birds)]) {
      if (raw.flags?.[key] === true) s.flags[key] = true;
    }
    for (const group of ['stats', 'eco', 'bag', 'stocks']) {
      for (const key of Object.keys(s[group])) {
        const max = group === 'bag' ? 999999 : group === 'stocks' ? capacity(s, key) : 100;
        const value = finite(raw[group]?.[key], s[group][key], 0, max);
        s[group][key] = group === 'bag' ? Math.floor(value) : value;
      }
    }
    if (raw.player && typeof raw.player === 'object') {
      const {x, y} = raw.player;
      const suitable = Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 1024 && Math.abs(y) < 1024 &&
        (!globalThis.World?.validPosition || globalThis.World.validPosition(x, y, s.region));
      if (suitable) Object.assign(s.player, {x, y});
      s.player.walk = finite(raw.player.walk, 0, 0, 1e12);
      s.player.facing = raw.player.facing === -1 ? -1 : 1;
      s.player.dir = Math.floor(finite(raw.player.dir,4,0,7));
    }
    for (const key of [...Object.keys(story), 'mend', 'deliver', ...Object.keys(sites).map(id => 'note_' + id)]) {
      if (raw.flags?.[key] === true) s.flags[key] = true;
    }
    // Earlier campaigns moved straight from the radio call to the gauge.
    if (raw.version === 1 && (s.flags.gauge || s.flags.prime || s.flags.rollcall)) s.flags.ferry = true;
    if (Object.hasOwn(endings, raw.endingId)) {
      s.endingId = raw.endingId;
      s.flags.decision = true;
    }
    s.downed = raw.downed === true || s.stats.health <= 0;
    if (s.downed) s.stats.health = 0;
    s.weather = Field.weatherAt(s.region,s.clock);
    const log = cleanEntries(raw.log, 64);
    const records = cleanEntries(raw.records, 256);
    if (log.length) s.log = log;
    if (records.length) s.records = records;
    return s;
  }

  function readSave(key) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      return raw ? restore(JSON.parse(raw)) : null;
    } catch { return null; }
  }

  function load() { return readSave(SAVE_KEY) || readSave(BACKUP_KEY); }

  function save(s) {
    try {
      const storage = globalThis.localStorage;
      if (!storage || !s || s.version !== VERSION) return false;
      const next = JSON.stringify(s);
      const previous = storage.getItem(SAVE_KEY);
      if (previous && previous !== next && readSave(SAVE_KEY)) storage.setItem(BACKUP_KEY, previous);
      storage.setItem(SAVE_KEY, next);
      return true;
    } catch { return false; }
  }

  globalThis.Game = {create, tick, actions, act, recipes, craft, use, objective, journal, sidequests, projects, time,
    fieldGuide: Field.guide, ecologyAt: Field.ecologyAt, ending, recover, load, save, items, chapters,
    sites: {...sites,...Field.sites}, endings, version: VERSION};
})();
