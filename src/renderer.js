"use strict";

addEventListener("DOMContentLoaded", async () => {
  const world = document.getElementById("world"),
    field = document.getElementById("field");
  const screen = world.getContext("2d", { alpha: false });
  const frame = document.createElement("canvas"),
    plate = document.createElement("canvas");
  for (const layer of [frame, plate]) {
    layer.width = 576;
    layer.height = 324;
  }
  const paint = frame.getContext("2d", { alpha: false }),
    background = plate.getContext("2d", { alpha: false });
  const scenes = { street: StreetScene, shop: ShopScene, shaft: ShaftScene };
  const images = {};
  const urls = new Set([
    ...Object.values(scenes).flatMap((s) => s.assets),
    ...Actors.assets,
    ...Terrain.assets,
  ]);
  try {
    await Promise.all(
      [...urls].map(async (url) => {
        const im = new Image();
        im.src = window.EmbeddedArt?.[url] || url;
        await im.decode();
        images[url] = im;
      }),
    );
  } catch (e) {
    document.getElementById("loading").textContent =
      "场景素材载入失败，重新打开游戏可重试";
    throw e;
  }
  Game.begin();
  document.getElementById("loading").hidden = true;
  let last = 0,
    debt = 0,
    priorScene = "",
    plateKey = "",
    lastPaint = -1,
    look = 0;
  let cameraX = 0,
    cameraY = 0,
    w = 576,
    h = 324;
  const clip = (n, a, b) => Math.max(a, Math.min(b, n));
  const pointTitles = {
    water: "清水壶",
    wrap: "工具袋",
    toShop: "修配间",
    toShaft: "三号井",
    toStreet: "出口",
    belt: "传动皮带",
    fit: "引风轮",
    gate: "防灰闸",
  };
  const dangerModes = ["chase", "warn", "pounce"];
  function lens(dt, cut) {
    const ratio = field.clientWidth / Math.max(1, field.clientHeight);
    w = Math.min(576, Math.max(140, Math.round(324 * ratio)));
    h = Math.min(324, Math.max(155, Math.round(576 / ratio)));
    if (world.width !== w || world.height !== h) {
      world.width = w;
      world.height = h;
      screen.imageSmoothingEnabled = false;
      cut = true;
    }
    const p = Game.player;
    look += (p.face * 13 - look) * Math.min(1, dt * 2.8);
    const desiredX = clip(p.x + look - w * 0.5, 0, 576 - w),
      desiredY = clip(p.y - h * 0.7, 0, 324 - h);
    // Keep the horizon and actor inside the frame as the phone rotates.
    const ease = cut || Game.reduced() ? 1 : 1 - Math.exp(-9 * dt);
    cameraX += (desiredX - cameraX) * ease;
    cameraY += (desiredY - cameraY) * ease;
  }
  function marker(c, x, y, color, style) {
    const X = Math.round(x),
      Y = Math.round(y);
    c.fillStyle = "#202d2dad";
    c.fillRect(X - 5, Y - 1, 11, 3);
    c.fillStyle = color;
    if (style === "goal") {
      c.fillRect(X - 4, Y - 4, 1, 4);
      c.fillRect(X - 3, Y - 1, 3, 1);
      c.fillRect(X, Y, 2, 1);
      c.fillRect(X + 2, Y - 1, 3, 1);
      c.fillRect(X + 5, Y - 4, 1, 4);
    } else {
      c.fillRect(X - 2, Y - 2, 2, 1);
      c.fillRect(X + 1, Y - 2, 2, 1);
      c.fillRect(X, Y - 1, 1, 2);
    }
  }
  function roundedLabel(c, x, y, label, color) {
    c.save();
    c.font = 'bold 8px "Noto Sans CJK SC",sans-serif';
    const len = Math.ceil(c.measureText(label).width) + 7;
    const px = Math.round(x - len / 2),
      py = Math.round(y);
    c.fillStyle = "#212823dc";
    c.fillRect(px, py - 9, len, 12);
    c.fillStyle = color;
    c.fillRect(px, py - 9, 2, 12);
    c.fillText(label, px + 4, py);
    c.restore();
  }
  function points(c, t) {
    if (Game.state.ending) return;
    const scene = Game.state.scene,
      r = Terrain.rooms[scene],
      near = Game.near(),
      target = Game.target(),
      p = Game.player;
    const source = r.points.find((a) => a.id === target);
    if (source) {
      const towardsLeft = source.x < cameraX + 12,
        towardsRight = source.x > cameraX + w - 12;
      if (towardsLeft || towardsRight) {
        const edge = towardsLeft ? cameraX + 23 : cameraX + w - 23;
        const label =
          (towardsLeft ? "‹ " : "") +
          pointTitles[source.id] +
          (towardsRight ? " ›" : "");
        roundedLabel(
          c,
          edge,
          clip(source.y - 17, cameraY + 36, cameraY + h - 52),
          label,
          "#e5c595",
        );
      } else {
        marker(
          c,
          source.x,
          source.y - 5 - (Game.reduced() ? 0 : Math.sin(t * 2)),
          "#eacfaa",
          "goal",
        );
      }
    }
    if (
      near &&
      near.id !== target &&
      Math.hypot(p.x - near.x, p.y - near.y) > 6
    )
      marker(c, near.x, near.y - 2, "#e5d7b6", "near");
  }
  function particles(c, t) {
    for (const p of Game.particles) {
      c.globalAlpha = Math.max(0, p.ttl / p.life) * 0.64;
      c.fillStyle = Game.state.scene === "shaft" ? "#aab7a4" : "#cea37e";
      c.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
    }
    c.globalAlpha = 1;
    const l = Game.lure;
    if (!l) return;
    const rate = Math.min(1, l.age / 0.42);
    const x = l.fromX + (l.x - l.fromX) * rate,
      y = l.fromY + (l.y - l.fromY) * rate;
    const height = (1 - rate) * 16 + Math.sin(rate * Math.PI) * 26;
    c.fillStyle = "#3b3e35";
    c.fillRect(Math.round(x) - 2, Math.round(y), 5, 1);
    c.fillStyle = "#eac490";
    c.fillRect(Math.round(x) - 1, Math.round(y - height) - 1, 3, 2);
    if (l.landed) {
      const pulse = ((l.age - 0.42) * 2.1) % 1;
      c.strokeStyle = "rgba(243,203,141," + (1 - pulse) * 0.7 + ")";
      c.beginPath();
      c.ellipse(l.x, l.y, 3 + 21 * pulse, 1 + 7 * pulse, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
  function actorNotes(c) {
    const p = Game.player,
      hound = Game.hunter,
      s = Game.state.scene;
    if (!Game.state.ending && Game.mode !== "caught") {
      const y =
        p.y -
        Terrain.scale(s, p.y) * (p.hidden ? 28 : p.pose === "dodge" ? 21 : 54);
      if (p.hidden) roundedLabel(c, p.x, y - 1, "隐蔽", "#b8d4ac");
      else if (Game.elapsed - Game.spawnTime < 2.7)
        marker(c, p.x, y, "#e5c394", "near");
    }
    if (Game.action) {
      const a = Game.action,
        y = Math.round(p.y - 57 * Terrain.scale(s, p.y) - 2),
        x = Math.round(p.x - 12);
      c.fillStyle = "#282b25";
      c.fillRect(x - 1, y - 1, 26, 5);
      c.fillStyle = "#d8af7a";
      c.fillRect(x, y, Math.round((24 * a.age) / a.total), 3);
    }
    if (!hound) return;
    const isThreat = dangerModes.includes(hound.mode);
    const y = hound.y - 45 * Terrain.scale(s, hound.y);
    if (hound.x < cameraX + 10 || hound.x > cameraX + w - 10) {
      if (isThreat || hound.mode === "search" || hound.mode === "suspicion") {
        const left = hound.x < cameraX + 10;
        roundedLabel(
          c,
          left ? cameraX + 22 : cameraX + w - 22,
          clip(y, cameraY + 35, cameraY + h - 48),
          left ? "‹ 灰犬" : "灰犬 ›",
          isThreat ? "#fa9373" : "#e1b37c",
        );
      }
    } else if (hound.mode === "warn") {
      roundedLabel(c, hound.x, y - 3, "扑击", "#ffae80");
    } else if (hound.mode === "suspicion" || hound.mode === "chase") {
      c.fillStyle = "#282620";
      c.fillRect(Math.round(hound.x) - 8, Math.round(y) - 2, 17, 4);
      c.fillStyle = isThreat ? "#eb8b6b" : "#e0b775";
      c.fillRect(
        Math.round(hound.x) - 7,
        Math.round(y) - 1,
        Math.max(2, Math.round(15 * hound.awareness)),
        2,
      );
    }
  }
  const scenery = {};
  function sceneLayers(scene) {
    if (!scenery[scene]) scenery[scene] = Terrain.layers(scene, images);
    return scenery[scene];
  }
  function render(ms) {
    const dt = last ? Math.min(0.12, (ms - last) / 1000) : 0;
    last = ms;
    if (!document.hidden) {
      debt = Math.min(0.14, debt + dt);
      while (debt >= 1 / 60) {
        Game.step(1 / 60);
        debt -= 1 / 60;
      }
      const tick = Math.floor(ms / 25);
      if (tick !== lastPaint) {
        lastPaint = tick;
        const state = Game.state,
          scene = state.scene,
          p = Game.player,
          hound = Game.hunter,
          t = Game.elapsed;
        const reduced = Game.reduced();
        const key = [
          scene,
          reduced ? 0 : Math.floor(t * 17),
          state.taken.join("/"),
          state.installed,
          Math.round(Game.gateLift * 60),
          state.gateOpen,
          state.ending,
          reduced,
        ].join("|");
        const cut = priorScene !== scene;
        lens(dt || 0.016, cut);
        priorScene = scene;
        if (key !== plateKey) {
          background.imageSmoothingEnabled = false;
          scenes[scene].draw(
            background,
            reduced ? 0 : t,
            state,
            images,
            reduced ? 0.38 : Game.wind(),
            Game.gateLift,
          );
          plateKey = key;
        }
        paint.imageSmoothingEnabled = false;
        paint.drawImage(plate, 0, 0);
        const env = Game.environment();
        if (hound)
          Hunt.visual(
            paint,
            hound,
            Terrain.scale(scene, hound.y),
            t,
            reduced,
            env,
          );
        const queue = [...sceneLayers(scene)];
        if (Game.runnerVisible)
          queue.push({
            depth: p.y,
            draw(c) {
              c.save();
              if (p.grace > 1.4 && p.hp === 1 && !reduced)
                c.globalAlpha = 0.72 + 0.26 * Math.abs(Math.cos(t * 10));
              Actors.draw(
                c,
                images,
                "runner",
                p.x,
                p.y,
                Terrain.scale(scene, p.y),
                p.face,
                p.pose,
                p.poseClock,
              );
              c.restore();
            },
          });
        if (hound)
          queue.push({
            depth: hound.y,
            draw(c) {
              Actors.draw(
                c,
                images,
                "hound",
                hound.x,
                hound.y,
                Terrain.scale(scene, hound.y),
                hound.face,
                hound.pose,
                hound.mode === "patrol" && hound.pose === "walk"
                  ? hound.step / 2
                  : hound.modeTime,
              );
            },
          });
        queue
          .sort((a, b) => a.depth - b.depth)
          .forEach((layer) => layer.draw(paint));
        particles(paint, t);
        points(paint, t);
        actorNotes(paint);
        if (Game.transition > 0.04 && !reduced) {
          paint.fillStyle = "rgba(35,39,33," + Game.transition * 1.6 + ")";
          paint.fillRect(0, 0, 576, 324);
        }
        screen.imageSmoothingEnabled = false;
        screen.drawImage(
          frame,
          Math.round(cameraX),
          Math.round(cameraY),
          w,
          h,
          0,
          0,
          w,
          h,
        );
        Soundscape.update(scene, Game.wind(), state.installed, state.ending);
      }
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
});
