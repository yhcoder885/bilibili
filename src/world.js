"use strict";
const PAINT = {
  "bridge-view-night": "assets/paint/bridge-view-night.png",
  "pump-hall-night": "assets/paint/pump-hall-night.png",
  "crossing-night": "assets/paint/crossing-night.png",

  "sump-water": "assets/paint/sump-water.png",
  "inside-locker": "assets/paint/inside-locker.png",
  "shelf-fuse": "assets/paint/shelf-fuse.png",
  "shelf-filter": "assets/paint/shelf-filter.png",
  "feeder-face": "assets/paint/feeder-face.png",
  "radio-face": "assets/paint/radio-face.png",

  barge: "assets/paint/barge.png",
  booth: "assets/paint/booth.png",
  "booth-night": "assets/paint/booth-night.png",
  "bridge-desk": "assets/paint/bridge-desk.png",
  "bridge-frame": "assets/paint/bridge-frame.png",
  "bridge-view": "assets/paint/bridge-view.png",
  "chart-table": "assets/paint/chart-table.png",
  crossing: "assets/paint/crossing.png",
  helm: "assets/paint/helm.png",
  hull: "assets/paint/hull.png",
  "hull-night": "assets/paint/hull-night.png",
  "hull-reflection": "assets/paint/hull-reflection.png",
  "locker-open": "assets/paint/locker-open.png",
  "locker-shut": "assets/paint/locker-shut.png",
  pier: "assets/paint/pier.png",
  "pier-night": "assets/paint/pier-night.png",
  "pump-casting": "assets/paint/pump-casting.png",
  "pump-feeder": "assets/paint/pump-feeder.png",
  "pump-grating": "assets/paint/pump-grating.png",
  "pump-hall": "assets/paint/pump-hall.png",
  "pump-valve": "assets/paint/pump-valve.png",
  radio: "assets/paint/radio.png",
  river: "assets/paint/river.png",
  "river-night": "assets/paint/river-night.png",
};
const ART = {
  wheelhouseNight: PAINT["bridge-view-night"],
  pumpNight: PAINT["pump-hall-night"],
  ferry: PAINT.river,
  homecoming: PAINT["river-night"],
  wheelhouse: PAINT["bridge-view"],
  pump: PAINT["pump-hall"],
};
const CATWALK_ART = PAINT.crossing;
const ITEMS = {
  water: {
    name: "军绿水壶",
    kind: "饮用水",
    detail: "软木塞还密合。喝掉剩下的淡水，可以恢复 28 点体力。",
    verb: "饮水",
    hp: 28,
  },
  filter: {
    name: "干燥滤棉",
    kind: "防护耗材",
    detail: "夹进面罩内层，旧棉上结着的白盐就不会再贴住嘴唇。降低 30 点盐蚀。",
    verb: "更换滤棉",
    salt: 30,
  },
  fuse: {
    name: "瓷管熔芯",
    kind: "检修备件 · 5 A",
    detail:
      "黄铜帽两端泛绿，细丝还完整。西汊应急航标的馈电柜使用这种五安熔芯。",
  },
  tin: {
    name: "豆豉鱼罐头",
    kind: "封存口粮",
    detail: "铁皮上印着模糊的鲮鱼。吃完能恢复 35 点体力。",
    verb: "进食",
    hp: 35,
  },
};
const ITEM_ART = {
  water: "assets/items/water.png",
  filter: "assets/items/filter.png",
  fuse: "assets/items/fuse.png",
  tin: "assets/items/tin.png",
};
const SCENES = {
  ferry: {
    n: "01",
    name: "白沙渡口",
    en: "BAISHA FERRY LANDING",
    description: "潮水退到最后一级石阶，江心还有一盏灯。",
    weather: "薄暮",
    neighbors: ["wheelhouse"],
    spots: [
      { id: "locker", x: 0.03906, y: 0.5, label: "搜查值班柜", icon: "box" },
      {
        id: "deskRadio",
        x: 0.10938,
        y: 0.57292,
        label: "值班收音机",
        icon: "radio",
      },
      { id: "mast", x: 0.39258, y: 0.34722, label: "观察航标塔", icon: "eye" },
      {
        id: "board",
        x: 0.55078,
        y: 0.61458,
        label: "登上渡船",
        icon: "exit",
        to: "wheelhouse",
      },
    ],
  },
  wheelhouse: {
    n: "02",
    name: "粤渡三号",
    en: "YUEDU NO. 3 · WHEELHOUSE",
    description: "搪瓷杯里的茶渍，还停在最后一次横摇的位置。",
    weather: "舱内",
    neighbors: ["ferry", "pump"],
    spots: [
      {
        id: "passage",
        x: 0.07617,
        y: 0.44444,
        label: "走出驾驶舱",
        icon: "exit",
      },
      {
        id: "chart",
        x: 0.38281,
        y: 0.80208,
        label: "检查航道图桌",
        icon: "search",
      },
      {
        id: "engine",
        x: 0.24414,
        y: 0.67708,
        label: "舵机下的餐盒",
        icon: "box",
      },
      {
        id: "radio",
        x: 0.8457,
        y: 0.53819,
        label: "船用电台",
        icon: "radio",
        left: true,
      },
    ],
  },
  pump: {
    n: "03",
    name: "西汊泵房",
    en: "WEST BRANCH PUMP STATION",
    description: "一道锈红的水线，横穿整间机房。",
    weather: "盐雾",
    neighbors: ["wheelhouse"],
    spots: [
      {
        id: "valve",
        x: 0.16602,
        y: 0.43056,
        label: "旁通阀轮",
        icon: "search",
      },
      { id: "pool", x: 0.22852, y: 0.71875, label: "检查集水井", icon: "eye" },
      {
        id: "back",
        x: 0.66211,
        y: 0.45486,
        label: "沿栈道回船",
        icon: "exit",
        to: "wheelhouse",
      },
      {
        id: "breaker",
        x: 0.9082,
        y: 0.48264,
        label: "应急馈电柜",
        icon: "bolt",
        left: true,
      },
    ],
  },
};
const FREQ = ["156.325", "156.375", "156.425", "156.475", "156.525"];
const tideCycle = [
  ["低潮", 1.0, 5],
  ["回涨", 1.6, 12],
  ["满潮", 2.4, 27],
  ["回落", 1.8, 16],
];
function tideAt(min) {
  return tideCycle[Math.floor(min / 4) % 4];
}
function timeAt(min) {
  const t = (17 * 60 + 42 + min) % 1440;
  return (
    String(Math.floor(t / 60)).padStart(2, "0") +
    ":" +
    String(t % 60).padStart(2, "0")
  );
}
function fresh() {
  return {
    version: 1,
    scene: "ferry",
    minutes: 0,
    hp: 86,
    salt: 12,
    bag: ["water", "filter"],
    cache: { ferry: [], wheelhouse: [], pump: [] },
    taken: [],
    seen: [],
    visited: ["ferry"],
    flags: {
      chart: false,
      valve: false,
      fused: false,
      power: false,
      ending: "",
    },
    switches: [true, true, false],
    dial: 0,
    journal: [
      {
        at: 0,
        text: "江心传来驳船「穗禾」的呼叫。西汊的领航灯熄了，船上还有人等着进港。",
      },
    ],
  };
}
function objective(s) {
  const f = s.flags;
  if (f.ending) return ["穗禾已经靠岸", "本次航行已归档，可继续巡查沿岸。"];
  if (!f.fused && !s.bag.includes("fuse")) {
    const cached = Object.keys(s.cache).find((k) =>
      s.cache[k].includes("fuse"),
    );
    return cached
      ? ["取回寄存的熔芯", "熔芯留在" + SCENES[cached].name + "的寄存格。"]
      : ["寻找备用熔芯", "搜查渡口值班柜，为航标恢复供电。"];
  }
  if (!f.chart) return ["寻找领航频率", "登上粤渡三号，检查驾驶舱的航道图桌。"];
  if (!f.valve) return ["排空馈电夹层", "从右舷去泵房，打开集水井旁的旁通阀。"];
  if (!f.power)
    return ["重启西汊航标", "在应急馈电柜安装熔芯，切换到航标专线。"];
  return ["呼叫失联驳船", "回驾驶舱，用图桌留下的频率联系穗禾。"];
}
function primarySpot(s) {
  const f = s.flags,
    loc = s.scene;
  if (loc === "ferry")
    return !s.taken.includes("locker-fuse")
      ? "locker"
      : f.ending
        ? "moored"
        : "board";
  if (loc === "wheelhouse")
    return !f.chart ? "chart" : f.power ? "radio" : "passage";
  return !f.valve ? "valve" : !f.power ? "breaker" : "back";
}

