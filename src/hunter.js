(() => {
  "use strict";

  // Distances and directions are measured on the floor before its vertical foreshortening.
  const DEPTH = 0.6;
  const WARNING = 0.82;
  const LUNGE = 0.34;
  const RECOVERY = 1.45;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) / DEPTH);
  const scaleAt = (env, y) => clamp(env.scaleAt?.(y) ?? 1, 0.4, 1.6);
  const blocked = (env, ax, ay, bx, by) => !!env.blockSight?.(ax, ay, bx, by);

  function spawn(scene, x, y, facing = 1, alerted = false) {
    const face = facing < 0 ? -1 : 1;
    return {
      scene,
      x,
      y,
      face,
      pose: alerted ? "search" : "idle",
      mode: alerted ? "search" : "patrol",
      awareness: alerted ? 0.65 : 0,
      modeTime: 0,
      step: 0,
      headingX: face,
      headingY: 0,
      seenAgo: 20,
      sightTime: 0,
      lastX: x + (alerted ? face * 24 : 0),
      lastY: y,
      patrolIndex: -1,
      pause: 0,
      entryWait: alerted ? 0.65 : 1.4,
      entryAlert: alerted,
      listenWait: 0,
      searchTime: 0,
      searchOrigin: face < 0 ? Math.PI : 0,
      decoy: null,
      distraction: 0,
      strikeX: face,
      strikeY: 0,
      strikeLength: 0,
      strikeScale: 1,
      struck: false,
    };
  }

  function setMode(h, mode) {
    h.mode = mode;
    h.modeTime = 0;
  }
  function orient(h, nx, ny) {
    h.headingX = nx;
    h.headingY = ny;
    if (Math.abs(nx) > 0.12) h.face = nx < 0 ? -1 : 1;
  }
  function beginSearch(h, x = h.lastX, y = h.lastY) {
    setMode(h, "search");
    h.lastX = x;
    h.lastY = y;
    h.searchTime = 0;
    h.searchOrigin = Math.atan2(h.headingY, h.headingX);
    h.pose = "search";
    h.awareness = Math.min(0.78, h.awareness);
  }
  function followDecoy(h) {
    const { x, y } = h.decoy;
    h.decoy = null;
    beginSearch(h, x, y);
    h.distraction = 1.5;
    h.sightTime = 0;
    h.seenAgo = 5;
    h.awareness = 0.46;
  }
  function lure(h, x, y) {
    if (!h || !Number.isFinite(x) || !Number.isFinite(y)) return;
    h.decoy = { x, y };
    // A throw can draw the next search, even after the animal has committed to a leap.
    if (!["warn", "pounce", "recovery"].includes(h.mode)) followDecoy(h);
  }

  function sightRange(h, env, scale) {
    const far =
      h.scene === "street" ? 151 - 25 * clamp(env.wind ?? 0, 0, 1) : 124;
    return far * scale;
  }
  function halfAngle(h) {
    if (h.mode === "chase") return 1.05;
    if (h.mode === "search" || h.mode === "suspicion") return 0.91;
    return 0.78;
  }
  function sense(h, env, dt, scale) {
    const p = env.player;
    const dx = p.x - h.x;
    const dy = (p.y - h.y) / DEPTH;
    const dist = Math.hypot(dx, dy);
    const range = sightRange(h, env, scale) * (p.crouch ? 0.73 : 1);
    const forward = dist < 0.1 ? 1 : (dx * h.headingX + dy * h.headingY) / dist;
    const covered = blocked(env, h.x, h.y, p.x, p.y);
    const attentive = h.distraction <= 0 && !p.hidden;
    const visible =
      attentive &&
      !covered &&
      dist <= range &&
      forward >= Math.cos(halfAngle(h));
    const loudness = Math.max(
      p.running ? 0.91 : 0,
      clamp(env.noise ?? 0, 0, 1),
    );
    const windMask =
      h.scene === "street" ? 1 - 0.27 * clamp(env.wind ?? 0, 0, 1) : 1;
    const earshot =
      (20 + 119 * loudness) * scale * windMask * (covered ? 0.57 : 1);
    const sound =
      attentive && loudness > 0.12 && dist < earshot
        ? loudness * (1 - dist / (earshot * 1.22))
        : 0;

    h.seenAgo = visible ? 0 : h.seenAgo + dt;
    h.sightTime = visible ? h.sightTime + dt : 0;
    h.listenWait = Math.max(0, h.listenWait - dt);
    if (visible) {
      h.lastX = p.x;
      h.lastY = p.y;
      h.awareness = Math.min(
        1,
        h.awareness +
          dt * (0.74 + 0.67 * (1 - dist / range)) * (p.crouch ? 0.77 : 1),
      );
    } else if (sound > 0) {
      if (h.listenWait === 0) {
        // A footfall gives an area to investigate, not continuous precision tracking.
        h.lastX = Math.round(p.x / 9) * 9;
        h.lastY = Math.round(p.y / 6) * 6;
        h.listenWait = 0.9;
      }
      if (h.awareness < 0.82)
        h.awareness = Math.min(0.82, h.awareness + dt * (0.34 + 0.8 * sound));
    } else {
      h.awareness = Math.max(
        0,
        h.awareness - dt * (h.mode === "patrol" ? 0.34 : 0.13),
      );
    }
    return { visible, dist, sound };
  }

  function place(h, env, dx, dy) {
    const next = env.move(h.x, h.y, dx, dy, true);
    const moved = distance(h.x, h.y, next.x, next.y);
    h.x = next.x;
    h.y = next.y;
    return moved;
  }
  function walk(h, env, x, y, speed, dt, scale, pose) {
    h.pose = pose;
    const target = env.steer?.(h.x, h.y, x, y) || { x, y };
    const dx = target.x - h.x;
    const dy = (target.y - h.y) / DEPTH;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.25) return;
    orient(h, dx / dist, dy / dist);
    const amount = Math.min(dist, speed * scale * dt);
    const moved = place(
      h,
      env,
      h.headingX * amount,
      h.headingY * DEPTH * amount,
    );
    h.step += (moved / scale) * 0.23;
  }
  function closestPatrol(h, points) {
    let index = 0;
    let best = Infinity;
    points.forEach(([x, y], i) => {
      const d = distance(h.x, h.y, x, y);
      if (d < best) {
        best = d;
        index = i;
      }
    });
    return index;
  }
  function patrol(h, env, dt, scale) {
    const points = env.patrol || [];
    if (h.awareness >= 0.24) {
      setMode(h, "suspicion");
      h.pose = "search";
      return;
    }
    if (!points.length || h.pause > 0) {
      h.pause = Math.max(0, h.pause - dt);
      h.pose = "idle";
      return;
    }
    if (h.patrolIndex < 0) h.patrolIndex = closestPatrol(h, points);
    const [x, y] = points[h.patrolIndex % points.length];
    if (distance(h.x, h.y, x, y) < 3 * scale) {
      h.patrolIndex = (h.patrolIndex + 1) % points.length;
      h.pause = 0.6 + (h.patrolIndex % 2) * 0.45;
      h.pose = "idle";
    } else walk(h, env, x, y, 21, dt, scale, "walk");
  }
  function track(h, env, dt, scale, senses) {
    if (senses.visible && h.sightTime >= 0.38 && h.awareness >= 0.91) {
      setMode(h, "chase");
      h.pose = "run";
      env.cue?.("alert", h.x);
      return;
    }
    const remaining = distance(h.x, h.y, h.lastX, h.lastY);
    if (h.mode === "suspicion") {
      if (!senses.visible && senses.sound === 0 && h.seenAgo >= 1.1)
        return beginSearch(h);
      if (remaining > 7 * scale)
        walk(h, env, h.lastX, h.lastY, 28, dt, scale, "search");
      else h.pose = "search";
      return;
    }
    if (remaining > 5 * scale && h.searchTime === 0) {
      walk(h, env, h.lastX, h.lastY, 32, dt, scale, "search");
      if (h.modeTime < 5.2) return;
    }
    h.searchTime += dt;
    if (h.searchTime <= dt) h.searchOrigin = Math.atan2(h.headingY, h.headingX);
    // Sweep both flanks at the last report; movement inside cover is never consulted.
    const angle = h.searchOrigin + Math.sin(h.searchTime * 1.19) * 2.48;
    orient(h, Math.cos(angle), Math.sin(angle));
    h.pose = "search";
    if (h.searchTime > 4.3 && !senses.visible && senses.sound === 0) {
      setMode(h, "patrol");
      h.awareness = 0.08;
      h.patrolIndex = -1;
      h.pause = 0.2;
    } else if (senses.visible || senses.sound > 0.3) {
      setMode(h, "suspicion");
    }
  }

  function warn(h, env, scale) {
    const p = env.player;
    const dx = p.x - h.x,
      dy = (p.y - h.y) / DEPTH;
    const dist = Math.hypot(dx, dy);
    h.strikeX = dist > 0.2 ? dx / dist : h.headingX;
    h.strikeY = dist > 0.2 ? dy / dist : h.headingY;
    h.strikeLength = clamp(dist + 9 * scale, 18 * scale, 47 * scale);
    h.strikeScale = scale;
    h.struck = false;
    orient(h, h.strikeX, h.strikeY);
    setMode(h, "warn");
    h.pose = "windup";
    env.cue?.("windup", h.x);
  }
  function chase(h, env, dt, scale, senses) {
    if (
      senses.visible &&
      !env.player.dodging &&
      senses.dist <= 38 * scale &&
      h.modeTime > 0.36
    )
      return warn(h, env, scale);
    const remaining = distance(h.x, h.y, h.lastX, h.lastY);
    if (
      !senses.visible &&
      (h.seenAgo > 2.05 || (remaining < 6 * scale && h.seenAgo > 0.5))
    )
      return beginSearch(h);
    if (remaining > 1.5 * scale)
      walk(h, env, h.lastX, h.lastY, 60, dt, scale, "run");
    else h.pose = "search";
  }
  function sweptDistance(ax, ay, bx, by, x, y) {
    const dx = bx - ax,
      dy = (by - ay) / DEPTH;
    const px = x - ax,
      py = (y - ay) / DEPTH;
    const lengthSq = dx * dx + dy * dy;
    const u = lengthSq ? clamp((px * dx + py * dy) / lengthSq, 0, 1) : 0;
    return Math.hypot(px - u * dx, py - u * dy);
  }
  function recover(h) {
    setMode(h, "recovery");
    h.pose = "idle";
  }
  function pounce(h, env, dt) {
    const amount =
      (h.strikeLength * Math.min(dt, LUNGE - (h.modeTime - dt))) / LUNGE;
    const dx = h.strikeX * amount,
      dy = h.strikeY * DEPTH * amount;
    const ox = h.x,
      oy = h.y;
    if (blocked(env, ox, oy, ox + dx, oy + dy)) return recover(h);
    const moved = place(h, env, dx, dy);
    const p = env.player;
    if (
      !h.struck &&
      !p.hidden &&
      !p.dodging &&
      !blocked(env, h.x, h.y, p.x, p.y) &&
      sweptDistance(ox, oy, h.x, h.y, p.x, p.y) <= 9 * h.strikeScale
    ) {
      h.struck = true;
      env.hit?.();
    }
    if (h.modeTime >= LUNGE || (amount > 0.5 && moved < amount * 0.18))
      recover(h);
  }

  function advance(h, dt, env) {
    h.modeTime += dt;
    if (h.entryWait > 0) {
      if (h.entryAlert) {
        env.cue?.("alert", h.x);
        h.entryAlert = false;
      }
      h.entryWait -= dt;
      return;
    }
    h.distraction = Math.max(0, h.distraction - dt);
    if (h.mode === "warn") {
      if (h.modeTime >= WARNING) {
        setMode(h, "pounce");
        h.pose = "lunge";
        env.cue?.("pounce", h.x);
      }
      return;
    }
    if (h.mode === "pounce") return pounce(h, env, dt);
    if (h.mode === "recovery") {
      if (h.modeTime >= RECOVERY) {
        if (h.decoy) followDecoy(h);
        else beginSearch(h);
      }
      return;
    }

    const scale = scaleAt(env, h.y);
    const senses = sense(h, env, dt, scale);
    if (h.mode === "patrol") patrol(h, env, dt, scale);
    else if (h.mode === "chase") chase(h, env, dt, scale, senses);
    else track(h, env, dt, scale, senses);
  }
  function tick(h, dt, env) {
    if (
      !h ||
      !env?.player ||
      (env.scene && env.scene !== h.scene) ||
      !Number.isFinite(dt) ||
      dt <= 0
    )
      return h;
    // Ceiling prevents a background tab from fast-forwarding an unseen warning.
    let remaining = Math.min(dt, 0.24);
    while (remaining > 0.000001) {
      const step = Math.min(1 / 30, remaining);
      advance(h, step, env);
      remaining -= step;
    }
    return h;
  }

  function clearLength(h, env, vx, vy, length) {
    // Bank the rays against nearby crate/tarp edges, including a thin wall crossed mid-ray.
    const clear = (n) =>
      !blocked(env, h.x, h.y, h.x + vx * n, h.y + vy * DEPTH * n);
    if (clear(length)) return length;
    let lo = 0,
      hi = length;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) * 0.5;
      if (clear(mid)) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  function footprint(h, scale, env) {
    const range = Math.floor(sightRange(h, env, scale));
    const angle = Math.atan2(h.headingY, h.headingX),
      half = halfAngle(h);
    const previous = h.beam;
    if (
      previous &&
      previous.x === h.x &&
      previous.y === h.y &&
      previous.angle === angle &&
      previous.range === range &&
      previous.half === half
    )
      return previous;
    const count = Math.max(32, Math.ceil((2 * half * range) / 2.6));
    const rays = [];
    for (let i = 0; i <= count; i++) {
      const a = angle - half + (2 * half * i) / count;
      const vx = Math.cos(a),
        vy = Math.sin(a);
      rays.push({
        vx,
        vy,
        reach: Math.max(0, clearLength(h, env, vx, vy, range) - 0.8),
      });
    }
    // Use the shorter adjacent ray at a hard edge. This leaves a crisp dark silhouette
    // beyond a crate, instead of stretching a translucent triangle through its corner.
    const outline = new Path2D();
    outline.moveTo(h.x, h.y);
    for (let i = 0; i < count; i++) {
      const a = rays[i],
        b = rays[i + 1],
        corner = Math.abs(a.reach - b.reach) > 3;
      const nearer = Math.min(a.reach, b.reach);
      const ar = corner ? nearer : a.reach,
        br = corner ? nearer : b.reach;
      outline.lineTo(h.x + a.vx * ar, h.y + a.vy * ar * DEPTH);
      outline.lineTo(h.x + b.vx * br, h.y + b.vy * br * DEPTH);
    }
    outline.closePath();
    h.beam = { x: h.x, y: h.y, range, half, angle, outline };
    return h.beam;
  }
  function shine(ctx, h, scale, beam) {
    const hot = h.mode === "chase" || h.mode === "warn";
    const rgb = hot ? "255,156,85" : "255,219,139";
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.scale(1, DEPTH);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, beam.range);
    glow.addColorStop(0, "rgba(" + rgb + "," + (hot ? 0.36 : 0.3) + ")");
    glow.addColorStop(0.34, "rgba(" + rgb + "," + (hot ? 0.27 : 0.21) + ")");
    glow.addColorStop(0.74, "rgba(" + rgb + "," + (hot ? 0.15 : 0.11) + ")");
    glow.addColorStop(1, "rgba(" + rgb + ",0.038)");
    ctx.fillStyle = glow;
    ctx.fillRect(-beam.range, -beam.range, 2 * beam.range, 2 * beam.range);
    ctx.restore();
    ctx.fillStyle = hot ? "rgba(255,213,160,0.31)" : "rgba(255,235,178,0.26)";
    for (let i = 0; i < 39; i++) {
      const a = beam.angle + (((i * 0.618034) % 1) * 2 - 1) * beam.half;
      const r = beam.range * Math.sqrt((i * 0.754877 + 0.12) % 1);
      ctx.fillRect(
        Math.round(h.x + Math.cos(a) * r),
        Math.round(h.y + Math.sin(a) * r * DEPTH),
        i % 8 === 0 ? 2 * scale : 1,
        1,
      );
    }
  }
  function warningMarks(ctx, h, scale, env) {
    const reach = clearLength(h, env, h.strikeX, h.strikeY, h.strikeLength);
    const point = (along, across) => [
      Math.round(h.x + h.strikeX * along - h.strikeY * across),
      Math.round(h.y + (h.strikeY * along + h.strikeX * across) * DEPTH),
    ];
    // The arrows stay fixed on the committed path and fill toward the tip during the windup.
    const count = Math.max(1, Math.floor(reach / (10 * scale)));
    const progress = clamp(h.modeTime / WARNING, 0, 1);
    ctx.lineJoin = "round";
    ctx.lineCap = "square";
    for (let i = 0; i < count; i++) {
      const along = (reach * (i + 0.8)) / count;
      const width = (5.4 + (1.3 * i) / count) * scale;
      const tip = point(along, 0),
        left = point(along - 4 * scale, width),
        right = point(along - 4 * scale, -width);
      ctx.beginPath();
      ctx.moveTo(...left);
      ctx.lineTo(...tip);
      ctx.lineTo(...right);
      ctx.strokeStyle = "#583b32";
      ctx.lineWidth = Math.max(2.5, 3.6 * scale);
      ctx.stroke();
      ctx.strokeStyle = progress >= i / count ? "#ffdda1" : "#d48d5c";
      ctx.lineWidth = Math.max(1, 1.7 * scale);
      ctx.stroke();
    }
  }
  const floorPaths = new WeakMap();
  function floorOutline(vertices) {
    let path = floorPaths.get(vertices);
    if (!path) {
      path = new Path2D();
      path.moveTo(...vertices[0]);
      for (let i = 1; i < vertices.length; i++) path.lineTo(...vertices[i]);
      path.closePath();
      floorPaths.set(vertices, path);
    }
    return path;
  }
  function visual(ctx, h, scale = 1, t = 0, reduced = false, env) {
    if (
      !h ||
      !env?.blockSight ||
      h.mode === "recovery" ||
      h.mode === "pounce" ||
      h.entryWait > 0
    )
      return;
    const beam = footprint(h, scale, env);
    ctx.save();
    const floor = env.floor || window.Terrain?.rooms?.[h.scene]?.floor;
    if (floor?.length >= 3) ctx.clip(floorOutline(floor));
    ctx.clip(beam.outline);
    shine(ctx, h, scale, beam);
    if (h.mode === "warn") warningMarks(ctx, h, scale, env);
    ctx.restore();
  }

  window.Hunt = { spawn, tick, lure, visual };
})();
