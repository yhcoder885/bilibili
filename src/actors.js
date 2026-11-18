"use strict";

window.Actors = (() => {
  const width = 96;
  const height = 64;
  const anchorX = 47;
  const anchorY = 59;
  const art = {
    runner: {
      image: "art/runner.png",
      rows: 7,
      poses: {
        idle: [0, 3],
        walk: [1, 8],
        run: [2, 13],
        crouch: [3, 5],
        dodge: [4, 16],
        fall: [5, 10],
        use: [6, 7],
      },
    },
    hound: {
      image: "art/hound.png",
      rows: 6,
      poses: {
        idle: [0, 4],
        walk: [1, 8],
        run: [2, 13],
        search: [3, 5],
        windup: [4, 10],
        lunge: [5, 15],
      },
    },
  };

  function contact(ctx, span) {
    ctx.beginPath();
    ctx.moveTo(-span, 0);
    ctx.lineTo(-span + 4, -1);
    ctx.lineTo(span - 4, -1);
    ctx.lineTo(span, 0);
    ctx.lineTo(span - 4, 2);
    ctx.lineTo(-span + 5, 2);
    ctx.closePath();
    ctx.fillStyle = "rgba(34,34,35,0.25)";
    ctx.fill();
  }

  function draw(ctx, images, who, x, y, scale, facing, pose, t) {
    const actor = art[who];
    if (!actor || !images[actor.image] || scale <= 0) return;
    const img = images[actor.image];
    const [row, fps] = actor.poses[pose] || actor.poses.idle;
    const tick = Math.floor(Math.max(0, t || 0) * fps);
    const frame = pose === "fall" ? Math.min(7, tick) : tick % 8;
    const direction = facing < 0 ? -1 : 1;
    const srcX = frame * width;
    const srcY = row * height;
    let span = who === "hound" ? 21 : 9;
    if (pose === "fall") span += frame;
    if (pose === "dodge") span += 5;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    // Afternoon light comes from screen right in either travel direction.
    // Project the animated silhouette on the floor using its own atlas matte.
    ctx.transform(direction, 0, 0.48, -0.16, -1, 1);
    ctx.globalAlpha *= 0.38;
    ctx.drawImage(
      img,
      srcX,
      srcY + height * actor.rows,
      width,
      height,
      -anchorX,
      -anchorY,
      width,
      height,
    );
    ctx.restore();
    contact(ctx, span);
    ctx.scale(direction, 1);
    ctx.drawImage(
      img,
      srcX,
      srcY,
      width,
      height,
      -anchorX,
      -anchorY,
      width,
      height,
    );
    ctx.restore();
  }

  return { assets: [art.runner.image, art.hound.image], draw };
})();