// Native-pixel contours are the picking geometry as well as the artist's guide.
const PARTS = {
  ferry: {
    locker: [
      [4, 115],
      [40, 115],
      [40, 177],
      [4, 181],
    ],
    deskRadio: [
      [43, 153],
      [71, 152],
      [72, 177],
      [43, 177],
    ],
    mast: [
      [196, 77],
      [206, 77],
      [209, 145],
      [192, 145],
    ],
    board: [
      [216, 206],
      [312, 149],
      [333, 150],
      [333, 158],
      [246, 218],
      [219, 214],
    ],
    moored: [
      [121, 148],
      [186, 148],
      [187, 169],
      [128, 175],
    ],
  },
  wheelhouse: {
    passage: [
      [9, 81],
      [19, 62],
      [61, 68],
      [69, 78],
      [63, 177],
      [8, 190],
    ],
    engine: [
      [107, 188],
      [137, 186],
      [140, 200],
      [111, 204],
    ],
    chart: [
      [15, 210],
      [101, 200],
      [282, 239],
      [218, 274],
      [8, 239],
    ],
    radio: [
      [371, 142],
      [383, 129],
      [481, 126],
      [492, 141],
      [482, 177],
      [369, 181],
    ],
  },
  pump: {
    valve: [
      [52, 114],
      [59, 98],
      [79, 90],
      [102, 93],
      [116, 111],
      [119, 132],
      [111, 151],
      [88, 162],
      [64, 155],
      [52, 139],
    ],
    pool: [
      [6, 211],
      [164, 183],
      [173, 210],
      [74, 269],
      [4, 261],
    ],
    back: [
      [307, 100],
      [370, 99],
      [369, 155],
      [309, 158],
    ],
    breaker: [
      [429, 61],
      [501, 51],
      [509, 196],
      [434, 206],
    ],
  },
};
function hitRegions(scene, ending) {
  return Object.entries(PARTS[scene])
    .filter(([id]) => id !== "moored" || ending)
    .map(([id, points]) => {
      const name =
        SCENES[scene].spots.find((s) => s.id === id)?.label || "登门拜访穗禾";
      return (
        '<button type="button" aria-hidden="true" tabindex="-1" data-part="' +
        id +
        '" class="part-region" title="' +
        name +
        '" style="clip-path:polygon(' +
        points
          .map(([x, y]) => (x / 512) * 100 + "% " + (y / 288) * 100 + "%")
          .join(",") +
        ')"></button>'
      );
    })
    .join("");
}
