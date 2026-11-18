"use strict";
const Ambience = (() => {
  let ac,
    master,
    wind,
    hum,
    windFilter,
    enabled = false,
    place = "ferry",
    nextCall = 0;
  function init() {
    if (ac) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);
    const buf = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate),
      d = buf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      low = (low + 0.03 * (Math.random() * 2 - 1)) / 1.027;
      d[i] = low * 3;
    }
    wind = ac.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    windFilter = ac.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 680;
    wind.connect(windFilter).connect(master);
    wind.start();
    hum = ac.createOscillator();
    hum.type = "sine";
    hum.frequency.value = 55;
    const h = ac.createGain();
    h.gain.value = 0.029;
    hum.connect(h).connect(master);
    hum.start();
  }
  function note(freq, length, vol, type = "sine", end = freq) {
    if (!enabled || ac.state !== "running" || document.hidden) return;
    const t = ac.currentTime,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(end, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(length * 0.15, 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + length + 0.02);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  function setScene(p) {
    place = p;
    if (ac) {
      windFilter.frequency.setTargetAtTime(
        { ferry: 980, wheelhouse: 340, pump: 620 }[p],
        ac.currentTime,
        0.7,
      );
      hum.frequency.setTargetAtTime(
        p === "pump" ? 72 : 52,
        ac.currentTime,
        0.4,
      );
    }
  }
  function toggle(on) {
    if (on) {
      init();
      ac.resume().catch(() => {});
      setScene(place);
    }
    enabled = on;
    if (ac)
      master.gain.setTargetAtTime(
        on && !document.hidden ? 0.44 : 0,
        ac.currentTime,
        0.12,
      );
  }
  function tick(t) {
    if (!enabled || document.hidden || t < nextCall) return;
    nextCall = t + (place === "pump" ? 4 : 12) + Math.random() * 8;
    if (place === "ferry") note(132, 2.8, 0.085, "sine", 128);
    if (place === "pump") note(950, 0.17, 0.11, "sine", 480);
    if (place === "wheelhouse") note(278, 0.65, 0.035, "triangle", 272);
  }
  document.addEventListener("visibilitychange", () => {
    if (ac)
      master.gain.setTargetAtTime(
        enabled && !document.hidden ? 0.44 : 0,
        ac.currentTime,
        0.12,
      );
  });
  return { toggle, setScene, tick, note };
})();
const paintImages = new Map();
function painted(name) {
  if (!paintImages.has(name)) {
    const img = new Image();
    img.src = PAINT[name];
    paintImages.set(name, img);
  }
  return paintImages.get(name);
}
function drawPlate(ctx, name) {
  const image = painted(name);
  if (image.complete && image.naturalWidth) ctx.drawImage(image, 0, 0);
}
function pixel(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}
function pixelLine(ctx, ax, ay, bx, by, color, width = 1) {
  const steps = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))),
  );
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    ctx.fillRect(
      Math.round(ax + (bx - ax) * k),
      Math.round(ay + (by - ay) * k),
      width,
      width,
    );
  }
}
function fillShape(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

const Atmosphere = (() => {
  const canvas = document.getElementById("scene-fx");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  let scene,
    voyage,
    reduced,
    dirty = true,
    previousFrame = -1;
  let waterLevel = 0,
    valveTarget = false,
    drainStart = 0;
  const W = 512,
    H = 288;

  function river(t, night) {
    // Wave crests at a distance occupy a single pixel. Near the viewer they
    // lengthen and the wind breaks up the vertical column of the reflection.
    for (let i = 0; i < 180; i++) {
      const d = Math.pow((i * 0.618034) % 1, 1.38);
      const y = 148 + d * 128;
      const center = i * 37.47 + 2 * Math.sin(i * 0.73 + t * (0.52 + d * 0.5));
      const x = center % W;
      const light = Math.max(0, 1 - Math.abs(x - 164) / (7 + d * 69));
      const fade = 0.5 + 0.5 * Math.sin(t * (0.58 + d) + i * 3.31);
      if (fade < 0.3) continue;
      const rgb = night
        ? "194,175,169"
        : light > 0.3
          ? "255,200,135"
          : "181,166,171";
      pixel(
        ctx,
        x,
        y,
        Math.round(1 + d * 7),
        1,
        "rgba(" + rgb + "," + (0.13 + light * 0.6) * fade + ")",
      );
    }
  }
  function flag(t, x, y) {
    // The luff is fixed to the halyard; the free edge lags the mast end.
    for (let i = 0; i < 13; i++) {
      const k = i / 12,
        bend =
          (Math.sin(t * 2.4 - i * 0.3) * 1.8 + Math.sin(t * 1.3 - i * 0.52)) *
          k;
      pixel(
        ctx,
        x + i,
        y + i * 0.15 + bend,
        1,
        Math.round(5 - k * 1.8),
        i < 4 ? "#d4b592" : i < 8 ? "#a34f49" : "#b56958",
      );
    }
  }
  function cabinet(open, taken) {
    drawPlate(ctx, open ? "locker-open" : "locker-shut");
    if (!open) return;
    if (!taken.includes("locker-fuse")) {
      pixelLine(ctx, 12, 145, 21, 142, "#b8cbac", 2);
      pixel(ctx, 11, 144, 3, 3, "#d9a557");
      pixel(ctx, 21, 141, 3, 3, "#d5a966");
    }
    if (!taken.includes("locker-filter")) {
      pixel(ctx, 13, 158, 12, 6, "#c2b28f");
      pixel(ctx, 18, 158, 3, 6, "#9d6651");
      pixel(ctx, 13, 159, 5, 1, "#e4cda7");
    }
  }
  function berth(t) {
    const night = scene === "homecoming",
      suffix = night ? "-night" : "";
    river(t, night);
    const blink = t % 5;
    if (
      voyage.flags.power &&
      (reduced ||
        blink < 0.28 ||
        (blink > 0.58 && blink < 0.86) ||
        (blink > 1.2 && blink < 2.28))
    ) {
      pixel(ctx, 200, 100, 3, 2, "#ffde9d");
      for (let i = 0; i < 5; i++)
        pixel(
          ctx,
          199 + 2 * Math.sin(t * 2 + i),
          148 + i * 3,
          2 + i,
          1,
          "#bc9884",
        );
    }
    if (night) {
      drawPlate(ctx, "barge");
      for (let i = 0; i < 6; i++)
        pixel(
          ctx,
          170 + Math.sin(i + t) * 2,
          169 + i * 2,
          2 + (i % 3),
          1,
          "#d5a67a",
        );
    } else if (!reduced) {
      const u = t % 49;
      if (u < 22)
        for (let i = 0; i < 3; i++) {
          const x = 118 + u * 4 - i * 7,
            y = 85 + Math.sin(u * 0.25 + i) * 2 - i * 2;
          const wing = Math.sin(t * 4 + i) > 0 ? -1 : 1;
          pixel(ctx, x, y, 2, 1, "#655d70");
          pixel(ctx, x - 1, y + wing, 1, 1, "#655d70");
          pixel(ctx, x + 2, y + wing, 1, 1, "#655d70");
        }
    }
    drawPlate(ctx, "hull-reflection");
    drawPlate(ctx, "hull" + suffix);
    flag(t, 427, 26);
    drawPlate(ctx, "pier" + suffix);
    if (!night) egret(t);
    else if (!reduced && Math.sin(t * 3) > 0)
      pixelLine(ctx, 177, 160, 181, 157, "#e4bd75");
    drawPlate(ctx, "booth" + suffix);
    cabinet(
      voyage.seen.includes("locker-opened") ||
        voyage.taken.includes("locker-fuse"),
      voyage.taken,
    );
  }
  function egret(t) {
    // Feet stay on the cleat. Head and neck have a separate feeding pose.
    const bend = Math.max(0, Math.sin(t * 0.49) - 0.78) * 4;
    pixelLine(ctx, 169, 191, 169, 196, "#786f58");
    pixelLine(ctx, 171, 191, 170, 196, "#6a6652");
    fillShape(
      ctx,
      [
        [166, 186],
        [170, 184],
        [172, 187],
        [171, 191],
        [167, 191],
        [164, 189],
        [161, 190],
      ],
      "#c9c3a9",
    );
    fillShape(
      ctx,
      [
        [165, 187],
        [169, 186],
        [170, 188],
        [166, 189],
        [163, 189],
      ],
      "#888f8a",
    );
    const headX = 172 + bend * 3,
      headY = 179 + bend * 5;
    pixelLine(ctx, 169, 186, 171 + bend * 2, 184, "#c9c3a9", 2);
    pixelLine(ctx, 171 + bend * 2, 184, headX, headY, "#e3d3b1");
    pixel(ctx, headX, headY, 3, 2, "#e9d9b7");
    pixel(ctx, headX + 3, headY + 1, 3, 1, "#aa875c");
  }
  function fan(t) {
    const x = 120,
      y = 43;
    pixelLine(ctx, 119, 20, 119, 32, "#514f45", 3);
    ctx.fillStyle = "#293e42";
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let j = 0; j < 3; j++) {
      const a = t * 2.2 + (j * Math.PI * 2) / 3;
      const pt = (r, b) => [
        x + Math.cos(a + b) * r,
        y + Math.sin(a + b) * r * 0.89,
      ];
      fillShape(
        ctx,
        [
          pt(2, 0),
          pt(8, -0.33),
          pt(14, -0.19),
          pt(14, 0.29),
          pt(10, 0.54),
          pt(3, 0.44),
        ],
        j === 1 ? "#768677" : "#60786e",
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      pixelLine(
        ctx,
        x,
        y,
        x + 15 * Math.cos(a),
        y + 14 * Math.sin(a),
        "#555e53",
      );
    }
    for (const r of [6, 11, 15]) {
      ctx.strokeStyle = r === 15 ? "#a19276" : "#857e66";
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    pixel(ctx, x - 2, y - 2, 5, 4, "#a38d6c");
  }
  function bridge(t) {
    // The windows and door occlude the moving water painted behind them.
    for (let i = 0; i < 85; i++) {
      const x = (i * 15.7 + 2 * Math.sin(t * 0.7 + i)) % W;
      pixel(ctx, x, 135 + (i % 24), 2 + (i % 5), 1, "rgba(218,178,140,.35)");
    }
    drawPlate(ctx, "bridge-frame");
    fan(t);
    drawPlate(ctx, "bridge-desk");
    drawPlate(ctx, "helm");
    const empty = voyage.taken.includes("engine-tin");
    fillShape(
      ctx,
      [
        [108, 195],
        [127, 190],
        [138, 193],
        [138, 199],
        [121, 203],
        [108, 200],
      ],
      "#697574",
    );
    if (!empty) {
      pixel(ctx, 117, 190, 11, 7, "#b89161");
      pixel(ctx, 117, 193, 11, 2, "#97614d");
    }
    drawPlate(ctx, "chart-table");
    drawPlate(ctx, "radio");
    pixel(ctx, 400 + voyage.dial * 8, 149, 1, 6, "#e5ad6d");
    if (voyage.flags.chart) {
      pixelLine(ctx, 189, 230, 203, 233, "#a55342", 1);
      pixelLine(ctx, 193, 233, 201, 235, "#ae5d46");
    }
    if (voyage.flags.power) pixel(ctx, 459, 165, 3, 2, "#dbd799");
  }
  function sump(t, level) {
    const top = 189 + level * 86,
      far = 163 + level * 50;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.lineTo(315, far);
    ctx.lineTo(330, far + 23);
    ctx.lineTo(132 - level * 39, 288);
    ctx.lineTo(0, 288);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#385953";
    ctx.fillRect(0, 162, 335, 126);
    const reflection = painted("sump-water");
    if (reflection.complete && reflection.naturalWidth) {
      for (let y = 163; y < 288; y += 2) {
        const sourceY = Math.min(
          286,
          Math.max(154, Math.round(y - level * 54)),
        );
        const drift = reduced
          ? 0
          : Math.round(
              1.3 * Math.sin(t * 1.3 + y * 0.65) +
                0.65 * Math.sin(t * 0.9 - y * 0.37),
            );
        ctx.drawImage(reflection, 0, sourceY, 339, 2, drift - 2, y, 339, 2);
      }
    }
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.65 + i * 0.27) % 1,
        x = 117 + i * 12,
        y = top + ((far - top) * x) / 315 + 7;
      if (q > 0.6) {
        ctx.strokeStyle = "rgba(191,192,152," + (1 - q) * 1.4 + ")";
        ctx.beginPath();
        ctx.ellipse(
          x,
          y,
          2 + (q - 0.6) * 18,
          1 + (q - 0.6) * 4,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function plant(t) {
    sump(t, waterLevel);
    drawPlate(ctx, "pump-casting");
    if (waterLevel === 0) drawPlate(ctx, "pump-valve");
    else {
      // The six cast spokes turn behind the fixed hub. The wheel occupies
      // the same pin and never translates over its mounting.
      const phase = waterLevel * Math.PI * 1.8;
      for (let i = 0; i < 6; i++) {
        const a = phase + (i * Math.PI) / 3;
        pixelLine(
          ctx,
          85,
          125,
          85 + Math.cos(a) * 28,
          125 + Math.sin(a) * 30,
          "#874e39",
          4,
        );
        pixelLine(
          ctx,
          85,
          124,
          85 + Math.cos(a) * 28,
          124 + Math.sin(a) * 30,
          "#c08050",
          1,
        );
      }
      const wheel = painted("pump-valve");
      if (wheel.complete && wheel.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(85, 125, 36, 38, 0, 0, Math.PI * 2);
        ctx.ellipse(85, 125, 27, 29, 0, 0, Math.PI * 2, true);
        ctx.clip();
        ctx.drawImage(wheel, 0, 0);
        ctx.restore();
        ctx.drawImage(wheel, 77, 117, 16, 16, 77, 117, 16, 16);
      }
    }
    drawPlate(ctx, "pump-grating");
    drawPlate(ctx, "pump-feeder");
    const f = voyage.flags;
    for (let i = 0; i < 3; i++) {
      const x = 448 + i * 16,
        y = voyage.switches[i] ? 135 : 148;
      pixel(ctx, x, y, 8, 4, voyage.switches[i] ? "#bca57d" : "#747b6c");
      pixel(ctx, x, y, 7, 1, "#d1ba94");
    }
    if (f.fused) {
      pixelLine(ctx, 453, 174, 477, 171, "#b5c8ae", 3);
      pixel(ctx, 452, 172, 3, 5, "#dbb578");
      pixel(ctx, 476, 169, 3, 5, "#c79e67");
    }
    pixelLine(ctx, 468, 92, f.power ? 474 : 459, f.power ? 82 : 96, "#905e45");
    if (f.power) {
      pixel(ctx, 465, 111, 5, 4, "#acd28e");
      pixel(ctx, 466, 111, 3, 2, "#ddedaf");
    }
    if (waterLevel < 0.92 && !reduced) {
      const q = (t * 0.65) % 1;
      if (q < 0.6)
        pixel(
          ctx,
          129,
          169 + Math.pow(q / 0.6, 2) * (13 + 65 * waterLevel),
          1,
          2,
          "#b3b7a2",
        );
    }
    if (!reduced)
      for (let i = 0; i < 10; i++) {
        const x = 46 + ((i * 31 + t * (0.8 + (i % 3))) % 240),
          y = 65 + ((i * 13 + t * (0.4 + (i % 2))) % 82);
        pixel(
          ctx,
          x,
          y,
          1,
          1,
          "rgba(234,221,172," + (0.17 + 0.17 * Math.sin(t + i)) + ")",
        );
      }
  }
  function loop(ms) {
    const frame = Math.floor(ms / 75);
    if (!document.hidden && scene && (dirty || frame !== previousFrame)) {
      const t = reduced ? 0 : ms / 1000;
      if (!reduced || dirty) {
        ctx.clearRect(0, 0, W, H);
        if (scene === "pump") {
          if (valveTarget)
            waterLevel = reduced
              ? 1
              : Math.max(0, Math.min(1, (ms - drainStart) / 2900));
          plant(t);
        } else if (scene === "wheelhouse") bridge(t);
        else berth(t);
        if (voyage.flags.ending && scene !== "homecoming") {
          ctx.save();
          ctx.globalCompositeOperation = "source-atop";
          ctx.fillStyle = "rgba(23,36,60,.36)";
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }
      previousFrame = frame;
      dirty = false;
      Ambience.tick(ms / 1000);
    }
    requestAnimationFrame(loop);
  }
  Object.keys(PAINT).forEach((name) =>
    painted(name).addEventListener("load", () => {
      dirty = true;
    }),
  );
  requestAnimationFrame(loop);
  return {
    set(id, state, noMotion) {
      const entering = scene !== id;
      if (id === "pump") {
        if (entering || !state.flags.valve) {
          waterLevel = state.flags.valve ? 1 : 0;
          drainStart = performance.now() - waterLevel * 2900;
        } else if (state.flags.valve && !valveTarget) {
          drainStart = performance.now();
          waterLevel = 0;
        }
      }
      valveTarget = state.flags.valve;
      voyage = state;
      scene = id;
      reduced = noMotion;
      dirty = true;
      Ambience.setScene(id === "homecoming" ? "ferry" : id);
    },
  };
})();

function watchCrosswind(canvas, peakSalt, reduced, onChange) {
  const ctx = canvas.getContext("2d"),
    start = performance.now();
  let last = -1;
  function frame(ms) {
    if (!canvas.isConnected || canvas.closest("[hidden]")) return;
    const t = (ms - start) / 1000,
      f = Math.floor(t * 12);
    if (f !== last && !document.hidden) {
      last = f;
      const wind = (1 + Math.cos((t * Math.PI) / 4.3)) / 2;
      onChange(Math.round(peakSalt * (0.28 + 0.72 * wind)), wind);
      ctx.clearRect(0, 0, 512, 288);
      // Successive cloth rings lag the swivel. Gravity takes over as the
      // crosswind relaxes, giving the player a physical cue for the crossing.
      const sway = reduced ? 0 : t;
      const rings = Array.from({ length: 6 }, (_, i) => [
        324 + i * (2.4 + wind * 2.3),
        117 + i * (1 - wind) * 2.7 + Math.sin(sway * 3 - i * 0.7) * i * 0.3,
        3.1 - i * 0.34,
      ]);
      for (let i = 1; i < rings.length; i++) {
        const [x, y, r] = rings[i - 1],
          [u, v, s] = rings[i];
        fillShape(
          ctx,
          [
            [x, y - r],
            [u, v - s],
            [u, v + s],
            [x, y + r],
          ],
          i % 2 ? "#c07352" : "#dfbd8a",
        );
      }
      if (!reduced)
        for (let i = 0; i < 150; i++) {
          const k = (i * 0.61803 + t * (0.08 + (i % 4) * 0.013)) % 1;
          const x = 226 + k * 172,
            y = 160 - 22 * k - Math.sin(k * Math.PI) * (i % 17) * wind;
          pixel(
            ctx,
            x,
            y,
            1 + Math.round(wind),
            1,
            "rgba(231,202,198," + Math.sin(k * Math.PI) * wind * 0.66 + ")",
          );
        }
    }
    requestAnimationFrame(frame);
  }
  frame(start);
}
