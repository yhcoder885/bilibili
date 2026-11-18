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
const Atmosphere = (() => {
  const canvas = document.getElementById("scene-fx"),
    ctx = canvas.getContext("2d");
  let scene,
    source,
    frame = 0,
    powered = false,
    reduced = false,
    rendered = -1;
  const W = 800,
    H = 450,
    rotor = new Image();
  rotor.src = FAN_SPRITE;
  const originalCabinet = new Image();
  originalCabinet.src = ART.pump;
  // Each span follows the actual waterline and ends before the quay, rail or hull.
  const waters = {
    ferry: [
      [
        0.198, 0.567, 0.526, 0.567, 0.522, 0.628, 0.45, 0.633, 0.392, 0.656,
        0.383, 0.625, 0.2, 0.669,
      ],
      [0.207, 0.68, 0.223, 0.678, 0.222, 0.729, 0.207, 0.741],
      [0.252, 0.688, 0.284, 0.68, 0.285, 0.709, 0.252, 0.723],
      [0.98, 0.774, 1, 0.747, 1, 0.908, 0.971, 0.88],
    ],
    wheelhouse: [
      [0.389, 0.401, 0.518, 0.402, 0.515, 0.448, 0.384, 0.445],
      [0.552, 0.404, 0.663, 0.405, 0.658, 0.456, 0.545, 0.453],
      [0.835, 0.408, 0.987, 0.413, 0.988, 0.451, 0.83, 0.451],
    ],
    pump: [
      [
        0.139, 0.806, 0.313, 0.79, 0.313, 0.775, 0.434, 0.772, 0.431, 0.85,
        0.306, 0.991, 0.11, 0.992, 0.122, 0.943, 0.136, 0.921,
      ],
      [0.636, 0.56, 0.666, 0.558, 0.708, 0.562, 0.709, 0.593, 0.634, 0.591],
    ],
  };
  waters.homecoming = [
    [
      0.202, 0.649, 0.428, 0.642, 0.424, 0.683, 0.36, 0.698, 0.286, 0.729,
      0.235, 0.744, 0.204, 0.756,
    ],
    waters.ferry[3],
  ];
  waters.drained = [
    [0.284, 0.931, 0.31, 0.926, 0.31, 0.955, 0.277, 0.956],
    waters.pump[1],
  ];
  function path(poly) {
    ctx.beginPath();
    ctx.moveTo(poly[0] * W, poly[1] * H);
    for (let i = 2; i < poly.length; i += 2)
      ctx.lineTo(poly[i] * W, poly[i + 1] * H);
    ctx.closePath();
  }
  function water(t) {
    for (const poly of waters[scene]) {
      ctx.save();
      path(poly);
      ctx.clip();
      const ys = poly.filter((_, i) => i % 2 === 1);
      const start = Math.floor(Math.min(...ys) * H),
        end = Math.ceil(Math.max(...ys) * H);
      for (let y = start; y < end; y += 2) {
        const dx = Math.round(
          1.35 * Math.sin(y * 1.16 + t * 1.7) +
            0.65 * Math.sin(y * 0.4 - t * 1.1),
        );
        if (dx) ctx.drawImage(source, 0, y, W, 2, dx, y, W, 2);
      }
      ctx.restore();
    }
  }
  function point(x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function beacon(t) {
    const obstacle = Math.max(0, 1 - (t % 4) * 2.8);
    point(362, 157, "rgba(255,113,74," + obstacle + ")", 2, 2);
    const phase = t % 5;
    const lit =
      phase < 0.26 ||
      (phase > 0.59 && phase < 0.85) ||
      (phase > 1.24 && phase < 2.24);
    if (!powered || !lit) return;
    point(362, 185, "#ffe7a3", 3, 2);
    point(361, 186, "#e7b878", 1);
    for (let i = 0; i < 4; i++) {
      const y = 259 + i * 3;
      point(
        362 + Math.sin(t * 2 + i) * 2,
        y,
        "rgba(241,192,125," + (0.53 - i * 0.08) + ")",
        i + 1,
      );
    }
  }
  function birds(t) {
    const u = t % 39;
    if (u > 20) return;
    for (let i = 0; i < 3; i++) {
      const x = 174 + u * 9 - i * 12,
        y = 134 + 4 * Math.sin(u * 0.6 + i) - i * 3,
        rise = Math.sin(u * 5 + i) > 0.2 ? -1 : 1;
      point(x, y, "#41404d", 2);
      point(x - 2, y + rise, "#484350", 2);
      point(x + 2, y + rise, "#484350", 2);
    }
  }
  function dust(t) {
    for (let i = 0; i < 17; i++) {
      const x = 135 + ((i * 37 + t * (2 + (i % 3))) % 330),
        y = 83 + ((i * 13 + t * (2 + (i % 2))) % 204);
      const a = 0.2 + 0.24 * Math.sin(i * 9 + t);
      if (a > 0) point(x, y, "rgba(231,217,164," + a + ")");
    }
  }
  function drip(t) {
    for (let i = 0; i < 2; i++) {
      const x = i ? 154 : 123,
        u = (t * 0.76 + i * 0.51) % 1,
        dropEnd = 0.7;
      if (u < dropEnd) {
        point(x, 310 + 66 * (u / dropEnd) ** 2, "rgba(206,224,189,.8)", 1, 2);
      } else {
        let k = (u - dropEnd) / (1 - dropEnd);
        ctx.strokeStyle = "rgba(183,213,162," + (0.7 - k * 0.65) + ")";
        ctx.beginPath();
        ctx.ellipse(x, 377, 1 + k * 14, 1 + k * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  function render(t) {
    ctx.clearRect(0, 0, W, H);
    if (!source?.complete || !source.naturalWidth || !scene) return;
    if (!reduced) {
      water(t);
      if (scene === "ferry" || scene === "homecoming") {
        beacon(t);
        if (scene === "ferry") birds(t);
      }
      if (scene === "pump" || scene === "drained") {
        dust(t);
        if (scene === "pump") drip(t);
      }
      if (scene === "wheelhouse") {
        if (rotor.complete && rotor.naturalWidth) {
          const f = Math.floor(t * 13) % 30;
          ctx.drawImage(
            rotor,
            (f % 6) * 94,
            Math.floor(f / 6) * 97,
            94,
            97,
            126,
            7,
            94,
            97,
          );
        }
        ctx.fillStyle = "rgba(116,213,106,.15)";
        ctx.fillRect(664, 218 + (Math.floor(t * 8) % 22), 31, 1);
      }
    }
    if (
      scene === "drained" &&
      !powered &&
      originalCabinet.complete &&
      originalCabinet.naturalWidth
    ) {
      ctx.drawImage(originalCabinet, 730, 155, 22, 20, 730, 155, 22, 20);
    }
    if (scene === "wheelhouse" && powered) {
      point(657, 251, "#bcf19b", 4, 2);
    }
  }
  function loop(ms) {
    const f = Math.floor(ms / (1000 / 14));
    if (!document.hidden && f !== frame) {
      frame = f;
      Ambience.tick(ms / 1000);
      if (!reduced || rendered !== 0) render(ms / 1000);
      rendered = 0;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return {
    set(id, img, on, lowMotion) {
      scene = id;
      source = img;
      powered = on;
      reduced = lowMotion;
      rendered = -1;
      Ambience.setScene(
        id === "drained" ? "pump" : id === "homecoming" ? "ferry" : id,
      );
      ctx.clearRect(0, 0, W, H);
    },
  };
})();

// Spray originates above the outfall and breaks up before it reaches the near rail.
function watchCrosswind(canvas, peakSalt, reduced, onChange) {
  const ctx = canvas.getContext("2d");
  const start = performance.now();
  const droplets = Array.from({ length: 145 }, (_, i) => ({
    offset: (i * 0.618034) % 1,
    height: (i * 0.414214) % 1,
    lane: (i * 0.732051) % 1,
  }));
  let lastFrame = -1;
  function draw(ms) {
    if (!canvas.isConnected || canvas.closest("[hidden]")) return;
    const elapsed = (ms - start) / 1000;
    const frame = Math.floor(elapsed * 12);
    if (frame !== lastFrame && !document.hidden) {
      lastFrame = frame;
      const wind = (1 + Math.cos((elapsed * Math.PI) / 4.3)) / 2;
      const cost = Math.round(peakSalt * (0.28 + 0.72 * wind));
      onChange(cost, wind);
      ctx.clearRect(0, 0, 800, 450);
      if (!reduced) {
        for (const d of droplets) {
          const u = (d.offset + elapsed * (0.105 + d.lane * 0.07)) % 1;
          const x = 340 + 300 * u + d.lane * 30;
          const y =
            210 - 46 * u - Math.sin(Math.PI * u) * d.height * (7 + wind * 13);
          const alpha =
            Math.sin(Math.PI * u) *
            (0.15 + 0.53 * wind) *
            (1 - d.height * 0.45);
          ctx.fillStyle = "rgba(235,198,203," + alpha + ")";
          ctx.fillRect(
            Math.round(x),
            Math.round(y),
            1 + Math.round(wind + d.lane),
            1,
          );
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw(start);
}
