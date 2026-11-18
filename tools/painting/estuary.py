"""The sunset, its divided reflection, and the flat inhabited delta behind the boat."""

import math
import random
import numpy as np
from PIL import Image

from pixels import H, Paint, W


def value_noise(step_x, step_y, seed):
    rng = np.random.default_rng(seed)
    coarse = rng.random((H // step_y + 3, W // step_x + 3))
    yy, xx = np.mgrid[:H, :W]
    gx = xx // step_x
    gy = yy // step_y
    u = (xx % step_x) / step_x
    v = (yy % step_y) / step_y
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    return (1 - v) * ((1 - u) * coarse[gy, gx] + u * coarse[gy, gx + 1]) + v * (
        (1 - u) * coarse[gy + 1, gx] + u * coarse[gy + 1, gx + 1]
    )


def sky(night=False):
    y, x = np.mgrid[:H, :W]
    # The light is warmer towards the sun. Longer gradients are broken at
    # deliberate colour intervals, leaving broad calm areas round the tower.
    warm = np.exp(-(((x - 158) / 199) ** 2)) * np.clip((y + 15) / 133, 0, 1)
    k = np.clip(y / 163 + warm * 0.21, 0, 1)
    colors = (
        ["25395b", "50537a", "986884", "d37e83", "ee9c83", "fac08d", "ffdaa3"]
        if not night
        else ["111e3a", "263552", "394665", "59536f", "89607e", "bc7e8a", "dea18d"]
    )

    def ramp(values, stops, steps):
        values = np.round(np.clip(values, 0, 1) * steps) / steps * (len(stops) - 1)
        i = np.minimum(values.astype(int), len(stops) - 2)
        f = (values - i)[:, :, None]
        rgb = np.array([list(bytes.fromhex(c)) for c in stops])
        return rgb[i] * (1 - f) + rgb[i + 1] * f

    sky_rgb = ramp(k, colors, 49)
    smooth = (
        value_noise(49, 19, 45) * 0.39
        + value_noise(22, 11, 74) * 0.29
        + value_noise(9, 6, 93) * 0.2
        + value_noise(4, 3, 19) * 0.09
        + value_noise(2, 2, 66) * 0.03
    )
    fine = value_noise(13, 7, 219) * 0.68 + value_noise(4, 3, 221) * 0.32
    # Cumulus heads pile up along three wind-sheared banks. The sun catches
    # the lower-west face of each head, leaving the mass above it purple.
    density = np.full_like(x, -5, dtype=float)
    for cx, cy, w, h in [
        (0, 6, 70, 26),
        (57, 9, 74, 18),
        (99, 16, 69, 11),
        (129, 23, 44, 7),
        (305, -3, 93, 32),
        (352, 0, 83, 32),
        (391, 18, 86, 32),
        (438, 28, 79, 29),
        (489, 36, 97, 31),
        (496, 59, 67, 15),
        (249, 68, 51, 7),
        (271, 66, 33, 8),
        (71, 85, 54, 5),
        (84, 83, 34, 5),
        (205, 98, 37, 2.4),
        (429, 89, 54, 6),
    ]:
        core = 1 - (((x - cx) / w) ** 2 + ((y - cy) / h) ** 2) ** 0.58
        density = np.maximum(density, core)
    mass = density + (smooth - 0.51) * 0.93
    edge = mass > 0.01
    # Integrate thin painted slices through the cloud bank. A density sample
    # displaced toward the western sun distinguishes a lit billow from its
    # overhanging shadow; both share the same silhouette.
    rows = 114
    field = mass[:rows]
    fine = fine[:rows]
    zz = np.linspace(-1.25, 1.25, 23)
    volume = []
    n2 = value_noise(18, 10, 713)[:rows]
    n3 = value_noise(6, 5, 417)[:rows]
    for j, z in enumerate(zz):
        rolling = np.roll(n2, (round(z * 7), round(z * 9)), axis=(0, 1))
        turbulence = (rolling - 0.5) * 0.36 + (np.roll(n3, j // 3, axis=1) - 0.5) * 0.14
        volume.append(np.clip((field - z * z * 0.73 + turbulence - 0.015) * 1.7, 0, 1))
    volume = np.asarray(volume)
    rgb = sky_rgb[:rows].copy()
    cloud_stops = (
        ["4b4968", "625373", "806380", "a67587", "c4878c", "df9a91", "f2b294", "ffce9f"]
        if not night
        else [
            "242e49",
            "303854",
            "3d405d",
            "4d4867",
            "675471",
            "805f78",
            "a27582",
            "c18a90",
        ]
    )
    for j in range(len(zz) - 1, -1, -1):
        local = volume[j]
        sunward = np.roll(volume[min(len(zz) - 1, j + 3)], (-4, 7), axis=(0, 1))
        deep = np.roll(volume[min(len(zz) - 1, j + 6)], (-8, 13), axis=(0, 1))
        lighting = np.clip(
            0.69
            - sunward * 0.52
            - deep * 0.20
            + (local - sunward) * 0.98
            + (fine - 0.5) * 0.09,
            0,
            1,
        )
        cloud = ramp(lighting, cloud_stops, 14)
        opacity = (1 - np.exp(-local * 1.85))[:, :, None]
        rgb = rgb * (1 - opacity) + cloud * opacity
    arr = sky_rgb.astype("uint8")
    arr[:rows] = np.clip(np.round(rgb / 3) * 3, 0, 255).astype("uint8")
    p = Paint()
    p.im.paste(Image.fromarray(arr))
    if not night:
        p.oval((150, 102, 176, 128), "ffe4a6")
        p.rect((151, 119, 168, 120), "f5c08d")
        p.rect((156, 123, 177, 124), "e9ac89")
    else:
        p.oval((208, 75, 216, 83), "ffe8bd")
        p.oval((205, 73, 214, 80), "82728b")
        for x0, y0 in [(204, 23), (145, 40), (261, 54), (183, 57), (334, 22), (225, 8)]:
            p.dot(x0, y0, "a9a1ae")
    return p


def crane(p, x, y, s, c):
    def line(coords, w=1):
        p.line([(x + u * s, y + v * s) for u, v in coords], c, w)

    line([(-9, 0), (-5, -11), (-4, -17), (5, -17), (8, 0)], 2)
    line([(-7, -10), (6, -10)])
    line([(-5, -15), (-1, -23), (5, -23), (4, -17)], 2)
    line([(-2, -23), (15, -35), (19, -36), (2, -19)])
    line([(0, -24), (18, -36)])
    line([(16, -34), (16, -19)])
    line([(-3, -21), (-10, -15)], 2)


def landscape(night=False):
    p = sky(night)
    cols = (
        ["b39aa1", "9b8998", "897a90", "766b82", "685f76"]
        if not night
        else ["746b85", "625d7b", "525370", "474b68", "43465e"]
    )
    for i, (base, col) in enumerate([(123, cols[0]), (131, cols[1]), (138, cols[2])]):
        r = random.Random(512 + i)
        points = [
            (
                x,
                base
                + 4 * math.sin(x * 0.023 + i)
                + 3 * math.sin(x * 0.057 - i)
                + r.uniform(-2, 2),
            )
            for x in range(-4, W + 5, 5)
        ]
        p.poly(points + [(W, H), (0, H)], col)
    r = random.Random(76)
    for i in range(76):
        x = r.randrange(W)
        h = r.choice([3, 5, 6, 8, 10, 13])
        w = r.randint(3, 11)
        if 142 < x < 186:
            h = min(h, 4)
        p.rect((x, 140 - h, x + w, 142), cols[2])
        if h > 8:
            p.rect((x + 1, 139 - h, x + w - 2, 139 - h), cols[1])
    for x, sc in [(95, 0.53), (120, 0.72), (143, 0.55), (325, 0.62), (346, 0.52)]:
        crane(p, x, 145, sc, cols[3])
    # Old water tower on legs and a district of low tiled sawtooth roofs.
    p.poly(
        [
            (277, 123),
            (283, 121),
            (292, 123),
            (291, 130),
            (287, 133),
            (281, 132),
            (278, 129),
        ],
        cols[3],
    )
    p.line([(281, 130), (280, 143)], cols[3])
    p.line([(288, 131), (290, 143)], cols[3])
    for x in [170, 176, 182, 188]:
        p.poly([(x, 140), (x + 6, 136), (x + 6, 141)], cols[3])
    for x, y in [(102, 137), (133, 135), (215, 138), (265, 137), (294, 131)]:
        p.line([(x, y), (x + 2, y)], "bc9698" if not night else "b09484")
    # The lamp and its triangular lattice sit clear of the ferry's roofline.
    x = 201
    for a, b in [
        ((x - 5, 144), (x - 1, 88)),
        ((x + 5, 144), (x, 86)),
        ((x, 88), (x, 78)),
    ]:
        p.line([a, b], cols[4])
    for y in range(96, 143, 5):
        w = (y - 82) / 13
        p.line([(x - w, y + 4), (x + w * 0.92, y)], cols[4])
        p.line([(x - w, y), (x + w * 0.92, y + 4)], cols[3])
    p.rect((197, 101, 205, 102), cols[4])
    p.rect((198, 99, 204, 99), cols[4])
    p.dot(201, 78, "d47c70")
    for i in range(40):
        x = r.randrange(W)
        p.rect((x, 140 - r.randrange(2), x + r.randrange(2, 15), 144), cols[4])
    for x in [82, 150, 181, 260, 325]:
        p.line([(x, 144), (x, 133)], cols[4])
        p.rect((x - 3, 135, x + 2, 135), cols[4])
    p.rect((0, 144, W, 145), cols[3])
    p.line([(0, 146), (512, 146)], cols[1])
    # Planar reflection, shortened by the viewing angle; wave crests broaden
    # towards the near bank. No uncorrelated white flecks in the water.
    original = np.asarray(p.im.convert("RGB")).copy()
    yy, xx = np.mgrid[:H, :W]
    depth = np.maximum(0, yy - 146)
    noise = value_noise(25, 2, 499) * 0.6 + value_noise(12, 3, 548) * 0.4
    wave = (
        np.sin(yy * 1.83 + 0.013 * xx + 2.2 * np.sin(0.036 * xx + yy * 0.15)) * 0.48
        + (noise - 0.5) * 1.6
    )
    sx = np.clip((xx + wave * (depth * 0.08 + 1)).astype(int), 0, W - 1)
    sy = np.clip((145 - depth * 1.23 + wave * (depth * 0.32 + 3)).astype(int), 0, 145)
    mirrored = original[sy, sx].astype(float)
    horizon = np.clip(1 - depth / 34, 0, 1)[:, :, None]
    shade = np.clip(0.37 + depth * 0.0014 + 0.23 * wave, 0, 1)
    water = ramp_water(shade, night)
    water = water * (1 - horizon * 0.55) + mirrored * (horizon * 0.55)
    column = np.exp(-(((xx - 162 - 2 * np.sin(yy * 0.14)) / (5 + depth * 0.38)) ** 2))
    glow = (
        column
        * (0.19 + 0.81 * np.clip((wave + 0.14) * 1.9, 0, 1))
        * np.clip(depth / 5, 0, 1)
    )
    tint = np.array([253, 170, 108]) if not night else np.array([137, 116, 153])
    water = water * (1 - glow[:, :, None]) + tint * glow[:, :, None]
    original[yy >= 147] = np.clip(np.round(water[yy >= 147] / 3) * 3, 0, 255)
    p.im.paste(Image.fromarray(original))
    return p


def ramp_water(r, night):
    colors = (
        ["bb9293", "a28491", "82798d", "676d83", "515e74", "3a5268"]
        if not night
        else ["8e7787", "726780", "545a76", "414c69", "33465d", "2b3d54"]
    )
    steps = np.clip(np.round(r * 13) / 13, 0, 1) * (len(colors) - 1)
    idx = np.minimum(steps.astype(int), len(colors) - 2)
    frac = (steps - idx)[:, :, None]
    c = np.array([list(bytes.fromhex(i)) for i in colors])
    return c[idx] * (1 - frac) + c[idx + 1] * frac
