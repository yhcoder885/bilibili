"""Native pixel paintings for the sinter works. World units are 576 × 324 pixels."""

from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 576, 324
OUT = Path(__file__).resolve().parents[2] / "art"
R = random.Random(617)


def color(c):
    return "#" + c if isinstance(c, str) and len(c) in (6, 8) else c


def rgb(c):
    return list(bytes.fromhex(c))


def mixed(a, b, t):
    return tuple(round(i * (1 - t) + j * t) for i, j in zip(rgb(a), rgb(b)))


def pt(p):
    return [(round(x), round(y)) for x, y in p]


class Plate:
    def __init__(self, size=(W, H)):
        self.im = Image.new("RGBA", size)
        self.d = ImageDraw.Draw(self.im)

    def poly(self, p, c):
        self.d.polygon(pt(p), fill=color(c))

    def line(self, p, c, w=1):
        self.d.line(pt(p), fill=color(c), width=w)

    def box(self, x, y, X, Y, c):
        self.d.rectangle((round(x), round(y), round(X), round(Y)), fill=color(c))

    def dot(self, x, y, c):
        self.d.point((round(x), round(y)), fill=color(c))

    def oval(self, x, y, X, Y, c):
        self.d.ellipse((round(x), round(y), round(X), round(Y)), fill=color(c))

    def label(self, x, y, text, sz, c, han=False):
        font = ImageFont.truetype(
            "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
            if han
            else "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf",
            sz,
            index=2 if han else 0,
        )
        box = font.getbbox(text)
        mask = Image.new("L", (max(1, box[2] - box[0]), max(1, box[3] - box[1])))
        ImageDraw.Draw(mask).text((-box[0], -box[1]), text, fill=255, font=font)
        self.im.paste(
            color(c),
            (int(x), int(y), int(x) + mask.width, int(y) + mask.height),
            mask.point(lambda i: 255 if i > 108 else 0),
        )

    def save(self, name):
        self.im.save(OUT / (name + ".png"), optimize=True)


def cord(p, a, b, sag, c, w=1):
    p.line(
        [
            (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * sag * t * (1 - t))
            for t in np.linspace(0, 1, 38)
        ],
        c,
        w,
    )


def noise(w, h, sx, sy, seed):
    r = np.random.default_rng(seed)
    # Repeat in x so a wind front can travel indefinitely.
    nx = max(2, round(w / sx))
    ny = math.ceil(h / sy) + 2
    m = r.random((ny, nx))
    y, x = np.mgrid[:h, :w]
    x = x * nx / w
    y = y / sy
    i = x.astype(int) % nx
    j = y.astype(int)
    a = x % 1
    b = y % 1
    a = a * a * (3 - 2 * a)
    b = b * b * (3 - 2 * b)
    return (
        (1 - a) * (1 - b) * m[j, i]
        + a * (1 - b) * m[j, (i + 1) % nx]
        + (1 - a) * b * m[j + 1, i]
        + a * b * m[j + 1, (i + 1) % nx]
    )


def paint_sky():
    y, x = np.mgrid[:H, :W]
    q = np.clip(y / 186, 0, 1)
    glow = np.exp(-(((x - 387) / 139) ** 2) - ((y - 119) / 70) ** 2)
    stops = ["273948", "3e5b69", "73827b", "b8997e", "e1a779", "f3bf88", "d8876c"]
    c = np.array([rgb(s) for s in stops])
    f = np.clip(q * 5 + 0.8 * glow, 0, 5.9)
    f = np.round(f * 23) / 23
    i = f.astype(int)
    k = (f - i)[:, :, None]
    arr = (1 - k) * c[i] + k * c[i + 1]
    arr += glow[:, :, None] * np.array([20, 11, -2])
    p = Plate()
    p.im.paste(Image.fromarray(np.clip(arr, 0, 255).astype("uint8")))
    p.oval(365, 76, 407, 118, "f9d68e")
    p.oval(368, 78, 406, 116, "ffe2a1")
    for y0, x0, x1 in [
        (105, 364, 377),
        (110, 365, 392),
        (113, 385, 408),
        (116, 369, 403),
    ]:
        p.line([(x0, y0), (x1, y0)], "e6b47b")
    p.save("street-sky")
    wy, wx = 161, 1152
    yy, xx = np.mgrid[:wy, :wx]
    for name, near in [("street-cloud-high", False), ("street-cloud-front", True)]:
        coarse = noise(wx, wy, 102, 27, 181 if near else 25)
        detail = (
            noise(wx, wy, 37, 13, 13 if near else 66) * 0.47
            + noise(wx, wy, 15, 8, 9 if near else 61) * 0.29
            + noise(wx, wy, 6, 4, 83) * 0.17
            + noise(wx, wy, 2.5, 2.2, 95) * 0.07
        )
        if near:
            edge = (
                39
                + 17 * np.sin(xx * 0.01091 + 0.7)
                + 14 * np.sin(xx * 0.02182 + 1.4)
                + 30 * (coarse - 0.45)
            )
            mass = (edge - yy) / 27 + (detail - 0.52) * 2.2
        else:
            ridge = 83 + 14 * np.sin(xx * 0.01091 + 0.4) + 8 * np.sin(xx * 0.02727)
            mass = (
                0.9
                - abs(yy - ridge) / (10 + coarse * 11)
                + (detail - 0.5) * 1.55
                + (coarse - 0.66) * 1.45
            )
        shadow = np.roll(np.roll(mass, -5, axis=0), 9, axis=1)
        relief = np.clip(
            (mass - shadow) * 1.03
            + (detail - 0.45) * 0.36
            + 0.5
            - np.maximum(mass, 0) * 0.17,
            0,
            1,
        )
        ramp = (
            ["334650", "4c555b", "65676a", "8e7770", "c19879", "e5b584"]
            if near
            else ["717178", "8b7979", "a4877d", "bf957d", "dbaa81", "efc18d"]
        )
        rc = np.array([rgb(a) for a in ramp])
        t = np.round(relief * 19) / 19 * 4.99
        j = t.astype(int)
        u = (t - j)[:, :, None]
        values = rc[j] * (1 - u) + rc[j + 1] * u
        a = np.round(np.clip(mass * 2.4, 0, 1) * 7) / 7 * (252 if near else 210)
        pic = np.dstack((values, a)).astype("uint8")
        pic[a == 0] = 0
        Image.fromarray(pic).save(OUT / (name + ".png"), optimize=True)


def lattice(p, x, y, height, w, c, light):
    p.poly([(x - 2, y - height), (x + 2, y - height), (x + w, y), (x - w, y)], c)
    for i in range(3, 10):
        t = i / 10
        b = (i + 1) / 10
        ww = 2 + (w - 2) * t - 1
        p.poly(
            [
                (x - ww, y - height + t * height),
                (x + ww - 1, y - height + (t + 0.025) * height),
                (x + ww, y - height + b * height - 1),
            ],
            (0, 0, 0, 0),
        )
    p.line([(x + 1, y - height), (x + w, y)], light)


