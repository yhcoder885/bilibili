// Offline soundtrack and foley for Ash Tide. Each bus has exactly one media element.
// Direct media playback works on file:// and Android WebView without fetch or CORS.
(() => {
  'use strict';

  const doc = globalThis.document;
  const CC4 = 'https://creativecommons.org/licenses/by/4.0/';
  const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
  const oga = 'https://opengameart.org/content/';
  const mac = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
  const scott = 'https://www.scottbuckley.com.au/library/';
  const credit = (id, title, author, source, licenseUrl, changes) => Object.freeze({
    id, title, author, source, licenseUrl,
    license: licenseUrl === CC0 ? 'CC0 1.0' : 'CC BY 4.0', changes
  });
  const scores = [
    credit('snowfall', 'Snowfall', 'Scott Buckley', scott + 'snowfall/', CC4, '节选 0:04–2:06，调整响度和淡入淡出，转码。'),
    credit('undertow', 'Undertow', 'Scott Buckley', scott + 'undertow/', CC4, '节选 0:19–2:17，调整响度和淡入淡出，转码。'),
    credit('cities', 'Floating Cities', 'Kevin MacLeod (incompetech.com)', mac + 'Floating%20Cities.mp3', CC4, '节选 0:04–2:06，调整响度和淡入淡出，转码。'),
    credit('dawn', 'Lightless Dawn', 'Kevin MacLeod (incompetech.com)', mac + 'Lightless%20Dawn.mp3', CC4, '节选 0:28–2:30，调整响度和淡入淡出，转码。'),
    credit('dreams', 'Dreams Become Real', 'Kevin MacLeod (incompetech.com)', mac + 'Dreams%20Become%20Real.mp3', CC4, '节选 0:07–2:12，调整响度和淡入淡出，转码。')
  ];
  const recordings = [
    credit('rain', 'Rain (loopable)', 'Ylmir', oga + 'rain-loopable', CC0, '窗边雨录音，选取 1.ogg 并处理循环接缝。'),
    credit('birds', 'Ambient Bird Sounds', 'isaiah658', oga + 'ambient-bird-sounds', CC0, '相机录制的鸟群，节选并处理循环接缝。'),
    credit('shore', 'Sea and river wave sounds', 'RandomMind', oga + 'sea-and-river-wave-sounds', CC0, '节选维斯瓦河实地录制的拍岸声，处理循环接缝。'),
    credit('wind', 'Strong Wind Blowing', 'Flixberry Entertainment', oga + 'strong-wind-blowing', CC4, '节选风声，处理循环接缝。'),
    credit('embers', 'Fireplace Sound Loop', 'PagDev', oga + 'fireplace-sound-loop', CC0, '节选壁炉声制作营火循环和添柴声。'),
    credit('footsteps', 'Fantozzi’s Footsteps (Grass/Sand & Stone)', 'Fantozzi；qubodup 分切整理', oga + 'fantozzis-footsteps-grasssand-stone', CC0, '选取沙地和石地各一组左右脚，调整增益并转码。'),
    credit('workshop', '68 Workshop Sounds', 'bart (OpenGameArt)', oga + '68-workshop-sounds', CC0, '从车库工具录音中裁取棘轮、锤击、刮擦、木拍和金属敲击。'),
    credit('water', 'Water Splash and Sand Footsteps', 'Peludo / RNAn (rnan.itch.io)', oga + 'water-splash-and-sand-footsteps', CC0, '节选 splash1，裁去前后静音。'),
    credit('radio', 'Frequency Static Sound Effects', 'bretbernhoft', oga + 'frequency-static-sound-effects', CC0, '节选 static1，无人声，缩短并淡入淡出。')
  ];
  const effectIds = 'water radio craft use open close rustle tap success fail spark sand-l sand-r stone-l stone-r'.split(' ');
  const mediaIds = [...scores.map(s => s.id), 'birds', 'rain', 'wind', 'embers', 'shore', ...effectIds];
  const path = id => 'assets/audio/' + id + '.mp3';
  const mediaUrl = id => globalThis.ASHTIDE_MEDIA?.[path(id)] || path(id);
  const clamp = n => Math.max(0, Math.min(1, n));
  const now = () => performance.now() / 1000;
  const random = (min, max) => min + Math.random() * (max - min);
  const prefs = { master: 0.65, music: 0.83, effects: 0.85 };
  const playlists = {
    shelter: ['snowfall', 'dreams'], marsh: ['dreams', 'undertow'], industry: ['cities', 'dawn'],
    coast: ['undertow', 'snowfall'], kiln: ['dawn', 'cities'], forest: ['dreams', 'snowfall'],
    weather: ['undertow', 'cities'], night: ['dawn', 'undertow'],
    share: ['snowfall'], town: ['undertow'], restored: ['dreams']
  };

  let scene = { clock: 500, weather: '', eco: {}, region: '', siteId: '', menu: '', endingId: '' };
  let enabled = false, paused = false, timer, music, field, foley;
  let sceneKey = '', sceneSince = 0, endingUntil = 0, nextMusic = 0, nextRadio = 0;
  let lastMusic = '', lastMusicScene = '', stepSide = 0, lastStep = -1, duckUntil = 0, heldAt = null;
  const failures = new Map();
  const wanted = () => enabled && !paused && !doc?.hidden;
  const hearing = () => wanted() && prefs.master > 0;
  const area = () => {
    const r = scene.region;
    return [scene.siteId, typeof r === 'string' ? r : r?.id, r?.name].filter(Boolean).join(' ');
  };
  const industrial = () => /station|yard|relay|works|factory|rail|kiln|power|foundry|泵|厂|窑|工业|货场|拆解|中继|铁轨|铁路|仓栈/i.test(area());
  const night = () => {
    const hour = (Number(scene.clock) % 1440 + 1440) % 1440 / 60;
    return hour < 5.5 || hour >= 19;
  };
  function scoreFor(t) {
    if (scene.endingId && (scene.menu === 'ending' || endingUntil > t)) {
      return scene.endingId === 'share' ? 'share' : scene.endingId === 'town' ? 'town' : 'restored';
    }
    if (['title', 'main', 'home'].includes(scene.menu)) return 'shelter';
    if (night()) return 'night';
    if (/雨|灰风|暴风|尘/.test(scene.weather)) return 'weather';
    if (/coast|海堤/.test(area())) return 'coast';
    if (/kiln|窑/.test(area())) return 'kiln';
    if (/forest|杉/.test(area())) return 'forest';
    if (industrial()) return 'industry';
    if (/camp|clinic|village|settlement|营地|聚落|诊所|巡护屋/i.test(area())) return 'shelter';
    return 'marsh';
  }

  function fieldFor() {
    if (['title', 'main', 'home'].includes(scene.menu)) return 'wind';
    if (/雨/.test(scene.weather)) return 'rain';
    if (/coast|海堤/.test(area())) return 'shore';
    if (/camp|营地/i.test(area())) return 'embers';
    if (night() || /风|尘/.test(scene.weather) || industrial()) return 'wind';
    return Number(scene.eco?.wildlife ?? 55) >= 32 ? 'birds' : 'wind';
  }

  function lane() {
    const el = new Audio();
    el.preload = 'none';
    el.volume = 0;
    return { el, id: '', serial: 0, start: 0, fadeAt: null, level: 0, importance: 0, blocked: false };
  }

  function clear(bus, release = false) {
    if (!bus) return;
    bus.serial++;
    bus.el.pause();
    bus.el.volume = 0;
    bus.id = '';
    bus.fadeAt = null;
    bus.level = 0;
    if (release && bus.el.hasAttribute('src')) {
      bus.el.removeAttribute('src');
      bus.el.load();
    }
  }

  function play(bus, id, level, loop = false) {
    if (!id || bus.blocked || (failures.get(id) || 0) > now()) return false;
    clear(bus);
    bus.el.src = mediaUrl(id);
    bus.el.loop = loop;
    bus.id = id;
    bus.level = level;
    bus.start = now();
    if (bus === foley) bus.el.volume = clamp(prefs.master * prefs.effects * level);
    startElement(bus);
    return true;
  }

  function startElement(bus) {
    const token = bus.serial, id = bus.id;
    bus.el.play().catch(error => {
      if (token !== bus.serial) return;
      clear(bus);
      if (error?.name === 'NotAllowedError') {
        bus.blocked = true;
        listen(true);
      } else if (error?.name !== 'AbortError') {
        failures.set(id, now() + 30);
      }
    });
  }

  function chooseMusic(key) {
    const choices = playlists[key].filter(id => !(failures.get(id) > now()));
    if (lastMusicScene === key && choices[0] === lastMusic && choices.length > 1) return choices[1];
    return choices[0];
  }

  function mix(t) {
    if (!music) return;
    const master = hearing() ? prefs.master : 0;
    const duck = t < duckUntil ? 0.76 : 0.76 + 0.24 * clamp((t - duckUntil) / 0.65);
    for (const [bus, factor, enter, exit] of [
      [music, prefs.music * duck, 2.6, 2.1],
      [field, prefs.effects * (scene.menu ? 0.73 : 1), 1.15, 0.65]
    ]) {
      if (!bus.id) continue;
      const fade = bus.fadeAt === null ? 1 : 1 - clamp((t - bus.fadeAt) / exit);
      bus.el.volume = clamp(master * factor * bus.level * clamp((t - bus.start) / enter) * fade);
    }
    if (foley.id) foley.el.volume = clamp(master * prefs.effects * foley.level);
  }

  function update() {
    if (!music || !wanted()) return;
    const t = now(), key = scoreFor(t);
    if (key !== sceneKey) {
      sceneKey = key;
      sceneSince = t;
      if (music.id === playlists[key][0]) lastMusicScene = key;
      if (!music.id) nextMusic = Math.min(nextMusic, t + 1.5);
    }
    const ending = ['share', 'town', 'restored'].includes(key);
    if (music.id) {
      if (music.el.ended) {
        clear(music);
        nextMusic = t + random(15, 32);
      } else if (music.fadeAt === null && lastMusicScene !== key && music.id !== playlists[key][0] &&
                 (ending || (t - sceneSince > 3.5 && t - music.start > 7))) {
        music.fadeAt = t;
      } else if (music.fadeAt !== null && t - music.fadeAt >= 2.1) {
        clear(music);
        nextMusic = t + (ending ? 0.35 : 1.2);
      }
    }
    if (!music.id && t >= nextMusic && prefs.music > 0 && prefs.master > 0) {
      const id = chooseMusic(key);
      if (play(music, id, 0.66)) { lastMusic = id; lastMusicScene = key; }
    }
    const bed = fieldFor();
    if (field.id && field.id !== bed && field.fadeAt === null) field.fadeAt = t;
    if (field.fadeAt !== null && t - field.fadeAt >= 0.65) clear(field);
    if (!field.id && prefs.master > 0 && prefs.effects > 0) {
      play(field, bed, bed === 'wind' && !/风|尘/.test(scene.weather) ? 0.13 : 0.24, true);
    }
    if (foley.id && foley.el.ended) clear(foley);
    if (t >= nextRadio) {
      if (['station', 'relay'].includes(scene.siteId) && !scene.menu && !music.id && !foley.id) effect('distantRadio');
      nextRadio = t + random(52, 95);
    }
    mix(t);
  }

  // Foreground sounds share a single voice. Quiet taps and footsteps yield to tool work.
  function effect(name) {
    if (!hearing() || !foley || !prefs.effects) return;
    const t = now();
    let id = name, level = 0.59, importance = 2;
    if (name === 'step') {
      if (t - lastStep < 0.25) return;
      lastStep = t;
      const hard = industrial() || /sluice|闸/.test(area());
      id = (hard ? 'stone-' : 'sand-') + (stepSide++ % 2 ? 'r' : 'l');
      level = 0.32;
      importance = 0;
    } else if (name === 'click' || name === 'distantRadio') {
      id = name === 'click' ? 'tap' : 'radio';
      level = name === 'click' ? 0.27 : 0.16;
      importance = 0;
    } else if (name === 'open' || name === 'close') {
      if (name === 'open' && /bag|log|journal/i.test(scene.menu)) id = 'rustle';
      level = 0.47;
      importance = 1;
    } else if (name === 'fire') id = 'spark';
    else if (!['water', 'use', 'craft', 'radio', 'success', 'fail'].includes(name)) return;
    if (foley.id && !foley.el.ended && t - foley.start < (foley.el.duration || 0.5)) {
      if (foley.importance > importance || (foley.id === id && t - foley.start < 0.18)) return;
    }
    if (!play(foley, id, level)) return;
    foley.importance = importance;
    if (importance === 2) duckUntil = t + (id === 'craft' ? 1.35 : 0.58);
    mix(t);
  }

  const gestures = ['pointerup', 'keydown', 'click'];
  function listen(on) {
    for (const event of gestures) {
      if (on) doc?.addEventListener(event, unlock, true);
      else doc?.removeEventListener(event, unlock, true);
    }
  }

  function unlock() {
    if (!wanted() || typeof globalThis.Audio !== 'function') return;
    listen(false);
    if (!music) {
      music = lane();
      field = lane();
      foley = lane();
    }
    music.blocked = field.blocked = foley.blocked = false;
    if (heldAt !== null) {
      const elapsed = now() - heldAt;
      for (const bus of [music, field]) {
        if (!bus.id || bus.el.ended) continue;
        bus.start += elapsed;
        if (bus.fadeAt !== null) bus.fadeAt += elapsed;
        startElement(bus);
      }
      sceneSince += elapsed;
      nextMusic += elapsed;
      if (endingUntil) endingUntil += elapsed;
      heldAt = null;
    }
    if (timer == null) {
      nextRadio = now() + random(35, 60);
      timer = setInterval(update, 100);
    }
    update();
  }

  function reconcile() {
    if (wanted()) {
      if (!music && globalThis.navigator?.userActivation?.hasBeenActive === false) listen(true);
      else unlock();
      return;
    }
    listen(false);
    clearInterval(timer);
    timer = undefined;
    if (enabled) {
      if (music && heldAt === null) {
        heldAt = now();
        for (const bus of [music, field]) {
          bus.serial++;
          bus.el.pause();
          bus.el.volume = 0;
        }
        clear(foley, true);
      }
      return;
    }
    heldAt = null;
    for (const bus of [music, field, foley]) clear(bus, true);
    nextMusic = 0;
    sceneKey = lastMusicScene = '';
    duckUntil = 0;
  }

  function setGain(key, value) {
    if (!Number.isFinite(Number(value))) return;
    prefs[key] = clamp(Number(value));
    if (music) { update(); mix(now()); }
  }

  globalThis.FieldAudio = Object.freeze({
    paths: Object.freeze(mediaIds.map(path)),
    credits: Object.freeze([...scores, ...recordings]),
    setEnabled(value) { enabled = Boolean(value); reconcile(); },
    setVolume(value) { setGain('master', value); },
    setMusicVolume(value) { setGain('music', value); },
    setEffectsVolume(value) { setGain('effects', value); },
    environment(value) {
      if (!value) return;
      if (value.endingId && value.endingId !== scene.endingId) endingUntil = now() + 90;
      if (value.endingId === null) endingUntil = 0;
      scene = { ...scene, ...value };
      update();
    },
    nowPlaying() {
      if (!hearing() || !prefs.music || !music?.id || music.el.paused || music.el.ended) return null;
      return scores.find(s => s.id === music.id) || null;
    },
    effect,
    pause(value) { paused = Boolean(value); reconcile(); }
  });
  doc?.addEventListener('visibilitychange', reconcile);
})();
