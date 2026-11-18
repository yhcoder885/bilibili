(() => {
  "use strict";

  const hall = "art/shaft-hall.png";
  const rotor = "art/shaft-rotor.png";
  const guard = "art/shaft-guard.png";
  const shutter = "art/shaft-shutter.png";
  const spill = "art/shaft-spill.png";
  const assets = [hall, rotor, guard, shutter, spill];
  const tau = Math.PI * 2;
  const cache = new WeakMap();
  const clamp = (value) => Math.min(1, Math.max(0, value));
  const fract = (value) => value - Math.floor(value);

  // The pulleys share a tangible belt only after the player fits it. Its open
  // spans are tangents to both grooves, with a splice traveling along the top.
  function pencil(ctx, color, points, thickness = 1) {
    ctx.fillStyle = color;
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i - 1];
      const [x2, y2] = points[i];
      const steps = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))),
      );
      for (let j = 0; j <= steps; j++) {
        const f = j / steps;
        ctx.fillRect(
          Math.round(x1 + (x2 - x1) * f),
          Math.round(y1 + (y2 - y1) * f),
          thickness,
          thickness,
        );
      }
    }
  }

  function pulley(ctx, x, y, radius, angle) {
    for (let arm = 0; arm < 4; arm++) {
      const a = angle + (arm * tau) / 4;
      const end = [
        x + (radius - 2) * Math.cos(a),
        y + (radius - 2) * Math.sin(a),
      ];
      pencil(ctx, "#879787", [[x, y], end], 2);
      pencil(ctx, "#4d696b", [
        [x, y + 1],
        [end[0], end[1] + 1],
      ]);
    }
    ctx.fillStyle = "#a8af98";
    ctx.fillRect(x - 2, y - 2, 5, 4);
    ctx.fillStyle = "#405a5d";
    ctx.fillRect(x, y, 2, 2);
  }

  function transmission(ctx, angle, installed) {
    pulley(ctx, 204, 183, 11, angle);
    pulley(ctx, 249, 178, 8, (angle * 11) / 8);
    if (!installed) return;
    const top = [
      [199, 173],
      [203, 171],
      [249, 169],
      [253, 170],
      [255, 172],
    ];
    const bottom = [
      [199, 192],
      [203, 194],
      [250, 185],
      [254, 184],
      [256, 181],
    ];
    for (const run of [top, bottom]) pencil(ctx, "#192e38", run, 3);
    pencil(ctx, "#9c8d71", top);
    pencil(ctx, "#69776e", bottom);
    const splice = fract(angle * 0.24);
    const x = 204 + splice * 44;
    const y = 171 - splice * 2;
    pencil(ctx, "#c5b499", [
      [x, y],
      [x + 2, y],
    ]);
  }

  function drawLouver(ctx, setting, installed) {
    const slat = Math.round(4 - 3 * setting);
    for (let j = 0; j < 7; j++) {
      const y = 161 + 6 * j;
      ctx.fillStyle = installed ? "#334e53" : "#354b50";
      ctx.fillRect(386, y, 16, slat + 1);
      ctx.fillStyle = installed ? "#93a096" : "#7c8a80";
      ctx.fillRect(386, y, 16, 1);
      ctx.fillStyle = "#566e6c";
      ctx.fillRect(386, y + 1, 15, slat);
    }
    const y = 198 - Math.round(30 * setting);
    pencil(
      ctx,
      "#c2ae84",
      [
        [403, 181],
        [408, y],
      ],
      2,
    );
    ctx.fillStyle = "#9c7761";
    ctx.fillRect(407, y - 1, 4, 3);
  }

  function hangingWire(ctx, t, wind, x, y, length, phase) {
    const nodes = [[x, y]];
    for (let j = 1; j <= 8; j++) {
      const k = j / 8;
      const bend =
        (2 + wind * 5) * k * k * Math.sin(t * 1.57 + phase - k * 1.6);
      nodes.push([x - k * 3 + bend, y + k * length]);
    }
    pencil(ctx, "#162b35", nodes, 2);
    for (let j = 1; j < 8; j += 2) {
      pencil(ctx, "#636f66", [nodes[j], [nodes[j][0], nodes[j][1] + 2]]);
    }
    const end = nodes[8];
    ctx.fillStyle = "#8c8770";
    ctx.fillRect(Math.round(end[0]) - 1, Math.round(end[1]) - 1, 4, 2);
    ctx.fillStyle = "#2d4249";
    ctx.fillRect(Math.round(end[0]), Math.round(end[1]) + 1, 2, 3);
  }

  // Fixed seed and individual periods keep dust consistent across saves and
  // tabs. Once the shelter opens, its motes fall out close to the threshold.
  const motes = Array.from({ length: 78 }, (_, i) => ({
    x: fract(Math.sin(i * 47.17 + 1.3) * 28542.83),
    y: fract(Math.sin(i * 23.91 + 3.4) * 22797.78),
    period: 7 + fract(Math.sin(i * 16.13 + 8.1) * 9073.17) * 10,
    bright: fract(Math.sin(i * 12.67 + 5.8) * 13803.71),
  }));
  function dust(ctx, t, wind, opened) {
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const phase = fract(t / m.period + m.y);
      const passage = i >= 54;
      let x, y, alpha;
      if (passage) {
        const fallout = opened * opened;
        x = 417 + m.x * 62 + Math.sin(phase * tau + i) * (6 - 5 * fallout);
        y = 138 + phase * (77 + 12 * fallout);
        if (opened > 0.99 && i % 4 !== 0) continue;
        alpha = (0.17 + 0.24 * m.bright) * (1 - 0.72 * opened);
      } else {
        y = 41 + phase * 193;
        x =
          46 +
          m.x * 87 +
          phase * (147 + 25 * wind) +
          Math.sin(phase * tau + i) * 3;
        alpha = 0.12 + 0.42 * m.bright;
      }
      ctx.globalAlpha = Math.sin(phase * Math.PI) * alpha;
      ctx.fillStyle = m.bright > 0.48 ? "#f0d2a0" : "#bac7b5";
      ctx.fillRect(Math.round(x), Math.round(y), m.bright > 0.89 ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function draw(ctx, t, state, images, wind) {
    const airflow = clamp(Number.isFinite(wind) ? wind : 0.3);
    const time = Number.isFinite(t) ? t : 0;
    const installed = Boolean(state.installed);
    const ending = Boolean(state.ending);
    let motion = cache.get(ctx);
    if (!motion || time < motion.last) {
      motion = {
        last: time,
        rotor: fract(time * 0.065),
        drive: installed ? time * 1.1 : 0.27,
        door: ending ? 1 : 0,
      };
      cache.set(ctx, motion);
    }
    const dt = Math.min(0.12, Math.max(0, time - motion.last));
    motion.last = time;
    motion.rotor = fract(motion.rotor + dt * (0.035 + 0.12 * airflow));
    if (installed) motion.drive += dt * (1.7 + 2.8 * airflow);
    // The renderer uses a zero timestamp for the reduced-motion still frame.
    motion.door =
      time === 0
        ? Number(ending)
        : clamp(motion.door + dt * (ending ? 0.65 : -1.2));
    const opened = motion.door * motion.door * (3 - 2 * motion.door);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(images[hall], 0, 0);
    const frame = Math.floor(motion.rotor * 112);
    ctx.drawImage(
      images[rotor],
      (frame % 14) * 128,
      Math.floor(frame / 14) * 128,
      128,
      128,
      234,
      69,
      128,
      128,
    );
    transmission(ctx, motion.drive, installed);
    drawLouver(
      ctx,
      clamp(Number.isFinite(state.louver) ? state.louver : 0.3),
      installed,
    );

    if (opened > 0) {
      ctx.globalAlpha = opened;
      ctx.drawImage(images[spill], 0, 0);
      ctx.globalAlpha = 1;
    }
    // The shutter passes behind its headbox; masking at the lintel keeps the
    // lower rolled edge visible throughout its upward travel.
    const remaining = Math.round(90 * (1 - opened));
    if (remaining > 0)
      ctx.drawImage(
        images[shutter],
        0,
        90 - remaining,
        55,
        remaining,
        420,
        137,
        55,
        remaining,
      );
    ctx.drawImage(images[guard], 0, 0);

    hangingWire(ctx, time, airflow, 181, 35, 51, 0.2);
    hangingWire(ctx, time, airflow, 508, 31, 76, 1.9);
    // Oilcloth tied to the bent grille makes gust direction readable at rest.
    const tip = Math.round((2 + airflow * 3) * Math.sin(time * 4.4));
    pencil(
      ctx,
      "#8e6954",
      [
        [359, 110],
        [363, 111],
        [366 + airflow * 3, 115 + tip],
        [371 + airflow * 4, 114 + tip],
      ],
      2,
    );
    pencil(ctx, "#b99b71", [
      [359, 110],
      [363, 111],
      [366 + airflow * 3, 115 + tip],
    ]);
    dust(ctx, time, airflow, opened);
    ctx.restore();
  }

  window.ShaftScene = { assets, draw };
})();
