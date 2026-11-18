"use strict";

window.Game = (() => {
  const saveKey = "cinder-district.hunt.v1";
  const settingsKey = "cinder-district.hunt.settings";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const get = (key) => document.getElementById(key);
  const names = { street: "砖厂环线", shop: "车轴修配间", shaft: "三号风井" };
  const english = {
    street: "BRICKWORKS LOOP",
    shop: "AXLE WORKSHOP",
    shaft: "VENT SHAFT 03",
  };
  const titles = {
    water: "用清水冲洗伤口",
    wrap: "从工具袋取响片",
    belt: "拆下皮带",
    fit: "接合绞盘",
    gate: "钻进防灰闸",
    toStreet: "返回环线",
    toShop: "进修配间",
    toShaft: "下三号井",
  };
  const durations = {
    water: 1.4,
    wrap: 0.48,
    belt: 1.1,
    fit: 1.55,
    gate: 0.42,
    toStreet: 0.28,
    toShop: 0.28,
    toShaft: 0.28,
  };
  const destinations = { toStreet: "street", toShop: "shop", toShaft: "shaft" };
  const dangerModes = [
    "suspicion",
    "chase",
    "warn",
    "pounce",
    "recovery",
    "search",
  ];
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Memory play is still available. */
    }
  }
  const prefs = read(settingsKey) || {};
  const previousPrefs = read("cinder-district.settings.v1") || {};
  if (typeof prefs.sound !== "boolean")
    prefs.sound = previousPrefs.sound === true;
  if (typeof prefs.reduced !== "boolean")
    prefs.reduced =
      typeof previousPrefs.reduced === "boolean"
        ? previousPrefs.reduced
        : matchMedia("(prefers-reduced-motion: reduce)").matches;
  function initial() {
    return {
      scene: "street",
      arrival: null,
      taken: [],
      belt: false,
      installed: false,
      gateOpen: false,
      ending: false,
      charges: 2,
      escapes: 0,
    };
  }
  function restore() {
    const s = read(saveKey);
    if (!s || !Object.hasOwn(names, s.scene)) return initial();
    const data = initial();
    data.scene = s.scene;
    data.arrival = Object.hasOwn(names, s.arrival) ? s.arrival : null;
    data.taken = Array.isArray(s.taken)
      ? s.taken.filter(
          (v) => v === "belt" || v === "wrap" || v === "shop-water",
        )
      : [];
    for (const name of ["belt", "installed", "gateOpen", "ending"])
      data[name] = s[name] === true;
    data.charges = Number.isInteger(s.charges) ? clamp(s.charges, 0, 3) : 2;
    data.escapes = Number.isInteger(s.escapes) ? Math.max(0, s.escapes) : 0;
    return data;
  }
  const state = restore();
  const player = {
    x: 0,
    y: 0,
    face: 1,
    aimX: 1,
    aimY: 0,
    pose: "idle",
    poseAt: 0,
    poseClock: 0,
    hp: 2,
    stamina: 100,
    crouch: false,
    hidden: false,
    running: false,
    dodging: false,
    grace: 0,
  };
  let mode = "loading",
    elapsed = 0,
    hunter = null,
    incoming = null,
    action = null,
    gateTimer = state.installed && !state.gateOpen ? 5 : 0;
  let dodgeLeft = 0,
    dodgeCooldown = 0,
    dodgeX = 1,
    dodgeY = 0,
    lureCooldown = 0,
    noiseTime = 0,
    nearCover = null;
  let hz = 0,
    lastPlayerStep = 0,
    lastHoundStep = 0,
    lure = null,
    transition = 0,
    toastUntil = 0,
    spawnTime = 0;
  let caughtDelay = 0,
    recentThreat = false,
    notifiedCover = false,
    knownMode = "";
  let exhausted = false,
    escapeAge = 0,
    escapeFrom = [0, 0];
  let houndOutside = null;
  const particles = [];
  const room = () => Terrain.rooms[state.scene];
  const wind = () =>
    clamp(
      0.53 +
        0.28 * Math.sin(elapsed * 0.25) +
        0.18 * Math.sin(elapsed * 0.59 + 0.34),
      0,
      1,
    );
  function cue(name, x) {
    if (prefs.sound)
      Soundscape.cue(
        name,
        typeof x === "number" ? clamp((x - player.x) / 195, -0.85, 0.85) : 0,
      );
  }
  function toast(message, seconds = 2) {
    get("toast").textContent = message;
    get("toast").classList.add("show", "visible");
    toastUntil = performance.now() + seconds * 1000;
  }
  function persist() {
    write(saveKey, state);
  }
  function pose(next) {
    if (player.pose !== next) {
      player.pose = next;
      player.poseAt = elapsed;
      player.poseClock = 0;
    }
  }
  function disarmInput() {
    Controls.reset();
    player.running = false;
  }
  function resetPlayer(location) {
    Object.assign(player, {
      x: location[0],
      y: location[1],
      face: 1,
      aimX: 1,
      aimY: 0,
      hidden: false,
      crouch: false,
      running: false,
      dodging: false,
      grace: 1.4,
      pose: "idle",
      poseClock: 0,
      poseAt: elapsed,
    });
    exhausted = false;
    dodgeLeft = 0;
    dodgeCooldown = 0.2;
    noiseTime = 0;
    lure = null;
    lureCooldown = 0.2;
    action = null;
    nearCover = null;
    particles.length = 0;
    knownMode = "";
    recentThreat = false;
    spawnTime = elapsed;
  }
  function spawnHunter(spec, alerted) {
    houndOutside = null;
    hunter = Hunt.spawn(state.scene, spec[0], spec[1], spec[2] || 1, alerted);
    knownMode = hunter.mode;
  }
  function loadRoom(follow = false, resume = false) {
    const r = room();
    const pos = r.entries[state.arrival] || r.start;
    resetPlayer(pos);
    hunter = null;
    incoming = null;
    if (resume) houndOutside = null;
    if (
      !state.ending &&
      (follow ||
        (resume &&
          ((state.scene === "shop" && state.belt) ||
            (state.scene === "shaft" && state.installed))))
    ) {
      houndOutside = null;
      incoming = { left: resume ? 5.8 : 4.1, point: pos };
    } else if (houndOutside?.scene === state.scene) {
      hunter = houndOutside;
      knownMode = hunter.mode;
      houndOutside = null;
    } else if (state.scene === "street" && !houndOutside) {
      spawnHunter(r.enemy, false);
    }
    transition = 0.27;
    updateHUD();
  }
  function tracksExit() {
    if (!hunter || hunter.distraction > 0 || !dangerModes.includes(hunter.mode))
      return false;
    if (
      hunter.seenAgo < 1.1 ||
      hunter.mode === "warn" ||
      hunter.mode === "pounce"
    )
      return true;
    const distance = Math.hypot(
      hunter.x - player.x,
      (hunter.y - player.y) / 0.64,
    );
    const wall = Terrain.blockSight(
      state.scene,
      hunter.x,
      hunter.y,
      player.x,
      player.y,
    );
    return distance < (wall ? 30 : 67);
  }
  function enter(dest) {
    const origin = state.scene;
    const following = Boolean(incoming) || tracksExit();
    if (hunter && !following) houndOutside = hunter;
    state.arrival = origin;
    state.scene = dest;
    loadRoom(following);
    persist();
    cue("gate");
    if (following) toast("门外的金属爪声还在靠近", 1.6);
  }
  function near() {
    let best = null,
      bestDist = Infinity;
    for (const p of room().points) {
      if (state.taken.includes(p.id === "water" ? "shop-water" : p.id))
        continue;
      const d = Math.hypot(player.x - p.x, (player.y - p.y) * 1.18);
      if (d < p.r && d < bestDist) {
        best = p;
        bestDist = d;
      }
    }
    return best;
  }
  function target() {
    if (state.scene === "street")
      return state.belt || state.installed ? "toShaft" : "toShop";
    if (state.scene === "shop")
      return state.belt || state.installed ? "toStreet" : "belt";
    return state.installed ? "gate" : state.belt ? "fit" : "toStreet";
  }
  function goal() {
    if (state.ending) return "已逃进防灰闸";
    if (state.scene === "shop")
      return state.belt || state.installed
        ? "带皮带离开修配间"
        : "走到车床前，拆下传动皮带";
    if (state.scene === "shaft") {
      if (state.installed)
        return state.gateOpen ? "冲进右侧防灰闸" : "守住退路，等绞盘升闸";
      return state.belt ? "到引风轮前接合绞盘" : "回环线，去修配间找皮带";
    }
    return state.belt || state.installed
      ? "从冷却塔脚下进三号风井"
      : "穿过街面，去右侧修配间找皮带";
  }
  function environment() {
    const sc = state.scene;
    return {
      scene: sc,
      player,
      patrol: room().patrol,
      wind: wind(),
      noise:
        noiseTime > 0
          ? 0.98
          : player.running
            ? 0.85
            : player.pose === "walk"
              ? 0.22
              : 0.01,
      scaleAt: (y) => Terrain.scale(sc, y),
      blockSight: (x, y, X, Y) => Terrain.blockSight(sc, x, y, X, Y),
      move: (x, y, dx, dy) => Terrain.move(sc, x, y, dx, dy, true),
      steer: (x, y, X, Y) => Terrain.steer(sc, x, y, X, Y),
      hit,
      cue,
    };
  }
  function burst(x, y, n = 6, power = 1, tone = "dust") {
    for (let i = 0; i < n; i++) {
      const side = (Math.random() - 0.5) * 2,
        life = 0.28 + Math.random() * 0.37;
      particles.push({
        x,
        y: y - Math.random() * 3,
        vx: side * (9 + Math.random() * 17) * power,
        vy: -Math.random() * 16 * power,
        ttl: life,
        life,
        tone,
      });
    }
    if (particles.length > 70) particles.splice(0, particles.length - 70);
  }
  function hit() {
    if (mode !== "play" || player.dodging || player.grace > 0 || player.hidden)
      return;
    player.hp--;
    player.grace = 2.25;
    action = null;
    cue("hit");
    burst(player.x, player.y - 5, 10, 1.5);
    if (player.hp === 0) {
      mode = "caught";
      caughtDelay = 0.66;
      pose("fall");
      disarmInput();
      toast("巡灰犬封住了退路", 1.1);
    } else {
      player.stamina = Math.max(48, player.stamina);
      toast("被撞伤了！向侧面闪避，找掩体蹲下", 2.1);
    }
    updateHUD();
  }
  function dodge(input) {
    if (dodgeCooldown > 0 || player.stamina < 24 || mode !== "play") return;
    const moving = Math.hypot(input.x, input.y) > 0.12;
    dodgeX = moving ? input.x : player.aimX;
    dodgeY = moving ? input.y : player.aimY;
    const length = Math.hypot(dodgeX, dodgeY) || 1;
    dodgeX /= length;
    dodgeY /= length;
    if (Math.abs(dodgeX) > 0.15) player.face = Math.sign(dodgeX);
    dodgeLeft = 0.39;
    dodgeCooldown = 0.78;
    player.dodging = true;
    action = null;
    player.hidden = false;
    player.stamina -= 24;
    noiseTime = 0.32;
    pose("dodge");
    burst(player.x, player.y, 7, 1.4);
    cue("dodge");
  }
  function throwLure() {
    if (mode !== "play" || lureCooldown > 0 || player.dodging) return;
    if (state.charges <= 0) {
      toast(
        state.taken.includes("wrap")
          ? "响片用尽。用掩体隔开探灯"
          : "响片用完了，电车工具袋里还有",
      );
      return;
    }
    const sc = state.scene,
      scale = Terrain.scale(sc, player.y);
    // The metal falls along the direction of the last deliberate movement.
    // Sweep the arc in short steps so the target always lands on reachable floor.
    let point = { x: player.x, y: player.y };
    for (let i = 0; i < 24; i++)
      point = Terrain.move(
        sc,
        point.x,
        point.y,
        player.aimX * 4.8 * scale,
        player.aimY * 3.15 * scale,
      );
    if (Math.hypot(point.x - player.x, point.y - player.y) < 17) {
      const alt = player.x < 288 ? 1 : -1;
      for (let i = 0; i < 18; i++)
        point = Terrain.move(sc, point.x, point.y, alt * 4 * scale, 0);
    }
    lure = {
      fromX: player.x,
      fromY: player.y,
      x: point.x,
      y: point.y,
      age: 0,
      landed: false,
    };
    state.charges--;
    lureCooldown = 1.25;
    persist();
    cue("use");
    action = null;
    toast("响片已掷出", 0.9);
  }
  function startAction() {
    const p = near();
    if (!p || player.dodging || action) return;
    if (p.id === "belt" && (state.belt || state.installed)) {
      toast("皮带已经拆下，出口在左手边");
      return;
    }
    if (p.id === "fit" && !state.belt && !state.installed) {
      toast("绞盘缺传动皮带，去街边修配间");
      return;
    }
    if (p.id === "fit" && state.installed) {
      toast("绞盘正在运转");
      return;
    }
    if (p.id === "gate" && !state.gateOpen) {
      toast(state.installed ? "门还没升够高" : "门被绞盘锁住了，先接合引风轮");
      return;
    }
    if (p.id === "water" && player.hp === 2 && player.stamina >= 95) {
      toast("还能撑住，把这壶水留着");
      return;
    }
    if (p.id === "wrap" && state.charges >= 3) {
      toast("响片袋已满");
      return;
    }
    player.hidden = false;
    action = { point: p, age: 0, total: durations[p.id] };
    pose("use");
    if (!destinations[p.id]) cue("use");
  }
  function finishAction(p) {
    action = null;
    if (destinations[p.id]) {
      enter(destinations[p.id]);
      return;
    }
    if (p.id === "wrap") {
      state.charges = 3;
      if (!state.taken.includes("wrap")) state.taken.push("wrap");
      cue("pickup");
      toast("收好三枚响片。朝想引开的方向掷出");
      persist();
      return;
    }
    if (p.id === "water") {
      state.taken.push("shop-water");
      player.hp = 2;
      player.stamina = 100;
      exhausted = false;
      cue("pickup");
      toast("洗掉眼前的血和灰。呼吸稳下来了", 1.8);
    }
    if (p.id === "belt") {
      state.taken.push("belt");
      state.belt = true;
      state.charges = Math.min(3, state.charges + 1);
      noiseTime = 1.5;
      cue("pickup");
      if (!hunter && !incoming)
        incoming = { left: 3.7, point: room().entries.street };
      if (hunter) Hunt.lure(hunter, player.x, player.y);
      toast("固定销砸在水泥地上。门外响起爪声", 2.3);
    }
    if (p.id === "fit") {
      state.installed = true;
      state.belt = false;
      gateTimer = 5.0;
      noiseTime = 2;
      cue("gate");
      if (!hunter && !incoming)
        incoming = { left: 1.8, point: room().entries.street };
      if (hunter) Hunt.lure(hunter, player.x, player.y);
      toast("绞盘咬合。守到右侧闸门升起", 2.0);
    }
    if (p.id === "gate") {
      state.ending = true;
      mode = "escaping";
      escapeAge = 0;
      escapeFrom = [player.x, player.y];
      incoming = null;
      player.hidden = false;
      Soundscape.intensity(0);
      disarmInput();
      pose("run");
      if (hunter) {
        hunter.mode = "search";
        hunter.pose = "search";
        hunter.modeTime = 0;
      }
    }
    persist();
    updateHUD();
  }
  function setNearCover() {
    nearCover = Terrain.coverAt(state.scene, player.x, player.y);
    const before = player.hidden;
    player.hidden = Boolean(
      nearCover &&
        player.crouch &&
        !player.dodging &&
        !action &&
        !player.running &&
        (!hunter ||
          Terrain.blockSight(
            state.scene,
            hunter.x,
            hunter.y,
            player.x,
            player.y,
          )),
    );
    if (player.hidden && !before) {
      cue("hide");
      if (!notifiedCover) {
        toast("压低身子，等探灯扫过去", 1.6);
        notifiedCover = true;
      }
    }
  }
  function movePlayer(dt, input) {
    if (Controls.take("dodge")) dodge(input);
    if (Controls.take("lure")) throwLure();
    if (Controls.take("interact")) startAction();
    const moving = Math.hypot(input.x, input.y) > 0.1;
    if (action) {
      action.age += dt;
      player.running = false;
      player.hidden = false;
      pose("use");
      if (action.age >= action.total) finishAction(action.point);
      return;
    }
    const scale = Terrain.scale(state.scene, player.y);
    let vx, vy;
    player.crouch = Boolean(input.crouch);
    if (dodgeLeft > 0) {
      pose("dodge");
      const speed = 125 + 126 * Math.sin((Math.PI * dodgeLeft) / 0.39);
      vx = dodgeX * speed;
      vy = dodgeY * speed * 0.67;
      dodgeLeft = Math.max(0, dodgeLeft - dt);
      player.running = false;
    } else {
      player.dodging = false;
      if (moving) {
        player.aimX = input.x;
        player.aimY = input.y;
        if (Math.abs(input.x) > 0.12) player.face = Math.sign(input.x);
      }
      if (player.stamina <= 4) exhausted = true;
      if (player.stamina >= 23) exhausted = false;
      player.running = Boolean(
        moving && input.run && !player.crouch && !exhausted,
      );
      let speed = player.crouch ? 29 : player.running ? 78 : 49;
      vx = input.x * speed;
      vy = input.y * speed * 0.64;
      pose(
        player.crouch
          ? "crouch"
          : moving
            ? player.running
              ? "run"
              : "walk"
            : "idle",
      );
      player.stamina = clamp(
        player.stamina +
          dt * (player.running ? -11.5 : player.crouch ? 22 : 16),
        0,
        100,
      );
    }
    const next = Terrain.move(
      state.scene,
      player.x,
      player.y,
      vx * dt * scale,
      vy * dt * scale,
    );
    const displacement = Math.hypot(next.x - player.x, next.y - player.y);
    player.x = next.x;
    player.y = next.y;
    if (player.pose === "crouch" && !moving) player.poseClock = 0;
    if (
      displacement > 0.01 &&
      elapsed - lastPlayerStep >
        (player.running ? 0.27 : player.crouch ? 0.53 : 0.4)
    ) {
      lastPlayerStep = elapsed;
      if (!player.crouch) {
        cue("step");
        burst(
          player.x,
          player.y,
          player.running ? 4 : 2,
          player.running ? 1 : 0.72,
        );
      }
    }
    setNearCover();
  }
  function tickEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.ttl -= dt;
      if (p.ttl <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 33 * dt;
    }
    if (lure) {
      lure.age += dt;
      if (!lure.landed && lure.age >= 0.42) {
        lure.landed = true;
        cue("lure", lure.x);
        burst(lure.x, lure.y, 6);
        if (hunter) Hunt.lure(hunter, lure.x, lure.y);
      }
      if (lure.age > 3.0) lure = null;
    }
  }
  function updateHunter(dt) {
    if (incoming) {
      incoming.left -= dt;
      if (incoming.left <= 0) {
        const [x, y] = incoming.point;
        const face = player.x >= x ? 1 : -1;
        spawnHunter([x, y, face], true);
        incoming = null;
        cue("hound-step", x);
      }
    }
    if (!hunter) return;
    Hunt.tick(hunter, dt, environment());
    if (knownMode !== hunter.mode) {
      if (hunter.mode === "chase") recentThreat = true;
      if (hunter.mode === "patrol" && recentThreat) {
        recentThreat = false;
        state.escapes++;
        toast("爪声远了。巡灰犬跟丢了你", 1.6);
      }
      knownMode = hunter.mode;
    }
    if (
      ["walk", "run", "lunge"].includes(hunter.pose) &&
      elapsed - lastHoundStep > (hunter.pose === "run" ? 0.3 : 0.62)
    ) {
      lastHoundStep = elapsed;
      if (Math.abs(hunter.x - player.x) < 220) cue("hound-step", hunter.x);
    }
  }
  function danger() {
    if (mode === "caught") return ["失去行动能力", "danger"];
    if (state.ending) return ["隔离闸内 · 安全", "safe"];
    if (hunter?.mode === "warn") return ["蓄力扑击 · 横向闪避", "danger"];
    if (hunter?.mode === "pounce") return ["扑击！", "danger"];
    if (player.hidden) return ["藏身中", "hidden"];
    if (hunter?.mode === "chase") return ["已被锁定", "danger"];
    if (hunter?.mode === "recovery") return ["灰犬失衡 · 拉开距离", "warn"];
    if (hunter?.mode === "suspicion") return ["探灯正在辨认", "warn"];
    if (hunter?.mode === "search") return ["灰犬搜寻中", "warn"];
    if (incoming) return ["入口传来爪声", "warn"];
    return [hunter ? "巡灰犬巡逻中" : "暂时脱离视线", "quiet"];
  }
  function prompt() {
    if (mode === "caught") return "脚边的灰尘慢慢落下";
    if (state.ending) return "隔离闸已经落锁";
    if (action)
      return (
        titles[action.point.id] +
        "　" +
        Math.min(100, Math.round((action.age / action.total) * 100)) +
        "%"
      );
    if (state.installed && !state.gateOpen && state.scene === "shaft")
      return "闸门升起　" + Math.max(1, Math.ceil(gateTimer)) + " 秒";
    const p = near();
    if (
      p &&
      !(p.id === "belt" && (state.belt || state.installed)) &&
      !(p.id === "fit" && state.installed)
    )
      return "互动 · " + titles[p.id];
    if (player.hidden) return "保持潜行可藏住身形";
    if (nearCover)
      return player.crouch ? "绕到掩体背面，挡住探灯" : "潜行 · 借掩体藏身";
    if (elapsed - spawnTime < 4) return "移动接近物件，留意灰犬的灯光";
    return player.crouch ? "正在潜行" : "奔跑会惊动巡灰犬";
  }
  function text(id, string) {
    const e = get(id);
    if (e && e.textContent !== string) e.textContent = string;
  }
  function updateHUD() {
    text("scene-name", names[state.scene]);
    text("goal", goal());
    text("prompt", prompt());
    if (get("scene-en")) text("scene-en", english[state.scene]);
    const [d, k] = danger();
    text("threat", d);
    get("threat").dataset.level = k;
    document.documentElement.dataset.danger = k;
    get("stamina").style.width = Math.round(player.stamina) + "%";
    get("stamina").setAttribute("aria-valuenow", Math.round(player.stamina));
    text("hp", player.hp === 2 ? "● ●" : player.hp === 1 ? "● ○" : "○ ○");
    get("hp").setAttribute("aria-label", "生命 " + player.hp + " / 2");
    text(
      "gear",
      "响片 " +
        state.charges +
        " / 3" +
        (state.belt ? "　· 传动皮带" : state.installed ? "　· 绞盘已接合" : ""),
    );
    get("sound").setAttribute("aria-pressed", String(Boolean(prefs.sound)));
    get("sound").setAttribute(
      "aria-label",
      prefs.sound ? "关闭声音" : "开启声音",
    );
    const toastEl = get("toast");
    if (performance.now() > toastUntil)
      toastEl.classList.remove("show", "visible");
  }
  function dialog(title, message, choices) {
    text("d-title", title);
    text("d-body", message);
    const group = get("d-actions");
    group.replaceChildren();
    choices.forEach(([label, callback]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", callback);
      group.append(button);
    });
    const el = get("dialog");
    if (!el.open) el.showModal();
    group.firstChild?.focus({ preventScroll: true });
  }
  function closeDialog() {
    if (get("dialog").open) get("dialog").close();
    disarmInput();
  }
  function resume() {
    closeDialog();
    mode = "play";
    updateHUD();
  }
  function confirmReset() {
    dialog("重新出发？", "将从砖厂环线重新开始这次逃亡。", [
      [
        "保留进度",
        state.ending ? endDialog : mode === "caught" ? lostDialog : pause,
      ],
      ["从环线出发", () => restart(true)],
    ]);
  }
  function restart(fresh) {
    if (fresh) {
      Object.assign(state, initial());
      notifiedCover = false;
      elapsed = 0;
      gateTimer = 0;
      escapeAge = 0;
    }
    player.hp = 2;
    player.stamina = 100;
    mode = "play";
    closeDialog();
    loadRoom(false, true);
    player.grace = 2.5;
    if (!fresh && state.charges === 0) state.charges = 1;
    persist();
    toast(fresh ? "天还没黑，先去右侧修配间" : "站稳了，换条路绕过去", 1.8);
  }
  function pause() {
    if (
      mode === "loading" ||
      mode === "caught" ||
      mode === "won" ||
      mode === "escaping"
    )
      return;
    mode = "pause";
    disarmInput();
    dialog(
      "喘口气",
      "方向键或 WASD 移动，Shift 奔跑，C 潜行。靠住掩体蹲下能避开探灯。灰犬压低前腿时，按空格横向闪避。Q 向面朝方向投掷响片，E 操作身边的设备。",
      [
        ["继续行动", resume],
        [
          prefs.reduced ? "环境动态 · 静止" : "环境动态 · 开启",
          () => {
            prefs.reduced = !prefs.reduced;
            write(settingsKey, prefs);
            pause();
          },
        ],
        ["重新出发", confirmReset],
      ],
    );
  }
  function endDialog() {
    mode = "won";
    disarmInput();
    dialog(
      "甩掉它了",
      "铁闸撞上地坎。那四只爪还在另一边转圈，你听见了自己的呼吸。",
      [
        [
          "看一眼风井",
          () => {
            closeDialog();
            mode = "aftermath";
            updateHUD();
          },
        ],
        ["再走一次", () => restart(true)],
      ],
    );
  }
  function lostDialog() {
    dialog(
      "被巡灰犬截住",
      "探灯扫到脚下时向侧面闪避。绕到掩体背面压低身子，也能让它失去目标。",
      [
        ["从最近落脚点重试", () => restart(false)],
        ["从头开始", confirmReset],
      ],
    );
  }
  function sound() {
    const newState = !prefs.sound;
    try {
      Soundscape.set(newState);
      prefs.sound = newState;
    } catch {
      prefs.sound = false;
    }
    write(settingsKey, prefs);
    updateHUD();
  }
  function step(dt) {
    if (mode === "loading") return;
    if (Controls.take("sound")) sound();
    if (Controls.take("pause")) {
      if (mode === "pause") resume();
      else if (mode === "aftermath") endDialog();
      else if (mode === "won") {
        closeDialog();
        mode = "aftermath";
      } else if (mode === "play") pause();
    }
    if (mode === "pause" || mode === "won") return;
    elapsed += dt;
    player.poseClock += dt;
    if (mode === "escaping") {
      const previousAge = escapeAge;
      escapeAge += dt;
      if (previousAge < 1.36 && escapeAge >= 1.36) cue("gate", 448);
      const t = clamp(escapeAge / 0.76, 0, 1);
      player.x = escapeFrom[0] + (448 - escapeFrom[0]) * t;
      player.y = escapeFrom[1] + (217 - escapeFrom[1]) * t;
      player.face = escapeFrom[0] > 448 ? -1 : 1;
      pose(t > 0.6 ? "crouch" : "run");
      if (hunter) {
        hunter.modeTime += dt;
        hunter.face = hunter.x < 448 ? 1 : -1;
      }
      if (escapeAge >= 1.58) {
        cue("safe");
        endDialog();
      }
      return;
    }
    if (mode === "aftermath") {
      if (Controls.take("interact")) endDialog();
      return;
    }
    if (mode === "caught") {
      caughtDelay -= dt;
      if (caughtDelay <= 0 && !get("dialog").open) lostDialog();
      return;
    }
    player.grace = Math.max(0, player.grace - dt);
    dodgeCooldown = Math.max(0, dodgeCooldown - dt);
    lureCooldown = Math.max(0, lureCooldown - dt);
    noiseTime = Math.max(0, noiseTime - dt);
    transition = Math.max(0, transition - dt);
    if (state.installed && !state.gateOpen) {
      gateTimer -= dt;
      if (gateTimer <= 0) {
        state.gateOpen = true;
        cue("gate");
        persist();
        toast("右侧闸门已升起，进去！", 1.9);
      }
    }
    movePlayer(dt, Controls.read());
    if (mode === "play") {
      tickEffects(dt);
      updateHunter(dt);
    }
    hz += dt;
    if (hz >= 0.1) {
      hz = 0;
      updateHUD();
      Soundscape.intensity?.(
        hunter?.mode === "warn"
          ? 1
          : hunter?.mode === "chase"
            ? 0.86
            : (hunter?.awareness || 0) * 0.6,
      );
    }
  }
  function begin() {
    if (mode !== "loading") return;
    mode = "play";
    loadRoom(false, true);
    if (state.ending) {
      escapeAge = 2;
      player.x = 448;
      player.y = 219;
      endDialog();
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && mode === "play") {
        pause();
      }
    });
    if (prefs.sound) {
      const activate = (e) => {
        if (prefs.sound && !e.target.closest?.("#sound")) Soundscape.set(true);
      };
      document.addEventListener("pointerdown", activate, { once: true });
      document.addEventListener("keydown", activate, { once: true });
    }
    updateHUD();
  }
  return {
    state,
    player,
    begin,
    step,
    near,
    target,
    environment,
    wind,
    particles,
    reduced: () => prefs.reduced,
    get runnerVisible() {
      return !state.ending || (mode === "escaping" && escapeAge < 0.76);
    },
    get gateLift() {
      if (state.ending)
        return mode === "escaping"
          ? 1 - clamp((escapeAge - 0.76) / 0.6, 0, 1)
          : 0;
      return state.gateOpen
        ? 1
        : state.installed
          ? clamp(1 - gateTimer / 5, 0, 1)
          : 0;
    },
    get mode() {
      return mode;
    },
    get hunter() {
      return hunter;
    },
    get elapsed() {
      return elapsed;
    },
    get lure() {
      return lure;
    },
    get action() {
      return action;
    },
    get cover() {
      return nearCover;
    },
    get incoming() {
      return incoming;
    },
    get transition() {
      return transition;
    },
    get spawnTime() {
      return spawnTime;
    },
  };
})();
