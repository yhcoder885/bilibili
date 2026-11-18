"use strict";
window.ScenePoints = {
  street: { tram: [93, 198], shop: [457, 181], shaft: [339, 174] },
  shop: { lathe: [270, 204], locker: [456, 222], street: [101, 152] },
  shaft: { fan: [238, 171], shelter: [452, 181], street: [89, 177] },
};
window.ItemIcons = {
  wrap: "art/item-wrap.png",
  water: "art/item-water.png",
  belt: "art/item-belt.png",
  tin: "art/item-tin.png",
};
const scenicContours = {
  street: {
    tram: [
      [22, 148],
      [106, 129],
      [252, 174],
      [252, 195],
      [108, 230],
      [25, 247],
    ],
    shop: [
      [426, 164],
      [488, 159],
      [487, 201],
      [431, 199],
    ],
    shaft: [
      [309, 185],
      [324, 164],
      [347, 156],
      [365, 171],
      [359, 186],
      [311, 197],
    ],
  },
  shop: {
    lathe: [
      [190, 174],
      [266, 164],
      [344, 184],
      [345, 213],
      [267, 238],
      [193, 223],
    ],
    locker: [
      [426, 191],
      [484, 190],
      [491, 252],
      [421, 246],
    ],
    street: [
      [67, 111],
      [126, 109],
      [128, 189],
      [65, 190],
    ],
  },
  shaft: {
    louver: [
      [379, 153],
      [412, 151],
      [414, 208],
      [379, 210],
    ],
    fan: [
      [182, 157],
      [227, 148],
      [248, 112],
      [302, 78],
      [352, 91],
      [376, 145],
      [349, 188],
      [283, 215],
      [204, 207],
    ],
    shelter: [
      [424, 138],
      [482, 141],
      [482, 216],
      [425, 218],
    ],
    street: [
      [48, 117],
      [119, 118],
      [143, 184],
      [63, 216],
    ],
  },
};
addEventListener("DOMContentLoaded", async () => {
  const canvas = document.querySelector("#world"),
    ctx = canvas.getContext("2d", { alpha: false });
  const field = document.querySelector("#field"),
    veil = document.querySelector("#transition");
  const scenes = { street: StreetScene, shop: ShopScene, shaft: ShaftScene },
    images = {};
  const urls = [
    ...new Set([
      ...Object.values(scenes).flatMap((s) => s.assets),
      ...Object.values(ItemIcons),
    ]),
  ];
  await Promise.all(
    urls.map(
      (url) =>
        new Promise((done, fail) => {
          const im = new Image();
          im.onload = () => {
            images[url] = im;
            done();
          };
          im.onerror = () => fail(Error("无法读取 " + url));
          im.src = window.EmbeddedArt?.[url] || url;
        }),
    ),
  ).catch((e) => {
    document.querySelector("#loading").textContent = e.message;
    throw e;
  });
  const inside = (p, x, y) => {
    let yes = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[i],
        [c, d] = p[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes;
    }
    return yes;
  };
  function pick(e) {
    if (!window.Game || e.target.closest("button")) return;
    const b = field.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 576) / b.width,
      y = ((e.clientY - b.top) * 324) / b.height;
    const part = Object.entries(scenicContours[Game.state.scene]).find(
      ([, p]) => inside(p, x, y),
    )?.[0];
    return part === "louver" ? "fan" : part;
  }
  field.addEventListener("pointermove", (e) => {
    canvas.style.cursor = pick(e) ? "pointer" : "";
  });
  field.addEventListener("click", (e) => {
    const k = pick(e);
    if (k) Game.inspect(k);
  });
  let last = -1,
    previous,
    previousState,
    reveal,
    start = performance.now();
  function render(ms) {
    const tick = Math.floor(ms / 50);
    if (!document.hidden && window.Game && last !== tick) {
      const s = Game.state,
        reduced = Game.reduced();
      const changed = [
        s.scene,
        s.taken.join(","),
        s.installed,
        s.aligned,
        s.louver,
        s.ending,
        reduced,
      ].join("|");
      if (s.scene !== previous) {
        if (previous && !reduced) {
          veil.classList.add("on");
          clearTimeout(reveal);
          reveal = setTimeout(() => veil.classList.remove("on"), 115);
        }
        previous = s.scene;
      }
      const wind = Game.wind();
      if (!reduced || changed !== previousState) {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#323b39";
        ctx.fillRect(0, 0, 576, 324);
        scenes[s.scene].draw(
          ctx,
          reduced ? 0 : (ms - start) / 1000,
          s,
          images,
          reduced ? 0.35 : wind,
        );
        previousState = changed;
      }
      window.Soundscape?.update(s.scene, wind, s.installed, s.ending);
      document.querySelector("#loading").hidden = true;
      last = tick;
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
});
