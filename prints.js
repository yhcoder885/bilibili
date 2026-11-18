/* Native-pixel woodcuts. The geometric sprites remain available while a sheet decodes. */
(() => {
  'use strict';
  const cells = {
    station: [0, 0, 162, 96, 81, 76],
    tower: [164, 0, 75, 120, 38, 107],
    greenhouse: [241, 0, 134, 68, 67, 56],
    cabin: [377, 0, 98, 62, 49, 51],
    tree: [0, 122, 62, 56, 14, 55],
    pine: [64, 122, 58, 66, 18, 64],
    snag: [124, 122, 50, 52, 16, 51],
    reeds: [176, 122, 24, 23, 6, 23],
    car: [202, 122, 55, 37, 26, 31],
    skiff: [259, 122, 64, 49, 31, 45],
    coast3: [325, 122, 131, 75, 66, 63],
    coast5: [0, 199, 73, 108, 36, 100],
    kiln3: [75, 199, 131, 79, 66, 66],
    rail3: [208, 199, 142, 71, 71, 56],
  };
  const loads = new Map();
  const loaded = new Map();
  const source = (path) => globalThis.ASHTIDE_MEDIA?.[path] || path;
  function load(path) {
    if (loads.has(path)) return loads.get(path);
    const waiting = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        loaded.set(path, image);
        resolve(image);
      };
      image.onerror = () => resolve(null);
      image.src = source(path);
    });
    loads.set(path, waiting);
    return waiting;
  }
  const sheetPath = 'assets/art/objects.webp';
  const terrainPath = (id) => 'assets/terrain/' + id + '.webp';
  function draw(ctx, type, x, y, seed = 1, fade = 1) {
    const sheet = loaded.get(sheetPath),
      key = type === 'canebrake' ? 'reeds' : type;
    if (!sheet || !Object.hasOwn(cells, key)) return false;
    const tree = key === 'pine' || key === 'tree',
      variant = Math.abs(Math.round(seed));
    if ((tree && variant % 4 === 1) || (type === 'reeds' && variant % 3 === 1)) return false;
    const [sx, sy, w, h, ax, ay] = cells[key],
      scale = type === 'canebrake' ? 1.48 : tree ? 0.86 + (variant % 7) * 0.055 : 1;
    const dw = Math.round(w * scale),
      dh = Math.round(h * scale);
    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.translate(Math.round(x), Math.round(y));
    if (tree && variant % 3 === 0) ctx.scale(-1, 1);
    ctx.drawImage(sheet, sx, sy, w, h, -Math.round(ax * scale), -Math.round(ay * scale), dw, dh);
    ctx.restore();
    return true;
  }
  globalThis.PrintArt = {
    draw,
    covers(type, dx, dy, seed = 0) {
      const key = type === 'canebrake' ? 'reeds' : type,
        cell = cells[key];
      if (!cell || !loaded.has(sheetPath)) return false;
      const [, , w, h, ax, ay] = cell;
      if ((key === 'tree' || key === 'pine') && Math.abs(seed) % 3 === 0) dx = -dx;
      return dx > -ax + 2 && dx < w - ax - 2 && dy > -ay + 3 && dy < h - ay - 2;
    },
    hasSheet: () => loaded.has(sheetPath),
    prepare: (id) => Promise.all([load(sheetPath), load(terrainPath(id))]),
    terrain: (id) => loaded.get(terrainPath(id)) || null,
  };
})();
