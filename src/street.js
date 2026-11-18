"use strict";

window.StreetScene = (() => {
  const assets = [
    "street-sky",
    "street-plume",
    "street-cloud-high",
    "street-cloud-front",
    "street-works",
    "street-block",
    "tram",
    "tram-crate",
    "street-snag",
    "street-sand",
  ].map((id) => "art/" + id + ".png");
  const cycle = Math.PI * 2;
  function shape(c, points, ink) {
    c.fillStyle = ink;
    c.beginPath();
    points.forEach(([x, y], i) =>
      i
        ? c.lineTo(Math.round(x), Math.round(y))
        : c.moveTo(Math.round(x), Math.round(y)),
    );
    c.closePath();
    c.fill();
  }
  function line(c, points, ink, width = 1) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y], i) =>
      i
        ? c.lineTo(Math.floor(x) + 0.5, Math.floor(y) + 0.5)
        : c.moveTo(Math.floor(x) + 0.5, Math.floor(y) + 0.5),
    );
    c.stroke();
  }
  function drawSky(c, t, img, near) {
    if (!img) return;
    // Width is periodic. The underbelly and the ice at altitude travel at different speeds.
    for (let y = 0; y < 155; y += 2) {
      const depth = 1 - y / 170;
      const shift = Math.floor(
        (near ? 2.85 : 0.86) * t +
          depth * Math.sin(t * 0.19 + y * 0.031) * (near ? 5 : 2) +
          depth * t * (near ? 0.71 : 0.23),
      );
      const sx = (img.width - (shift % img.width)) % img.width;
      const sy = Math.max(
        0,
        Math.min(
          158,
          y +
            Math.round(Math.sin(t * 0.2 + y * 0.074) * depth * (near ? 2 : 1)),
        ),
      );
      const sw = Math.min(576, img.width - sx);
      c.drawImage(img, sx, sy, sw, 2, 0, y, sw, 2);
      if (sw < 576) c.drawImage(img, 0, sy, 576 - sw, 2, sw, y, 576 - sw, 2);
    }
  }
  // A low visibility front rolls through the cut. Its upper edge overturns as
  // the grains fall, while the slower bottom current is trapped by the curb.
  const dustCanvas = document.createElement("canvas");
  dustCanvas.width = 288;
  dustCanvas.height = 58;
  const dust = dustCanvas.getContext("2d"),
    field = dust.createImageData(288, 58);
  let seed = 49309;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const grid = Float32Array.from({ length: 64 * 32 }, () => random());
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y);
    let u = x - a,
      v = y - b;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const i = (a & 63) + ((b & 31) << 6),
      j = ((a + 1) & 63) + ((b & 31) << 6);
    return (
      (grid[i] * (1 - u) + grid[j] * u) * (1 - v) +
      (grid[(i + 64) & 2047] * (1 - u) + grid[(j + 64) & 2047] * u) * v
    );
  }
  function ashFront(c, t, wind) {
    const d = field.data;
    for (let x = 0; x < 288; x++) {
      const u = x / 288;
      const centre =
        14 + 5 * Math.sin(u * 4.3 + t * 0.31) + 5 * Math.sin(u * 7 - t * 0.43);
      const rolling = 3 + 17 * wind * wind + 4 * Math.sin(t * 0.54 - u * 4.7);
      for (let y = 0; y < 58; y++) {
        const k = (y * 288 + x) * 4;
        const bend = noise(x * 0.031 - t * 0.7, y * 0.081 + t * 0.16);
        const cloud = noise(
          x * 0.042 - t * 0.98 + bend * 2.8,
          y * 0.108 - 0.35 * t + bend * 2.1,
        );
        const fine = noise(x * 0.091 - 1.53 * t, y * 0.18 + 0.43 * t);
        const lower =
          (y - centre - (cloud - 0.48) * rolling * 2) / (10 + rolling);
        const volume =
          Math.max(0, Math.min(1, lower)) * Math.max(0, 1 - (y - 41) / 19);
        const alpha = Math.max(
          0,
          Math.min(
            0.83,
            (cloud * 0.63 + bend * 0.27 + fine * 0.1 - 0.27) *
              (0.54 + wind * 1.62) *
              volume,
          ),
        );
        const light = cloud * 0.36 + fine * 0.13 + 0.3 * Math.max(0, 1 - lower);
        d[k] = 140 + light * 88;
        d[k + 1] = 116 + light * 68;
        d[k + 2] = 104 + light * 48;
        d[k + 3] = Math.round(alpha * 33) * 7;
      }
    }
    dust.putImageData(field, 0, 0);
    c.drawImage(dustCanvas, 0, 0, 576, 95);
  }
  const grains = Array.from({ length: 156 }, () => ({
    z: random(),
    x: random() * 617,
    a: random() * cycle,
    p: random(),
    length: random(),
  }));
  function sand(c, t, wind, near) {
    const speed = near ? 32 : 13;
    for (const g of grains) {
      if (g.z > 0.56 !== near) continue;
      const depth = g.z * g.z;
      const x =
        ((g.x +
          t * speed * (0.63 + depth * 0.96) +
          12 * Math.sin(t * 0.42 + g.a)) %
          651) -
        35;
      const y = 177 + depth * 159;
      const lift =
        (1 + g.length * 9) *
        wind *
        Math.max(0, Math.sin(t * 3.1 + g.a + x * 0.019));
      const strength = Math.max(
        0,
        Math.sin(x * 0.023 - t * 1.21 + g.a) + wind * 0.86 - 0.47,
      );
      if (strength <= 0) continue;
      const thick = near && g.z > 0.88 ? 2 : 1;
      c.fillStyle =
        "rgba(233,198,140," +
        Math.min(0.7, (near ? 0.38 : 0.34) * strength) +
        ")";
      c.fillRect(
        Math.round(x),
        Math.round(y - lift),
        Math.round(1 + (near ? 8 : 3) * wind * g.length),
        thick,
      );
    }
    // Small ribbon-like barchan slip faces. Their trailing edges thin downwind.
    for (let i = 0; i < (near ? 12 : 8); i++) {
      const u = (t * (near ? 0.12 : 0.067) + i * 0.712) % 1;
      const depth = near ? (i % 4) / 4 + 0.23 : i * 0.044;
      const x = ((u * 732 + i * 149) % 720) - 75,
        y = (near ? 233 : 179) + depth * (near ? 86 : 37);
      const w = (near ? 48 : 28) * (0.5 + wind * 0.85);
      const h = (3 + 6 * depth) * wind;
      const a = Math.max(0, Math.sin(u * Math.PI) * wind - 0.1) * 0.3;
      shape(
        c,
        [
          [x, y],
          [x + w * 0.17, y - 1],
          [x + w * 0.49, y - h],
          [x + w * 0.72, y - h - 1],
          [x + w, y - h * 0.47],
          [x + w * 0.61, y - h * 0.75],
          [x + w * 0.23, y + 1],
        ],
        "rgba(230,186,131," + a + ")",
      );
    }
  }
  function pennant(c, t, wind) {
    const n = 24;
    const sample = (i, v) => {
      const u = i / n,
        baseX = 222 + i * 1.48,
        baseY = 111.7 + u * 6;
      const length = 12 + 6 * Math.sin(u * 3.4) + (i % 7 === 0 ? 1 : 0);
      const fold =
        Math.sin(t * 4.3 - u * 8.4 - v * 2.0) * (0.6 + wind * 2.3) +
        Math.sin(t * 2.1 - u * 4.1) * 1.4;
      return [
        baseX + v * v * (3 + 9 * wind + fold * 1.4),
        baseY + v * length * (1 - wind * 0.29) + v * fold,
      ];
    };
    for (let i = 0; i < n; i++) {
      const a = sample(i, 0),
        b = sample(i + 1, 0),
        d = sample(i, 1),
        e = sample(i + 1, 1);
      const crease = Math.sin(t * 4.3 - i * 0.34 - 1);
      shape(
        c,
        [a, b, e, d],
        crease < -0.35 ? "#854c40" : crease > 0.47 ? "#b47453" : "#a06048",
      );
      if (i > 3 && i < 20 && i % 7 !== 0)
        shape(
          c,
          [
            sample(i, 0.4),
            sample(i + 1, 0.4),
            sample(i + 1, 0.56),
            sample(i, 0.57),
          ],
          "#c5aa79",
        );
      if (i % 5 === 0)
        line(c, [d, [d[0] + wind * 3, d[1] + 2 + (i % 3)]], "#b08869");
    }
    line(c, [sample(0, 0), sample(n, 0)], "#c5ad83");
    for (const i of [0, 12, 23]) {
      const [x, y] = sample(i, 0);
      line(
        c,
        [
          [x, y - 2],
          [x, y + 2],
        ],
        "#64594e",
      );
    }
  }
  const stems = Array.from({ length: 48 }, (_, i) => {
    const group = i < 29 ? 0 : 1;
    const x = group === 0 ? 494 + random() * 100 : random() * 24 - 8;
    const y =
      group === 0
        ? 286 + (x - 510) * 0.34 + random() * 13
        : 278 + random() * 12;
    return {
      x,
      y,
      h: (group === 0 ? 15 : 10) + random() * (group === 0 ? 48 : 25),
      lean: random() * 27 - 12,
      seed: random() * 6,
      head: random() > 0.5,
      shade: random(),
    };
  });
  function scrub(c, t, wind) {
    for (const s of stems) {
      const { x, y, h } = s;
      const pos = (u) => [
        x +
          s.lean * u +
          Math.pow(u, 1.8) * h * (0.1 + wind * 0.3) +
          u * u * Math.sin(t * 2.8 + s.seed - u * 2.1) * h * 0.071,
        y - u * h + u * u * wind * h * 0.09,
      ];
      const ink =
        s.shade > 0.6 ? "#89724e" : s.shade > 0.24 ? "#615d48" : "#4a4e43";
      const tip = pos(1);
      line(c, [pos(0), pos(0.3), pos(0.62), pos(0.84), tip], ink);
      for (const j of [0.35, 0.62, 0.79]) {
        const [a, b] = pos(j);
        const side = Math.sin(s.seed + j * 6) > 0 ? 1 : -1;
        shape(
          c,
          [
            [a, b],
            [a + side * h * 0.1, b - 3],
            [a + side * h * 0.27 + wind * 3, b - 6],
            [a + side * h * 0.12, b - 1],
          ],
          ink,
        );
      }
      if (s.head) {
        const [a, b] = tip;
        line(
          c,
          [
            [a, b],
            [a + 4 + wind * 3, b - 4],
            [a + 8 + wind * 4, b - 5],
          ],
          s.shade > 0.52 ? "#c5a071" : "#958461",
          2,
        );
        for (let k = 0; k < 3; k++)
          line(
            c,
            [
              [a + k * 2, b - k],
              [a + k * 2 - 1, b - 4 - k],
            ],
            "#b19a70",
          );
      }
    }
  }
  function birds(c, t) {
    const pass = t % 38;
    if (pass > 17) return;
    for (let i = 0; i < 7; i++) {
      const x = 94 + pass * 16.3 - i * 6.4,
        y = 97 - pass * 1.4 + Math.sin(pass * 0.37 + i) * 4 + (i % 3) * 3;
      const w = Math.sin(t * 4.7 - i * 0.7),
        flap = w > 0.25 ? -2 : w < -0.35 ? 1 : 0;
      line(
        c,
        [
          [x - 3, y + flap],
          [x - 1, y],
          [x, y + 1],
          [x + 3, y + flap],
        ],
        "#59585b",
      );
    }
  }
  function cinders(c, t, wind) {
    // Underground coal fires breathe through the coke heaps, behind the tram.
    for (let i = 0; i < 22; i++) {
      const p = (t * 0.17 + i * 0.381) % 1,
        x = 183 + p * (13 + wind * 19) + (i % 4),
        y = 174 - p * 22;
      const a = 0.32 * (1 - p) * Math.sin(p * Math.PI);
      shape(
        c,
        [
          [x - 2 - p * 4, y + 1],
          [x - 1, y - 2 - p * 3],
          [x + 3 + p * 3, y - p * 3],
          [x + 4 + p * 5, y + 1],
        ],
        "rgba(110,96,91," + a + ")",
      );
    }
  }
  const driftSurface = document.createElement("canvas");
  driftSurface.width = 288;
  driftSurface.height = 74;
  const driftBrush = driftSurface.getContext("2d");
  const blowing = driftBrush.createImageData(288, 74);
  function blowingSand(c, t, wind) {
    const gust = Math.max(0, (wind - 0.16) / 0.84);
    if (gust < 0.035) return;
    const rgba = blowing.data;
    for (let x = 0; x < 288; x++) {
      const worldX = x * 2;
      const edge = noise(x * 0.013 - t * 0.4, 1.15 + t * 0.085);
      // Long tongues of powder sweep round the wreck. Their feet advance
      // first; the eddy at each head curls up and back into clearer air.
      const tongue =
        Math.max(0, Math.sin(x * 0.021 - t * 0.94 + edge * 3)) ** 0.7;
      const ridge = 19 + 10 * tongue + gust * (6 + 16 * edge);
      const foot = 29 + 0.065 * worldX + 7 * Math.sin(x * 0.018 - t * 0.24);
      for (let y = 0; y < 74; y++) {
        const i = (y * 288 + x) * 4;
        const dy = foot - y;
        const roll = noise(
          x * 0.027 - t * 0.85 + dy * 0.026,
          y * 0.078 - t * 0.17,
        );
        const fine = noise(
          x * 0.074 - t * 1.25 + roll * 1.7,
          y * 0.17 + roll * 2,
        );
        const cap = ridge * (0.37 + 0.54 * roll + 0.21 * fine);
        const top = Math.max(0, 1 - Math.abs(dy - cap * 0.23) / (cap * 0.81));
        const vol =
          Math.max(0, Math.min(1, (top - 0.12) * 1.45)) *
          (0.12 + 0.88 * tongue);
        const a = Math.max(
          0,
          (0.68 * roll + 0.32 * fine - 0.19) * vol * gust * 0.99,
        );
        const hot = Math.max(
          0,
          Math.min(1, 0.33 + 0.45 * fine + dy / (cap * 2)),
        );
        rgba[i] = 125 + hot * 94;
        rgba[i + 1] = 102 + hot * 71;
        rgba[i + 2] = 86 + hot * 51;
        rgba[i + 3] = Math.min(181, Math.round(a * 43) * 5);
      }
    }
    driftBrush.putImageData(blowing, 0, 0);
    c.drawImage(driftSurface, 0, 157, 576, 148);
  }

  function whirl(c, t, wind) {
    // Dust is lifted first at the narrow foot. As the column widens, grains
    // turn away into shadow before blowing off downwind.
    const u = ((t + 4) % 31) / 31;
    const life = Math.min(
      1,
      Math.max(0, Math.min(u / 0.08, (0.76 - u) / 0.18)),
    );
    const force = life * (0.24 + 0.76 * wind);
    if (!force) return;
    const x = 258 + u * 128,
      y = 200 + u * 13;
    const high = 46 + 18 * wind,
      width = 2 + wind * 1.8;
    shape(
      c,
      [
        [x - 9, y + 1],
        [x - 5, y - 1],
        [x + 10, y - 2],
        [x + 13, y],
        [x + 2, y + 2],
      ],
      "rgba(91,74,59," + force * 0.32 + ")",
    );
    for (let n = 0; n < 31; n++) {
      const h = n / 31;
      const cx =
        x + 7 * h * h + wind * 11 * h + 4 * Math.sin(h * 6.3 + t * 1.05) * h;
      const cy = y - high * h;
      const amp = width + h * 10;
      const angle = h * 11 - t * 3.4;
      const taper = Math.sin(Math.PI * (0.07 + 0.93 * h)) * (1 - 0.28 * h);
      const verts = [];
      for (let j = 0; j < 7; j++) {
        const a = angle + 0.44 * j;
        verts.push([
          cx + amp * Math.cos(a),
          cy + amp * 0.2 * Math.sin(a) - j * 0.27,
        ]);
      }
      const near = Math.sin(angle + 1.2);
      const alpha = force * taper * (near > 0 ? 0.2 : 0.11);
      shape(
        c,
        [
          ...verts,
          ...verts
            .slice()
            .reverse()
            .map(([px, py], i) => [px + 1, py + 1.7 + Math.sin(i * 0.51)]),
        ],
        near > 0
          ? "rgba(231,192,140," + alpha + ")"
          : "rgba(120,102,84," + alpha + ")",
      );
    }
    for (let i = 0; i < 17; i++) {
      const h = (t * (0.32 + (i % 3) * 0.04) + i * 0.618) % 1,
        a = h * 8 + i * 0.4 - t * 3.2;
      const xx = x + (wind * 12 + 7) * h + Math.cos(a) * (width + 10 * h),
        yy = y - h * high + Math.sin(a) * 2;
      if (i % 4 === 0 && h < 0.7) {
        const tilt = Math.sin(t * 5 + i);
        shape(
          c,
          [
            [xx - 2, yy],
            [xx + 0.3, yy - 1 - Math.abs(tilt)],
            [xx + 2, yy + tilt],
            [xx, yy + 1],
          ],
          "rgba(197,162,107," + force * 0.86 + ")",
        );
      } else {
        c.fillStyle = "rgba(219,184,132," + (1 - h) * force * 0.91 + ")";
        c.fillRect(Math.round(xx), Math.round(yy), 1, 1);
      }
    }
  }
  function streetLamp(c, t, wind) {
    const swing =
      wind * 0.18 + 0.09 * Math.sin(t * 2.27 - 0.4) + 0.035 * Math.sin(t * 3.8);
    const x = 83 + Math.sin(swing) * 24,
      y = 65 + Math.cos(swing) * 24;
    line(
      c,
      [
        [81, 62],
        [83, 65],
        [x - 1, y - 6],
        [x, y - 2],
      ],
      "#514e46",
    );
    shape(
      c,
      [
        [x - 5, y - 1],
        [x - 3, y - 3],
        [x + 3, y - 4],
        [x + 6, y - 1],
        [x + 4, y + 2],
        [x - 3, y + 3],
      ],
      "#54564d",
    );
    line(
      c,
      [
        [x - 4, y],
        [x, y - 2],
        [x + 4, y - 2],
      ],
      "#c1a580",
    );
    line(
      c,
      [
        [x - 2, y + 3],
        [x + 1, y + 3],
        [x + 3, y + 2],
      ],
      "#8f907a",
    );
  }
  function flowers(c, t, wind) {
    for (let i = 0; i < 16; i++) {
      const base = i < 10 ? 480 + ((i * 17) % 38) : 28 + ((i * 19) % 40);
      const y = i < 10 ? 290 + ((i * 13) % 17) : 269 + ((i * 11) % 14);
      const h = 5 + ((i * 11) % 14),
        bend = (wind * 0.29 + 0.1 * Math.sin(t * 3 + i)) * h;
      const x = base + bend;
      line(
        c,
        [
          [base, y],
          [base + bend * 0.32, y - h * 0.52],
          [x, y - h],
        ],
        "#707854",
      );
      if (i % 3 === 1) {
        c.fillStyle = "#c9a275";
        c.fillRect(Math.round(x), y - h - 2, 2, 3);
        continue;
      }
      shape(
        c,
        [
          [x - 3, y - h - 3],
          [x - 1, y - h - 2],
          [x, y - h - 4],
          [x + 2, y - h - 3],
          [x + 2, y - h - 1],
          [x, y - h + 1],
          [x - 2, y - h],
        ],
        i % 2 ? "#b95540" : "#a54f3d",
      );
      c.fillStyle = "#dd8660";
      c.fillRect(Math.round(x - 2), y - h - 3, 1, 1);
    }
  }

  function draw(c, t, s, img, wind) {
    const image = (id) => img["art/" + id + ".png"];
    const place = (id) => {
      const i = image(id);
      if (i && i.naturalWidth) c.drawImage(i, 0, 0);
    };
    place("street-sky");
    drawSky(c, t, image("street-cloud-high"), false);
    drawSky(c, t, image("street-cloud-front"), true);
    const plume = image("street-plume");
    if (plume) {
      const f = Math.floor(t * 7) % 40,
        sx = (f % 8) * 117,
        sy = Math.floor(f / 8) * 147;
      for (let y = 0; y < 147; y += 3) {
        const bend = (1 - y / 147) ** 1.6 * (wind - 0.45) * 10;
        c.drawImage(
          plume,
          sx,
          sy + y,
          117,
          3,
          141 + Math.round(bend),
          18 + y,
          117,
          3,
        );
      }
    }
    place("street-works");
    birds(c, t);
    cinders(c, t, wind);
    c.save();
    c.translate(0, 102);
    ashFront(c, t, wind);
    c.restore();
    place("street-block");
    sand(c, t, wind, false);
    whirl(c, t, wind);
    streetLamp(c, t, wind);
    pennant(c, t, wind);
    place("tram");
    if (!s.taken.includes("wrap") && img["art/tram-crate.png"])
      place("tram-crate");
    place("street-sand");
    sand(c, t, wind, true);
    blowingSand(c, t, wind);
    place("street-snag");
    scrub(c, t, wind);
    flowers(c, t, wind);
    if (s.ending) {
      c.fillStyle = "rgba(28,33,57,.28)";
      c.fillRect(0, 0, 576, 324);
    }
  }
  return { assets, draw };
})();