def tower(p, cx, top, base, scale=1, broken=True):
    """Hyperboloid broken along one rib. Chips follow pours and concrete curvature."""
    ht = base - top
    half = 58 * scale

    def rad(v):
        return half * (0.67 + 0.54 * ((v - 0.34) / 0.73) ** 2)

    def place(u, v):
        return (cx + rad(v) * u, top + ht * v + 2.6 * scale * (1 - u * u) * (1 - v))

    tmp = Plate()
    rows = 170
    shadecols = ["575556", "655c59", "75675e", "897563", "a58a70", "bea383", "dcc09a"]
    for y in range(top, base):
        v = (y - top) / ht
        for j in range(104):
            u = -1 + j / 52
            lighting = np.clip(
                0.15 + 0.6 * (1 + u) * 0.43 + 0.23 * math.sin((u + 0.9) * 1.58), 0, 1
            )
            # West face in silhouette, dulled chalk on the radial sun side.
            shade = (
                lighting * 5.7 + 0.065 * math.sin(y * 0.8) + 0.13 * math.sin(j * 0.41)
            )
            i = int(shade)
            c = mixed(shadecols[i], shadecols[min(6, i + 1)], shade - i)
            x0 = round(cx + rad(v) * u)
            x1 = round(cx + rad(v) * (u + 1 / 52))
            tmp.line([(x0, y), (x1, y)], c)
    for v in np.linspace(0.06, 0.99, 14):
        tmp.line([place(k, v) for k in np.linspace(-1, 1, 36)], "897260")
        tmp.line([place(k, v + 0.009) for k in np.linspace(0.1, 0.96, 16)], "b19b7b")
    for j in range(33):
        u = -0.99 + j / 16.8
        tmp.line(
            [place(u, k) for k in np.linspace(0, 1, 60)],
            "887561" if -0.58 < u else "665e58",
        )
        if j % 4 == 0:
            tmp.line(
                [place(u + 0.014, k) for k in np.linspace(0.21, 0.76, 30)], "b59a7d"
            )
    rr = random.Random(98)
    for _ in range(310):
        u, v = rr.uniform(-0.92, 0.92), rr.uniform(0.02, 0.92)
        length = rr.uniform(0.006, 0.073)
        tmp.line(
            [
                place(u, v),
                place(u + 0.005, v + length),
                place(u + 0.012, v + length + 0.015),
            ],
            rr.choice(["8b7563", "967f6c", "7e6e60"]),
        )
    if broken:
        hole = [
            (-0.99, 0.0),
            (-0.48, 0),
            (-0.45, 0.058),
            (-0.30, 0.071),
            (-0.33, 0.12),
            (-0.18, 0.145),
            (-0.29, 0.18),
            (-0.09, 0.244),
            (-0.22, 0.279),
            (-0.25, 0.355),
            (-0.39, 0.38),
            (-0.38, 0.43),
            (-0.53, 0.47),
            (-0.42, 0.54),
            (-0.49, 0.589),
            (-0.61, 0.607),
            (-0.66, 0.67),
            (-0.76, 0.59),
            (-0.755, 0.53),
            (-0.84, 0.49),
            (-0.78, 0.41),
            (-0.89, 0.37),
            (-0.83, 0.29),
            (-0.96, 0.235),
        ]
        # Open part of the rim and a diagonal fault clear through the shell.
        tmp.poly([place(u, v) for u, v in hole], (0, 0, 0, 0))
        tmp.line([place(u, v) for u, v in hole[1:-2]], "584f50", 2)
        tmp.line([place(u + 0.018, v) for u, v in hole[1:17]], "e1bd90")
        for j in range(9):
            u = -0.94 + j * 0.065
            tmp.line(
                [
                    place(u, 0.04 + j * 0.012),
                    place(u + 0.034, 0.17 + j * 0.012),
                    place(u + 0.04, 0.22 + j * 0.01),
                ],
                "6e615a",
            )
        for v in [0.24, 0.31, 0.45]:
            tmp.line(
                [place(-0.91, v), place(-0.74, v + 0.015), place(-0.56, v + 0.03)],
                "857060",
            )
        for pts in [
            [
                (0.52, 0),
                (0.47, 0.09),
                (0.51, 0.14),
                (0.42, 0.2),
                (0.46, 0.26),
                (0.38, 0.30),
            ],
            [
                (0.94, 0.65),
                (0.62, 0.67),
                (0.56, 0.70),
                (0.31, 0.73),
                (0.23, 0.79),
                (0.03, 0.8),
            ],
        ]:
            tmp.line([place(u, v) for u, v in pts], "695853", 2)
            tmp.line([place(u + 0.022, v + 0.004) for u, v in pts], "ceb088")
    rimleft = -0.44 if broken else -1
    tmp.line(
        [place(u, 0.012) for u in np.linspace(rimleft, 1, 28)],
        "514e50",
        4 if broken else 2,
    )
    tmp.line([place(u, 0) for u in np.linspace(rimleft, 1, 25)], "e1bd91")
    for j in range(15):
        u = -1 + j * 2 / 14
        a = place(u, 1)
        tmp.line([a, (a[0] + 4 * scale, base + 10 * scale)], "6d635f", 2)
        tmp.line([a, (a[0] - 4 * scale, base + 10 * scale)], "736560")
    p.im.alpha_composite(tmp.im)


def landscape():
    p = Plate()
    for y, col, seed in [(153, "a88478", 15), (163, "96796e", 18), (172, "87726a", 26)]:
        r = random.Random(seed)
        edge = [
            (
                x,
                y
                + 8 * math.sin(x * 0.013 + seed)
                + 5 * math.sin(x * 0.06)
                + r.randrange(-2, 3),
            )
            for x in range(-5, W + 8, 6)
        ]
        p.poly(edge + [(W, 207), (0, 207)], col)
    r = random.Random(400)
    for i in range(76):
        x = r.randrange(W)
        y = r.randrange(148, 172)
        w = r.randrange(3, 11)
        p.box(x, y, x + w, 181, r.choice(["8e7770", "9d8172", "97796e"]))
    tower(p, 215, 101, 168, 0.48, False)
    tower(p, 316, 37, 169, 0.99, True)
    # Historic long-flue battery. Refractory bands, sagging conveyors and ruined blast stacks.
    for x, top, base, w in [
        (107, 87, 171, 7),
        (124, 98, 177, 5),
        (155, 109, 175, 5),
        (408, 79, 174, 7),
        (421, 104, 177, 4),
    ]:
        p.poly([(x - w, base), (x - 2, top), (x + 2, top), (x + w, base)], "75675f")
        p.line([(x + 2, top), (x + w - 1, base)], "c39a77", 2)
        for y in range(top + 3, base - 1, 10):
            u = (y - top) / (base - top)
            p.line([(x - 2 - u * 2, y), (x + 2 + u * 2, y)], "9f7d64")
        p.box(x - 3, top, x + 2, top + 2, "675e5a")
    for x, y in [(172, 147), (234, 154), (358, 153), (379, 141)]:
        lattice(p, x, 180, 180 - y, 6, "716866", "9b826a")
    for a, b in [
        ((153, 149), (236, 163)),
        ((325, 164), (408, 138)),
        ((5, 161), (115, 149)),
    ]:
        p.line([a, b], "776a64", 3)
        p.line([(a[0], a[1] - 2), (b[0], b[1] - 2)], "a4876f")
    for x in range(0, 573, 19):
        y = 170 + r.randrange(6)
        p.poly([(x, y), (x + 14, y - 5), (x + 14, 185), (x, 187)], "6f6763")
        if x % 3 == 0:
            p.line([(x + 2, y + 2), (x + 10, y)], "b7977a")
    broken_rim(p)
    p.save("street-works")


