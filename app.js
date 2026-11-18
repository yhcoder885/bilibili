(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const scene = $('#scene');
  const overlay = $('#overlay');
  const dialog = $('#dialog');
  const body = $('#dialog-body');
  const icons = {
    pause: '<path d="M7 4h3v16H7zm7 0h3v16h-3z"/>',
    bag: '<path d="M6 7h12l2 4v10H4V11zm3-1V4h6v2M5 12h14M9 15h6v3H9z"/>',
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
    ['health', '生命', 'heart', '#855c4d'],
    ['water', '水分', 'drop', '#4b7377'],
    ['food', '饱食', 'food', '#9a8056'],
    ['energy', '体力', 'bolt', '#6b7b65'],
  ];
  const prefKey = 'ashtide.field.settings.v1';
  let prefs = {
    sound: true,
    volume: 0.62,
    music: 0.8,
    effects: 0.9,
    zoom: 1,
    markers: true,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  try {
    const p = JSON.parse(localStorage.getItem(prefKey));
    if (p && typeof p === 'object') {
      for (const k of ['sound', 'markers', 'reduce']) if (typeof p[k] === 'boolean') prefs[k] = p[k];
      for (const k of ['music', 'effects']) if (Number.isFinite(p[k])) prefs[k] = clamp(p[k], 0, 1);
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
  const loaded = Game.load();
  let s = loaded || newRun();
  let atTitle = true,
    suspended = false,
    motion = null,
    mapRegion = s.region || 'basin';
  let started = Boolean(loaded),
    crossing = false;
  const media = (path) => globalThis.ASHTIDE_MEDIA?.[path] || path;
  const currentRegion = () => s.region || 'basin';
  const regions = () =>
    World.regions || [{ id: 'basin', name: '河口盆地', description: '七号泵站和两岸的聚落。' }];
  const sitesIn = (region) => (World.sitesFor ? World.sitesFor(region) : World.sites);
  const regionData = (id) => regions().find((r) => r.id === id) || regions()[0];
  const entryArt = (id) => media('assets/art/' + (id === 'basin' ? 'estuary' : id) + '.webp');
  const regionOf = (site) => site?.region || 'basin';
  const regionMinutes = (from, to) =>
    from === to
      ? 0
      : 25 +
        10 * Math.abs(regions().findIndex((r) => r.id === from) - regions().findIndex((r) => r.id === to));
  async function regionTravel(site) {
    const from = currentRegion(),
      to = regionOf(site);
    if (from !== to) {
      if (crossing) return;
      crossing = true;
      $('#crossing-name').textContent = regionData(to).name;
      $('#crossing-caption').textContent =
        from === 'basin' ? '离开河口盆地，沿水文巡线前行。' : '沿旧巡线前往下一处驿站。';
      $('#crossing-art').src = entryArt(to);
      $('#crossing').hidden = false;
      $('#field-hud').hidden = true;
      await Promise.all([
        PrintArt.prepare(to),
        new Promise((resolve) => setTimeout(resolve, prefs.reduce ? 0 : 1000)),
      ]);
      crossing = false;
      $('#crossing').hidden = true;
      $('#field-hud').hidden = false;
      Game.tick(s, regionMinutes(from, to), true);
      if (s.downed) {
        save();
        open('down');
        return;
      }
      World.enterRegion(s, to);
      s.weather = Game.ecologyAt(s, to).weather;
      mapRegion = to;
      refresh();
      save();
      draw();
    }
    routeTo(site, site.id, true);
  }
  if (World.validPosition && !World.validPosition(s.player.x, s.player.y, currentRegion())) {
    if (World.enterRegion) World.enterRegion(s, currentRegion());
    else Object.assign(s.player, World.start);
  }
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
    noticeTimer;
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
    if (!started) return;
    const saved = Game.save(s) !== false;
    if (show || !saved) notice(saved ? '巡护进度已保存。' : '设备存储不可用，进度尚未保存。');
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
    FieldAudio.setMusicVolume?.(prefs.music);
    FieldAudio.setEffectsVolume?.(prefs.effects);
    FieldAudio.setEnabled(on);
    soundButton();
    savePrefs();
  }
  function nearby() {
    return World.nearest(s);
  }
  function closest() {
    return sitesIn(currentRegion()).reduce((a, b) =>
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
    $('#region-name').textContent = regionData(currentRegion()).name;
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

    $('#quest-step').textContent = ending
      ? '写下救援后的巡护记录'
      : o.steps.find((x) => !x.done)?.text || '查看手记';
    $('#interact').disabled = !active;
    $('#interact-name').textContent = active?.name || '附近无人';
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
    $('#survivor-status').hidden = !condition;
    $('#condition-name').textContent = condition + ' · 查看状态';
    currentMapTarget = o.targetId;
    FieldAudio.environment({
      weather: s.weather,
      clock: s.clock,
      eco: Game.ecologyAt?.(s, currentRegion()) || s.eco,
      siteId: active?.id || '',
      region: currentRegion(),
      menu: atTitle ? 'title' : menu,
      endingId: s.endingId,
    });
  }
  function initHud() {
    document.querySelectorAll('[data-asset]').forEach((el) => (el.src = media(el.dataset.asset)));
    $('#begin').firstChild.textContent = started ? '继续巡护 ' : '开始巡护 ';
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
  function open(kind, section = '', keepResult = false) {
    if (!atTitle && s.downed && kind !== 'down') kind = 'down';
    if (!menu) {
      focusBack = document.activeElement;
      audio(kind === 'site' && localSite === 'station' ? 'radio' : 'open');
    }
    heldKeys.clear();
    stick = { x: 0, y: 0 };
    resetStick();
    stopRoute();
    document.querySelectorAll('.bar,.hud,#scene,#touch-pad,.statusbar').forEach((el) => (el.inert = true));
    if (kind === 'map') {
      mapRegion = currentRegion();
      if (!chosenSite || regionOf(siteBy(chosenSite)) !== mapRegion) chosenSite = closest().id;
    }
    if (kind === 'journal') guideRegion = currentRegion();
    menu = kind;
    sub = section;
    if (!keepResult) lastResult = '';
    $('#notice').hidden = true;
    $('#title-screen').inert = true;
    overlay.hidden = false;
    renderPanel();
    (kind === 'down' ? body.querySelector('[data-recover]') : $('#close')).focus({ preventScroll: true });
  }
  function close(force = false) {
    if (!menu) return;
    if (!atTitle && s.downed && !force) return;
    document.querySelectorAll('.bar,.hud,#scene,#touch-pad,.statusbar').forEach((el) => (el.inert = false));
    menu = '';
    sub = '';
    lastResult = '';
    overlay.hidden = true;
    teardownInstrument();
    audio('close');
    $('#title-screen').inert = false;
    if (atTitle) {
      $('#begin').focus({ preventScroll: true });
      return;
    }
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
      ['guide', '野外志'],
      ['log', '值班记录'],
      ['works', '长期巡护'],
    ]);
    const o = Game.objective(s),
      end = Game.ending(s);
    const needsBench = o.steps.find((step) => !step.done)?.text.includes('背包制作台');
    const objectiveButton = needsBench
      ? '<button class="solid" data-open="bag" data-section="craft">打开背包制作台</button>'
      : goButton(o.targetId, '前往' + (siteBy(o.targetId)?.name || '目标地点'));
    if (sub === 'guide') return out + guidePanel();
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
      const missions = Game.fieldGuide(s, 'basin').expeditions;

      out +=
        '<h3 class="subhead">外区调查</h3><div class="list">' +
        Array.from(
          missions,
          (q) =>
            '<article class="record"><time>' +
            esc(q.done ? '调查完结' : regionData(regionOf(siteBy(q.targetId))).name) +
            '</time><h4>' +
            esc(q.title) +
            '</h4><p>' +
            esc(q.description) +
            '</p><ul class="steps">' +
            (q.steps || [])
              .map((a) => '<li class="' + (a.done ? 'done' : '') + '">' + esc(a.text) + '</li>')
              .join('') +
            '</ul>' +
            (!q.done ? goButton(q.targetId, '前往调查') : '') +
            '</article>',
        ).join('') +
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
  let guideRegion = currentRegion();
  function regionStrip(selected, attr) {
    return (
      '<div class="region-strip" aria-label="选择巡护地区">' +
      regions()
        .map(
          (r) =>
            '<button class="region-card ' +
            (r.id === selected ? 'selected' : '') +
            '" data-' +
            attr +
            '="' +
            esc(r.id) +
            '" aria-pressed="' +
            (r.id === selected) +
            '"><img src="' +
            entryArt(r.id) +
            '" alt=""><span>' +
            esc(r.name) +
            '</span></button>',
        )
        .join('') +
      '</div>'
    );
  }
  function guidePanel(region = guideRegion, withRegions = true) {
    const g = Game.fieldGuide(s, region);
    const item = (name, description, extra = '') =>
      '<details><summary>' + esc(name) + '</summary><p>' + esc(description) + '</p>' + extra + '</details>';
    const found = g.discoveries.filter((d) => d.found).length;
    return (
      (withRegions ? regionStrip(region, 'guide-region') : '') +
      '<h3>' +
      esc(g.name) +
      '</h3><div class="weather-note"><span>' +
      esc(g.weather) +
      '</span><span>' +
      esc(g.tide) +
      '</span><span>' +
      esc(g.season) +
      '</span></div><p class="region-summary">' +
      esc(g.summary) +
      '</p><details class="guide-metrics"><summary>查看水文和土壤读数</summary><div class="eco-grid">' +
      g.habitats
        .map(
          (h) =>
            '<article class="eco-card"><header>' +
            esc(h.name) +
            '<span>' +
            esc(Number.isFinite(h.value) ? Math.round(h.value) : h.value) +
            esc(h.unit || '') +
            '</span></header><small>' +
            esc(h.description) +
            '</small></article>',
        )
        .join('') +
      '</div></details><h3 class="subhead">生境与物种</h3><div class="guide-list">' +
      g.species.map((a) => item(a.name + ' · ' + a.status, a.description)).join('') +
      '</div><h3 class="subhead">巡护拾遗 <small>' +
      found +
      ' / ' +
      g.discoveries.length +
      '</small></h3><div class="guide-list">' +
      g.discoveries
        .map((d) =>
          item(
            d.found ? d.title : '未解的痕迹',
            d.found ? d.text : d.hint,
            d.siteId ? goButton(d.siteId, '前往附近') : '',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function mapPanel() {
    sub ||= 'chart';
    const r = regionData(mapRegion),
      sites = sitesIn(mapRegion);
    let out =
      regionStrip(mapRegion, 'region') +
      listTabs([
        ['chart', '地形与路线'],
        ['eco', '生态观测'],
      ]);
    if (sub === 'eco') return out + guidePanel(mapRegion, false);
    const location = sites.find((p) => p.id === chosenSite) || sites[0];
    chosenSite = location.id;
    const travelling = mapRegion !== currentRegion();
    const objective = Game.objective(s);
    return (
      out +
      '<p class="region-summary">' +
      esc(r.description || r.name) +
      '</p><div class="survey-layout"><div class="chart"><canvas id="big-map" width="480" height="300" aria-label="' +
      esc(r.name) +
      '地形图"></canvas><div class="legend">' +
      (travelling ? '' : '<span>▲ 你的位置</span>') +
      '<span>◇ 地点</span></div></div><div class="site-list">' +
      sites
        .map(
          (p) =>
            '<button class="map-site ' +
            (p.id === chosenSite ? 'selected' : '') +
            '" data-pin="' +
            p.id +
            '"><i></i>' +
            esc(p.name) +
            '<span>' +
            (p.id === objective.targetId
              ? '任务'
              : travelling
                ? ''
                : Math.round(Math.hypot(s.player.x - p.x, s.player.y - p.y)) + ' 格') +
            '</span></button>',
        )
        .join('') +
      '</div></div><div class="item-detail"><div><h3>' +
      esc(location.name) +
      '</h3><p>' +
      esc(siteDetails(location)[2]) +
      '</p></div>' +
      goButton(
        location.id,
        travelling ? '渡行 · ' + regionMinutes(currentRegion(), mapRegion) + ' 分' : '前往',
      ) +
      '</div>'
    );
  }
  function siteDetails(site) {
    if (labels[site.id]) return labels[site.id];
    return [
      site.name,
      { coast: 'drop', kiln: 'factory', forest: 'leaf', rail: 'radio' }[site.region] || 'camp',
      site.description || site.district || regionData(regionOf(site)).description,
    ];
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
      ['music', 'effects']
        .map(
          (k, i) =>
            '<label class="setting"><span>' +
            ['配乐', '环境与动作声'][i] +
            ' <b id="' +
            k +
            '-value">' +
            Math.round(prefs[k] * 100) +
            '%</b></span><input data-range="' +
            k +
            '" type="range" min="0" max="100" value="' +
            Math.round(prefs[k] * 100) +
            '"></label>',
        )
        .join('') +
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
      (FieldAudio.nowPlaying?.()
        ? '<p class="playing">正在播放　' +
          esc(FieldAudio.nowPlaying().title) +
          ' · ' +
          esc(FieldAudio.nowPlaying().author) +
          '</p>'
        : '') +
      '<div class="commands"><span><kbd>WASD / ↑↓←→</kbd>移动</span><span><kbd>E</kbd>交互</span><span><kbd>1–4</kbd>装备</span><span><kbd>C</kbd>制作</span><span><kbd>Tab</kbd>背包</span><span><kbd>Esc</kbd>返回</span></div>' +
      '<div class="button-row"><button class="solid" data-close>返回现场</button><button class="outline" data-save>保存进度</button><button class="outline" data-title>回到标题</button><button class="outline" data-open="credits">制作与鸣谢</button><button class="outline" data-open="reset">重新开始</button></div>'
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
        details = siteDetails(site),
        o = Game.objective(s);
      title = site.name;
      code = regionData(currentRegion()).name;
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
      code = siteBy(localSite).name;
      title = act?.name || '现场仪器';
      html = '<div id="instrument"></div>';
    } else if (menu === 'map') {
      code = '巡护图册';
      title = '区域地图';
      html = mapPanel();
    } else if (menu === 'journal') {
      code = '巡护员档案';
      title = '生存手记';
      html = journalPanel();
    } else if (menu === 'bag') {
      code = '随身物资';
      title = '巡护背包';
      html = bagPanel();
    } else if (menu === 'credits') {
      code = '灰潮';
      title = '制作与鸣谢';
      html =
        '<p>场景以木刻的阴影和盐渍的留白绘制。角色、建筑与仪器为游戏专门制作。标题与地区扉页使用生成式插画。部分场景树木、舟车与建筑也采用定制插画转制的像素图块。</p><h3 class="subhead">音乐与声音</h3><div class="credits-list">' +
        (FieldAudio.credits || [])
          .map(
            (c) =>
              '<article><b>' +
              esc(c.title) +
              '</b><p>' +
              esc(c.author) +
              ' · ' +
              esc(c.license) +
              '</p><small>' +
              esc(c.changes || '') +
              '</small><div><a href="' +
              esc(c.source) +
              '" target="_blank" rel="noopener">原作出处</a> · <a href="' +
              esc(c.licenseUrl) +
              '" target="_blank" rel="noopener">许可正文</a></div></article>',
          )
          .join('') +
        '</div>';
    } else if (menu === 'settings') {
      code = '现场已暂停';
      title = '设置与暂停';
      html = settingsPanel();
    } else if (menu === 'reset') {
      code = '进度管理';
      title = '重新开始巡护';
      html =
        '<p>新一轮巡护将替换这台浏览器里的当前进度，从第一天早上的营地交接开始。</p><div class="button-row"><button class="solid" data-open="settings">保留当前进度</button><button class="outline" data-restart>开始新的一轮</button></div>';
    } else if (menu === 'down') {
      code = '巡护记录';
      title = '值守中断';
      html =
        '<p class="closing">巡线人沿着你留下的路标找到了你。你需要回营地接受照料，三小时后重新出发。</p><div class="button-row"><button class="solid" data-recover>接受救援</button></div>';
    } else if (menu === 'ending') {
      const e = Game.ending(s);
      code = '河口盆地';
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
    if (menu === 'map' && sub === 'chart') World.drawMap($('#big-map'), s, true, chosenSite, mapRegion);
    if (menu === 'instrument')
      releaseInstrument = Instruments.mount(
        $('#instrument'),
        instrumentId,
        () => {
          menu = 'site';
          perform(
            instrumentId,
            Game.actions(s, localSite).find((a) => a.id === instrumentId),
            () => Game.act(s, localSite, instrumentId),
            'radio',
          );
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
  function finishMotion() {
    if (!motion) return;
    const callback = motion.finish;
    motion = null;
    $('#performance').hidden = true;
    $('#field-hud').hidden = atTitle;
    if (menu) overlay.hidden = false;
    callback();
  }
  function animationFor(id, action) {
    if (['rest', 'treat', 'field_rest'].includes(id)) return 'rest';
    if (id === 'water') return 'drink';
    if (id === 'bandage') return 'bandage';
    if (
      /修|制作|建|组装|补|引水|泵闸|扳道/.test(action?.name || '') ||
      ['mend', 'prime', 'clear'].includes(id)
    )
      return 'repair';
    if (/采|收|挖|取|割|捞|种|植/.test(action?.name || '') || action?.type === '采集') return 'gather';
    return 'observe';
  }
  function perform(id, entry, callback, fx = 'success', actionOverride) {
    if (motion || crossing) return;
    const result = callback();
    if (!result.ok || prefs.reduce) {
      applyResult(result, fx);
      return;
    }
    save();
    heldKeys.clear();
    resetStick();
    stopRoute();
    overlay.hidden = true;
    $('#field-hud').hidden = true;
    const status = $('#performance');
    status.textContent = entry?.name || Game.items[id]?.name || '巡护';
    status.hidden = false;
    s.player.walk = 0;
    motion = {
      start: performance.now(),
      duration: 1080,
      action: actionOverride || animationFor(id, entry),
      finish: () => applyResult(result, fx),
    };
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
    if (Game.items[id]?.usable)
      perform(id, Game.items[id], () => Game.use(s, id), id === 'water' ? 'water' : 'use');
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
    if (option === 'music') FieldAudio.setMusicVolume(prefs.music);
    if (option === 'effects') FieldAudio.setEffectsVolume(prefs.effects);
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
    if (d.region || d.guideRegion) {
      if (d.region) {
        mapRegion = d.region;
        chosenSite = sitesIn(mapRegion)[0].id;
      } else guideRegion = d.guideRegion;
      renderPanel();
      audio('click');
      return;
    }
    if ('title' in d) {
      showTitle();
      return;
    }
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
      regionTravel(site);
    } else if (d.act) {
      if (globalThis.Instruments?.has(d.act)) {
        instrumentId = d.act;
        open('instrument');
      } else
        perform(
          d.act,
          Game.actions(s, localSite).find((a) => a.id === d.act),
          () => Game.act(s, localSite, d.act),
        );
    } else if (d.item) {
      selectedItem = d.item;
      lastResult = '';
      renderPanel();
      audio('click');
    } else if (d.use)
      perform(d.use, Game.items[d.use], () => Game.use(s, d.use), d.use === 'water' ? 'water' : 'use');
    else if (d.craft)
      perform(
        d.craft,
        Game.recipes(s).find((r) => r.id === d.craft),
        () => Game.craft(s, d.craft),
        'craft',
        'repair',
      );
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
  function tapGround(x, y) {
    const dst = World.goalAt(scene, x, y);
    if (!dst) return;
    const id = dst.siteId || null;
    if (id && siteBy(id) && Math.hypot(s.player.x - siteBy(id).x, s.player.y - siteBy(id).y) < 1.5) {
      interact(id);
      return;
    }
    routeTo(dst, id, Boolean(id));
    audio('click');
  }
  let press = null;
  scene.onpointerdown = (e) => {
    if (e.button !== 0 || menu || s.downed || atTitle || motion) return;
    scene.focus({ preventScroll: true });
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false };
    scene.setPointerCapture(e.pointerId);
  };
  scene.onpointermove = (e) => {
    if (!press || e.pointerId !== press.id || e.pointerType === 'mouse') return;
    const dx = e.clientX - press.x,
      dy = e.clientY - press.y,
      len = Math.hypot(dx, dy);
    if (!press.dragged && len < 9) return;
    if (!press.dragged) {
      press.dragged = true;
      stopRoute();
      pad.style.left = press.x + 'px';
      pad.style.top = press.y + 'px';
      pad.hidden = false;
    }
    const scale = Math.max(23, len);
    stick = { x: dx / scale, y: dy / scale };
    pad.firstElementChild.style.transform = 'translate(' + stick.x * 19 + 'px,' + stick.y * 19 + 'px)';
  };
  scene.onpointerup = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const tapped = !press.dragged;
    resetStick();
    if (tapped) tapGround(e.clientX, e.clientY);
  };
  scene.onpointercancel = () => resetStick();
  const directionKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  document.addEventListener('keydown', (e) => {
    if ((atTitle && !menu) || motion || crossing) return;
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
  function resetStick() {
    press = null;
    stick = { x: 0, y: 0 };
    pad.hidden = true;
  }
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
      FieldAudio.setMusicVolume?.(prefs.music);
      FieldAudio.setEffectsVolume?.(prefs.effects);
      FieldAudio.setEnabled(true);
    }
    window.removeEventListener('pointerdown', activateAudio, true);
    window.removeEventListener('keydown', activateAudio, true);
  };
  window.addEventListener('pointerdown', activateAudio, true);
  window.addEventListener('keydown', activateAudio, true);
  function showTitle() {
    if (motion) finishMotion();
    save();
    close(true);
    stopRoute();
    atTitle = true;
    $('#field-hud').hidden = true;
    $('#title-screen').hidden = false;
    $('#begin').firstChild.textContent = started ? '继续巡护 ' : '开始巡护 ';
    $('#begin').focus({ preventScroll: true });
    refresh();
  }
  async function enterField() {
    const firstRun = !started;
    if ($('#begin').disabled) return;
    $('#begin').disabled = true;
    if (!PrintArt.terrain(currentRegion())) $('#begin').firstChild.textContent = '展开地图 ';
    await PrintArt.prepare(currentRegion());
    $('#begin').disabled = false;
    atTitle = false;
    started = true;
    $('#title-screen').hidden = true;
    $('#field-hud').hidden = false;
    if (prefs.sound) {
      FieldAudio.setVolume(prefs.volume);
      FieldAudio.setMusicVolume?.(prefs.music);
      FieldAudio.setEffectsVolume?.(prefs.effects);
      FieldAudio.setEnabled(true);
    }
    lastFrame = 0;
    refresh();
    draw();
    scene.focus({ preventScroll: true });
    if (s.downed) open('down');
    else if (firstRun)
      notice(
        matchMedia('(pointer:coarse)').matches
          ? '轻点地面行走，按住拖动控制方向。'
          : '点击地面或用方向键移动，按 E 与营地交互。',
      );
  }
  $('#begin').onclick = enterField;
  $('#cover-credits').onclick = () => open('credits');
  globalThis.AshtideApp = {
    back() {
      if (crossing) return true;
      if (motion) {
        finishMotion();
        return true;
      }
      if (menu) {
        if (menu === 'instrument') {
          menu = 'site';
          renderPanel();
        } else close();
        return true;
      }
      if (atTitle) return false;
      if (route) stopRoute();
      else open('settings');
      return true;
    },
    suspend() {
      suspended = true;
      heldKeys.clear();
      resetStick();
      FieldAudio.pause(true);
      save();
    },
    resume() {
      suspended = false;
      lastFrame = 0;
      FieldAudio.pause(false);
    },
  };
  function draw() {
    World.render(scene, s, {
      time: fieldTime,
      zoom: prefs.zoom,
      markers: prefs.markers,
      targetId: currentMapTarget,
      waypoint: route,
      reducedMotion: prefs.reduce,
      action: motion?.action,
      actionPhase: motion ? clamp((performance.now() - motion.start) / motion.duration, 0, 1) : 0,
    });
  }
  function frame(now) {
    const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, 0.12) : 0;
    lastFrame = now;
    if (!atTitle && !suspended && !crossing && !motion && !document.hidden && !menu && !s.downed) {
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
    if (!atTitle && !suspended && !document.hidden) {
      if (motion) {
        draw();
        if (now - motion.start >= motion.duration) finishMotion();
      }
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
    if (!atTitle) draw();

    if (menu === 'map' && sub === 'chart') World.drawMap($('#big-map'), s, true, chosenSite, mapRegion);
  });
  initHud();
  PrintArt.prepare(currentRegion());
  resize.observe($('#stage'));
  flashEnd = Game.ending(s)?.id || '';
  requestAnimationFrame(frame);
})();
