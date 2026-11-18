"use strict";

// Coordinates on the 288 × 140 inspection plate. The controls use the contour
// of the painted part; a second copy of the inventory logic is never needed.
function deviceButton(id, name, x, y, w, h, disabled = false, pressed) {
  const position =
    "left:" +
    (x / 288) * 100 +
    "%;top:" +
    (y / 140) * 100 +
    "%;width:" +
    (w / 288) * 100 +
    "%;height:" +
    (h / 140) * 100 +
    "%";
  return (
    '<button class="part-control" id="' +
    id +
    '" aria-label="' +
    name +
    '" title="' +
    name +
    '" style="' +
    position +
    '"' +
    (disabled ? " disabled" : "") +
    (pressed === undefined ? "" : ' aria-pressed="' + pressed + '"') +
    "><span>" +
    name +
    "</span></button>"
  );
}
function devicePlate(controls) {
  return (
    '<div class="inspection"><canvas class="inspection-art" width="288" height="140" aria-hidden="true"></canvas>' +
    controls +
    "</div>"
  );
}
function dialDigits(ctx, text, left, top) {
  const digits = [
    "abcdef",
    "bc",
    "abged",
    "abgcd",
    "fgbc",
    "afgcd",
    "afgecd",
    "abc",
    "abcdefg",
    "abfgcd",
  ];
  const paths = {
    a: [2, 0, 8, 0],
    b: [9, 1, 9, 6],
    c: [9, 8, 9, 13],
    d: [2, 14, 8, 14],
    e: [1, 8, 1, 13],
    f: [1, 1, 1, 6],
    g: [2, 7, 8, 7],
  };
  let x = left;
  for (const ch of text) {
    if (ch === ".") {
      pixel(ctx, x, top + 13, 2, 2, "#d0d8a4");
      x += 4;
      continue;
    }
    for (const [segment, [a, b, c, d]] of Object.entries(paths))
      pixelLine(
        ctx,
        x + a,
        top + b,
        x + c,
        top + d,
        digits[Number(ch)].includes(segment) ? "#cddaa4" : "#38533e",
      );
    x += 13;
  }
}
function paintInspection(kind, state) {
  const canvas = document.querySelector(".inspection-art");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const layers =
    kind === "locker"
      ? ["inside-locker"]
      : kind === "radio"
        ? ["radio-face"]
        : ["feeder-face"];
  if (kind === "locker") {
    if (!state.taken.includes("locker-fuse")) layers.push("shelf-fuse");
    if (!state.taken.includes("locker-filter")) layers.push("shelf-filter");
  }
  const draw = () => {
    if (!canvas.isConnected) return;
    ctx.clearRect(0, 0, 288, 140);
    layers.forEach((name) => drawPlate(ctx, name));
    if (kind === "radio") {
      dialDigits(ctx, FREQ[state.dial], 87, 41);
      for (let i = 0; i < 44; i++) {
        const h =
          state.dial === 2
            ? Math.round(3 * Math.sin(i * 0.6) * Math.sin(i * 0.2))
            : Math.round(Math.sin(i * 3) * 1.2);
        pixel(ctx, 88 + i * 2, 63 + h, 2, 1, "#a0b988");
      }
      const a = ((150 + state.dial * 51) * Math.PI) / 180;
      pixelLine(
        ctx,
        234 + 9 * Math.cos(a),
        58 + 9 * Math.sin(a),
        234 + 16 * Math.cos(a),
        58 + 16 * Math.sin(a),
        "#e5c99b",
        2,
      );
      pixel(ctx, 80 + state.dial * 26, 96, 2, 10, "#c78357");
    }
    if (kind === "feeder") {
      state.switches.forEach((on, i) => {
        const x = 141 + i * 49;
        fillShape(
          ctx,
          [
            [x - 4, 68],
            [x + 4, 68],
            [x + 7, on ? 52 : 85],
            [x - 6, on ? 52 : 85],
          ],
          "#354641",
        );
        pixel(ctx, x - 9, on ? 50 : 82, 20, 7, on ? "#af9d75" : "#6e7869");
        pixel(ctx, x - 8, on ? 50 : 82, 18, 2, on ? "#e8c795" : "#b6b69a");
      });
      pixelLine(
        ctx,
        64,
        55,
        state.flags.power ? 74 : 48,
        state.flags.power ? 39 : 61,
        "#915b43",
        2,
      );
      if (state.flags.fused) {
        pixel(ctx, 51, 90, 29, 7, "#c9d1b2");
        pixel(ctx, 49, 89, 5, 9, "#cfab6e");
        pixel(ctx, 78, 89, 5, 9, "#c09d65");
      }
      const lamp = state.flags.power ? "#bce29a" : "#dfaf71";
      pixel(ctx, 24, 100, 7, 7, lamp);
      pixel(ctx, 25, 100, 3, 2, "#f0d8a4");
    }
  };
  draw();
  Promise.all(
    layers.map((n) =>
      painted(n)
        .decode()
        .catch(() => {}),
    ),
  ).then(draw);
}
