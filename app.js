(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const scene = $('#scene');
  const overlay = $('#overlay');
  const dialog = $('#dialog');
  const body = $('#dialog-body');
  const icons = {
    scan: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><path d="M8 12h8m-4-4v8"/>',
    map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
    book: '<path d="M4 3h13a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2zm1 14h14M8 7h7M8 10h5"/>',
    mute: '<path d="M3 10h4l5-5v14l-5-5H3zm14-1 5 6m0-6-5 6"/>',
    volume: '<path d="M3 10h4l5-5v14l-5-5H3zm13-2q4 4 0 8m3-11q7 7 0 14"/>',
    settings:
      '<path d="m9 3 1-1h4l1 3 3 1 2-1 2 4-2 2v3l2 2-2 4-3-1-2 1-1 3h-4l-1-3-3-1-2 1-2-4 2-2v-3L2 9l2-4 3 1 2-1z" transform="translate(1 0) scale(.91)"/><circle cx="12" cy="11.5" r="3.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    moon: '<path d="M19 16a8.5 8.5 0 0 1-10-12A8.6 8.6 0 1 0 19 16z"/>',
    wind: '<path d="M2 8h12q4 0 3-3t-4 0M2 12h17q4 0 3-3M2 16h10q4 0 3 3t-4 0"/>',
    objective: '<path d="m12 2 10 10-10 10L2 12z"/><path d="m12 8 4 4-4 4-4-4z"/>',
    chevron: '<path d="m8 4 8 8-8 8"/>',
    heart:
      '<path fill="currentColor" stroke="none" d="M2 5h3V3h5v2h4V3h5v2h3v7h-2v3h-3v3h-3v3h-4v-3H7v-3H4v-3H2z"/>',
    drop: '<path fill="currentColor" stroke="none" d="M11 1h2v3h2v4h3v4h2v5h-2v3h-3v2H9v-2H6v-3H4v-5h2V8h3V4h2z"/>',
    food: '<path d="m4 18 13-13m-7 8L8 7l3-3 2 5m0 2 5 1 3-3-5-2m-9 9-4-1 1-5 3 2"/>',
    bolt: '<path fill="currentColor" stroke="none" d="M12 1h8l-5 8h6L6 23l4-11H4z"/>',
    mouse: '<rect x="5" y="2" width="14" height="20" rx="6"/><path d="M5 10h14m-7-8v8"/>',
    camp: '<path d="M2 19 12 4l10 15zm6 0 4-7 4 7M10 2l4 4m0-4-4 4"/>',
    factory: '<path d="M2 21V9h4V3h3v11l6-4v4l6-4v11zm3-3h4m4 0h4"/>',
    leaf: '<path d="M3 20q0-15 18-16-1 16-13 14M3 21 16 9"/>',
    radio: '<path d="M8 21h8l-4-12zm-3-5Q-1 9 5 3m14 13q6-7 0-13M8 13q-3-4 0-7m8 7q3-4 0-7"/>',
    cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  };
  const paintIcons = (root = document) =>
    root.querySelectorAll('i[data-i]').forEach((el) => {
      el.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        (icons[el.dataset.i] || icons.objective) +
        '</svg>';
    });
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const siteBy = (id) => World.sites.find((site) => site.id === id);
  const audio = (name) => FieldAudio.effect(name);
  const labels = {
    camp: ['泵站前哨', 'camp', '篝火边留着一张折叠桌。值班员用螺帽压住交接簿，最后一行墨迹还没干。'],
    station: [
      '七号泵站',
      'factory',
      '旧压力表的指针停在红区。顺着管道的震动，还能听见机房深处那台值班电台。',
    ],
    spring: ['渗水井', 'drop', '水从开裂的混凝土圈壁渗下来。巡护员在井沿刻过一排水位刻度。'],
    grove: ['芦苇湾', 'leaf', '新芦苇从盐壳下钻出来。泥滩上的细小足印一路通向水边。'],
    yard: ['拆解场', 'factory', '报废车与泵机壳堆在一起，旧漆下还能辨出零件编号。'],
    greenhouse: ['旧温室', 'leaf', '破玻璃给育苗盘留下一小片日照。木签上写着每一批种子的来历。'],
    relay: ['中继塔', 'radio', '风掠过塔架，馈线轻敲铁皮。在这里能听到河口另一岸的呼号。'],
    sluice: ['河口闸', 'factory', '上下游的水色在闸门两侧分开。闸室里挂着一幅手画的分水图。'],
    clinic: ['巡护屋', 'cross', '窗台上晒着扎好的药草。搪瓷盆旁的水杯，一直给下一位来客留着。'],
  };
  const stats = [
    ['health', '生命', 'heart', '#d78f75'],
    ['water', '水分', 'drop', '#84b7c6'],
    ['food', '饱食', 'food', '#d4b67b'],
    ['energy', '体力', 'bolt', '#a6bc83'],
  ];
  const prefKey = 'ashtide.field.settings.v1';
  let prefs = {
    sound: false,
    volume: 0.48,
    zoom: 1,
    markers: true,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  try {
    const p = JSON.parse(localStorage.getItem(prefKey));
    if (p && typeof p === 'object') {
      for (const k of ['sound', 'markers', 'reduce']) if (typeof p[k] === 'boolean') prefs[k] = p[k];
      if (Number.isFinite(p.volume)) prefs.volume = clamp(p.volume, 0, 1);
      if (Number.isFinite(p.zoom)) prefs.zoom = clamp(p.zoom, 0.8, 1.35);
    }
  } catch {}
  const savePrefs = () => {
    try {
      localStorage.setItem(prefKey, JSON.stringify(prefs));
    } catch {}
  };
  function newRun() {
    const fresh = Game.create();
    Object.assign(fresh.player, World.start);
    return fresh;
  }
  let s = Game.load() || newRun();
  if (World.validPosition && !World.validPosition(s.player.x, s.player.y))
    Object.assign(s.player, World.start);
  let menu = '',
    sub = '',
    localSite = null,
    chosenSite = null,
    selectedItem = null,
    lastResult = '',
    focusBack = null;
  let route = null,
    routeSite = null,
    menuAfterRoute = false,
    active = null,
    fieldTime = 0,
    minuteCarry = 0;
  let lastFrame = 0,
    lastHud = 0,
    lastDraw = 0,
    autoSave = 0,
    stepSound = 0,
    noticeTimer,
    statusTimer;
  let currentMapTarget = '',
    flashEnd = '',
    heldKeys = new Set(),
    stick = { x: 0, y: 0 };
  const kit = ['water', 'ration', 'bandage', 'scrap'];
  const iconId = (id) => Game.items[id]?.icon || id;
  function paintGear(root) {
    root.querySelectorAll('canvas[data-gear]').forEach((c) => GearArt.draw(c, c.dataset.gear));
  }
  function notice(text) {
    const n = $('#notice');
    n.textContent = text;
    n.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (n.hidden = true), 3200);
  }
  function save(show = false) {
    const el = $('#save-state span');
    let saved;
    try {
      saved = Game.save(s) !== false;
    } catch {
      saved = false;
    }
    clearTimeout(statusTimer);
    el.textContent = saved ? '已保存' : '存储不可用';
    if (show) notice(saved ? '进度已保存到此浏览器。' : '浏览器存储不可用，请检查站点存储权限。');
    if (saved) statusTimer = setTimeout(() => (el.textContent = '本地存档'), 2300);
  }
  function soundButton() {
    const btn = $('#sound-toggle');
    btn.innerHTML = '<i data-i="' + (prefs.sound ? 'volume' : 'mute') + '"></i>';
    btn.title = btn.ariaLabel = prefs.sound ? '关闭声音' : '开启声音';
    btn.setAttribute('aria-pressed', String(prefs.sound));
    paintIcons(btn);
  }
  function setSound(on) {
    prefs.sound = on;
    FieldAudio.setVolume(prefs.volume);
    FieldAudio.setEnabled(on);
    soundButton();
    savePrefs();
  }
  function chapterNum(o) {
    const chars = '一二三四五六七八九';
    const match = String(o.chapter).match(/\d+|[一二三四五六七八九]/);
    return match ? Number(match[0]) || chars.indexOf(match[0]) + 1 : 1;
  }
  function nearby() {
    return World.nearest(s);
  }
  function closest() {
    return World.sites.reduce((a, b) =>
      Math.hypot(s.player.x - a.x, s.player.y - a.y) < Math.hypot(s.player.x - b.x, s.player.y - b.y)
        ? a
        : b,
    );
  }
  function refresh() {
    const t = Game.time(s),
      o = Game.objective(s),
      ending = Game.ending(s);
    active = nearby();
    const area = active || closest();
    $('#location-name').textContent = labels[area.id]?.[0] || area.name;
    $('#clock').textContent = String(t.hour).padStart(2, '0') + ':' + String(t.minute).padStart(2, '0');
    $('#day-label').textContent = '第 ' + String(t.day).padStart(2, '0') + ' 天';
    const dayIcon = $('.day i');
    const theme = t.isNight ? 'moon' : 'sun';
    if (dayIcon.dataset.i !== theme) {
      dayIcon.dataset.i = theme;
      paintIcons($('.day'));
    }
    $('#weather-text').textContent = s.weather;
    $('#quest-name').textContent = ending ? '河口余生' : o.title;
    $('#chapter-num').textContent = ending ? 'END' : 'CH. ' + String(chapterNum(o)).padStart(2, '0');
    $('#quest-step').textContent = ending
      ? '写下救援后的巡护记录'
      : o.steps.find((x) => !x.done)?.text || '查看手记';
    $('#interact').disabled = !active;
    $('#interact-name').textContent = active?.name || '附近无人';
    stats.forEach(([id, name]) => {
      const value = Math.round(s.stats[id]),
        row = $('#stat-' + id);
      row.title = name + ' ' + value + ' / 100';
      row.setAttribute('aria-valuenow', value);
      row.querySelector('b').style.width = clamp(value, 0, 100) + '%';
      row.querySelector('em').textContent = value;
    });
    const condition =
      s.stats.health < 30
        ? '受伤'
        : s.stats.water < 25
          ? '口渴'
          : s.stats.food < 25
            ? '饥饿'
            : s.stats.energy < 25
              ? '疲劳'
              : '';
    $('#survivor-status').classList.toggle('needs-care', Boolean(condition));
    $('#condition-name').textContent = condition ? '巡护员 · ' + condition : '巡护员';
    kit.forEach((id, i) => {
      const count = s.bag[id] || 0;
      const btn = $('#slot-' + i);
      btn.querySelector('.qty').textContent = '×' + count;
      btn.title = (Game.items[id]?.name || id) + ' ×' + count + ' (' + (i + 1) + ')';
      btn.ariaLabel = btn.title;
    });
    currentMapTarget = o.targetId;
    FieldAudio.environment({ weather: s.weather, clock: s.clock, eco: s.eco, siteId: active?.id || '' });
    World.drawMap($('#minimap'), s, false);
  }
  function initHud() {
    $('#meters').innerHTML = stats
      .map(
        ([id, name, icon, color]) =>
          '<div class="meter" id="stat-' +
          id +
          '" role="meter" aria-label="' +
          name +
          '" aria-valuemin="0" aria-valuemax="100" style="--colour:' +
          color +
          '"><i data-i="' +
          icon +
          '"></i><span class="meter-track"><b></b></span><em></em></div>',
      )
      .join('');
    $('#slots').innerHTML =
      kit
        .map(
          (id, i) =>
            '<button class="slot" id="slot-' +
            i +
            '" data-kit="' +
            id +
            '"><span class="n">' +
            (i + 1) +
            '</span><canvas data-gear="' +
            iconId(id) +
            '"></canvas><span class="qty"></span></button>',
        )
        .join('') +
      '<button class="slot pack-btn" data-bag="true" aria-label="打开背包 (Tab)" title="背包与制作 (Tab)"><span class="n">TAB</span><canvas data-gear="pack"></canvas></button>';
    GearArt.draw($('#portrait'), 'portrait');
    paintGear($('#slots'));
    paintIcons();
    soundButton();
    refresh();
  }
  function stopRoute(message) {
    route = null;
    routeSite = null;
    menuAfterRoute = false;
    $('#travel').hidden = true;
    if (message) notice(message);
  }
  function routeTo(target, id = null, openSite = false) {
    stopRoute();
    route = { x: target.x, y: target.y };
    routeSite = id;
    menuAfterRoute = openSite;
    $('#travel-text').textContent = id ? '前往' + siteBy(id).name : '行进中';
    $('#travel').hidden = false;
  }
  function navState() {
    const selected = ['map', 'journal'].includes(menu) ? menu : 'field';
    document.querySelectorAll('.nav').forEach((b) => {
      const on = b.dataset.menu === selected;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }
  function open(kind, section = '', keepResult = false) {
    if (s.downed && kind !== 'down') kind = 'down';
    if (!menu) {
      focusBack = document.activeElement;
      audio(kind === 'site' && localSite === 'station' ? 'radio' : 'open');
    }
    heldKeys.clear();
    stick = { x: 0, y: 0 };
    resetStick();
    stopRoute();
    document.querySelectorAll('.bar,.hud,#scene,#touch-pad,.statusbar').forEach((el) => (el.inert = true));
    menu = kind;
    sub = section;
    if (!keepResult) lastResult = '';
    $('#notice').hidden = true;
    overlay.hidden = false;
    navState();
    renderPanel();
    (kind === 'down' ? body.querySelector('[data-recover]') : $('#close')).focus({ preventScroll: true });
  }
  function close(force = false) {
    if (!menu) return;
    if (s.downed && !force) return;
    document.querySelectorAll('.bar,.hud,#scene,#touch-pad,.statusbar').forEach((el) => (el.inert = false));
    menu = '';
    sub = '';
    lastResult = '';
    overlay.hidden = true;
    teardownInstrument();
    navState();
    audio('close');
    if (focusBack?.isConnected && !overlay.contains(focusBack)) focusBack.focus({ preventScroll: true });
    else scene.focus({ preventScroll: true });
  }
  const listTabs = (options) =>
    '<div class="tabs">' +
    options
      .map(
        ([id, name]) =>
          '<button data-sub="' +
          id +
          '" class="' +
          (sub === id ? 'selected' : '') +
          '" aria-pressed="' +
          (sub === id) +
          '">' +
          name +
          '</button>',
      )
      .join('') +
    '</div>';
  const goButton = (id, text = '标记并前往') =>
    siteBy(id)
      ? '<button class="solid" data-go="' + id + '"><i data-i="objective"></i>' + esc(text) + '</button>'
      : '';
  const resultHtml = () =>
    lastResult ? '<div role="status" class="action-result">' + esc(lastResult) + '</div>' : '';
  function elapsed(value) {
    const time = Math.floor(Number(value) || 0),
      day = Math.floor(time / 1440) + 1;
    return (
      '第 ' +
      day +
      ' 天 · ' +
      String(Math.floor((time % 1440) / 60)).padStart(2, '0') +
      ':' +
      String(time % 60).padStart(2, '0')
    );
  }
  function journalPanel() {
    sub ||= 'mission';
    let out = listTabs([
      ['mission', '当前任务'],
      ['side', '委托'],
      ['log', '值班记录'],
      ['works', '长期巡护'],
    ]);
    const o = Game.objective(s),
      end = Game.ending(s);
    const needsBench = o.steps.find((step) => !step.done)?.text.includes('背包制作台');
    const objectiveButton = needsBench
      ? '<button class="solid" data-open="bag" data-section="craft">打开背包制作台</button>'
      : goButton(o.targetId, '前往' + (siteBy(o.targetId)?.name || '目标地点'));
    if (sub === 'mission') {
      out +=
        '<div class="chapter-strip"><div class="eyebrow">' +
        esc(o.chapter) +
        '</div><h3>' +
        esc(o.title) +
        '</h3><p>' +
        esc(o.description) +
        '</p></div><ul class="steps">' +
        o.steps.map((a) => '<li class="' + (a.done ? 'done' : '') + '">' + esc(a.text) + '</li>').join('') +
        '</ul><div class="button-row">' +
        objectiveButton +
        (end ? '<button class="outline" data-open="ending">重读结局</button>' : '') +
        '</div>';
    } else if (sub === 'side') {
      const quests = Game.sidequests(s);
      out +=
        '<div class="list">' +
        quests
          .map(
            (q) =>
              '<article class="record ' +
              (q.done ? 'done' : '') +
              '"><time>' +
              (q.done ? '已完成' : q.unlocked ? '可以接取' : '尚待线索') +
              '</time><h4>' +
              esc(q.title) +
              '</h4><p>' +
              esc(q.description) +
              '</p>' +
              (!q.done && q.unlocked && q.targetId
                ? '<div class="button-row">' + goButton(q.targetId, '前往地点') + '</div>'
                : '') +
              '</article>',
          )
          .join('') +
        '</div>';
    } else if (sub === 'works') {
      const projects = Game.projects?.(s) || [];
      out +=
        '<div class="list">' +
        projects
          .map(
            (p) =>
              '<article class="record"><time>' +
              (p.done ? '已完成' : p.built ? '正在巡护' : p.unlocked ? '可筹备' : '终章后开放') +
              '</time><h4>' +
              esc(p.title) +
              '</h4><p>' +
              esc(p.description) +
              '</p>' +
              (p.steps?.length
                ? '<ul class="steps">' +
                  p.steps
                    .map(
                      (step) => '<li class="' + (step.done ? 'done' : '') + '">' + esc(step.text) + '</li>',
                    )
                    .join('') +
                  '</ul>'
                : '') +
              (p.unlocked && p.targetId
                ? '<div class="button-row">' +
                  goButton(p.targetId, '前往' + siteBy(p.targetId).name) +
                  '</div>'
                : '') +
              '</article>',
          )
          .join('') +
        '</div>';
    } else {
      const notes = Game.journal(s);
      out +=
        '<div class="list">' +
        notes
          .map(
            (n) =>
              '<article class="record"><time>' +
              esc(typeof n.time === 'number' ? elapsed(n.time) : n.time) +
              ' · ' +
              esc(n.type || '记录') +
              '</time><h4>' +
              esc(n.title || '巡护记录') +
              '</h4><p>' +
              esc(n.text) +
              '</p></article>',
          )
          .join('') +
        '</div>';
    }
    return out;
  }
  function mapPanel() {
    sub ||= 'chart';
    let out = listTabs([
      ['chart', '地形图'],
      ['eco', '生态观测'],
    ]);
    if (sub === 'eco') {
      const rows = [
        ['water', '水体', '河道蓄水量影响取水和湿地动物。'],
        ['plants', '植被', '沿岸草木为食草动物提供食物。'],
        ['wildlife', '野生动物', '观察出没频率，留意采集带来的变化。'],
        ['pollution', '污染', '水体污染会影响湿地的恢复。'],
      ];
      return (
        out +
        '<div class="eco-grid">' +
        rows
          .map(
            ([id, name, hint]) =>
              '<div class="eco-card"><header>' +
              name +
              '<span>' +
              Math.round(s.eco[id]) +
              ' / 100</span></header><div class="eco-bar"><b style="width:' +
              clamp(s.eco[id], 0, 100) +
              '%;background:' +
              (id === 'pollution' ? '#c19568' : '#a5bb84') +
              '"></b></div><small>' +
              hint +
              '</small></div>',
          )
          .join('') +
        '</div>'
      );
    }
    const obj = Game.objective(s);
    chosenSite ||= obj.targetId || 'camp';
    const location = siteBy(chosenSite) || World.sites[0];
    chosenSite = location.id;
    return (
      out +
      '<div class="survey-layout"><div class="chart"><canvas id="big-map" width="480" height="330" aria-label="河口地形图"></canvas><div class="legend"><span>▲ 巡护员</span><strong>◇ 任务</strong><span>▪ 地点</span></div></div><div class="site-list">' +
      World.sites
        .map(
          (p) =>
            '<button class="map-site ' +
            (p.id === chosenSite ? 'selected' : '') +
            '" data-pin="' +
            p.id +
            '"><i></i>' +
            esc(p.name) +
            '<span>' +
            (p.id === obj.targetId
              ? '◇ 任务'
              : Math.round(Math.hypot(s.player.x - p.x, s.player.y - p.y)) + ' 格') +
            '</span></button>',
        )
        .join('') +
      '</div></div><div class="item-detail"><div><h3>' +
      esc(location.name) +
      '</h3><p>' +
      esc(labels[location.id]?.[2] || location.district) +
      '</p></div>' +
      goButton(location.id, '前往') +
      '</div>'
    );
  }
  function actionsHtml(rows, craft = false) {
    return (
      '<div class="list">' +
      rows
        .map((a) => {
          const cost =
            craft && a.cost
              ? Object.entries(a.cost)
                  .map(([id, n]) => (Game.items[id]?.name || id) + ' ' + (s.bag[id] || 0) + '/' + n)
                  .join(' · ')
              : '';
          return (
            '<button class="action-row ' +
            (a.type === '主线' ? 'main-action' : '') +
            '" data-' +
            (craft ? 'craft' : 'act') +
            '="' +
            esc(a.id) +
            '" ' +
            (a.available === false ? 'disabled' : '') +
            '><span class="tag">' +
            esc(craft ? '制作' : a.type || '行动') +
            '</span><span class="action-text"><b>' +
            esc(a.name) +
            '</b><small>' +
            esc(a.description || '') +
            '</small>' +
            (cost ? '<small>' + esc(cost) + '</small>' : '') +
            (a.available === false && a.reason ? '<small>' + esc(a.reason) + '</small>' : '') +
            '</span><span class="action-cost">' +
            (a.minutes ? '+' + esc(a.minutes) + ' 分' : '›') +
            '</span></button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function bagPanel() {
    sub ||= 'items';
    let out =
      listTabs([
        ['items', '背包物资'],
        ['craft', '制作台'],
        ['status', '身体状态'],
      ]) + resultHtml();
    if (sub === 'craft') return out + actionsHtml(Game.recipes(s), true);
    if (sub === 'status') {
      const advice = {
        health: '包扎可恢复生命，也可在巡护屋留观。',
        water: '饮用水壶补水。营火营地的雨棚可以取水。',
        food: '口粮与块根能补充饱食。芦苇湾能挖到块根。',
        energy: '回营火营地休息两小时可恢复体力。',
      };
      return (
        out +
        '<div class="eco-grid">' +
        stats
          .map(
            ([id, name, icon, color]) =>
              '<div class="eco-card"><header><span><i data-i="' +
              icon +
              '" style="color:' +
              color +
              '"></i> ' +
              name +
              '</span><span>' +
              Math.round(s.stats[id]) +
              ' / 100</span></header><div class="eco-bar"><b style="width:' +
              clamp(s.stats[id], 0, 100) +
              '%;background:' +
              color +
              '"></b></div><small>' +
              advice[id] +
              '</small></div>',
          )
          .join('') +
        '</div><div class="button-row">' +
        ['water', 'ration', 'bandage']
          .filter((id) => s.bag[id] > 0)
          .map(
            (id) =>
              '<button class="outline" data-use="' + id + '">使用' + esc(Game.items[id].name) + '</button>',
          )
          .join('') +
        goButton('camp', '回营地') +
        '</div>'
      );
    }
    const stock = Object.entries(s.bag).filter(([id, n]) => n > 0 && Game.items[id]);
    if (!stock.some(([id]) => id === selectedItem)) selectedItem = stock[0]?.[0];
    const item = Game.items[selectedItem];
    return (
      out +
      '<div class="inventory-grid">' +
      stock
        .map(
          ([id, n]) =>
            '<button class="stock ' +
            (id === selectedItem ? 'selected' : '') +
            '" data-item="' +
            esc(id) +
            '"><canvas data-gear="' +
            esc(iconId(id)) +
            '"></canvas><span><b>' +
            esc(Game.items[id].name) +
            '</b><small>× ' +
            n +
            '</small></span></button>',
        )
        .join('') +
      '</div>' +
      (item
        ? '<div class="item-detail"><div><h3>' +
          esc(item.name) +
          '</h3><p>' +
          esc(item.description) +
          '</p></div>' +
          (item.usable ? '<button class="solid" data-use="' + esc(selectedItem) + '">使用</button>' : '') +
          '</div>'
        : '<p>背包已空。去营地或附近的资源点搜集物资。</p>')
    );
  }
  function settingsPanel() {
    return (
      '<div class="setting"><span>环境音与行动音效</span><button data-option="sound" aria-pressed="' +
      prefs.sound +
      '">' +
      (prefs.sound ? '开启' : '关闭') +
      '</button></div>' +
      '<label class="setting"><span>音量 <b id="volume-value">' +
      Math.round(prefs.volume * 100) +
      '%</b></span><input data-range="volume" type="range" min="0" max="100" value="' +
      Math.round(prefs.volume * 100) +
      '"></label>' +
      '<label class="setting"><span>视野缩放 <b id="zoom-value">' +
      Math.round(prefs.zoom * 100) +
      '%</b></span><input data-range="zoom" type="range" min="80" max="135" step="5" value="' +
      Math.round(prefs.zoom * 100) +
      '"></label>' +
      '<div class="setting"><span>地点标记</span><button data-option="markers" aria-pressed="' +
      prefs.markers +
      '">' +
      (prefs.markers ? '显示' : '隐藏') +
      '</button></div>' +
      '<div class="setting"><span>减少动态效果</span><button data-option="reduce" aria-pressed="' +
      prefs.reduce +
      '">' +
      (prefs.reduce ? '开启' : '关闭') +
      '</button></div>' +
      '<div class="commands"><span><kbd>WASD / ↑↓←→</kbd>移动</span><span><kbd>E</kbd>交互</span><span><kbd>1–4</kbd>装备</span><span><kbd>C</kbd>制作</span><span><kbd>Tab</kbd>背包</span><span><kbd>Esc</kbd>返回</span></div>' +
      '<div class="button-row"><button class="solid" data-close>返回现场</button><button class="outline" data-save>保存进度</button><button class="outline" data-open="reset">重新开始</button></div>'
    );
  }
  let instrumentId = '',
    releaseInstrument = null;
  function teardownInstrument() {
    if (releaseInstrument) {
      releaseInstrument();
      releaseInstrument = null;
    }
  }
  function renderPanel() {
    const hadFocus = body.contains(document.activeElement);
    const oldButton = hadFocus && document.activeElement.closest('button');
    const oldData = oldButton ? Object.entries(oldButton.dataset)[0] : null;
    teardownInstrument();
    let title = '',
      code = '',
      html = '';
    if (menu === 'site') {
      const site = siteBy(localSite),
        details = labels[localSite],
        o = Game.objective(s);
      title = site.name;
      code = 'FIELD STATION  /  ' + site.district;
      html =
        resultHtml() +
        '<div class="site-feature"><span class="site-icon"><i data-i="' +
        details[1] +
        '"></i></span><p>' +
        esc(details[2]) +
        '</p></div>' +
        actionsHtml(Game.actions(s, localSite));
      if (lastResult && o.targetId && o.targetId !== localSite)
        html +=
          '<div class="button-row">' +
          goButton(o.targetId, '继续前往' + siteBy(o.targetId).name) +
          '</div>';
    } else if (menu === 'instrument') {
      const act = Game.actions(s, localSite).find((a) => a.id === instrumentId);
      code = 'FIELD INSTRUMENT  /  ' + siteBy(localSite).name;
      title = act?.name || '现场仪器';
      html = '<div id="instrument"></div>';
    } else if (menu === 'map') {
      code = 'REGIONAL SURVEY  /  07';
      title = '区域地图';
      html = mapPanel();
    } else if (menu === 'journal') {
      code = 'RANGER LOG  /  07';
      title = '生存手记';
      html = journalPanel();
    } else if (menu === 'bag') {
      code = 'FIELD KIT  /  07';
      title = '巡护背包';
      html = bagPanel();
    } else if (menu === 'settings') {
      code = 'FIELD SYSTEM  /  PAUSED';
      title = '设置与暂停';
      html = settingsPanel();
    } else if (menu === 'reset') {
      code = 'FIELD SYSTEM';
      title = '重新开始巡护';
      html =
        '<p>新一轮巡护将替换这台浏览器里的当前进度，从第一天早上的营地交接开始。</p><div class="button-row"><button class="solid" data-open="settings">保留当前进度</button><button class="outline" data-restart>开始新的一轮</button></div>';
    } else if (menu === 'down') {
      code = 'RESCUE LOG';
      title = '值守中断';
      html =
        '<p class="closing">巡线人沿着你留下的路标找到了你。你需要回营地接受照料，三小时后重新出发。</p><div class="button-row"><button class="solid" data-recover>接受救援</button></div>';
    } else if (menu === 'ending') {
      const e = Game.ending(s);
      code = 'EPILOGUE  /  河口盆地';
      title = e.title;
      html =
        '<span class="ending-mark">终 章</span><p class="closing">' +
        esc(e.text) +
        '</p><div class="button-row"><button class="solid" data-close>回到河口，自由巡护</button><button class="outline" data-open="journal" data-section="log">翻阅值班记录</button></div>';
    }
    dialog.dataset.kind = menu;
    $('#dialog-title').textContent = title;
    $('#dialog-kicker').textContent = code;
    $('#close').hidden = menu === 'down';
    body.innerHTML = html;
    body.scrollTop = 0;
    paintIcons(body);
    paintGear(body);
    if (menu === 'map' && sub === 'chart') World.drawMap($('#big-map'), s, true, chosenSite);
    if (menu === 'instrument')
      releaseInstrument = Instruments.mount(
        $('#instrument'),
        instrumentId,
        () => {
          menu = 'site';
          applyResult(Game.act(s, localSite, instrumentId), 'success');
        },
        () => {
          menu = 'site';
          renderPanel();
        },
      );
    if (hadFocus) {
      const replacement =
        oldData &&
        Array.from(body.querySelectorAll('button:not(:disabled)')).find(
          (b) => b.dataset[oldData[0]] === oldData[1],
        );
      (replacement || body.querySelector('button:not(:disabled)') || $('#close')).focus({
        preventScroll: true,
      });
    }
  }
  function applyResult(result, fx = 'use') {
    refresh();
    save();
    audio(result.ok ? fx : 'fail');
    if (s.downed) {
      open('down');
      return;
    }
    const e = Game.ending(s);
    if (e && e.id !== flashEnd) {
      flashEnd = e.id;
      open('ending');
      return;
    }
    if (menu) {
      lastResult = result.message;
      renderPanel();
    } else notice(result.message);
  }
  function useKit(id) {
    if (Game.items[id]?.usable) applyResult(Game.use(s, id), id === 'water' ? 'water' : 'use');
    else {
      selectedItem = id;
      open('bag', 'items');
    }
  }
  function interact(id) {
    const nearest = nearby();
    if (!nearest) {
      notice('靠近地点标记后按 E 交互。');
      return;
    }
    localSite =
      id && siteBy(id) && Math.hypot(s.player.x - siteBy(id).x, s.player.y - siteBy(id).y) < 1.9
        ? id
        : nearest.id;
    open('site');
  }
  $('#interact').onclick = () => interact();
  $('#survivor-status').onclick = () => open('bag', 'status');
  $('#survivor-status').onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open('bag', 'status');
    }
  };
  $('#minimap-open').onclick = () => {
    chosenSite = currentMapTarget;
    open('map', 'chart');
  };
  $('#mission-tracker').onclick = () => open('journal', 'mission');
  $('#sound-toggle').onclick = () => {
    setSound(!prefs.sound);
    if (prefs.sound) audio('radio');
    if (menu === 'settings') renderPanel();
  };
  $('#settings').onclick = () => (menu === 'settings' ? close() : open('settings'));
  $('#close').onclick = () => close();
  $('#stop-travel').onclick = () => stopRoute();
  $('.primary').onclick = (e) => {
    const b = e.target.closest('[data-menu]');
    if (!b) return;
    if (b.dataset.menu === 'field' || menu === b.dataset.menu) {
      close();
      return;
    }
    if (b.dataset.menu === 'map') chosenSite = currentMapTarget;
    open(b.dataset.menu);
  };
  $('#slots').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.kit) useKit(b.dataset.kit);
    else open('bag');
  };
  overlay.onclick = (e) => {
    if (e.target === overlay) close();
  };
  body.addEventListener('input', (e) => {
    const option = e.target.dataset.range;
    if (!option) return;
    prefs[option] = Number(e.target.value) / 100;
    $('#' + option + '-value').textContent = e.target.value + '%';
    if (option === 'volume') FieldAudio.setVolume(prefs.volume);
    savePrefs();
    if (option === 'zoom') draw();
  });
  body.addEventListener('click', (e) => {
    if (e.target.id === 'big-map') {
      const pin = World.siteAtMap(e.target, e.clientX, e.clientY);
      if (pin) {
        chosenSite = pin.id;
        renderPanel();
        audio('click');
      }
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.sub) {
      lastResult = '';
      sub = d.sub;
      renderPanel();
      audio('click');
    } else if (d.open) open(d.open, d.section || '');
    else if ('close' in d) close();
    else if (d.pin) {
      chosenSite = d.pin;
      renderPanel();
      audio('click');
    } else if (d.go) {
      const site = siteBy(d.go);
      close();
      routeTo(site, site.id, true);
    } else if (d.act) {
      if (globalThis.Instruments?.has(d.act)) {
        instrumentId = d.act;
        open('instrument');
      } else applyResult(Game.act(s, localSite, d.act), 'success');
    } else if (d.item) {
      selectedItem = d.item;
      lastResult = '';
      renderPanel();
      audio('click');
    } else if (d.use) applyResult(Game.use(s, d.use), d.use === 'water' ? 'water' : 'use');
    else if (d.craft) applyResult(Game.craft(s, d.craft), 'craft');
    else if (d.option) {
      if (d.option === 'sound') setSound(!prefs.sound);
      else prefs[d.option] = !prefs[d.option];
      savePrefs();
      renderPanel();
      draw();
    } else if ('save' in d) save(true);
    else if ('restart' in d) {
      s = newRun();
      minuteCarry = 0;
      fieldTime = 0;
      flashEnd = '';
      chosenSite = null;
      selectedItem = null;
      lastFrame = 0;
      lastDraw = 0;
      close(true);
      refresh();
      save();
      draw();
      notice('第 1 天。交接簿就在营地桌上。');
    } else if ('recover' in d) {
      const result = Game.recover(s);
      close(true);
      applyResult(result, 'success');
      draw();
    }
  });
  scene.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || menu || s.downed) return;
    scene.focus({ preventScroll: true });
    const dst = World.goalAt(scene, e.clientX, e.clientY);
    if (!dst) return;
    const id = dst.siteId || null;
    if (id && siteBy(id) && Math.hypot(s.player.x - siteBy(id).x, s.player.y - siteBy(id).y) < 1.5) {
      interact(id);
      return;
    }
    routeTo(dst, id, !!id);
    audio('click');
  });
  const directionKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (menu === 'instrument') {
        menu = 'site';
        renderPanel();
      } else if (menu) close();
      else if (route) stopRoute();
      else open('settings');
      return;
    }
    if (menu) {
      if (key === 'tab') {
        const buttons = Array.from(
          dialog.querySelectorAll(
            'button:not(:disabled):not([hidden]), input:not(:disabled), [tabindex="0"]',
          ),
        ).filter((x) => x.offsetParent !== null);
        if (
          buttons.length &&
          ((e.shiftKey && document.activeElement === buttons[0]) ||
            (!e.shiftKey && document.activeElement === buttons.at(-1)))
        ) {
          e.preventDefault();
          (e.shiftKey ? buttons.at(-1) : buttons[0]).focus();
        }
      } else if (
        !e.repeat &&
        !e.target.closest('input,textarea') &&
        ((key === 'm' && menu === 'map') ||
          (key === 'j' && menu === 'journal') ||
          (key === 'c' && menu === 'bag' && sub === 'craft'))
      ) {
        e.preventDefault();
        close();
      }
      return;
    }
    if (directionKeys.has(key)) {
      e.preventDefault();
      heldKeys.add(key);
      if (route) stopRoute();
      return;
    }
    if (e.repeat) return;
    if (key === 'e') {
      e.preventDefault();
      interact();
    } else if (key === 'm') {
      e.preventDefault();
      chosenSite = currentMapTarget;
      open('map', 'chart');
    } else if (key === 'j') {
      e.preventDefault();
      open('journal');
    } else if (key === 'tab' || key === 'b' || key === 'c') {
      e.preventDefault();
      open('bag', key === 'c' ? 'craft' : 'items');
    } else if (/^[1-4]$/.test(key)) {
      e.preventDefault();
      useKit(kit[Number(key) - 1]);
    }
  });
  document.addEventListener('keyup', (e) => heldKeys.delete(e.key.toLowerCase()));
  const pad = $('#touch-pad');
  let padPointer = null;
  function resetStick() {
    padPointer = null;
    stick = { x: 0, y: 0 };
    pad.firstElementChild.style.transform = '';
  }
  function dragStick(e) {
    if (e.pointerId !== padPointer) return;
    const r = pad.getBoundingClientRect(),
      dx = (e.clientX - r.left - r.width / 2) / 22,
      dy = (e.clientY - r.top - r.height / 2) / 22;
    const scale = Math.max(1, Math.hypot(dx, dy));
    stick = { x: dx / scale, y: dy / scale };
    pad.firstElementChild.style.transform = 'translate(' + stick.x * 16 + 'px,' + stick.y * 16 + 'px)';
  }
  pad.onpointerdown = (e) => {
    if (menu) return;
    padPointer = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    stopRoute();
    dragStick(e);
  };
  pad.onpointermove = dragStick;
  pad.onpointerup = resetStick;
  pad.onpointercancel = resetStick;
  document.addEventListener('visibilitychange', () => {
    heldKeys.clear();
    resetStick();
    lastFrame = 0;
    FieldAudio.pause(document.hidden);
    if (document.hidden) save();
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
    resetStick();
  });
  window.addEventListener('pagehide', () => save());
  // Browsers require a gesture to re-enable previously selected audio after a reload.
  const activateAudio = () => {
    if (prefs.sound) {
      FieldAudio.setVolume(prefs.volume);
      FieldAudio.setEnabled(true);
    }
    window.removeEventListener('pointerdown', activateAudio, true);
    window.removeEventListener('keydown', activateAudio, true);
  };
  window.addEventListener('pointerdown', activateAudio, true);
  window.addEventListener('keydown', activateAudio, true);
  function draw() {
    World.render(scene, s, {
      time: fieldTime,
      zoom: prefs.zoom,
      markers: prefs.markers,
      targetId: currentMapTarget,
      waypoint: route,
      reducedMotion: prefs.reduce,
    });
  }
  function frame(now) {
    const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, 0.12) : 0;
    lastFrame = now;
    if (!document.hidden && !menu && !s.downed) {
      fieldTime += dt;
      const ox = s.player.x,
        oy = s.player.y;
      const key = (a, b) => Number(heldKeys.has(a) || heldKeys.has(b));
      const dx = key('d', 'arrowright') - key('a', 'arrowleft') + stick.x;
      const dy = key('s', 'arrowdown') - key('w', 'arrowup') + stick.y;
      if (Math.hypot(dx, dy) > 0.08) {
        const factor = (3.55 * dt) / (Math.max(1, Math.hypot(dx, dy)) * Math.SQRT2);
        World.move(s, (dx + dy) * factor, (dy - dx) * factor);
      } else if (route) {
        const done = World.stepTo(s, route, dt);
        if (done) {
          const dest = routeSite,
            autopen = menuAfterRoute;
          stopRoute();
          if (dest && autopen) {
            if (Math.hypot(s.player.x - siteBy(dest).x, s.player.y - siteBy(dest).y) < 1.9) interact(dest);
            else notice('前路受阻，试试从附近的道路接近。');
          }
        }
      }
      const distance = Math.hypot(s.player.x - ox, s.player.y - oy);
      if (distance > 0.0001) {
        stepSound += distance;
        if (stepSound > 0.86) {
          stepSound = 0;
          audio('step');
        }
      } else s.player.walk = 0;
      minuteCarry += dt;
      if (minuteCarry >= 6) {
        Game.tick(s, Math.floor(minuteCarry / 6), distance > 0.0001);
        minuteCarry %= 6;
      }
      autoSave += dt;
      if (autoSave >= 12) {
        save();
        autoSave = 0;
      }
      if (s.downed) {
        save();
        open('down');
      }
    }
    if (!document.hidden) {
      if (now - lastHud > 350) {
        refresh();
        lastHud = now;
      }
      if (!menu || !lastDraw) {
        if (now - lastDraw >= 1000 / 36 || !lastDraw) {
          draw();
          lastDraw = now;
        }
      }
    }
    requestAnimationFrame(frame);
  }
  const resize = new ResizeObserver(() => {
    draw();
    World.drawMap($('#minimap'), s, false);
    if (menu === 'map' && sub === 'chart') World.drawMap($('#big-map'), s, true, chosenSite);
  });
  initHud();
  draw();
  resize.observe($('#stage'));
  flashEnd = Game.ending(s)?.id || '';
  if (s.downed) open('down');
  requestAnimationFrame(frame);
})();