def block(p, x0, x1, top0, top1, base0, base1, n, nfloor, seed, front=False):
    """Build a row of window bays in perspective, with a cut-away room at the near end."""
    rr = random.Random(seed)

    def q(u, v):
        return x0 + (x1 - x0) * u, (top0 + (top1 - top0) * u) * (1 - v) + (
            base0 + (base1 - base0) * u
        ) * v

    def poly(uv, col):
        p.poly([q(*a) for a in uv], col)

    def box(a, b, c, d, col):
        poly([(a, b), (c, b), (c, d), (a, d)], col)

    def line(uv, col, w=1):
        p.line([q(*a) for a in uv], col, w)

    box(0, 0, 1, 1, "8b6958" if front else "84766b")
    for j in range(n):
        u0 = j / n
        u1 = (j + 1) / n
        for i in range(nfloor):
            v = i / nfloor
            v1 = (i + 1) / nfloor
            dv = v1 - v
            du = u1 - u0
            face = rr.choice(
                ["aa896b", "92785f", "ac9074", "9b8066", "b09271"]
                if front
                else ["82766b", "91816f", "948473"]
            )
            box(u0 + 0.003, v + 0.014, u1 - 0.004, v1 - 0.008, face)
            # Uneven exposed brick and streaks below each slab, never over window glass.
            for k in range(3 if not front else 7):
                a = u0 + du * rr.uniform(0.05, 0.73)
                b = v + dv * rr.uniform(0.08, 0.89)
                box(
                    a,
                    b,
                    a + du * rr.uniform(0.07, 0.17),
                    b + 0.007,
                    rr.choice(["90715d", "aa8a70", "bd9a77"]),
                )
            a = u0 + 0.12 * du
            b = u1 - 0.14 * du
            lo = v + 0.16 * dv
            hi = v1 - 0.13 * dv
            box(a, lo, b, hi, "c1a383")
            box(a + 0.014 * du, lo + 0.011, b - 0.011 * du, hi - 0.008, "494c4b")
            if rr.random() > 0.29:
                box(
                    a + 0.027 * du,
                    lo + 0.018,
                    b - 0.02 * du,
                    lo + 0.32 * dv,
                    rr.choice(["66777a", "79827b", "8b8881", "716f6d"]),
                )
                line(
                    [((a + b) / 2, lo), ((a + b) / 2, hi)],
                    "ae9679",
                    1 if not front else 2,
                )
                if rr.random() < 0.6:
                    poly([(a, lo), (b, lo), (a + 0.10 * du, hi - 0.18 * dv)], "87958c")
            else:
                poly(
                    [
                        (a, lo),
                        (a + 0.21 * du, lo),
                        (a + 0.15 * du, lo + 0.09 * dv),
                        (a + 0.19 * du, lo + 0.18 * dv),
                        (a + 0.045 * du, lo + 0.13 * dv),
                    ],
                    "a4ab96",
                )
                line([(a, hi), (b, lo + 0.11 * dv)], "6f645b")
            if (j + i) % 3 == 0:
                box(a, hi - 0.16 * dv, b, hi - 0.025 * dv, "706d5b")
                for k in range(4):
                    f = a + (b - a) * k / 4
                    line([(f, hi - 0.20 * dv), (f, hi)], "bca282")
            line([(u0, v1 - 0.025), (u1, v1 - 0.025)], "524f4b", 2)
            line([(u0, v1 - 0.04), (u1, v1 - 0.04)], "c9a782")
    line([(0, 0), (1, 0)], "dec29a", 2)


def ruins(p):
    # East side workers' housing. A longitudinal section exposes the wallpaper,
    # cot, washbasin and floor beams of three rooms above the repair bay.
    block(p, 366, 408, 108, 75, 183, 186, 4, 4, 6)
    block(p, 402, 447, 72, 48, 188, 199, 3, 4, 3)
    block(p, 447, 578, 48, -17, 205, 232, 4, 4, 22, True)
    # Fractured gable and an inhabited-depth room section.
    p.poly(
        [
            (419, 74),
            (425, 68),
            (427, 70),
            (432, 61),
            (434, 63),
            (439, 58),
            (442, 60),
            (446, 54),
            (449, 54),
            (447, 202),
            (416, 190),
        ],
        "554d49",
    )
    p.poly(
        [(431, 93), (446, 84), (446, 112), (428, 119), (427, 110), (430, 104)], "896d60"
    )
    p.poly([(420, 134), (446, 121), (446, 146), (419, 153)], "7d8173")
    for i in range(5):
        p.line([(423 + i * 4, 134 - i * 2), (423 + i * 4, 150 - i * 2)], "8f8c76")
    for pts in [
        [(417, 120), (446, 108), (451, 108), (447, 115), (417, 125)],
        [(414, 154), (448, 141), (452, 141), (449, 147), (417, 159)],
        [(420, 90), (447, 75), (450, 76), (447, 81), (421, 95)],
    ]:
        p.poly(pts, "796a5d")
        p.line(pts[:3], "c1a486", 2)
    p.line([(426, 113), (426, 108), (440, 102), (440, 108)], "393e40", 2)
    p.line([(426, 108), (431, 107), (438, 104)], "c89572", 2)
    p.oval(433, 140, 441, 143, "c4af95")
    p.line([(437, 143), (435, 148)], "635d52")
    for i in range(9):
        x = 417 + R.randrange(23)
        y = R.randrange(75, 137)
        p.line([(x, y), (x + 1, y - 6), (x + 4, y - 8)], "695b52")
    for pts in [
        [(488, 24), (486, 38), (492, 45), (489, 54), (496, 58), (494, 67)],
        [(545, 65), (536, 75), (538, 82), (528, 91), (527, 101)],
    ]:
        p.line(pts, "474747", 2)
        p.line([(x + 2, y) for x, y in pts], "c5a887")
    # Buried maintenance arcade, an entrance lit from beneath a buckled canopy.
    p.poly([(414, 157), (576, 133), (576, 233), (414, 202)], "6e6358")
    p.poly([(429, 169), (486, 163), (485, 204), (430, 198)], "343f41")
    p.poly([(431, 172), (477, 167), (474, 196), (433, 196)], "435754")
    p.poly([(433, 177), (452, 174), (448, 194), (432, 197)], "726f5c")
    p.poly([(462, 173), (477, 170), (475, 193), (465, 193)], "293c40")
    for x in range(499, 572, 8):
        p.line(
            [(x, 160 - (x - 499) * 0.15), (x - 2, 205 + (x - 499) * 0.13)], "8c7d66", 2
        )
    p.poly([(404, 162), (571, 135), (584, 141), (581, 151), (410, 174)], "514d48")
    p.line([(404, 162), (574, 135)], "d0af84", 2)
    for k in range(18):
        x = 411 + k * 10
        y = 163 - k * 1.56
        p.line([(x, y), (x + 4, y + 5)], "887460", 2)
    p.poly([(487, 139), (548, 129), (548, 144), (487, 153)], "3d6262")
    p.label(493, 136, "车轴修配", 10, "dcc999", True)
    p.poly(
        [
            (549, 0),
            (576, 0),
            (576, 28),
            (564, 34),
            (565, 25),
            (559, 24),
            (562, 16),
            (552, 11),
        ],
        "4b4946",
    )
    # Far west tenements under the broken viaduct.
    block(p, -16, 125, 44, 104, 211, 181, 8, 5, 71)
    block(p, 124, 171, 99, 117, 182, 177, 4, 3, 62)
    for x, yt, yb in [(28, 101, 147), (61, 112, 148), (88, 125, 151)]:
        p.line([(x, yt), (x + 1, yb)], "6b6155", 3)
        p.line([(x + 1, yt), (x + 2, yb - 1)], "aa8b70")


