(() => {
  "use strict";

  const SAVE = "cinder-district.save.v1";
  const SETTINGS = "cinder-district.settings.v1";
  const START = 16 * 60 + 12;
  const STORM = 18 * 60;
  const CAPACITY = 3;
  const scenes = {
    street: {
      name: "砖厂环线",
      en: "BRICKWORKS LOOP",
      stash: "道岔石下",
      spots: { tram: "废线电车", shop: "车轴修配间", shaft: "三号风井" },
    },
    shop: {
      name: "车轴修配间",
      en: "AXLE WORKSHOP",
      stash: "门边木箱",
      spots: { lathe: "停转的车床", locker: "工人铁柜", street: "返回环线" },
    },
    shaft: {
      name: "三号风井",
      en: "VENT SHAFT 03",
      stash: "井口壁龛",
      spots: { fan: "引风机", shelter: "避难隔间", street: "返回环线" },
    },
  };
  const items = {
    wrap: { name: "棉纱布", detail: "扎紧口鼻，可护住两段路。" },
    tin: { name: "带盖铁罐", detail: "能盛水。修配间的铁柜背后有一根滴水管。" },
    belt: { name: "传动皮带", detail: "还留着弹性。适配三号风井的引风轮。" },
    water: { name: "一罐净水", detail: "润去喉头的焦灰，恢复 35 点气息。" },
  };

  const el = (id) => document.getElementById(id);
  const validScene = (name) => Object.hasOwn(scenes, name);
  const validItems = (list) =>
    Array.isArray(list) ? list.filter((id) => Object.hasOwn(items, id)) : [];
  const bound = (value, low, high) => Math.max(low, Math.min(high, value));
  const clock = (minutes) =>
    [Math.floor(minutes / 60), minutes % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }
  function write(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      /* This session still plays with in-memory state. */
    }
  }
  function freshState() {
    return {
      scene: "street",
      day: 1,
      minutes: START,
      breath: 100,
      bag: [],
      taken: [],
      stash: { street: [], shop: [], shaft: [] },
      wrap: 0,
      installed: false,
      aligned: false,
      louver: 0.24,
      ending: false,
      shelteredOnce: false,
      windShift: 0,
      log: [
        {
          day: 1,
          at: START,
          text: "砖墙上的粉笔字只剩半行：十八点灰暴，三号风井收人。",
        },
      ],
    };
  }
  function restore() {
    const data = read(SAVE);
    const base = freshState();
    if (!data || !validScene(data.scene)) return base;
    Object.assign(base, data);
    base.bag = validItems(data.bag).slice(0, CAPACITY);
    base.stash = Object.fromEntries(
      Object.keys(scenes).map((id) => [id, validItems(data.stash?.[id])]),
    );
    base.taken = Array.isArray(data.taken)
      ? data.taken.filter((s) => typeof s === "string")
      : [];
    base.log = Array.isArray(data.log)
      ? data.log.filter((e) => e && typeof e.text === "string").slice(-32)
      : [];
    for (const [key, low, high, fallback] of [
      ["day", 1, 99999, 1],
      ["minutes", START, 1439, START],
      ["breath", 1, 100, 100],
      ["wrap", 0, 2, 0],
      ["louver", 0, 1, 0.24],
    ]) {
      base[key] = Number.isFinite(data[key])
        ? bound(data[key], low, high)
        : fallback;
    }
    base.windShift = Number.isFinite(data.windShift) ? data.windShift : 0;
    return base;
  }

  const state = restore();
  const savedSettings = read(SETTINGS) || {};
  const settings = {
    sound: savedSettings.sound === true,
    reduced:
      typeof savedSettings.reduced === "boolean"
        ? savedSettings.reduced
        : window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    markers: savedSettings.markers !== false,
  };
  const wind = () => {
    const t = performance.now() / 1000 + state.windShift;
    return bound(
      0.51 + 0.32 * Math.sin(t * 0.19) + 0.13 * Math.sin(t * 0.47 + 0.4),
      0,
      1,
    );
  };
  function windName(force) {
    return force < 0.35 ? "风歇" : force < 0.67 ? "横风" : "强阵风";
  }
  function record(text, elapsed = 0) {
    state.log.push({ day: state.day, at: state.minutes + elapsed, text });
    if (state.log.length > 32) state.log.shift();
  }
  function cue(name) {
    if (settings.sound) window.Soundscape?.cue?.(name);
  }

  let previousScene = "";
  let noticeTimer;
  let dialogRevision = 0;
  let nextFocus;
  function toast(text) {
    const node = el("toast");
    node.textContent = text;
    node.classList.add("show", "visible");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      node.classList.remove("show", "visible");
      node.textContent = "";
    }, 3400);
  }
  function renderWind() {
    const force = wind();
    el("wind-state").textContent = windName(force);
    const estimate = el("cross-estimate");
    if (estimate) estimate.textContent = crossingLine(force);
  }
  function goal() {
    if (state.ending) return "已在三号风井过夜";
    if (state.aligned) return "进入风井的避难隔间";
    if (state.installed) return "对准引风机的风闸刻线";
    if (state.bag.includes("belt")) return "将传动皮带装入三号风井";
    if (state.taken.includes("belt")) {
      const location = Object.keys(scenes).find((id) =>
        state.stash[id].includes("belt"),
      );
      if (location) return "取回" + scenes[location].stash + "的皮带";
    }
    return "在灰暴前找到避难处";
  }
  function render() {
    const scene = scenes[state.scene];
    el("scene-name").textContent = scene.name;
    el("scene-en").textContent = scene.en;
    el("goal").textContent = goal();
    el("time").textContent = clock(state.minutes);
    el("condition").textContent = state.ending
      ? "安睡"
      : "气息 " + state.breath + (state.wrap ? " · 蒙面" : "");
    if (el("bag-count"))
      el("bag-count").textContent = state.bag.length + "/" + CAPACITY;
    el("bag-open").setAttribute(
      "aria-label",
      "背包，已用 " + state.bag.length + " 格，共 3 格",
    );
    document.documentElement.classList.toggle(
      "reduced-motion",
      settings.reduced,
    );
    document.documentElement.classList.toggle("markers-off", !settings.markers);
    el("spots").classList.toggle("markers-off", !settings.markers);
    const controls = [
      ["markers", settings.markers, "线索标记"],
      ["sound", settings.sound, "环境声音"],
      ["motion", settings.reduced, "减少动态"],
    ];
    for (const [id, active, label] of controls) {
      el(id).setAttribute("aria-pressed", String(active));
      el(id).setAttribute("aria-label", label + (active ? "已开启" : "已关闭"));
      el(id).classList.toggle("active", active);
    }
    if (previousScene !== state.scene) {
      previousScene = state.scene;
      el("spots").replaceChildren();
      Object.entries(scene.spots).forEach(([key, label], index) => {
        const point = window.ScenePoints[state.scene][key];
        const node = document.createElement("button");
        node.type = "button";
        node.className = "spot";
        node.dataset.spot = key;
        node.style.left = (point[0] / 576) * 100 + "%";
        node.style.top = (point[1] / 324) * 100 + "%";
        node.title = label + "（" + (index + 1) + "）";
        node.setAttribute("aria-label", label);
        node.append(document.createElement("i"));
        const caption = document.createElement("span");
        caption.textContent = label;
        node.append(caption);
        node.addEventListener("click", () => inspect(key));
        el("spots").append(node);
      });
    }
    renderWind();
  }
  function save() {
    write(SAVE, state);
    render();
  }
  function view(kicker, title) {
    el("d-kicker").textContent = kicker;
    el("d-title").textContent = title;
    const body = el("d-body");
    const focused = document.activeElement;
    const priorLabel =
      body.contains(focused) && focused.matches("button")
        ? focused.textContent
        : "";
    const revision = ++dialogRevision;
    body.replaceChildren();
    const dialog = el("dialog");
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0;
    queueMicrotask(() => {
      if (!dialog.open || revision !== dialogRevision) return;
      const choices = Array.from(body.querySelectorAll("button:enabled"));
      const target =
        choices.find((button) => button.textContent === priorLabel) ||
        body.querySelector("input, .game-primary:enabled") ||
        choices[0] ||
        el("close");
      target.focus({ preventScroll: true });
    });
    return body;
  }
  function paragraph(parent, text, className = "game-copy") {
    const p = document.createElement("p");
    p.className = className;
    p.textContent = text;
    parent.append(p);
    return p;
  }
  function group(parent) {
    const div = document.createElement("div");
    div.className = "game-actions";
    parent.append(div);
    return div;
  }
  function choice(parent, label, onClick, primary = false, disabled = false) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.className = primary ? "game-choice game-primary" : "game-choice";
    btn.disabled = disabled;
    btn.addEventListener("click", () => onClick());
    parent.append(btn);
    return btn;
  }
  function itemIcon(id) {
    const src = window.ItemIcons?.[id];
    if (!src) return null;
    const image = document.createElement("img");
    image.src = window.EmbeddedArt?.[src] || src;
    image.alt = "";
    image.className = "game-item-icon";
    image.width = 48;
    image.height = 36;
    return image;
  }
  function section(body, text, item) {
    const heading = document.createElement("h3");
    heading.className = "game-section";
    const icon = item && itemIcon(item);
    if (icon) heading.append(icon);
    heading.append(document.createTextNode(text));
    body.append(heading);
  }
  function close(focusId) {
    nextFocus = focusId;
    if (el("dialog").open) el("dialog").close();
  }
  function feedback(body, text) {
    if (!text) return;
    const status = paragraph(body, text, "game-meta game-feedback");
    status.setAttribute("role", "status");
  }
  function storm() {
    const oldDay = state.day;
    record("灰暴封住了街口。退进修配间，在半埋的油布下熬过一夜。");
    state.day++;
    state.minutes = START;
    state.scene = "shop";
    state.breath = 75;
    state.wrap = 0;
    record("焦灰落定，重新寻找能呼吸的住处。");
    save();
    cue("storm");
    const body = view("灰暴记录 / 第 " + oldDay + " 天", "风把街埋了");
    paragraph(
      body,
      "警笛响到第三声，焦灰就盖住了鞋尖。你在修配间的油布下捱过一夜。第二天下午，街上终于又能走人。",
    );
    paragraph(body, "气息恢复至 75 · 随身物资与各处存放物保留", "game-meta");
    choice(group(body), "掀开油布", () => close("lathe"), true);
  }
  function collapse() {
    const scene = state.scene;
    const lost = state.bag.pop();
    if (lost) state.stash[scene].push(lost);
    state.scene = "shop";
    state.minutes += 8;
    state.breath = 62;
    state.wrap = 0;
    const line = lost
      ? items[lost].name + "落在" + scenes[scene].stash + "，可以取回。"
      : "手边的扳手还带着一点热。";
    record("气息耗尽，在修配间缓过来。" + line);
    if (state.minutes >= STORM) return storm();
    save();
    cue("rest");
    const body = view("紧急休整 / 车轴修配间", "喘一口气");
    paragraph(
      body,
      "一阵呛咳逼得你弯下腰。顺着白漆箭头摸回修配间，你在门后坐到呼吸平稳。",
    );
    paragraph(body, line, "game-meta");
    choice(group(body), "扶墙站起来", () => close("locker"), true);
  }
  function spend(minutes) {
    state.minutes += minutes;
    if (state.minutes >= STORM && !state.ending) {
      storm();
      return false;
    }
    if (state.breath <= 0) {
      collapse();
      return false;
    }
    save();
    return true;
  }
  function retrieve(id, token, refresh) {
    if (state.taken.includes(token)) return refresh();
    if (state.bag.length >= CAPACITY)
      return refresh("背包已满。可在背包里把一件物资留在此处。");
    state.bag.push(id);
    state.taken.push(token);
    record("从" + scenes[state.scene].name + "取走" + items[id].name + "。", 2);
    cue(id === "wrap" ? "cloth" : "pickup-" + id);
    if (spend(2)) refresh("已收好" + items[id].name + "。");
  }
  function loot(body, id, token, refresh) {
    if (!state.taken.includes(token)) {
      const row = group(body);
      row.classList.add("game-loot");
      const icon = itemIcon(id);
      if (icon) row.append(icon);
      choice(
        row,
        "收下" + items[id].name,
        () => retrieve(id, token, refresh),
        true,
      );
      return true;
    }
    return false;
  }
  function tram(message) {
    const body = view("环线遗物 / 车厢", "废线电车");
    paragraph(body, "风从碎窗里穿过。木座背后，检修员用粉笔圈了两个字：防尘。");
    if (!state.taken.includes("wrap"))
      paragraph(body, "衣钩上挂着棉纱布，抖掉外层煤粉，还能用。", "game-meta");
    loot(body, "wrap", "wrap", tram);
    if (!state.taken.includes("tin"))
      paragraph(
        body,
        "座位下的带盖铁罐洗得很净，罐身敲着一个“水”字。",
        "game-meta",
      );
    loot(body, "tin", "tin", tram);
    if (state.taken.includes("wrap") && state.taken.includes("tin"))
      paragraph(body, "衣钩空着，座板下只剩几道锈印。", "game-meta");
    feedback(body, message);
    choice(group(body), "查看背包", bag);
  }
  function lathe(message) {
    const body = view("修配间 / 传动设备", "停转的车床");
    paragraph(
      body,
      state.taken.includes("belt")
        ? "皮带轮已经空了。机床旁的墙上写着：三号井，同规件。"
        : "机床的轮毂积了厚灰。轮下压着一根备用传动皮带，吊牌上写着“三号井通用”。",
    );
    loot(body, "belt", "belt", lathe);
    feedback(body, message);
    choice(group(body), "查看背包", bag);
  }
  function locker(message) {
    const body = view("修配间 / 工人铁柜", "铁柜背后");
    paragraph(
      body,
      "柜门内侧贴着交班表。穿墙的细管每隔两秒滴下一滴清水，底下正好能放一只罐。",
    );
    if (!state.taken.includes("shop-water"))
      paragraph(body, "最下层还留着一罐封好的净水。", "game-meta");
    loot(body, "water", "shop-water", locker);
    const controls = group(body);
    if (state.bag.includes("tin"))
      choice(controls, "用铁罐接水 · 4 分钟", () => {
        const index = state.bag.indexOf("tin");
        if (index < 0) return locker();
        state.bag[index] = "water";
        record("用铁罐从滴水管接满净水。", 4);
        cue("water");
        if (spend(4)) locker("铁罐已经盛满净水。");
      });
    choice(
      controls,
      "靠墙歇息 · 7 分钟",
      () => {
        state.breath = Math.min(100, state.breath + 24);
        record("在修配间歇了片刻。", 7);
        if (spend(7)) locker("气息恢复至 " + state.breath + "。");
      },
      false,
      state.breath === 100,
    );
    choice(controls, "查看背包", bag);
    feedback(body, message);
  }

  function crossingCost(force, detour) {
    const dust = Math.round(8 + force * 24);
    return Math.max(
      2,
      Math.round(dust * (detour ? 0.53 : 1) * (state.wrap ? 0.48 : 1)),
    );
  }
  function crossingLine(force) {
    return (
      windName(force) +
      " · 直穿消耗 " +
      crossingCost(force, false) +
      " 气息，贴墙消耗 " +
      crossingCost(force, true) +
      " 气息。"
    );
  }
  function travel(destination, detour) {
    const force = wind();
    const cost = crossingCost(force, detour);
    state.breath = Math.max(0, state.breath - cost);
    if (state.wrap) state.wrap--;
    state.scene = destination;
    record(
      (detour ? "沿砖墙绕行至" : "穿过露天路段抵达") +
        scenes[destination].name +
        "，气息 −" +
        cost +
        "。",
      detour ? 9 : 5,
    );
    cue("travel");
    if (spend(detour ? 9 : 5)) {
      close(
        destination === "street"
          ? "tram"
          : destination === "shop"
            ? "lathe"
            : "fan",
      );
      toast("抵达" + scenes[destination].name + " · 气息 −" + cost);
    }
  }
  function road(destination) {
    const body = view(
      "露天路段 / 灰暴预计 18:00",
      "前往" + scenes[destination].name,
    );
    const desc =
      destination === "shaft"
        ? "井台上的风袋扯得笔直。两条锈轨通向对面的风机房。"
        : destination === "shop"
          ? "修配间半扇卷门卡在腰高。沿道轨直穿更快，贴砖墙走能少吸些灰。"
          : "屋檐在街角断开，前面是灰尘无遮无挡的环线。";
    paragraph(body, desc);
    const estimate = paragraph(body, crossingLine(wind()), "game-meta");
    estimate.id = "cross-estimate";
    const controls = group(body);
    choice(
      controls,
      "穿过露天路段 · 5 分钟",
      () => travel(destination, false),
      true,
    );
    choice(controls, "沿砖墙绕行 · 9 分钟", () => travel(destination, true));
    choice(controls, "等一阵风 · 2 分钟", () => {
      state.windShift += 7;
      if (spend(2)) road(destination);
    });
  }
  function fan(message) {
    const body = view("三号风井 / 引风机", "引风机");
    if (!state.installed) {
      paragraph(
        body,
        "从井底吹来的风轻得像叹气。电机还转，两只皮带轮之间却是空的。铭牌上刻着“车轴修配间监制”。",
      );
      if (state.bag.includes("belt"))
        choice(
          group(body),
          "装上传动皮带 · 5 分钟",
          () => {
            const index = state.bag.indexOf("belt");
            if (index < 0) return fan();
            state.bag.splice(index, 1);
            state.installed = true;
            record("把传动皮带套上三号井的引风轮。", 5);
            cue("install");
            if (spend(5)) fan("风轮开始转动。");
          },
          true,
        );
      else paragraph(body, "缺少传动皮带", "game-meta");
    } else {
      paragraph(
        body,
        "传动轮托起一股风。手柄边的铭牌写着：“开度 55–70%，净风送入隔间。”",
      );
      const line = document.createElement("div");
      line.className = "game-range";
      const label = document.createElement("label");
      label.htmlFor = "louver";
      label.textContent = "风闸开度";
      const output = document.createElement("output");
      output.htmlFor = "louver";
      const range = document.createElement("input");
      range.id = "louver";
      range.type = "range";
      range.min = "0";
      range.max = "100";
      range.step = "1";
      range.value = String(Math.round(state.louver * 100));
      output.textContent = range.value + "%";
      range.setAttribute("aria-valuetext", range.value + "%");
      range.addEventListener("input", () => {
        state.louver = Number(range.value) / 100;
        state.aligned = false;
        range.setAttribute("aria-valuetext", range.value + "%");
        output.textContent = range.value + "%";
        save();
      });
      line.append(label, output, range);
      body.append(line);
      choice(
        group(body),
        "锁紧风闸",
        () => {
          if (state.louver < 0.55 || state.louver > 0.7)
            return fan("风叶擦着格栅。把手柄移到 55–70% 的刻线间。");
          if (!state.aligned) {
            state.aligned = true;
            record("锁紧风闸。滤灰帘内侧吹进了净风。", 2);
            cue("metal");
            if (!spend(2)) return;
          }
          fan("风闸已锁紧。可以进入避难隔间。");
        },
        true,
      );
      if (state.aligned) choice(group(body), "查看避难隔间", shelter);
    }
    feedback(body, message);
  }
  function finishNight() {
    if (!state.aligned || !state.installed) return shelter();
    state.ending = true;
    state.shelteredOnce = true;
    record("在灰暴抵达前闩好隔间门。风机彻夜送风。");
    state.minutes = 21 * 60 + 8;
    state.breath = 100;
    save();
    cue("ending");
    night();
  }
  function resume() {
    state.day++;
    state.minutes = START;
    state.ending = false;
    state.wrap = 0;
    state.scene = "shaft";
    record("风暴过境，打开隔间的门。");
    save();
    close("street");
    toast("灰暴已过 · 可以继续探索");
  }
  function night() {
    const body = view("避难记录 / 第 " + state.day + " 夜", "风机响了一夜");
    paragraph(
      body,
      "门闩落下时，第一把焦灰敲在铁皮上。隔间里，挂在出风口的旧工服轻轻鼓起。你把脸贴近那股风，睡着了。",
    );
    paragraph(body, "已找到可呼吸的住处 · 夜宿记录已保存", "game-meta");
    const controls = group(body);
    choice(controls, "守着风机", () => close("shelter"), true);
    choice(controls, "次日继续探索", resume);
  }
  function shelter() {
    if (state.ending) return night();
    const body = view("三号风井 / 避难隔间", "避难隔间");
    if (state.aligned && state.installed) {
      paragraph(
        body,
        "出风口吹得灯绳轻轻打晃。一张窄铺靠在干净的内墙边，铁门能够从里面闩上。",
      );
      choice(group(body), "进入隔间过夜", finishNight, true);
    } else {
      paragraph(
        body,
        "门缝里渗着细灰。门后的滤灰帘垂着，得先让引风机把干净的风送进来。",
      );
      choice(group(body), "检查引风机", () => fan(), true);
    }
  }

  function handleItem(id) {
    const index = state.bag.indexOf(id);
    if (index < 0) return bag();
    if (id === "water") {
      if (state.breath === 100) return bag("气息充足，可以留给下一段路。");
      state.bag[index] = "tin";
      state.breath = Math.min(100, state.breath + 35);
      record("喝下净水，留下空铁罐。", 1);
      cue("drink");
      if (spend(1)) bag("气息恢复至 " + state.breath + "，空罐已收好。");
    } else if (id === "wrap") {
      state.bag.splice(index, 1);
      state.wrap = 2;
      record("把棉纱布扎紧，能护住两段路。", 1);
      cue("cloth");
      if (spend(1)) bag("已蒙住口鼻 · 有效路程 2 段");
    }
  }
  function moveItem(id, toStash) {
    const stash = state.stash[state.scene];
    const from = toStash ? state.bag : stash;
    const to = toStash ? stash : state.bag;
    const index = from.indexOf(id);
    if (index < 0 || (!toStash && to.length >= CAPACITY))
      return bag("背包已满。");
    from.splice(index, 1);
    to.push(id);
    save();
    bag((toStash ? "已存放" : "已取回") + items[id].name + "。");
  }
  function bag(message) {
    const body = view(
      "随身物资 / " + state.bag.length + " 格已用，共 3 格",
      "背包",
    );
    paragraph(
      body,
      "气息 " +
        state.breath +
        " / 100" +
        (state.wrap ? " · 蒙面防护剩余 " + state.wrap + " 段路" : ""),
      "game-meta",
    );
    feedback(body, message);
    if (!state.bag.length)
      paragraph(body, "背包是空的。沿途拾取的物资可以装在这里。");
    for (const id of new Set(state.bag)) {
      const count = state.bag.filter((item) => item === id).length;
      section(body, items[id].name + (count > 1 ? " ×" + count : ""), id);
      paragraph(body, items[id].detail, "game-meta");
      const row = group(body);
      if (id === "water" || id === "wrap")
        choice(
          row,
          id === "water" ? "饮用净水" : "蒙住口鼻",
          () => handleItem(id),
          true,
          state.ending || (id === "water" && state.breath === 100),
        );
      choice(row, "就地存放" + items[id].name, () => moveItem(id, true));
    }
    section(body, "此处存放 · " + scenes[state.scene].stash);
    const stash = state.stash[state.scene];
    if (!stash.length) paragraph(body, "此处尚未存放物资。", "game-meta");
    for (const id of new Set(stash))
      choice(
        group(body),
        "取回" +
          items[id].name +
          " ×" +
          stash.filter((item) => item === id).length,
        () => moveItem(id, false),
        false,
        state.bag.length >= CAPACITY,
      );
  }
  function journal() {
    const body = view("行踪手记 / 第 " + state.day + " 天", "巡行记录");
    paragraph(body, goal() + " · 灰暴预计 18:00 抵达", "game-meta");
    const list = document.createElement("ol");
    list.className = "game-log";
    for (const entry of state.log.slice().reverse()) {
      const li = document.createElement("li");
      const time = document.createElement("time");
      time.textContent = "D" + entry.day + " / " + clock(entry.at);
      li.append(time, document.createTextNode("　" + entry.text));
      list.append(li);
    }
    body.append(list);
  }
  function inspect(key) {
    if (!Object.hasOwn(scenes[state.scene].spots, key)) return;
    cue("inspect");
    if (state.ending) return night();
    if (validScene(key)) return road(key);
    const interactions = { tram, lathe, locker, fan, shelter };
    interactions[key]?.();
  }
  function toggle(key) {
    settings[key] = !settings[key];
    if (key === "sound") window.Soundscape?.set?.(settings.sound);
    write(SETTINGS, settings);
    render();
    const status =
      key === "sound"
        ? "环境声音"
        : key === "reduced"
          ? "减少动态"
          : "线索标记";
    toast(status + (settings[key] ? "已开启" : "已关闭"));
  }
  function start() {
    window.Game = { state, wind, inspect, reduced: () => settings.reduced };
    render();
    const dialog = el("dialog");
    dialog.setAttribute("aria-labelledby", "d-title");
    el("toast").setAttribute("role", "status");
    el("close").addEventListener("click", () => close());
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        close();
    });
    dialog.addEventListener("close", () => {
      if (nextFocus)
        el("spots")
          .querySelector('[data-spot="' + nextFocus + '"]')
          ?.focus({ preventScroll: true });
      nextFocus = undefined;
    });
    el("bag-open").addEventListener("click", () => bag());
    el("journal").addEventListener("click", journal);
    el("sound").addEventListener("click", () => toggle("sound"));
    el("motion").addEventListener("click", () => toggle("reduced"));
    el("markers").addEventListener("click", () => toggle("markers"));
    document.addEventListener("keydown", (event) => {
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        dialog.open ||
        event.target.closest('input,textarea,select,[contenteditable="true"]')
      )
        return;
      const key = event.key.toLowerCase();
      const shortcuts = {
        b: () => bag(),
        j: journal,
        h: () => toggle("markers"),
        m: () => toggle("sound"),
      };
      const spot = /^[1-3]$/.test(key)
        ? Object.keys(scenes[state.scene].spots)[Number(key) - 1]
        : undefined;
      if (shortcuts[key] || spot) {
        event.preventDefault();
        if (spot) inspect(spot);
        else shortcuts[key]();
      }
    });
    if (settings.sound) {
      const wake = (event) => {
        document.removeEventListener("pointerdown", wake);
        document.removeEventListener("keydown", wake);
        if (
          settings.sound &&
          !event.target.closest("#sound") &&
          event.key?.toLowerCase() !== "m"
        )
          window.Soundscape?.set?.(true);
      };
      document.addEventListener("pointerdown", wake);
      document.addEventListener("keydown", wake);
    }
    setInterval(renderWind, 550);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
