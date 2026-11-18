/* The wheelset repair room. Coordinates are native 576 by 324 pixels. */
(() => {
  const files = ["room", "structure", "machines", "belt", "water"].map(
    (name) => "art/shop-" + name + ".png",
  );
  const tau = Math.PI * 2;

  function polygon(c, points, color) {
    // Span fill keeps the moving scenery on the same pixel grid as the painted room.
    const ys = points.map((p) => p[1]);
    const low = Math.max(0, Math.ceil(Math.min(...ys)));
    const high = Math.min(323, Math.floor(Math.max(...ys)));
    c.fillStyle = color;
    for (let y = low; y <= high; y++) {
      const intersections = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i],
          b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          intersections.push(
            a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]),
          );
        }
      }
      intersections.sort((a, b) => a - b);
      for (let i = 1; i < intersections.length; i += 2) {
        const left = Math.ceil(intersections[i - 1]);
        c.fillRect(left, y, Math.ceil(intersections[i]) - left, 1);
      }
    }
  }

  function segment(c, ax, ay, bx, by, color, width = 1) {
    const span = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))),
    );
    c.fillStyle = color;
    for (let i = 0; i <= span; i++) {
      c.fillRect(
        Math.round(ax + ((bx - ax) * i) / span),
        Math.round(ay + ((by - ay) * i) / span),
        width,
        width,
      );
    }
  }

  function project(shape, x, y, angle, scaleX, scaleY, shear = 0) {
    const co = Math.cos(angle),
      si = Math.sin(angle);
    return shape.map(([a, b]) => {
      const rotatedX = a * co - b * si;
      const rotatedY = a * si + b * co;
      return [x + rotatedX * scaleX + rotatedY * shear, y + rotatedY * scaleY];
    });
  }

  const blade = [
    [1, -2],
    [10, -4],
    [15, -2],
    [19, 2],
    [19, 5],
    [17, 9],
    [12, 8],
    [7, 4],
    [1, 2],
  ];
  const bladeLip = [
    [8, -3],
    [15, -2],
    [19, 2],
    [18, 3],
    [14, 0],
  ];
  function ventilator(c, angle) {
    for (let i = 0; i < 4; i++) {
      const a = angle + (i * tau) / 4;
      polygon(c, project(blade, 438, 35, a, 0.93, 1), "#667864");
      polygon(c, project(bladeLip, 438, 35, a, 0.93, 1), "#af9a6a");
    }
    polygon(
      c,
      [
        [433, 33],
        [436, 29],
        [441, 30],
        [443, 34],
        [442, 38],
        [438, 40],
        [434, 38],
      ],
      "#627764",
    );
    c.fillStyle = "#af9e73";
    c.fillRect(436, 32, 4, 2);
  }

  const rays = [
    [435, 400, 17, 0.06],
    [467, 493, 46, 0.07],
    [408, 476, 45, 0.08],
    [363, 414, 22, 0.055],
    [327, 397, 13, 0.055],
    [286, 383, 33, 0.06],
  ];
  function light(c, t, angle, gust) {
    const pulse = 0.9 + 0.09 * Math.sin(t * 0.31) + gust * 0.045;
    for (const [x, distance, width, alpha] of rays) {
      const y = 119 - (x - 148) * 0.153;
      const depth = distance * 0.58;
      c.globalAlpha = alpha * pulse;
      polygon(
        c,
        [
          [x, y],
          [x + width, y - width * 0.16],
          [x - distance + width * 1.6, y + depth - 8],
          [x - distance, y + depth],
        ],
        "#ffc27b",
      );
    }
    c.globalAlpha = 1;
    // The high ventilator intermittently cuts the long strip of amber cast on the plaster.
    c.save();
    c.beginPath();
    c.moveTo(405, 81);
    c.lineTo(470, 67);
    c.lineTo(285, 209);
    c.lineTo(167, 209);
    c.closePath();
    c.clip();
    c.globalAlpha = 0.15;
    polygon(
      c,
      [
        [472, 65],
        [397, 80],
        [167, 219],
        [278, 219],
      ],
      "#edb474",
    );
    for (let i = 0; i < 4; i++) {
      c.globalAlpha = 0.26;
      polygon(
        c,
        project(blade, 339, 128, angle + (i * tau) / 4, 2.75, 1.33, -1.62),
        "#254847",
      );
    }
    c.restore();
  }

  function hoist(c, t, wind) {
    const sway = Math.sin(t * 0.76) * (2 + wind * 4) + Math.sin(t * 0.35) * 1.1;
    const x = Math.round(294 + sway);
    const y = 105 + Math.round(Math.sin(t * 0.79 + 0.5));
    // Two chain runs from the trolley, each with alternating edge and face of a link.
    for (let side = 0; side < 2; side++) {
      const top = 290 + side * 10,
        bottom = x - 4 + side * 8;
      for (let h = 28; h < y; h += 5) {
        const a = Math.round(top + (bottom - top) * ((h - 27) / (y - 27)));
        c.fillStyle = "#1f3534";
        c.fillRect(a, h, 2, 5);
        c.fillStyle = (h + side) % 2 ? "#ae946d" : "#758373";
        c.fillRect(a, h, 1, 3);
        c.fillStyle = "#354c43";
        c.fillRect(a + 1, h + 2, 2, 3);
      }
    }
    polygon(
      c,
      [
        [x - 7, y - 4],
        [x + 4, y - 5],
        [x + 7, y - 2],
        [x + 7, y + 5],
        [x + 2, y + 10],
        [x - 3, y + 10],
        [x - 8, y + 5],
      ],
      "#243a36",
    );
    polygon(
      c,
      [
        [x - 6, y - 3],
        [x + 2, y - 4],
        [x + 5, y - 1],
        [x + 4, y + 5],
        [x, y + 8],
        [x - 5, y + 5],
      ],
      "#9d7549",
    );
    segment(c, x - 5, y - 2, x + 1, y - 3, "#ddaa67");
    for (let i = 0; i < 3; i++)
      segment(c, x - 4 + i * 3, y + 4, x - 1 + i * 3, y, "#574a38");
    c.fillStyle = "#bb9d6f";
    c.fillRect(x - 1, y + 4, 2, 2);
    const xx = x + Math.round(sway * 0.4);
    segment(c, x, y + 9, xx, y + 16, "#314039", 3);
    polygon(
      c,
      [
        [xx, y + 14],
        [xx + 3, y + 14],
        [xx + 2, y + 19],
        [xx - 1, y + 23],
        [xx - 5, y + 24],
        [xx - 9, y + 22],
        [xx - 10, y + 17],
        [xx - 7, y + 19],
        [xx - 6, y + 21],
        [xx - 3, y + 20],
      ],
      "#273c37",
    );
    segment(c, xx - 8, y + 21, xx - 5, y + 23, "#ae9570");
  }

  function cloth(c, t, wind) {
    // A torn curtain pinned to one corner of the high rail opens in the breeze.
    const kick = Math.sin(t * 1.36 + Math.sin(t * 0.47)) * (3.9 + wind * 5);
    const wave = Math.sin(t * 1.54 + 1.3) * (2 + wind * 2);
    const x = 318,
      y = 88;
    const hem = x + kick;
    polygon(
      c,
      [
        [x - 8, y],
        [x + 8, y - 3],
        [x + 9, y + 13],
        [hem + 14, y + 27 + wave],
        [hem + 9, y + 26 + wave],
        [hem + 7, y + 33 + wave],
        [hem + 5, y + 31 + wave],
        [hem + 2, y + 34 + wave],
        [hem - 3, y + 29 + wave],
        [hem - 8, y + 31 + wave],
        [x - 6, y + 12],
      ],
      "#384f49",
    );
    polygon(
      c,
      [
        [x - 7, y],
        [x + 2, y - 2],
        [x, y + 8],
        [x + 2 + kick * 0.25, y + 16],
        [hem + 4, y + 29 + wave],
        [hem - 2, y + 28 + wave],
        [hem - 7, y + 30 + wave],
        [x - 5, y + 14],
      ],
      "#8f9a7c",
    );
    polygon(
      c,
      [
        [x - 1, y],
        [x + 4, y - 2],
        [x + 3, y + 8],
        [hem + 7, y + 29 + wave],
        [hem + 4, y + 27 + wave],
        [x + 1, y + 14],
      ],
      "#596e61",
    );
    polygon(
      c,
      [
        [x + 6, y - 1],
        [x + 8, y - 2],
        [x + 8, y + 11],
        [hem + 12, y + 25 + wave],
        [hem + 9, y + 23 + wave],
      ],
      "#b2aa81",
    );
    segment(c, x - 7, y + 1, x - 1, y - 1, "#d3b483");
    c.fillStyle = "#3b4235";
    c.fillRect(x - 6, y, 2, 2);
    c.fillRect(x + 6, y - 2, 2, 2);
  }

  const motes = Array.from({ length: 35 }, (_, i) => ({
    offset: ((i * 47) % 101) / 101,
    speed: 0.035 + (i % 7) * 0.0045,
    x: 175 + ((i * 71) % 318),
    length: 76 + ((i * 11) % 95),
  }));
  function dust(c, t, wind) {
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i],
        f = (m.offset + t * m.speed) % 1;
      const y =
        119 -
        (m.x - 148) * 0.155 +
        f * m.length * 0.54 +
        Math.sin(t * 0.8 + i) * 2;
      const x =
        m.x - f * m.length + Math.sin(t + i * 2 + f * 3) * (2 + wind * 3);
      c.globalAlpha = Math.sin(f * Math.PI) * (0.31 + (i % 4) * 0.12);
      c.fillStyle = i % 5 ? "#e6bd87" : "#ffe4af";
      c.fillRect(Math.round(x), Math.round(y), i % 8 === 0 ? 2 : 1, 1);
    }
    c.globalAlpha = 1;
  }

  function looseAsh(c, t, wind) {
    // A short train of particles follows the low floor current away from the collapsed bay.
    const gust = Math.max(0, Math.sin(t * 0.83 - 0.6));
    for (let n = 0; n < 13; n++) {
      const travel = (t * (0.1 + (n % 3) * 0.012) + n * 0.2341) % 1;
      const x = 431 - travel * 142 + (n % 3) * 5;
      const y =
        250 +
        travel * 33 +
        (n % 4) * 1.2 -
        Math.sin(travel * Math.PI) * (2 + wind * 3);
      c.globalAlpha = Math.sin(travel * Math.PI) * gust * (0.23 + wind * 0.32);
      c.fillStyle = n % 3 ? "#d9ae75" : "#ab9c79";
      c.fillRect(Math.round(x), Math.round(y), n % 4 === 0 ? 3 : 1, 1);
    }
    c.globalAlpha = 1;
  }

  function draw(c, t, state, images, wind = 0) {
    c.save();
    const gust = Number.isFinite(wind) ? Math.max(0, Math.min(1, wind)) : 0;
    c.imageSmoothingEnabled = false;
    c.drawImage(images[files[0]], 0, 0);
    const angle = t * 0.84 + Math.sin(t * 0.41) * 0.16;
    ventilator(c, angle);
    light(c, t, angle, gust);
    c.drawImage(images[files[1]], 0, 0);
    hoist(c, t, gust);
    cloth(c, t, gust);
    dust(c, t, gust);
    c.drawImage(images[files[2]], 0, 0);
    looseAsh(c, t, gust);
    if (!state.taken.includes("belt")) c.drawImage(images[files[3]], 0, 0);
    if (!state.taken.includes("shop-water"))
      c.drawImage(images[files[4]], 0, 0);
    c.restore();
  }

  window.ShopScene = { assets: files, draw };
})();