def viaduct(p):
    p.poly([(44, 51), (64, 53), (67, 124), (73, 144), (55, 154), (49, 145)], "807466")
    p.poly([(59, 55), (66, 57), (69, 126), (73, 142), (62, 148)], "625e59")
    for x, d in [(49, 3), (53, 3), (57, 1)]:
        p.line([(x, 79), (x + 2, 123), (x + d, 133)], "9c846a")
    # Broken receding concrete slab; overlapping cavities expose torn reinforcement.
    p.poly(
        [
            (-8, 7),
            (37, 20),
            (36, 23),
            (84, 37),
            (89, 36),
            (149, 57),
            (151, 61),
            (165, 65),
            (158, 69),
            (174, 75),
            (170, 80),
            (177, 84),
            (149, 83),
            (112, 71),
            (-8, 45),
        ],
        "534e4d",
    )
    p.poly(
        [(-7, 9), (151, 56), (148, 62), (158, 64), (161, 71), (147, 69), (-9, 30)],
        "aaa08a",
    )
    p.line([(-5, 8), (150, 55), (156, 60)], "ddc19c", 2)
    p.poly([(-4, 31), (153, 72), (163, 72), (155, 78), (148, 76), (-4, 44)], "766a5b")
    for i in range(18):
        x = i * 8 - 5
        y = 10 + x * 0.305
        if i % 4 != 2:
            p.line([(x, y), (x, y - 8), (x + 1, y - 9)], "6e685d", 2)
        if i % 6 != 0:
            p.line([(x, y - 8), (x + 8, y - 6)], "8e806d")
        if i % 3 == 0:
            p.line([(x + 1, y + 7), (x + 5, y + 8), (x + 3, y + 13)], "7a7367")
    for i in range(12):
        x = 148 + R.randrange(21)
        y = 62 + R.randrange(16)
        ex = x + R.randrange(8, 24)
        ey = y + R.randrange(2, 12)
        p.line([(x, y), (ex - 5, ey - 3), (ex, ey), (ex - 1, ey + 4)], "695a50")
    # Hangers under the shadowed underside.
    for x in [9, 46, 78]:
        cord(p, (x, 48 + x * 0.20), (x + 19, 51 + x * 0.19), 7, "4f504c")


def approach(p):
    # Old track fan disappears under the black ash. Tramlines and shattered asphalt
    # converge on the works entrance, while windrows cross them obliquely.
    poly = [
        (-1, 188),
        (89, 177),
        (186, 181),
        (249, 171),
        (288, 176),
        (334, 166),
        (398, 174),
        (450, 184),
        (577, 181),
        (577, 325),
        (-1, 325),
    ]
    p.poly(poly, "736d64")
    for pts, col in [
        (
            [
                (-2, 236),
                (48, 209),
                (134, 195),
                (221, 190),
                (269, 178),
                (286, 178),
                (275, 187),
                (214, 205),
                (147, 232),
                (79, 249),
            ],
            "a5856a",
        ),
        (
            [
                (82, 324),
                (185, 260),
                (239, 234),
                (282, 203),
                (330, 180),
                (367, 171),
                (337, 190),
                (309, 212),
                (266, 251),
                (219, 282),
                (182, 324),
            ],
            "bc9973",
        ),
        (
            [
                (299, 324),
                (342, 275),
                (352, 256),
                (419, 221),
                (509, 202),
                (577, 207),
                (576, 288),
                (458, 301),
            ],
            "625f58",
        ),
        (
            [
                (0, 324),
                (0, 280),
                (139, 233),
                (208, 221),
                (190, 235),
                (183, 248),
                (91, 292),
                (63, 324),
            ],
            "554f4b",
        ),
        (
            [
                (324, 232),
                (367, 216),
                (429, 209),
                (466, 198),
                (531, 192),
                (573, 193),
                (575, 199),
                (516, 200),
                (447, 217),
                (384, 220),
            ],
            "968168",
        ),
        (
            [
                (243, 325),
                (260, 295),
                (321, 261),
                (357, 238),
                (410, 228),
                (393, 235),
                (356, 245),
                (321, 269),
                (271, 301),
                (258, 323),
            ],
            "97816a",
        ),
    ]:
        p.poly(pts, col)
    r = random.Random(124)
    for _ in range(340):
        y = r.uniform(183, 326)
        x = r.uniform(0, 575)
        w = (y - 173) * 0.09 * r.uniform(0.12, 1.7) + 1
        for k in range(r.choice([1, 1, 2, 3])):
            dx = r.randrange(-3, 4)
            dy = r.randrange(-2, 3)
            p.line(
                [(x + dx, y + dy), (x + w + dx, y + dy - w * 0.14)],
                r.choice(["897963", "9d886d", "71685c", "aa8d6d"]),
            )
    for x0, end in [(12, 276), (79, 285), (207, 306), (280, 318)]:
        pts = [
            (x0 + (end - x0) * u**0.93, 324 - 145 * u + 8 * math.sin(u * math.pi))
            for u in np.linspace(0, 1, 60)
        ]
        p.line(pts, "5c5850", 3)
        p.line([(x, y - 1) for x, y in pts], "b9a384")
    for pts in [
        [(215, 286), (229, 279), (237, 278), (247, 270), (254, 269), (263, 264)],
        [(382, 252), (393, 250), (399, 245), (417, 243)],
        [(90, 267), (107, 260), (114, 260), (122, 254)],
    ]:
        p.line(pts, "524e48", 2)
        p.line([(x + 1, y + 1) for x, y in pts], "b39673")
    # Black clinker and firebrick fragments with lit tops and warm reflected undersides.
    for _ in range(390):
        x = r.uniform(-2, 579)
        y = r.uniform(178, 327)
        s = ((y - 173) / 150) ** 1.35 * r.choice([2, 3, 4, 5, 11]) + 1
        p.poly(
            [
                (x - s, y + 1),
                (x + s * 0.4, y - 2),
                (x + s, y),
                (x + s * 0.5, y + s * 0.27),
                (x - s * 0.6, y + s * 0.32),
            ],
            r.choice(["504e49", "65594d", "6c6055", "716253"]),
        )
        if s > 3:
            p.poly(
                [
                    (x - s * 0.8, y),
                    (x - s * 0.1, y - s * 0.35),
                    (x + s * 0.37, y - s * 0.29),
                    (x + s * 0.7, y - 0.5),
                    (x - s * 0.3, y + 0.3),
                ],
                r.choice(["947a61", "9c826b", "8b7965", "b29270"]),
            )


