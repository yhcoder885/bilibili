"use strict";

window.Terrain = (() => {
  const point = (id, x, y, r, label) => ({ id, x, y, r, label });
  const rooms = {
    street: {
      start: [119, 253],
      enemy: [412, 239, -1],
      entries: { shop: [453, 222], shaft: [349, 209] },
      patrol: [
        [412, 239],
        [491, 235],
        [448, 280],
        [371, 283],
        [286, 244],
        [281, 210],
        [392, 214],
      ],
      points: [
        point("wrap", 104, 244, 25, "电车残厢"),
        point("toShop", 463, 211, 25, "车轴修配间"),
        point("toShaft", 337, 198, 21, "三号风井"),
      ],
      floor: [
        [12, 226],
        [54, 204],
        [127, 185],
        [214, 172],
        [267, 170],
        [294, 173],
        [317, 185],
        [363, 181],
        [403, 188],
        [444, 200],
        [506, 202],
        [548, 212],
        [553, 260],
        [539, 310],
        [15, 310],
      ],
      covers: [
        {
          id: "tram",
          x: 147,
          y: 194,
          label: "废线电车",
          radius: 15,
          poly: [
            [20, 222],
            [24, 211],
            [79, 209],
            [231, 181],
            [250, 183],
            [248, 193],
            [82, 232],
            [25, 234],
          ],
        },
        {
          id: "switchbox",
          x: 340,
          y: 243,
          label: "道岔电柜",
          radius: 12,
          asset: "switchbox",
          imageAt: [311, 219],
          depth: 259,
          poly: [
            [315, 249],
            [361, 242],
            [373, 248],
            [373, 254],
            [326, 261],
            [315, 255],
          ],
        },
      ],
      solids: [],
    },
    shop: {
      start: [113, 213],
      enemy: [393, 267, -1],
      entries: { street: [113, 213] },
      patrol: [
        [393, 267],
        [378, 236],
        [381, 191],
        [247, 188],
        [142, 208],
        [152, 245],
        [244, 275],
        [365, 285],
      ],
      points: [
        point("belt", 271, 238, 28, "取传动皮带"),
        point("water", 458, 250, 23, "清水壶"),
        point("toStreet", 99, 207, 24, "返回环线"),
      ],
      floor: [
        [17, 227],
        [47, 211],
        [83, 196],
        [124, 190],
        [199, 185],
        [361, 179],
        [420, 184],
        [505, 192],
        [551, 199],
        [551, 248],
        [497, 257],
        [464, 273],
        [411, 295],
        [403, 310],
        [62, 310],
        [63, 290],
        [54, 282],
        [65, 270],
        [48, 255],
        [29, 256],
        [15, 248],
      ],
      covers: [
        {
          id: "lathe",
          x: 261,
          y: 188,
          label: "重型车床",
          radius: 14,
          poly: [
            [158, 216],
            [168, 203],
            [337, 178],
            [371, 182],
            [376, 194],
            [368, 209],
            [205, 245],
            [184, 246],
            [159, 228],
          ],
        },
        {
          id: "trolley",
          x: 125,
          y: 251,
          label: "检修工具车",
          radius: 11,
          asset: "trolley",
          imageAt: [91, 231],
          depth: 271,
          poly: [
            [99, 258],
            [139, 252],
            [150, 258],
            [150, 265],
            [110, 272],
            [99, 267],
          ],
        },
      ],
      solids: [
        [
          [395, 216],
          [529, 192],
          [544, 195],
          [541, 233],
          [420, 246],
          [395, 235],
        ],
      ],
    },
    shaft: {
      start: [105, 254],
      enemy: [421, 262, -1],
      entries: { street: [105, 254] },
      patrol: [
        [421, 262],
        [457, 247],
        [472, 271],
        [440, 291],
        [358, 290],
        [278, 271],
        [263, 238],
        [389, 234],
      ],
      points: [
        point("fit", 219, 229, 27, "引风机传动轮"),
        point("gate", 449, 237, 25, "避难隔间"),
        point("toStreet", 85, 253, 24, "返回环线"),
      ],
      floor: [
        [24, 281],
        [74, 251],
        [93, 239],
        [144, 219],
        [218, 219],
        [318, 222],
        [444, 227],
        [492, 228],
        [510, 243],
        [530, 260],
        [551, 272],
        [541, 310],
        [41, 310],
        [37, 299],
      ],
      covers: [
        {
          id: "filter",
          x: 153,
          y: 256,
          label: "滤芯架",
          radius: 11,
          asset: "filter",
          imageAt: [133, 239],
          depth: 275,
          poly: [
            [137, 264],
            [168, 258],
            [185, 264],
            [185, 270],
            [150, 278],
            [137, 271],
          ],
        },
        {
          id: "duct",
          x: 351,
          y: 239,
          label: "拆卸风管",
          radius: 13,
          asset: "duct",
          imageAt: [310, 225],
          depth: 267,
          poly: [
            [314, 250],
            [360, 241],
            [387, 252],
            [387, 258],
            [337, 269],
            [314, 259],
          ],
        },
      ],
      solids: [],
    },
  };

  const edges = (polygon) =>
    polygon.map((a, i) => [a, polygon[(i + 1) % polygon.length]]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cross = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function contains(poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (
        a[1] > y !== b[1] > y &&
        x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
      )
        inside = !inside;
    }
    return inside;
  }
  function crosses(a, b, c, d) {
    if (
      Math.max(a[0], b[0]) < Math.min(c[0], d[0]) ||
      Math.max(a[1], b[1]) < Math.min(c[1], d[1]) ||
      Math.max(c[0], d[0]) < Math.min(a[0], b[0]) ||
      Math.max(c[1], d[1]) < Math.min(a[1], b[1])
    )
      return false;
    return (
      cross(a, b, c) * cross(a, b, d) <= 0 &&
      cross(c, d, a) * cross(c, d, b) <= 0
    );
  }
  function segmentDistance(p, a, b) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const u = Math.max(
      0,
      Math.min(
        1,
        ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy),
      ),
    );
    return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u);
  }

  const geometry = {};
  for (const [id, room] of Object.entries(rooms)) {
    const obstacles = room.covers.map((c) => c.poly).concat(room.solids);
    const walls = obstacles.flatMap(edges);
    geometry[id] = {
      obstacles,
      walls,
      allEdges: [...edges(room.floor), ...walls],
    };
  }
  function walkable(scene, x, y) {
    if (
      !contains(rooms[scene].floor, x, y) ||
      geometry[scene].obstacles.some((p) => contains(p, x, y))
    )
      return false;
    // Exact wall coordinates can come from integer input or restored saves.
    // Every accepted foot position must be able to leave in some direction.
    return !geometry[scene].allEdges.some(
      ([a, b]) =>
        x >= Math.min(a[0], b[0]) &&
        x <= Math.max(a[0], b[0]) &&
        y >= Math.min(a[1], b[1]) &&
        y <= Math.max(a[1], b[1]) &&
        Math.abs(cross(a, b, [x, y])) < 1e-7,
    );
  }
  function clear(scene, a, b) {
    return !geometry[scene].allEdges.some(([c, d]) => crosses(a, b, c, d));
  }
  function blockSight(scene, ax, ay, bx, by) {
    if (!rooms[scene]) return true;
    return geometry[scene].walls.some(([a, b]) =>
      crosses([ax, ay], [bx, by], a, b),
    );
  }

  // A tangential component remains available when a diagonal step hits steel.
  // Evaluate in short segments so sprints cannot tunnel through slender forms.
  function step(scene, x, y, dx, dy) {
    const from = [x, y],
      to = [x + dx, y + dy];
    if (walkable(scene, ...to) && clear(scene, from, to)) return to;
    let best = from,
      bestGain = 0;
    const magnitude = Math.hypot(dx, dy);
    for (const [a, b] of geometry[scene].allEdges) {
      if (segmentDistance(from, a, b) > magnitude + 1) continue;
      const ex = b[0] - a[0],
        ey = b[1] - a[1];
      const u = (dx * ex + dy * ey) / (ex * ex + ey * ey);
      const px = ex * u,
        py = ey * u;
      const gain = px * dx + py * dy;
      if (gain <= bestGain) continue;
      const next = [x + px, y + py];
      if (walkable(scene, ...next) && clear(scene, from, next)) {
        best = next;
        bestGain = gain;
      }
    }
    return best;
  }
  function nearestFloor(scene, x, y) {
    if (walkable(scene, x, y)) return [x, y];
    // Directional input, a knockback, or an old position can land inside a prop.
    // Nearest boundary projections avoid snapping across the room.
    let best = rooms[scene].start,
      bestDistance = Infinity;
    for (const [a, b] of geometry[scene].allEdges) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy);
      const f = Math.max(
        0,
        Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (len * len)),
      );
      const px = a[0] + f * dx,
        py = a[1] + f * dy;
      for (const sign of [-1, 1]) {
        const nx = px - (sign * dy) / len,
          ny = py + (sign * dx) / len,
          d = Math.hypot(nx - x, ny - y);
        if (d < bestDistance && walkable(scene, nx, ny)) {
          best = [nx, ny];
          bestDistance = d;
        }
      }
    }
    return best;
  }
  function move(scene, x, y, dx, dy, forHunter = false) {
    if (!rooms[scene]) return { x, y };
    let pos = nearestFloor(scene, x, y);
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2.5));
    for (let i = 0; i < n; i++) pos = step(scene, ...pos, dx / n, dy / n);
    return { x: pos[0], y: pos[1] };
  }
  function coverAt(scene, x, y) {
    if (!rooms[scene]) return null;
    let selected = null,
      score = Infinity;
    for (const cover of rooms[scene].covers) {
      const range = Math.min(
        ...edges(cover.poly).map(([a, b]) => segmentDistance([x, y], a, b)),
      );
      if (range <= cover.radius && range < score) {
        score = range;
        selected = cover;
      }
    }
    return selected;
  }
  function scale(scene, y) {
    const deep = { street: 174, shop: 184, shaft: 218 }[scene] ?? 184;
    return Math.max(
      0.54,
      Math.min(1.22, 0.54 + ((y - deep) * 0.68) / (310 - deep)),
    );
  }

  // A clearance waypoint outside each solid vertex lets a pursuer round the
  // ends of long machines. Concave wall corners also join the visibility graph.
  function makeGraph(scene) {
    const { floor } = rooms[scene],
      nodes = [];
    function add(x, y) {
      if (
        walkable(scene, x, y) &&
        !nodes.some((n) => Math.hypot(x - n[0], y - n[1]) < 2)
      )
        nodes.push([x, y]);
    }
    function around(poly, inward) {
      const area = poly.reduce((sum, a, i) => {
        const b = poly[(i + 1) % poly.length];
        return sum + a[0] * b[1] - b[0] * a[1];
      }, 0);
      const sign = Math.sign(area) * (inward ? 1 : -1);
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i],
          a = poly[(i + poly.length - 1) % poly.length],
          b = poly[(i + 1) % poly.length];
        const al = dist(a, p),
          bl = dist(p, b);
        const nx = sign * ((a[1] - p[1]) / al + (p[1] - b[1]) / bl);
        const ny = sign * ((p[0] - a[0]) / al + (b[0] - p[0]) / bl);
        const l = Math.hypot(nx, ny) || 1;
        add(p[0] + (nx / l) * 4, p[1] + (ny / l) * 4);
      }
    }
    around(floor, true);
    for (const p of geometry[scene].obstacles) around(p, false);
    const distances = nodes.map((a, i) =>
      nodes.map((b, j) =>
        i === j ? 0 : clear(scene, a, b) ? dist(a, b) : Infinity,
      ),
    );
    for (let k = 0; k < nodes.length; k++)
      for (let i = 0; i < nodes.length; i++)
        for (let j = 0; j < nodes.length; j++)
          distances[i][j] = Math.min(
            distances[i][j],
            distances[i][k] + distances[k][j],
          );
    return { nodes, distances };
  }
  const graphs = {};
  function steer(scene, x, y, tx, ty) {
    if (!rooms[scene]) return { x, y };
    const from = nearestFloor(scene, x, y),
      to = nearestFloor(scene, tx, ty);
    if (clear(scene, from, to)) return { x: to[0], y: to[1] };
    const graph = graphs[scene] ?? (graphs[scene] = makeGraph(scene));
    const exits = [];
    graph.nodes.forEach((node, i) => {
      if (clear(scene, node, to)) exits.push([i, dist(to, node)]);
    });
    let next = from,
      best = Infinity;
    graph.nodes.forEach((node, i) => {
      const approach = dist(from, node);
      if (approach < 0.01 || !clear(scene, from, node)) return;
      for (const [j, remaining] of exits) {
        const length = approach + graph.distances[i][j] + remaining;
        if (length < best) {
          best = length;
          next = node;
        }
      }
    });
    return { x: next[0], y: next[1] };
  }

  const asset = (name) => "art/cover-" + name + ".png";
  const masks = asset("silhouettes");
  const assets = ["switchbox", "trolley", "duct", "filter"]
    .map(asset)
    .concat(masks);
  // Foreground cutouts of the existing scene are refreshed before anything
  // moves. The snapshot keeps windblown sand, lamplight and removed loot intact.
  const maskIndex = { street: 0, shop: 1, shaft: 2 };
  const snapshots = {};
  const staticParts = {
    street: [
      {
        x: 17,
        y: 104,
        w: 240,
        h: 137,
        slice: 12,
        depth: (x) => 240 - Math.max(0, x - 62) * 0.226,
      },
      { x: 497, y: 104, w: 79, h: 217, slice: 79, depth: () => 309 },
    ],
    shop: [
      {
        x: 145,
        y: 136,
        w: 240,
        h: 124,
        slice: 12,
        depth: (x) => 248 - Math.max(0, x - 202) * 0.217,
      },
      {
        x: 392,
        y: 176,
        w: 161,
        h: 78,
        slice: 16,
        depth: (x) => 248 - Math.max(0, x - 440) * 0.18,
      },
      { x: 405, y: 255, w: 171, h: 69, slice: 171, depth: () => 320 },
      { x: 0, y: 258, w: 66, h: 66, slice: 66, depth: () => 320 },
    ],
    shaft: [
      { x: 487, y: 203, w: 89, h: 93, slice: 89, depth: () => 267 },
      { x: 0, y: 249, w: 47, h: 75, slice: 47, depth: () => 314 },
    ],
  };
  function layers(scene, images) {
    if (!rooms[scene]) return [];
    let snap = snapshots[scene];
    if (!snap) {
      snap = document.createElement("canvas");
      snap.width = 576;
      snap.height = 324;
      snapshots[scene] = snap;
    }
    const result = [
      {
        depth: -Infinity,
        draw(ctx) {
          const s = snap.getContext("2d");
          s.globalCompositeOperation = "copy";
          s.drawImage(
            ctx.canvas,
            0,
            0,
            ctx.canvas.width,
            ctx.canvas.height,
            0,
            0,
            576,
            324,
          );
          s.globalCompositeOperation = "destination-in";
          s.drawImage(
            images[masks],
            0,
            324 * maskIndex[scene],
            576,
            324,
            0,
            0,
            576,
            324,
          );
          s.globalCompositeOperation = "source-over";
        },
      },
    ];
    for (const part of staticParts[scene]) {
      for (let i = 0; i < part.w; i += part.slice) {
        const x = part.x + i,
          y = part.y,
          w = Math.min(part.slice, part.w - i),
          h = part.h;
        result.push({
          depth: part.depth(x + w / 2),
          draw(ctx) {
            ctx.drawImage(snap, x, y, w, h, x, y, w, h);
          },
        });
      }
    }
    for (const cover of rooms[scene].covers) {
      if (!cover.asset) continue;
      const img = images[asset(cover.asset)];
      result.push({
        depth: cover.depth,
        draw(ctx) {
          ctx.drawImage(img, ...cover.imageAt);
        },
      });
    }
    return result;
  }
  return { rooms, move, steer, blockSight, coverAt, scale, assets, layers };
})();
