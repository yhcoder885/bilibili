"use strict";
const $ = (s) => document.querySelector(s);
const SAVE = "tidemark.v1.voyage",
  PREF = "tidemark.v1.settings",
  CAP = 5;
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
const stored = read(SAVE);
let state =
  stored?.version === 1 &&
  SCENES[stored.scene] &&
  Array.isArray(stored.bag) &&
  stored.flags &&
  stored.cache
    ? stored
    : fresh();
const prefs = Object.assign(
  {
    markers: true,
    sound: false,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  },
  read(PREF),
);
let page = "",
  returnFocus = null,
  travelLock = false,
  currentImage = "",
  toastTimer,
  storeOK = true;
const panel = $("#panel"),
  overlay = $("#overlay"),
  art = $("#art"),
  stage = $("#stage");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function persist() {
  try {
    localStorage.setItem(SAVE, JSON.stringify(state));
    localStorage.setItem(PREF, JSON.stringify(prefs));
    storeOK = true;
  } catch {
    storeOK = false;
  }
  $("#save-mode").textContent = storeOK ? "进度已保存" : "本次会话记录";
}
function toast(msg) {
  const e = $("#toast");
  e.textContent = msg;
  e.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove("on"), 2600);
}
function log(msg) {
  state.journal.push({ at: state.minutes, text: msg });
}
function advance(n) {
  state.minutes += n;
}
function remember(id, msg) {
  if (!state.seen.includes(id)) {
    state.seen.push(id);
    advance(1);
    log(msg);
    sync();
  }
}
function markNav() {
  document.querySelectorAll("[data-page]").forEach((b) => {
    const on =
      b.dataset.page === (["map", "journal"].includes(page) ? page : "field");
    b.classList.toggle("active", on);
    b.setAttribute("aria-current", on ? "page" : "false");
  });
}
function resize() {
  const vp = $("#viewport"),
    k = Math.max(vp.clientWidth / 512, vp.clientHeight / 288);
  for (const element of [$("#plate"), $("#hotspots")]) {
    element.style.width = 512 * k + "px";
    element.style.height = 288 * k + "px";
  }
}
const moored = {
  id: "moored",
  x: 0.308,
  y: 0.555,
  label: "登门拜访穗禾",
  icon: "eye",
};
function spots() {
  const original = SCENES[state.scene].spots;
  return state.scene === "ferry" && state.flags.ending
    ? [...original, moored]
    : original;
}
function sceneArt() {
  if (state.scene === "ferry" && state.flags.ending) return "homecoming";
  return state.scene;
}
function setAtmosphere() {
  Atmosphere.set(sceneArt(), state, prefs.reduced);
}
function highlight() {
  return primarySpot(state);
}
function isSpent(id) {
  if (id === "locker")
    return ["locker-fuse", "locker-filter"].every((x) =>
      state.taken.includes(x),
    );
  if (id === "engine") return state.taken.includes("engine-tin");
  return Boolean(
    {
      chart: state.flags.chart,
      valve: state.flags.valve,
      breaker: state.flags.power,
      radio: state.flags.ending,
    }[id] || state.seen.includes(id),
  );
}
function render() {
  const loc = SCENES[state.scene];
  stage.setAttribute("aria-label", loc.name + "探索场景");
  $("#place-code").textContent = "LOC. " + loc.n + "  /  " + loc.en;
  $("#place").textContent = loc.name;
  $("#description").textContent = loc.description;
  $("#clock").textContent = timeAt(state.minutes);
  $("#weather-text").textContent = loc.weather;
  const artwork =
    state.flags.ending && state.scene !== "ferry"
      ? state.scene + "Night"
      : sceneArt();
  if (artwork === "homecoming") {
    $("#description").textContent = "江水托着两点渔火。穗禾靠岸了。";
    $("#weather-text").textContent = "入夜";
  }
  $(".chapter b").textContent = state.flags.ending ? "江上有回音" : "逆潮寻声";
  if (currentImage !== artwork) {
    currentImage = artwork;
    art.src = ART[artwork];
    art.alt = loc.name + "，" + $("#description").textContent;
  }
  setAtmosphere();
  $("#hotspots").innerHTML =
    hitRegions(state.scene, Boolean(state.flags.ending)) +
    spots()
      .map(
        (h) =>
          '<button class="hot ' +
          (h.icon === "exit" ? "exit " : "") +
          (h.id === highlight() ? "primary " : "") +
          (h.left ? "label-left " : "") +
          (isSpent(h.id) ? "spent" : "") +
          '" style="left:' +
          h.x * 100 +
          "%;top:" +
          h.y * 100 +
          '%" data-spot="' +
          h.id +
          '" aria-label="' +
          h.label +
          '" title="' +
          h.label +
          '"><span class="diamond">' +
          icon(isSpent(h.id) ? "check" : h.icon) +
          '</span><span class="tag">' +
          h.label +
          "</span></button>",
      )
      .join("");
  stage.classList.toggle("markers-off", !prefs.markers);
  $("#markers").setAttribute("aria-pressed", prefs.markers);
  $("#markers").title = prefs.markers ? "隐藏交互标记" : "显示交互标记";
  document.body.classList.toggle("reduced", prefs.reduced);
  $("#sound").innerHTML = icon(prefs.sound ? "sound" : "mute");
  $("#sound").setAttribute(
    "aria-label",
    prefs.sound ? "关闭环境音" : "开启环境音",
  );
  $("#sound").title = prefs.sound ? "关闭环境音" : "开启环境音";
  $("#vitals").innerHTML = [
    ["体力", state.hp, ""],
    ["盐蚀", state.salt, "heat"],
  ]
    .map(
      ([name, v, cls]) =>
        '<div class="meter"><span>' +
        name +
        '</span><div class="meter-track ' +
        cls +
        '" role="meter" aria-label="' +
        name +
        '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        v +
        '"><b style="width:' +
        v +
        '%"></b></div><small>' +
        String(v).padStart(2, "0") +
        "</small></div>",
    )
    .join("");
  const [goal, detail] = objective(state);
  $("#goal").textContent = goal;
  $("#goal-detail").textContent = detail;
  $("#pack-count").textContent =
    String(state.bag.length).padStart(2, "0") + " / 05";
  $("#slots").innerHTML = Array.from({ length: CAP }, (_, i) => {
    const id = state.bag[i];
    return (
      '<button class="slot ' +
      (id ? "" : "empty") +
      '" data-slot="' +
      i +
      '" aria-label="' +
      (id ? ITEMS[id].name : "空背包格") +
      '">' +
      (id ? '<img alt="" src="' + ITEM_ART[id] + '">' : "·") +
      "</button>"
    );
  }).join("");
  markNav();
  resize();
}
function sync() {
  persist();
  render();
}
function closePanel() {
  if (overlay.hidden) return;
  overlay.hidden = true;
  delete overlay.dataset.inspection;
  stage.classList.remove("inspect-world");
  page = "";
  markNav();
  document.body.style.overflow = "";
  const target = returnFocus;
  returnFocus = null;
  if (target?.isConnected) target.focus({ preventScroll: true });
  else $("#stage .primary")?.focus({ preventScroll: true });
}
function modal(id, code, title, body, wide = false) {
  if (overlay.hidden) returnFocus = document.activeElement;
  page = id;
  if (["loot", "valve", "breaker", "radio", "chart"].includes(id)) {
    overlay.dataset.inspection =
      id === "breaker" || id === "radio" ? "left" : "right";
  } else delete overlay.dataset.inspection;
  stage.classList.toggle("inspect-world", Boolean(overlay.dataset.inspection));
  overlay.hidden = false;
  document.body.style.overflow = "hidden";
  panel.className = wide ? "wide" : "";
  panel.innerHTML =
    '<div class="panel-top"><span>' +
    code +
    '</span><button class="close" aria-label="关闭" data-close>×</button></div><h2 id="panel-title">' +
    title +
    "</h2>" +
    body;
  panel.scrollTop = 0;
  panel.focus({ preventScroll: true });
  markNav();
}
function btn(id, label, kind = "", disabled = false) {
  return (
    '<button class="btn ' +
    kind +
    '" id="' +
    id +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
const actions = (...buttons) =>
  '<div class="actions">' + buttons.join("") + "</div>";
const prose = (t) => '<p class="prose">' + t + "</p>";
const hint = (t, warn = false) =>
  '<p class="hint ' + (warn ? "warn" : "") + '">' + t + "</p>";
function bind(id, fn) {
  const el = document.getElementById(id);
  if (el) el.onclick = fn;
}
function specimen(id) {
  const v = ITEMS[id];
  return (
    '<div class="specimen"><img src="' +
    ITEM_ART[id] +
    '" alt=""><div><strong>' +
    v.name +
    "</strong><small>" +
    v.kind +
    "</small></div></div>"
  );
}
function itemRow(id, attr, i) {
  return (
    '<button class="pack-row" ' +
    attr +
    '="' +
    i +
    '"><img alt="" src="' +
    ITEM_ART[id] +
    '"><strong>' +
    ITEMS[id].name +
    "</strong><small>" +
    ITEMS[id].kind +
    "　›</small></button>"
  );
}
function bag() {
  const cache = state.cache[state.scene];
  modal(
    "bag",
    "INVENTORY  /  " + String(state.bag.length).padStart(2, "0") + " OF 05",
    "随身背包",
    '<div class="pack-list">' +
      (state.bag.map((id, i) => itemRow(id, "data-item", i)).join("") ||
        hint("背包里空空的。")) +
      '</div><h3 class="subhead">地点寄存　/　' +
      SCENES[state.scene].name +
      "</h3>" +
      (cache.length
        ? '<div class="pack-list">' +
          cache.map((id, i) => itemRow(id, "data-cache", i)).join("") +
          "</div>"
        : hint("这里的寄存格是空的。点选随身物品即可寄存。")),
  );
  panel
    .querySelectorAll("[data-item]")
    .forEach((b) => (b.onclick = () => item(Number(b.dataset.item))));
  panel.querySelectorAll("[data-cache]").forEach(
    (b) =>
      (b.onclick = () => {
        if (state.bag.length >= CAP) {
          toast("背包已满，请先腾出一格。");
          return;
        }
        const [id] = cache.splice(Number(b.dataset.cache), 1);
        state.bag.push(id);
        sync();
        bag();
        toast("取回了" + ITEMS[id].name);
      }),
  );
}
function item(i) {
  const id = state.bag[i];
  if (!id) {
    bag();
    return;
  }
  const v = ITEMS[id],
    canUse = v.hp ? state.hp < 100 : state.salt > 0;
  modal(
    "item",
    "INVENTORY  /  FIELD EQUIPMENT",
    v.name,
    specimen(id) +
      prose(v.detail) +
      actions(
        v.verb ? btn("use", v.verb, "strong", !canUse) : "",
        btn("stash", "寄存在此处"),
        btn("return-bag", "返回背包"),
      ),
  );
  bind("return-bag", bag);
  bind("stash", () => {
    state.cache[state.scene].push(...state.bag.splice(i, 1));
    sync();
    bag();
    toast("已寄存在" + SCENES[state.scene].name);
  });
  bind("use", () => {
    if (!canUse) return;
    state.bag.splice(i, 1);
    if (v.hp) state.hp = Math.min(100, state.hp + v.hp);
    if (v.salt) state.salt = Math.max(0, state.salt - v.salt);
    advance(1);
    log("使用了" + v.name + "。");
    sync();
    bag();
    toast(v.hp ? "体力已恢复" : "面罩上的盐分散去了");
  });
}
function loot(id) {
  const locker = id === "locker",
    offers = locker
      ? [
          ["locker-fuse", "fuse"],
          ["locker-filter", "filter"],
        ]
      : [["engine-tin", "tin"]];
  if (!state.seen.includes(id + "-opened")) {
    state.seen.push(id + "-opened");
    sync();
  }
  const available = offers.filter(([key]) => !state.taken.includes(key));
  modal(
    "loot",
    locker ? "FERRY LANDING  /  SUPPLY" : "WHEELHOUSE  /  SUPPLY",
    locker ? "渡口值班柜" : "舵机下的餐盒",
    prose(
      locker
        ? "柜门下沿结了一道白盐。隔板上两块浅印，和门内的备件登记一一对得上。"
        : "舵柱下压着一只铝饭盒。上一班船员把自己的口粮留在了里面。",
    ) +
      (locker
        ? devicePlate(
            available
              .map(([key, id]) =>
                id === "fuse"
                  ? deviceButton("take-" + key, "拾取瓷管熔芯", 56, 23, 73, 38)
                  : deviceButton("take-" + key, "拾取干燥滤棉", 80, 73, 82, 44),
              )
              .join(""),
          )
        : "") +
      (available.length
        ? locker
          ? hint("点选架上的实物即可拾取。")
          : available
              .map(
                ([key, which]) =>
                  specimen(which) +
                  actions(btn("take-" + key, "拾取", "strong")),
              )
              .join("")
        : hint("已经搜查完毕。")) +
      (state.bag.length >= CAP && available.length
        ? hint("背包已满。可先将随身物品放进此处寄存格。", true)
        : "") +
      actions(
        btn("loot-bag", "整理背包"),
        btn("leave", locker ? "离开值班柜" : "合上盒盖"),
      ),
  );
  if (locker) paintInspection("locker", state);
  for (const [key, which] of available)
    bind("take-" + key, () => {
      if (state.bag.length >= CAP) {
        toast("五个随身格已满。");
        return;
      }
      state.taken.push(key);
      state.bag.push(which);
      advance(1);
      log(
        "在" + SCENES[state.scene].name + "拾取了" + ITEMS[which].name + "。",
      );
      Ambience.note(390, 0.14, 0.07, "triangle", 520);
      sync();
      loot(id);
      toast(ITEMS[which].name + "已放入背包");
    });
  bind("loot-bag", bag);
  bind("leave", closePanel);
}
function journal() {
  const [g, d] = objective(state);
  modal(
    "journal",
    "FIELD JOURNAL  /  LOG " + String(state.journal.length).padStart(2, "0"),
    "航行日志",
    '<div class="journal-goal"><strong>' +
      g +
      "</strong><br>" +
      d +
      '</div><ul class="journal-list">' +
      state.journal
        .slice()
        .reverse()
        .map(
          (e) =>
            "<li><time>" +
            timeAt(e.at) +
            "</time><span>" +
            esc(e.text) +
            "</span></li>",
        )
        .join("") +
      "</ul>",
  );
}
function chart() {
  if (!state.flags.chart) {
    state.flags.chart = true;
    advance(2);
    log(
      "图桌领航卡：穗禾守听 156.425 MHz。先开旁通阀排水，再合航标专线；其余两路须断开。",
    );
    sync();
  }
  modal(
    "chart",
    "WHEELHOUSE  /  PILOT CARD",
    "被压住的领航卡",
    prose(
      "船长用一把旧钥匙压住航卡。铅笔字被海水洇成了蓝灰色，只有最后两行用圆珠笔又描了一遍。",
    ) +
      '<div class="journal-goal">「穗禾」守听　<strong>156.425 MHz</strong><br>进水时先开旁通阀。备用熔芯仅够领航灯，切断吊机和水泵。</div>' +
      hint("已誊入航行日志。") +
      actions(btn("leave", "收起航卡", "strong")),
  );
  bind("leave", closePanel);
}
function examine(id) {
  const records = {
    deskRadio: [
      "值班收音机",
      state.flags.ending
        ? "喇叭里响起两声短促的试音。抬起头，穗禾正系在岸边。"
        : "接收机的网罩里塞着盐粒。你把耳朵贴近，听到一个女人断续地重复：「这里是穗禾……看不到岸灯，听到请回话。」",
      "渡口接收机只能收听。要回复穗禾，得用粤渡三号上的船台。",
    ],
    mast: [
      "西汊航标塔",
      state.flags.power
        ? "塔顶亮了，两短一长。水面把灯号又传了一遍。"
        : "塔尖的障碍灯还一闪一闪。给船引路的主灯却沉在三层平台的黑影里。",
      "航标的主灯由西汊泵房的应急专线供电。",
    ],
    pool: [
      "集水井",
      state.flags.valve
        ? "溢流声已平下去，电缆夹层露出一圈新鲜的盐印。"
        : "混着碎贝壳的水从管壁渗下来。井沿刻着几道记号，最新一道已经漫过电缆槽。",
      "集水井的积水淹过了电缆槽，红色轮阀控制旁通排水。",
    ],
  };
  const [name, body, note] = records[id];
  remember(id, note);
  modal(
    "inspect",
    SCENES[state.scene].en + "  /  OBSERVATION",
    name,
    prose(body) + actions(btn("leave", "结束观察", "strong")),
  );
  bind("leave", closePanel);
}
function valve() {
  const on = state.flags.valve;
  modal(
    "valve",
    "PUMP STATION  /  BYPASS",
    "旁通阀轮",
    prose(
      on
        ? "轮缘已经抵紧限位销。旁通管传来空洞的回声，水面上露出了电缆夹层。"
        : "红漆下面露出了发黑的铸铁。阀牌上两个字还能辨认：「旁通」。轮缘缠着麻绳，正好能握住。",
    ) +
      actions(
        !on ? btn("turn", "缓慢开启阀门", "strong") : "",
        btn("leave", "松开阀轮"),
      ),
  );
  bind("turn", () => {
    state.flags.valve = true;
    advance(3);
    log("旁通阀已打开。积水从馈电柜下方的夹层退了下去。");
    Ambience.note(90, 1, 0.08, "triangle", 55);
    sync();
    valve();
    toast("旁通管开始排水");
  });
  bind("leave", closePanel);
}
function breaker(message = "") {
  const f = state.flags;
  if (f.power) {
    modal(
      "breaker",
      "PUMP STATION  /  ENERGIZED",
      "航标专线已接通",
      devicePlate("") +
        prose(
          "电流表稳稳停在四安。绿色指示灯亮着，江面上终于有了一盏认得出岸线的灯。",
        ) +
        actions(btn("leave", "合上柜门", "strong")),
    );
    paintInspection("feeder", state);
    bind("leave", closePanel);
    return;
  }
  const have = state.bag.includes("fuse");
  modal(
    "breaker",
    "PUMP STATION  /  SWITCHGEAR",
    "应急馈电柜",
    prose(
      !f.valve
        ? "柜脚的电缆浸在水里。闸刀旁的红色浮标顶住了锁扣，得先把夹层里的水排走。"
        : !f.fused
          ? "瓷座已经干燥，原来的熔芯只剩两枚铜帽。柜门内侧标着「备用 5 A」。"
          : "备用熔芯最多承担五安。请把需要供电的支路留下，再压下总闸。",
    ) +
      devicePlate(
        f.fused
          ? ["吊机 8 A", "水泵 6 A", "航标 4 A"]
              .map((name, i) =>
                deviceButton(
                  "circuit-" + i,
                  name,
                  122 + i * 49,
                  23,
                  39,
                  90,
                  false,
                  state.switches[i],
                ),
              )
              .join("")
          : "",
      ) +
      (message ? hint(message, true) : "") +
      actions(
        f.valve && !f.fused
          ? btn(
              "install",
              have ? "装入瓷管熔芯" : "缺少瓷管熔芯",
              "strong",
              !have,
            )
          : "",
        f.fused ? btn("energize", "合上总闸", "strong") : "",
        btn("leave", "合上柜门"),
      ),
  );
  paintInspection("feeder", state);
  bind("leave", closePanel);
  bind("install", () => {
    const i = state.bag.indexOf("fuse");
    if (i < 0) return;
    state.bag.splice(i, 1);
    f.fused = true;
    advance(1);
    log("五安熔芯已安装。");
    sync();
    breaker();
  });
  state.switches.forEach((v, i) =>
    bind("circuit-" + i, () => {
      state.switches[i] = !v;
      sync();
      breaker();
      $("#circuit-" + i).focus();
    }),
  );
  bind("energize", () => {
    advance(1);
    if (state.switches[0] || state.switches[1] || !state.switches[2]) {
      sync();
      breaker("电流保护器弹开了。航标需要独占这条五安支路。");
      return;
    }
    f.power = true;
    log("西汊领航灯复明。回船后可以呼叫穗禾。");
    Ambience.note(150, 0.5, 0.12, "sine", 265);
    sync();
    breaker();
    toast("江心领航灯已点亮");
  });
}
function receiver(message = "") {
  if (state.flags.ending) {
    ending();
    return;
  }
  const tuned = state.dial === 2;
  modal(
    "radio",
    "WHEELHOUSE  /  MARINE VHF",
    "船用甚高频电台",
    prose(
      state.flags.power
        ? "岸灯已经认得出轮廓。找到穗禾守听的频率，把进港灯号报给她。"
        : "旋钮通着电。隔着舷窗望去，供驳船辨认航道的领航灯还没亮。",
    ) +
      devicePlate(
        '<input id="tune-knob" class="tune-knob" type="range" min="0" max="4" step="1" value="' +
          state.dial +
          '" aria-label="拖动调谐旋钮" aria-valuetext="' +
          FREQ[state.dial] +
          ' MHz" title="左右拖动调谐旋钮">' +
          deviceButton("lower", "降低频率", 203, 88, 33, 30, state.dial === 0) +
          deviceButton(
            "higher",
            "提高频率",
            237,
            88,
            33,
            30,
            state.dial === FREQ.length - 1,
          ),
      ) +
      '<span class="frequency-readout" aria-label="当前频率">' +
      FREQ[state.dial] +
      " MHz</span>" +
      hint(
        message ||
          (tuned ? "扬声器里有人在叫「穗禾」。" : "扬声器里只有起伏的底噪。"),
        Boolean(message),
      ) +
      actions(
        btn("transmit", "按下送话键", "strong"),
        btn("leave", "放下话筒"),
      ),
  );
  paintInspection("radio", state);
  function tune(value) {
    state.dial = Math.max(0, Math.min(FREQ.length - 1, value));
    Ambience.note(350 + state.dial * 50, 0.1, 0.05, "triangle");
    sync();
    const knob = $("#tune-knob");
    knob.value = state.dial;
    knob.setAttribute("aria-valuetext", FREQ[state.dial] + " MHz");
    $(".frequency-readout").textContent = FREQ[state.dial] + " MHz";
    $("#lower").disabled = state.dial === 0;
    $("#higher").disabled = state.dial === FREQ.length - 1;
    const status = panel.querySelector(".hint");
    status.classList.remove("warn");
    status.textContent =
      state.dial === 2
        ? "扬声器里有人在叫「穗禾」。"
        : "扬声器里只有起伏的底噪。";
    paintInspection("radio", state);
  }
  $("#tune-knob").oninput = (e) => tune(Number(e.target.value));
  bind("lower", () => tune(state.dial - 1));
  bind("higher", () => tune(state.dial + 1));
  bind("leave", closePanel);
  bind("transmit", () => {
    if (state.dial !== 2) {
      receiver("呼号发出去，两阵杂音后，始终没有回音。");
      return;
    }
    if (!state.flags.power) {
      receiver("「这里是穗禾。你们的领航灯……还是看不见。」");
      return;
    }
    modal(
      "reply",
      "VHF 68  /  SIGNAL ACQUIRED",
      "「看见你的灯了。」",
      prose(
        "「两短一长，在我们左舷。这里是穗禾，岸台请指示。」\n\n话筒另一头，柴油机被压到了怠速。你翻过航卡，在没有被水泡过的那半边写下第一条领航记录。",
      ) +
        actions(
          btn("guide", "守台引船入港", "strong"),
          btn("meet", "约在石阶接船"),
        ),
    );
    for (const [id, choice] of [
      ["guide", "守灯人"],
      ["meet", "接船人"],
    ])
      bind(id, () => {
        state.flags.ending = choice;
        advance(6);
        log(
          choice === "守灯人"
            ? "我守在话筒前，逐盏报出灯号。穗禾平安抵泊。"
            : "我报出石阶泊位，赶去接缆。穗禾平安抵泊。",
        );
        state.scene = "ferry";
        closePanel();
        sync();
        toast("穗禾已靠岸 · " + choice);
      });
  });
}
function ending() {
  const f = state.flags,
    meet = f.ending === "接船人";
  modal(
    "ending",
    "WEST BRANCH  /  VOYAGE COMPLETE",
    "江上有回音",
    prose(
      meet
        ? "你赶到渡口时，船上正好抛下第一根缆绳。一个穿黄雨衣的小孩把搪瓷碗递到岸上。碗里是一小把还带着泥的荸荠。"
        : "你守在话筒边，直到最后一声螺旋桨响停在石阶下面。女船长把送话键松了又按：「这里是穗禾。下回见，岸上的人。」",
    ) +
      '<div class="journal-goal">航行记录　/　' +
      f.ending +
      "<br>用时 " +
      state.minutes +
      " 分钟　·　踏查 " +
      state.visited.length +
      " 处　·　盐蚀 " +
      state.salt +
      "</div>" +
      actions(
        btn("leave", "继续沿岸巡查", "strong"),
        btn("end-log", "查看航行日志"),
      ),
  );
  bind("leave", closePanel);
  bind("end-log", journal);
}
function shelter() {
  modal(
    "shelter",
    "FIELD CARE  /  SHELTER",
    "背风处歇脚",
    prose("坐到干燥的门槛内，拧干面罩，再把呼吸放慢。休整会让潮位继续变化。") +
      hint("用时 6 分钟　·　体力 +14　·　盐蚀 −8") +
      actions(btn("rest", "歇一会儿", "strong"), btn("leave", "起身")),
  );
  bind("rest", () => {
    advance(6);
    state.hp = Math.min(100, state.hp + 14);
    state.salt = Math.max(0, state.salt - 8);
    log("在" + SCENES[state.scene].name + "的背风处休整。");
    sync();
    map();
    toast("呼吸平稳了些");
  });
  bind("leave", closePanel);
}
function passage() {
  modal(
    "passage",
    "STARBOARD  /  ACCESS",
    "舱外通道",
    prose(
      "左边的踏板搭着渡口石阶。绕到船尾，右舷的检修栈道一直通向泵房，涨潮时盐雾会扑过栏杆。",
    ) +
      actions(
        btn("to-pump", "走右舷栈道去泵房", "strong"),
        btn("to-ferry", "下船回白沙渡口"),
      ),
  );
  bind("to-pump", () => trip("pump"));
  bind("to-ferry", () => trip("ferry"));
}
function trip(dest) {
  if (!SCENES[state.scene].neighbors.includes(dest) || travelLock) return;
  const risk = dest === "pump" || state.scene === "pump",
    t = tideAt(state.minutes);
  if (!risk) {
    moveTo(dest, 2, 3, 1);
    return;
  }
  const nowCost = { minutes: 3, hp: 6, salt: t[2] };
  let wait = 0;
  while (tideAt(state.minutes + wait)[0] !== "低潮") wait++;
  const safeCost = { minutes: 6 + wait, hp: 10, salt: 2 };
  modal(
    "trip",
    "WEST CATWALK  /  TIDE CROSSING",
    "穿过检修栈道",
    '<div class="crossing-plate"><img src="' +
      (state.flags.ending ? PAINT["crossing-night"] : CATWALK_ART) +
      '" alt="西汊栈道穿过排污涵洞，横风把盐雾吹过外侧护栏。"><canvas id="spray" width="512" height="288" aria-hidden="true"></canvas><div class="tide-stamp">' +
      t[0] +
      "　" +
      t[1].toFixed(1) +
      " m</div></div>" +
      '<div class="wind-strip"><span>栈道横风</span><div class="wind-gauge"><b id="wind-needle"></b></div><strong id="gust"></strong></div>' +
      prose(
        "前往" +
          SCENES[dest].name +
          "。看准雾带变薄的间隙穿过外侧，可以少吸入盐雾；等低潮走内侧则更稳妥。",
      ) +
      '<div class="route-costs"><div>迎风外侧 <b>3 分钟 · 体力 −6 · 盐蚀 +<span id="cross-salt"></span></b></div><div>背风内侧 <b>' +
      safeCost.minutes +
      " 分钟 · 体力 −10 · 盐蚀 +2</b></div></div>" +
      (state.salt + t[2] >= 100 || state.hp <= 10
        ? hint("体力耗尽或盐蚀达到 100 时，会沿救生索退回驾驶舱。", true)
        : "") +
      actions(
        btn("cross", "现在穿过外侧", "strong"),
        btn("wait-tide", wait ? "等低潮走内侧" : "沿内侧慢行"),
        btn("leave", "暂留此处"),
      ),
    true,
  );
  panel.classList.add("crossing");
  watchCrosswind($("#spray"), t[2], prefs.reduced, (cost, wind) => {
    nowCost.salt = cost;
    $("#cross-salt").textContent = cost;
    $("#gust").textContent =
      wind < 0.28 ? "风隙" : wind > 0.7 ? "阵风" : "横风";
    $("#wind-needle").style.width = 9 + wind * 91 + "%";
  });
  bind("cross", () => moveTo(dest, nowCost.minutes, nowCost.hp, nowCost.salt));
  bind("wait-tide", () =>
    moveTo(dest, safeCost.minutes, safeCost.hp, safeCost.salt),
  );
  bind("leave", closePanel);
}
function moveTo(dest, time, hp, salt) {
  if (travelLock) return;
  travelLock = true;
  closePanel();
  const veil = $("#travel-shade");
  veil.classList.add("on");
  advance(time);
  state.hp = Math.max(0, state.hp - hp);
  state.salt = Math.min(100, state.salt + salt);
  let retreat = false;
  if (state.hp === 0 || state.salt === 100) {
    state.hp = 52;
    state.salt = 50;
    advance(12);
    dest = "wheelhouse";
    retreat = true;
    log("呼吸和脚步都乱了。扶着救生索退回通风的驾驶舱，休整十二分钟。");
  }
  state.scene = dest;
  if (!state.visited.includes(dest)) {
    state.visited.push(dest);
    log("抵达" + SCENES[dest].name + "。");
  }
  persist();
  setTimeout(
    () => {
      render();
      const reveal = () => {
        veil.classList.remove("on");
        travelLock = false;
        if (retreat) {
          modal(
            "retreat",
            "SURVIVAL  /  RECOVERY",
            "沿着救生索回来",
            prose(
              "你的手先摸到了绳结。再睁眼时，头顶是驾驶舱的旧风扇。岸灯的事还可以接着做。",
            ) +
              hint("休整了十二分钟。体力 52，盐蚀 50。") +
              actions(btn("leave", "重新出发", "strong")),
          );
          bind("leave", closePanel);
        }
      };
      art
        .decode()
        .catch(() => {})
        .then(() => setTimeout(reveal, prefs.reduced ? 0 : 90));
    },
    prefs.reduced ? 0 : 170,
  );
}
function drawMap() {
  const c = $("#waterchart").getContext("2d"),
    w = 660,
    h = 194;
  c.fillStyle = "#263d38";
  c.fillRect(0, 0, w, h);
  const poly = (p, col) => {
    c.fillStyle = col;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  const north = [
      [0, 0],
      [660, 0],
      [660, 29],
      [579, 42],
      [562, 55],
      [514, 58],
      [484, 77],
      [447, 74],
      [423, 64],
      [387, 71],
      [373, 59],
      [322, 62],
      [298, 50],
      [260, 55],
      [229, 40],
      [207, 44],
      [175, 38],
      [151, 46],
      [116, 41],
      [83, 60],
      [42, 61],
      [0, 85],
    ],
    south = [
      [0, 147],
      [39, 128],
      [78, 129],
      [99, 111],
      [132, 106],
      [163, 110],
      [190, 100],
      [211, 105],
      [241, 99],
      [272, 109],
      [293, 96],
      [320, 98],
      [340, 91],
      [374, 97],
      [395, 93],
      [435, 108],
      [461, 99],
      [484, 108],
      [511, 99],
      [550, 103],
      [573, 87],
      [599, 91],
      [626, 78],
      [660, 74],
      [660, 194],
      [0, 194],
    ];
  for (const [p, dir] of [
    [north, 1],
    [south, -1],
  ]) {
    for (const [off, col] of [
      [13, "#3a5347"],
      [9, "#45604d"],
      [6, "#34483c"],
      [3, "#7d8260"],
      [0, "#515f49"],
    ])
      poly(
        p.map(([x, y]) => [x, y + dir * off]),
        col,
      );
  }
  c.strokeStyle = "#b6b69625";
  c.lineWidth = 1;
  for (let x = 10; x < w; x += 32) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, h);
    c.stroke();
  }
  for (let y = 9; y < h; y += 32) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  let seed = 91;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 180; i++) {
    let x = rnd() * 660,
      y = rnd() * 194;
    c.fillStyle = "#bbbf943d";
    if (y < 38 || y > 132) {
      c.fillRect(x, y, 1 + rnd() * 6, 1);
      c.fillRect(x + 1, y - 1, 1, 2);
    }
  }
  const nodes = { ferry: [151, 106], wheelhouse: [332, 85], pump: [492, 68] };
  c.strokeStyle = "#e0c38b";
  c.setLineDash([5, 4]);
  c.beginPath();
  Object.values(nodes).forEach(([x, y], i) =>
    i ? c.lineTo(x, y) : c.moveTo(x, y),
  );
  c.stroke();
  c.setLineDash([]);
  for (const [id, [x, y]] of Object.entries(nodes)) {
    const here = id === state.scene;
    c.fillStyle = here ? "#ecbc71" : "#bdd0a8";
    c.fillRect(x - 4, y - 4, 8, 8);
    c.strokeStyle = here ? "#ecbc71" : "#bec7a3";
    c.strokeRect(x - 7, y - 7, 14, 14);
    c.font = "12px monospace";
    c.fillText("0" + (Object.keys(nodes).indexOf(id) + 1), x + 12, y - 9);
  }
  c.fillStyle = "#d1c8a2";
  c.font = "10px monospace";
  c.fillText("22° N  /  PRD", 14, 19);
  c.fillText("0", 18, 179);
  c.fillText("100 m", 74, 179);
  c.fillRect(29, 173, 38, 2);
  c.fillRect(29, 170, 1, 5);
  c.fillRect(66, 170, 1, 5);
  c.fillText("N", 626, 26);
  poly(
    [
      [629, 32],
      [624, 47],
      [629, 44],
      [634, 47],
    ],
    "#d4cba4",
  );
}
function map() {
  const here = SCENES[state.scene],
    t = tideAt(state.minutes);
  modal(
    "map",
    "ESTUARY CHART  /  WEST BRANCH",
    "西汊航道图",
    '<canvas width="660" height="194" class="map-figure" id="waterchart" role="img" aria-label="白沙渡口经粤渡三号右舷栈道通往西汊泵房"></canvas><div class="map-caption"><b class="online"></b> ' +
      here.name +
      "　/　" +
      t[0] +
      " " +
      t[1].toFixed(1) +
      ' m</div><div class="map-list">' +
      Object.entries(SCENES)
        .map(([id, s]) => {
          const current = id === state.scene,
            adj = here.neighbors.includes(id);
          return (
            '<button class="map-row ' +
            (current ? "selected" : "") +
            '" data-go="' +
            id +
            '" ' +
            (!adj ? "disabled" : "") +
            "><i>" +
            s.n +
            "</i><strong>" +
            s.name +
            "</strong><span>" +
            (current ? "所在地点" : adj ? "前往 ↗" : "须经粤渡三号") +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      actions(btn("shelter", "在此背风休整")),
    true,
  );
  drawMap();
  panel
    .querySelectorAll("[data-go]")
    .forEach((b) => (b.onclick = () => trip(b.dataset.go)));
  bind("shelter", shelter);
}
function changeSound() {
  const on = !prefs.sound;
  try {
    Ambience.toggle(on);
    prefs.sound = on;
    sync();
  } catch {
    toast("此浏览器未能启动音频输出");
  }
  if (page === "settings") settings();
}
function settings() {
  modal(
    "settings",
    "FIELD SYSTEM  /  PREFERENCES",
    "设置",
    '<div class="setting">环境声与电台音效<button id="pref-sound">' +
      (prefs.sound ? "开启" : "关闭") +
      '</button></div><div class="setting">场景动态<button id="pref-motion">' +
      (prefs.reduced ? "静止" : "开启") +
      '</button></div><div class="setting">交互标记<button id="pref-marks">' +
      (prefs.markers ? "显示" : "隐藏") +
      "</button></div>" +
      hint("H 切换标记　·　B 背包　·　M 航道图　·　J 日志　·　Esc 返回") +
      actions(btn("new", "重新开始航行")),
  );
  bind("pref-sound", changeSound);
  bind("pref-motion", () => {
    prefs.reduced = !prefs.reduced;
    sync();
    settings();
  });
  bind("pref-marks", () => {
    prefs.markers = !prefs.markers;
    sync();
    settings();
  });
  bind("new", () => {
    modal(
      "restart",
      "FIELD SYSTEM  /  NEW VOYAGE",
      "重新开始航行？",
      prose("这会用新的航行记录覆盖本机当前进度。") +
        actions(
          btn("cancel", "保留当前航行", "strong"),
          btn("reset", "确认重新开始"),
        ),
    );
    bind("cancel", settings);
    bind("reset", () => {
      state = fresh();
      closePanel();
      sync();
      toast("新航行已经开始");
    });
  });
}
function spot(id) {
  if (travelLock) return;
  const obj = spots().find((x) => x.id === id);
  if (!obj) return;
  if (obj.to) {
    trip(obj.to);
    return;
  }
  if (["locker", "engine"].includes(id)) {
    loot(id);
    return;
  }
  const run = {
    passage,
    chart,
    radio: receiver,
    breaker,
    valve,
    moored: ending,
  };
  if (run[id]) run[id]();
  else examine(id);
}
function show(pageId) {
  if (travelLock) return;
  if (page === pageId) {
    closePanel();
    return;
  }
  if (pageId === "field") closePanel();
  else ({ map, journal, bag, settings })[pageId]();
}
drawIdentity();
new ResizeObserver(resize).observe($("#viewport"));
art.addEventListener("load", () => setAtmosphere());
$("#hotspots").addEventListener("click", (e) => {
  const b = e.target.closest("[data-spot], [data-part]");
  if (b) spot(b.dataset.spot || b.dataset.part);
});
$("#slots").addEventListener("click", (e) => {
  const b = e.target.closest("[data-slot]");
  if (b) item(Number(b.dataset.slot));
});
document
  .querySelectorAll("[data-page]")
  .forEach((b) => (b.onclick = () => show(b.dataset.page)));
bind("settings", () => show("settings"));
bind("sound", changeSound);
bind("bag-open", () => show("bag"));
bind("mission", journal);
bind("markers", () => {
  prefs.markers = !prefs.markers;
  sync();
});
overlay.addEventListener("click", (e) => {
  if (e.target === overlay || e.target.closest("[data-close]")) closePanel();
});
document.addEventListener("keydown", (e) => {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.isComposing ||
    travelLock ||
    e.repeat
  )
    return;
  if (!overlay.hidden && e.key === "Tab") {
    const btns = [
      ...panel.querySelectorAll("button:not(:disabled),input:not(:disabled)"),
    ];
    const first = btns[0],
      last = btns.at(-1);
    if (
      e.shiftKey &&
      (document.activeElement === first || document.activeElement === panel)
    ) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
    return;
  }
  const k = e.key.toLowerCase();
  if (k === "escape") closePanel();
  if (["b", "m", "j"].includes(k))
    show({ b: "bag", m: "map", j: "journal" }[k]);
  if (k === "h" && overlay.hidden) {
    prefs.markers = !prefs.markers;
    sync();
  }
});
function resumeAudio() {
  if (prefs.sound)
    try {
      Ambience.toggle(true);
    } catch {
      prefs.sound = false;
      sync();
    }
}
document.addEventListener("pointerdown", resumeAudio, { once: true });
document.addEventListener("keydown", resumeAudio, { once: true });
sync();