def entrance(p):
    # Entrance down to the air shaft; heavily splayed lintel and three exposed stair nosings.
    p.poly(
        [
            (306, 178),
            (318, 160),
            (335, 154),
            (357, 160),
            (371, 178),
            (374, 188),
            (305, 195),
        ],
        "756a58",
    )
    p.poly(
        [(316, 177), (327, 166), (346, 161), (357, 166), (363, 181), (314, 189)],
        "b69873",
    )
    p.poly(
        [(325, 175), (334, 169), (347, 166), (353, 169), (355, 181), (318, 188)],
        "374549",
    )
    for i in range(3):
        p.line([(319 - i * 3, 187 + i * 2), (352 - i * 2, 180 + i * 2)], "c3a57e")
    p.box(337, 158, 350, 164, "4c5a54")
    p.label(338, 158, "03", 6, "e4cf9b")
    for x, y in [(315, 184), (322, 178), (328, 175)]:
        p.line([(x, y), (x, y - 7)], "776c55", 2)
    p.line([(314, 177), (329, 167)], "d4b383")


def furrows(p):
    r = random.Random(7)
    for x, y, wide in [
        (29, 243, 92),
        (91, 230, 81),
        (164, 214, 65),
        (231, 197, 37),
        (441, 218, 90),
        (368, 195, 55),
    ]:
        top = [
            (x + i * wide / 8, y - 2 * math.sin(i * 0.7) - 3 * i / 8 + r.uniform(-1, 1))
            for i in range(9)
        ]
        p.poly(top + [(x + wide - 8, y + 9), (x + 5, y + 10)], "8d7761")
        p.line(top, "bd9973")
        for _ in range(24):
            xx = x + r.uniform(2, wide - 2)
            yy = y + r.uniform(3, 8)
            p.line(
                [(xx, yy), (xx + r.uniform(1, 5), yy - 1)],
                r.choice(["846f5a", "ac8d6e", "a08365"]),
            )


def weather_material(p, seed):
    arr = np.array(p.im)
    h, w = arr.shape[:2]
    long = noise(w, h, 27, 15, seed)
    mid = noise(w, h, 8, 5, seed + 1)
    minr = noise(w, h, 4, 2, seed + 2)
    grain = (
        (long - 0.5) * 8
        + (mid - 0.5) * 5
        + np.where((minr > 0.68) & (mid > 0.57), 4, 0)
    )
    arr[:, :, :3] = np.clip(
        np.round((arr[:, :, :3] + grain[:, :, None]) / 2) * 2, 0, 255
    ).astype("uint8")
    arr[arr[:, :, 3] == 0] = 0
    p.im = Image.fromarray(arr)


def habitations(p):
    r = random.Random(139)
    # Iron balconies project from the wall; adjacent rooms have been lived in differently.
    for x, y, w in [
        (390, 123, 14),
        (406, 101, 16),
        (452, 80, 22),
        (479, 69, 25),
        (514, 50, 31),
        (552, 39, 32),
        (466, 109, 25),
        (523, 97, 31),
        (569, 86, 27),
    ]:
        p.poly(
            [(x - 3, y + 1), (x + w, y - 7), (x + w + 4, y - 5), (x, y + 5)], "4a4b48"
        )
        p.line([(x - 3, y), (x + w, y - 8)], "ddae81", 2)
        p.line([(x + 1, y + 4), (x + 5, y + 7), (x + 6, y)], "645850")
        for i in range(5):
            u = i / 4
            xx = x - 3 + w * u
            yy = y - u * 7
            p.line([(xx, yy - 6), (xx, yy)], "474d4d")
        p.line([(x - 4, y - 7), (x + w - 3, y - 14)], "ad9c83")
        if x in [452, 523, 552]:
            p.poly(
                [(x + 3, y - 8), (x + 11, y - 10), (x + 12, y - 1), (x + 6, y + 2)],
                "806451" if x == 552 else "647c73",
            )
            p.line([(x + 4, y - 7), (x + 6, y)], "adb19a")
    for x, y, size in [
        (402, 132, 5),
        (478, 93, 8),
        (547, 58, 10),
        (569, 111, 8),
        (517, 81, 7),
        (495, 118, 7),
    ]:
        p.poly(
            [(x - 1, y), (x + size, y - 2), (x + size + 1, y + 4), (x, y + 6)], "c4ad88"
        )
        p.box(x + 1, y + 1, x + size - 1, y + 3, "676c65")
        for n in range(2, size - 2, 2):
            p.line([(x + n, y), (x + n, y + 3)], "959888")
        p.line(
            [(x + size, y + 2), (x + size + 3, y + 2), (x + size + 2, y + 9)], "655e55"
        )
    # Clusters of exposed firebrick follow two large spalls rather than the entire face.
    for x, y, sz in [
        (452, 54, 12),
        (489, 26, 17),
        (554, 116, 22),
        (418, 162, 8),
        (552, 175, 22),
    ]:
        for j in range(4):
            for k in range(max(1, sz // 5 - j)):
                xx = x + 4 * k + (j % 2) * 2
                yy = y + 2 * j
                p.box(
                    xx,
                    yy,
                    xx + 3,
                    yy + 1,
                    r.choice(["895f4e", "ae7c60", "976550", "c0916d"]),
                )
    # Break through the shop shutter and lift alternate slats.
    p.poly(
        [
            (512, 174),
            (534, 171),
            (528, 177),
            (535, 178),
            (523, 185),
            (513, 193),
            (509, 192),
        ],
        "343e41",
    )
    p.line([(514, 174), (532, 171), (526, 177)], "baa17e", 2)
    for k in range(7):
        p.line([(507, 161 + k * 5), (526, 158 + k * 5), (543, 156 + k * 5)], "756d5c")
    # Supply of air bottles on the curb and a chipped enamel sign at the arcade.
    for x, y, h in [(417, 189, 11), (422, 191, 14), (426, 191, 9)]:
        p.box(x, y - h, x + 2, y, "596963")
        p.dot(x + 1, y - h - 1, "ceb28c")
        p.line([(x, y - 2), (x + 2, y - 2)], "ac8d68")
    p.poly([(397, 143), (408, 140), (408, 154), (397, 157)], "b98c5a")
    p.label(398, 145, "修", 8, "524e45", True)
    for a, b, s in [
        ((438, 89), (483, 71), 6),
        ((485, 102), (561, 78), 10),
        ((33, 104), (114, 129), 8),
    ]:
        cord(p, a, b, s, "555955")
    # The stripped end apartment retains a warm wall and a bookcase.
    p.box(433, 96, 440, 101, "4f4e4a")
    p.line([(434, 99), (438, 99)], "b3906e")
    for x, y in [(435, 95), (437, 94), (439, 94)]:
        p.line([(x, y), (x, y + 3)], "b77f68")
    # Tram stop enamel totem, old concrete foot and split metal tie.
    p.poly([(526, 213), (538, 211), (543, 217), (526, 220)], "514f49")
    p.line([(532, 133), (532, 215)], "494e4c", 3)
    p.line([(533, 134), (533, 213)], "b89b75")
    p.poly(
        [(523, 119), (539, 117), (541, 120), (540, 147), (525, 150), (522, 147)],
        "454d48",
    )
    p.poly([(524, 120), (538, 119), (539, 146), (524, 148)], "b97c55")
    p.oval(526, 122, 536, 131, "dfc69b")
    p.label(527, 123, "6", 7, "704c44")
    p.label(526, 134, "窑", 9, "ecd3ab", True)
    p.line([(526, 146), (533, 145)], "dcc19a")
    # Slag fence behind the stop; collapsed section keeps the horizon irregular.
    for x, y, h in [
        (470, 201, 14),
        (489, 204, 17),
        (508, 207, 15),
        (548, 211, 23),
        (570, 214, 26),
    ]:
        p.line([(x, y), (x + 2, y - h)], "5b5951", 2)
    cord(p, (470, 188), (509, 193), 4, "8e7862")
    cord(p, (508, 194), (571, 189), 11, "776c5d")


def clinker(p):
    r = random.Random(410)
    # Sleeper ends emerging from the ash, iron chairs and chipped ballast.
    for j in range(14):
        t = (j / 14) ** 0.72
        y = 309 - 116 * t
        l = 34 + 216 * t
        rr = 109 + 156 * t
        p.poly([(l - 8, y + 1), (rr, y - 4), (rr + 4, y - 1), (l - 7, y + 5)], "5c5148")
        p.line([(l - 6, y + 1), (rr - 1, y - 4)], "978167")
        if j % 3:
            p.line([(l + 10, y - 1), (l + 15, y - 1)], "605e54", 2)
    for cx, cy, sz in [
        (16, 278, 25),
        (123, 249, 12),
        (379, 240, 17),
        (469, 280, 34),
        (542, 245, 25),
        (294, 298, 12),
        (14, 183, 9),
        (412, 219, 9),
        (201, 227, 7),
        (350, 208, 5),
    ]:
        for _ in range(15):
            x = cx + r.gauss(0, sz * 0.62)
            y = cy + r.gauss(0, sz * 0.17)
            s = r.uniform(0.12, 0.54) * sz
            p.poly(
                [
                    (x - s, y + 2),
                    (x - s * 0.57, y - s * 0.35),
                    (x + s * 0.26, y - s * 0.5),
                    (x + s * 0.7, y - s * 0.2),
                    (x + s, y),
                    (x + s * 0.69, y + 2),
                ],
                r.choice(["454846", "4f4c46", "575149"]),
            )
            p.poly(
                [
                    (x - s * 0.88, y),
                    (x - s * 0.49, y - s * 0.4),
                    (x + s * 0.27, y - s * 0.52),
                    (x + s * 0.51, y - s * 0.27),
                    (x + s * 0.04, y - s * 0.29),
                ],
                r.choice(["7c7361", "8b7963", "9c846c"]),
            )
    # A fallen inspection plate, half buried. Raised skid diamonds and snapped bolts.
    q = [(315, 282), (353, 270), (378, 274), (340, 290)]
    p.poly(q, "534f48")
    p.line(q[:3], "a38c71", 2)
    for i in range(8):
        for k in range(3):
            x = 321 + i * 4.6 + k * 5
            y = 282 - i * 1.5 + k * 1.5
            p.line([(x, y), (x + 2, y - 1)], "81725e")
    for x, y in [(319, 282), (340, 286), (353, 272), (372, 275)]:
        p.dot(x, y, "b49b77")
    # Left edge: a bright snapped white insulator lying in the ash, with its core exposed.
    for i in range(4):
        x = 47 + i * 4
        y = 270 - i
        p.oval(x, y - 3, x + 5, y + 4, "6b685e")
        p.line([(x + 1, y - 3), (x + 3, y - 3), (x + 5, y + 1)], "c2b69b")


def foundry_air():
    # Coal seam smoke. Sample a continuous density field through fifteen depths;
    # two rising billow trains shear as they broaden. The upper right edges see the sun.
    h, w = 147, 117
    y, x = np.mgrid[:h, :w]
    lift = (h - y) / h
    radius = 2.7 + 29 * lift**0.82
    atlas = Image.new("RGBA", (w * 8, h * 5))
    for f in range(40):
        a = math.tau * f / 40
        flow = lift * 16 - a
        centre = (
            24
            + 45 * lift**1.35
            + (3 + 4 * lift) * np.sin(8 * lift - a)
            + 4 * lift * np.sin(17 * lift - 2 * a)
        )
        u = (x - centre) / radius
        total = np.zeros_like(u)
        light = np.zeros((h, w, 3))
        remain = np.ones_like(u)
        for z in np.linspace(-1, 1, 15):
            roll = np.sin(flow + 2.6 * u + z * 1.7)
            knot = np.sin(1.7 * flow + 0.72 * a + u * 4.2 - z * 2)
            # Even angular harmonics return to the same state at the loop seam.
            small = np.sin(lift * 39 - 3 * a + 7 * u + z * 7) * np.cos(
                lift * 23 - 2 * a - u * 5 - z * 3
            )
            density = (
                1
                - (u * 0.93 + 0.18 * roll + 0.14 * knot) ** 2
                - (z * 1.05 + 0.15 * np.sin(flow - u * 2)) ** 2
                + 0.30 * roll
                + 0.15 * small
                - 0.27
            )
            thickness = np.clip(density * 1.8, 0, 1) ** 1.1
            depth = np.roll(thickness, (-2, 3), axis=(0, 1))
            value = np.clip(
                0.45
                + 0.38 * (thickness - depth) * 2
                + 0.14 * u
                + 0.11 * small
                - 0.26 * depth,
                0,
                1,
            )
            cols = np.array(
                [
                    rgb(c)
                    for c in [
                        "454753",
                        "565257",
                        "695c60",
                        "836f6c",
                        "9e8276",
                        "c3a084",
                        "dbb48d",
                    ]
                ]
            )
            idx = np.round(value * 18) / 18 * 5.999
            i = idx.astype(int)
            v = (idx - i)[:, :, None]
            tone = cols[i] * (1 - v) + cols[i + 1] * v
            # Top diffuses into the cloud deck. At the base ash is backlit and dusty.
            weight = (
                thickness * 0.19 * np.clip(y / 25, 0, 1) * np.clip((148 - y) / 6, 0, 1)
            )
            light += tone * weight[:, :, None] * remain[:, :, None]
            remain *= 1 - weight
        alpha = (1 - remain) * np.clip(0.68 + 0.32 * lift, 0, 1)
        channel = light / np.maximum(0.0001, 1 - remain)[:, :, None]
        img = np.dstack(
            (
                np.clip(np.round(channel / 3) * 3, 0, 255),
                np.round(alpha * 25) / 25 * 255,
            )
        ).astype("uint8")
        img[img[:, :, 3] == 0] = 0
        atlas.paste(Image.fromarray(img), ((f % 8) * w, (f // 8) * h))
    atlas.save(OUT / "street-plume.png", optimize=True)


def broken_rim(p):
    # The rim is hollow. Broken vertical ribs end at different heights under a severed catwalk.
    p.poly(
        [
            (300, 35),
            (316, 33),
            (343, 33),
            (355, 35),
            (357, 37),
            (340, 39),
            (310, 39),
            (302, 38),
        ],
        "4b5050",
    )
    p.line([(301, 35), (316, 34), (343, 34), (354, 35)], "c9b196")
    p.line([(300, 38), (310, 40), (339, 40), (357, 38)], "e0bd91", 2)
    for x in [301, 305, 309, 319, 331, 343, 349, 355]:
        p.line([(x, 36), (x, 33 if x % 2 else 32)], "766d61")
    p.line([(308, 32), (322, 32), (344, 31), (351, 32)], "a9947b")
    # Climbing cage cuts through the warm side of the tower. Crossbars widen at the base.
    coords = [(340, 40), (337, 58), (336, 79), (339, 104), (345, 129), (353, 148)]
    p.line(coords, "645f59")
    p.line([(x + 2, y) for x, y in coords], "c4a07b")
    for n in range(len(coords) - 1):
        x, y = coords[n]
        x1, y1 = coords[n + 1]
        for k in np.arange(0.15, 1, 0.24):
            xx = x + (x1 - x) * k
            yy = y + (y1 - y) * k
            p.line([(xx, yy), (xx + 2, yy)], "a18a72")
    # Whitewashed type was applied on the east bay before the shell fractured.
    p.label(311, 85, "04", 13, "bdab91")
    for x, y in [(315, 92), (321, 88), (324, 93), (318, 96)]:
        p.line([(x, y), (x + 3, y)], "a68c73")
    p.line([(313, 103), (332, 102)], "b79a7e")
    p.poly(
        [
            (259, 155),
            (269, 143),
            (274, 146),
            (281, 137),
            (291, 139),
            (286, 148),
            (290, 151),
            (278, 158),
        ],
        "7d6e64",
    )
    p.line([(262, 154), (272, 145), (274, 148), (282, 139)], "b39a80")


def fallen_gable(p):
    # Foreground top floor has peeled off its columns. The underside, one exposed
    # room, steel reinforcement, and loose brick have separate surfaces.
    p.poly(
        [
            (476, 31),
            (486, 22),
            (490, 23),
            (496, 17),
            (501, 19),
            (509, 10),
            (516, 12),
            (522, 5),
            (530, 6),
            (534, 0),
            (575, 0),
            (575, 11),
            (561, 14),
            (552, 12),
            (539, 22),
            (528, 17),
            (523, 22),
            (512, 21),
            (505, 29),
            (495, 29),
            (491, 35),
        ],
        "45454a",
    )
    p.poly([(508, 17), (522, 9), (527, 12), (525, 24), (517, 29), (510, 28)], "9b7464")
    p.poly([(539, 7), (559, 0), (561, 9), (545, 16), (539, 15)], "716f65")
    p.line([(512, 22), (520, 19), (521, 11)], "d49a75", 2)
    p.poly(
        [
            (478, 34),
            (486, 32),
            (493, 33),
            (501, 28),
            (507, 29),
            (518, 24),
            (530, 20),
            (529, 26),
            (517, 30),
            (506, 32),
            (501, 35),
            (488, 36),
        ],
        "655951",
    )
    p.line(
        [(478, 33), (487, 31), (492, 33), (501, 28), (507, 28), (519, 23)], "d0a984", 2
    )
    for a, b in [
        ((479, 33), (468, 44)),
        ((488, 35), (485, 45)),
        ((500, 30), (496, 41)),
        ((522, 24), (520, 33)),
    ]:
        p.line([a, (b[0] - 2, b[1] - 3), b], "665245")
    for i in range(16):
        x = 490 + i * 5 + R.randrange(-2, 3)
        y = round(30 - (x - 490) * 0.43)
        p.line([(x, y), (x - 1, y - 5 - i % 6), (x + 2, y - 8 - i % 6)], "715e4e")
    # Chipped projecting balcony with the remains of a red corridor wall.
    p.poly(
        [
            (558, 66),
            (574, 61),
            (578, 64),
            (576, 74),
            (562, 75),
            (559, 80),
            (550, 78),
            (541, 82),
            (542, 75),
        ],
        "714f47",
    )
    p.line([(541, 75), (561, 69), (571, 64)], "cc9773", 2)
    p.line([(543, 83), (549, 78), (558, 81), (568, 75)], "574942", 2)
    p.line([(556, 74), (550, 94), (546, 99)], "65554e")
    p.line([(568, 75), (566, 89), (560, 93)], "62534a")
    # Base of the shear cone at the foot of the collapsed facade.
    rr = random.Random(3121)
    for i in range(44):
        x = rr.uniform(483, 577)
        y = 201 + (x - 493) * 0.17 + rr.uniform(0, 8)
        s = rr.uniform(1, 8)
        p.poly(
            [
                (x - s, y),
                (x - 2, y - s * 0.6),
                (x + s * 0.25, y - s * 0.79),
                (x + s, y - 1),
                (x + s * 0.7, y + 1),
            ],
            rr.choice(["675d53", "83715d", "896855"]),
        )
        p.line(
            [(x - s * 0.8, y - 1), (x - 1, y - s * 0.65), (x + s * 0.25, y - s * 0.72)],
            rr.choice(["b19778", "c69b75"]),
        )


def cast_light(p):
    # Two buildings stop the low sun. A lane of warm reflected light continues
    # through the forecourt; shaded concrete picks up the blue iron of the sky.
    raw = np.array(p.im)
    yy, xx = np.mgrid[:H, :W]
    shadow = Image.new("L", (W, H))
    dr = ImageDraw.Draw(shadow)
    dr.polygon(
        [
            (-1, 21),
            (19, 45),
            (82, 72),
            (150, 100),
            (181, 124),
            (187, 155),
            (153, 162),
            (115, 180),
            (79, 197),
            (0, 214),
        ],
        fill=158,
    )
    # Shadow from the projecting balconies zigzags across the near ground.
    dr.polygon(
        [
            (578, 178),
            (578, 325),
            (183, 325),
            (231, 299),
            (241, 299),
            (262, 282),
            (270, 283),
            (313, 255),
            (326, 255),
            (353, 237),
            (366, 237),
            (394, 218),
            (429, 213),
            (453, 198),
            (487, 197),
        ],
        fill=200,
    )
    dr.polygon(
        [
            (-1, 256),
            (63, 238),
            (82, 239),
            (103, 231),
            (121, 230),
            (64, 263),
            (63, 269),
            (21, 292),
            (-1, 301),
        ],
        fill=171,
    )
    mask = np.array(shadow) / 255
    # Leeward side of the apartment block; protect the glint of broken windows.
    mask = np.maximum(mask, np.clip((xx - 413) / 130, 0, 1) * 0.40 * (yy < 196))
    arr = raw[:, :, :3].astype(float)
    lum = arr.mean(2) / 255
    charcoal = np.array([0.57, 0.70, 0.77])
    amber = np.array([1.08, 1.01, 0.92])
    direct = 1 - mask[:, :, None] * (0.94 + 0.06 * (1 - lum[:, :, None]))
    arr = arr * (charcoal + (amber - charcoal) * direct)
    shade = np.clip((0.55 - lum) * 1.75, 0, 0.75)
    arr -= shade[:, :, None] * np.array([16, 7, 1])
    raw[:, :, :3] = np.clip(np.round(arr / 2) * 2, 0, 255)
    raw[raw[:, :, 3] == 0] = 0
    p.im = Image.fromarray(raw)


def firebreak(p):
    # Old service poplar sawed back after a fire. Paint tapered limbs in three
    # faces and leave generous gaps for the arcade and sky to show through.
    r = random.Random(72)

    def limb(path, shade=True):
        left = []
        right = []
        for i, (x, y, w) in enumerate(path):
            a = path[max(i - 1, 0)]
            b = path[min(i + 1, len(path) - 1)]
            dx = b[0] - a[0]
            dy = b[1] - a[1]
            norm = max(1, math.hypot(dx, dy))
            nx = -dy / norm
            ny = dx / norm
            left.append((x + nx * w, y + ny * w))
            right.append((x - nx * w, y - ny * w))
        p.poly(left + right[::-1], "363c39" if shade else "575448")
        if path[0][2] > 2:
            p.poly(
                left
                + [
                    (x * 0.7 + u * 0.3, y * 0.7 + v * 0.3)
                    for (x, y), (u, v) in zip(left, right)
                ][::-1],
                "84755c",
            )
            p.line(left, "ab916c")
            for j in range(len(path) - 1):
                x, y, w = path[j]
                u, v, e = path[j + 1]
                for k in range(int(max(abs(y - v), abs(x - u)) * 0.24)):
                    t = r.random()
                    xx = x * (1 - t) + u * t
                    yy = y * (1 - t) + v * t
                    rad = w * (1 - t) + e * t
                    xx += r.uniform(-0.66, 0.60) * rad
                    d = r.choice([2, 3, 5, 8])
                    p.line(
                        [
                            (xx, yy),
                            (xx + (u - x) * 0.05 + 0.4, yy - d),
                            (xx + 1, yy - d - 1),
                        ],
                        r.choice(["4b4b3e", "6a604c", "77705b", "a29979"]),
                    )

    limb(
        [
            (573, 312, 10),
            (565, 287, 10),
            (561, 263, 8),
            (565, 232, 7),
            (553, 206, 6),
            (555, 179, 5),
            (547, 160, 4),
            (550, 143, 3),
            (543, 126, 2),
            (545, 115, 1),
        ]
    )
    limb(
        [
            (560, 256, 6),
            (554, 240, 5),
            (537, 230, 4),
            (527, 213, 3),
            (513, 211, 2),
            (504, 201, 1),
        ]
    )
    limb([(554, 207, 4), (568, 195, 4), (575, 181, 3), (583, 177, 2)])
    limb([(556, 184, 4), (541, 174, 3), (537, 159, 2), (530, 155, 1)])
    limb([(540, 174, 2), (532, 172, 1), (529, 168, 0.6)])
    limb([(547, 159, 2), (537, 148, 1.5), (533, 135, 0.8)])
    limb([(550, 146, 2), (556, 136, 1), (557, 125, 0.6)])
    limb([(527, 214, 2), (529, 205, 1), (527, 197, 0.55)])
    limb([(514, 211, 1.5), (508, 215, 0.7), (498, 214, 0.5)])
    for pts in [
        [(544, 117), (544, 109), (542, 107)],
        [(534, 137), (534, 129), (530, 126)],
        [(558, 125), (557, 120), (560, 114)],
    ]:
        p.line(pts, "58574c")
    for i in range(13):
        x = 569 + r.randrange(-8, 8)
        y = 303 + r.randrange(-4, 7)
        p.poly(
            [
                (x, y - 3),
                (x + r.randrange(3, 10), y),
                (x + r.randrange(8, 18), y + 1),
                (x + 3, y + 2),
            ],
            "4c4b3e",
        )
    # Firebricks trapped in the exposed roots; old limewash still clings to the bark.
    for x, y, w in [(554, 299, 8), (567, 303, 10), (550, 304, 7), (574, 294, 8)]:
        p.poly(
            [
                (x - w, y),
                (x - 2, y - 4),
                (x + w, y - 3),
                (x + w - 1, y + 1),
                (x - 4, y + 3),
            ],
            "795c4b",
        )
        p.line([(x - w + 1, y), (x - 3, y - 4), (x + w - 1, y - 3)], "a77b5e")
    for x, y in [
        (566, 278),
        (565, 280),
        (567, 283),
        (562, 256),
        (561, 259),
        (564, 260),
    ]:
        p.line([(x, y), (x + 3, y - 1)], "b9ac8a")
    p.save("street-snag")


def build():
    paint_sky()
    landscape()
    foundry_air()
    p = Plate()
    approach(p)
    clinker(p)
    ruins(p)
    habitations(p)
    fallen_gable(p)
    viaduct(p)
    entrance(p)
    # Snapped traction mast with ceramic insulators, old telephone and two sagging catenaries.
    p.poly([(194, 173), (197, 170), (192, 90), (189, 87)], "625e55")
    p.line([(192, 93), (197, 168)], "b29b77")
    p.line([(181, 102), (208, 97)], "756756", 2)
    for x, y in [(184, 100), (201, 97)]:
        p.line([(x, y), (x, y - 5)], "6e6f62", 2)
        p.line([(x - 1, y - 3), (x + 2, y - 3)], "c3bda0")
    cord(p, (-3, 65), (185, 96), 12, "65615c")
    cord(p, (202, 93), (438, 61), 16, "756a61")
    cord(p, (193, 104), (420, 122), 13, "72665d")
    weather_material(p, 293)
    cast_light(p)
    p.save("street-block")
    p = Plate()
    furrows(p)
    weather_material(p, 134)
    p.save("street-sand")
    firebreak(Plate())


if __name__ == "__main__":
    build()
