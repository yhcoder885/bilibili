"""Integer-pixel brushes for the West Branch environment paintings."""

from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 512, 288
OUT = Path(__file__).resolve().parents[2] / "assets" / "paint"
TAU = math.tau


def pts(coords):
    return [(round(x), round(y)) for x, y in coords]


def color(value):
    return (
        "#" + value if isinstance(value, str) and not value.startswith("#") else value
    )


def mix(a, b, k):
    aa = bytes.fromhex(a.lstrip("#"))
    bb = bytes.fromhex(b.lstrip("#"))
    return bytes(round(x + (y - x) * k) for x, y in zip(aa, bb)).hex()


def arc(x, y, rx, ry, start=0, end=360, n=80):
    return [
        (
            x + rx * math.cos(math.radians(start + (end - start) * i / n)),
            y + ry * math.sin(math.radians(start + (end - start) * i / n)),
        )
        for i in range(n + 1)
    ]


def curve(a, b, c, d, steps=28):
    return [
        tuple(
            (1 - t) ** 3 * a[j]
            + 3 * (1 - t) ** 2 * t * b[j]
            + 3 * (1 - t) * t * t * c[j]
            + t**3 * d[j]
            for j in (0, 1)
        )
        for t in np.linspace(0, 1, steps)
    ]


def cable(p, a, b, sag, col, width=1):
    p.line(
        [
            (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * sag * t * (1 - t))
            for t in np.linspace(0, 1, 60)
        ],
        col,
        width,
    )


def quad(q, u, v):
    a, b, c, d = q
    return tuple(
        (1 - v) * ((1 - u) * a[i] + u * b[i]) + v * ((1 - u) * d[i] + u * c[i])
        for i in (0, 1)
    )


class Paint:
    def __init__(self, size=(W, H), base=None):
        self.im = Image.new("RGBA", size, color(base) if base else (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def poly(self, coords, c):
        self.d.polygon(pts(coords), fill=color(c))

    def line(self, coords, c, w=1):
        self.d.line(pts(coords), fill=color(c), width=w, joint="curve")

    def rect(self, box, c):
        a, b, x, y = map(round, box)
        self.d.rectangle((min(a, x), min(b, y), max(a, x), max(b, y)), fill=color(c))

    def oval(self, box, c):
        a, b, x, y = map(round, box)
        self.d.ellipse((min(a, x), min(b, y), max(a, x), max(b, y)), fill=color(c))

    def dot(self, x, y, c):
        self.d.point((round(x), round(y)), fill=color(c))

    def q(self, plane, u0, v0, u1, v1, c):
        self.poly(
            [quad(plane, u, v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], c
        )

    def label(self, x, y, value, size, c, chinese=False):
        if chinese:
            path = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
        else:
            path = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"
        font = ImageFont.truetype(path, size, index=2 if chinese else 0)
        bb = font.getbbox(value)
        mask = Image.new("L", (max(1, bb[2] - bb[0]), max(1, bb[3] - bb[1])))
        dr = ImageDraw.Draw(mask)
        dr.text((-bb[0], -bb[1]), value, font=font, fill=255)
        self.im.paste(
            color(c),
            (round(x), round(y), round(x) + mask.width, round(y) + mask.height),
            mask.point(lambda n: 255 if n > 104 else 0),
        )

    def layer(self, other):
        self.im.alpha_composite(other.im)

    def save(self, name):
        OUT.mkdir(exist_ok=True, parents=True)
        self.im.save(OUT / (name + ".png"), optimize=True)

    def shaded_tube(self, path, width, colors):
        self.line(path, colors[0], width)
        self.line(
            [(x - 1, y - 1) for x, y in path], colors[1], max(1, round(width * 0.81))
        )
        self.line(
            [(x - width * 0.09, y - width * 0.15) for x, y in path],
            colors[2],
            max(1, round(width * 0.46)),
        )
        self.line(
            [(x - width * 0.13, y - width * 0.27) for x, y in path],
            colors[3],
            max(1, round(width * 0.13)),
        )


def reeds(p, x, y, height, seed, colors):
    r = random.Random(seed)
    for i in range(max(5, round(height * 0.66))):
        h = r.uniform(0.28, 1) * height
        side = r.uniform(-0.66, 0.67) * h
        start = x + r.uniform(-0.20, 0.19) * height
        shape = curve(
            (start, y),
            (start + side * 0.19, y - h * 0.35),
            (start + side * 0.65, y - h * 1.1),
            (start + side, y - h * 0.83),
            10,
        )
        p.line(shape, r.choice(colors))
        if h > 18 and i % 4 == 0:
            tx, ty = shape[-1]
            p.line([(tx, ty), (tx + side * 0.11, ty - 3)], colors[-1], 2)


def fern(p, x, y, length, lean, colors):
    frond = curve(
        (x, y),
        (x + lean * 0.12, y - length * 0.62),
        (x + lean * 0.71, y - length),
        (x + lean, y - length * 0.83),
        18,
    )
    p.line(frond, colors[1])
    for i, (a, b) in enumerate(frond[2:-1]):
        frac = (i + 2) / 18
        blade = length * 0.19 * math.sin(frac * math.pi) ** 0.7
        for sign in [-1, 1]:
            end = (a + blade * sign + lean * 0.06, b - blade * 0.5 - 1)
            p.poly(
                [(a, b), end, (a + blade * sign * 0.5, b + 0.6)],
                colors[(i + int(sign > 0)) % len(colors)],
            )


def bollard(p, x, y, s):
    def box(a, b, c, d):
        return (x + a * s, y + b * s, x + c * s, y + d * s)

    p.oval(box(-9, -2, 9, 2), "2a2930")
    p.rect(box(-5, -12, 5, -1), "374244")
    p.rect(box(-4, -11, -2, -2), "766451")
    p.oval(box(-8, -15, 8, -9), "282d36")
    p.oval(box(-8, -16, 8, -12), "b57654")
    p.line([(x - 6 * s, y - 15 * s), (x + 3 * s, y - 15 * s)], "efd29a")


def ring(p, x, y, rx, ry):
    for w, c in [(4, "663c3b"), (2, "d16a47")]:
        p.line(arc(x, y, rx, ry), c, w)
    for a in (35, 133, 225, 310):
        p.line(arc(x, y, rx, ry, a, a + 26, 5), "edd3a5", 2)


def grain_field(w, h, sx, sy, seed):
    rng = np.random.default_rng(seed)
    tiles = rng.integers(0, 255, (h // sy + 2, w // sx + 2), dtype="uint8")
    return (
        np.asarray(
            Image.fromarray(tiles).resize((w, h), Image.Resampling.BICUBIC)
        ).astype(float)
        / 255
    )


def finish(p, material):
    """Local pigment and light for the authored surfaces; preserve transparent silhouettes."""
    raw = np.array(p.im)
    h, w = raw.shape[:2]
    y, x = np.mgrid[:h, :w]
    uv = raw[:, :, :3].astype(float)
    luminance = np.mean(uv, axis=2) / 255
    broad = grain_field(w, h, 27, 13, 32)
    if material == "river":
        return p
    if material == "ship":
        illum = (
            0.82 + 0.17 * np.cos((x - 199) / 197) - 0.14 * np.clip((y - 144) / 70, 0, 1)
        )
        patina = (
            grain_field(w, h, 8, 4, 198) * 0.65 + grain_field(w, h, 3, 11, 50) * 0.35
        )
        pigment = np.clip((patina - 0.68) * 32, 0, 8)
        light = [1.12, 1.035, 0.94]
        shadow = [0.54, 0.72, 0.86]
    elif material == "timber":
        illum = 0.52 + 0.23 * np.sin((x + y * 0.13) * 0.09) + 0.14 * np.cos(y * 0.037)
        patina = grain_field(w, h, 3, 21, 64)
        pigment = np.clip((patina - 0.60) * 23, 0, 7)
        light = [1.12, 1.03, 0.90]
        shadow = [0.49, 0.70, 0.78]
    elif material == "quay":
        # The shed casts a long diagonal shadow; the boat shades the right quay.
        edge = 129 + (y - 207) * 1.15
        illum = (
            0.89
            - 0.50 * np.clip((edge - x) / 8, 0, 1)
            - 0.21 * np.clip((x - 292) / 39, 0, 1)
        )
        patina = (
            grain_field(w, h, 17, 3, 816) * 0.64 + grain_field(w, h, 5, 3, 128) * 0.36
        )
        pigment = np.clip((patina - 0.52) * 32, 0, 9)
        light = [1.16, 1.03, 0.94]
        shadow = [0.54, 0.66, 0.82]
    elif material == "bridge":
        # Slanted sash shadows cross the dashboard and continue over the chart.
        t = x - y * 0.77
        shafts = np.maximum.reduce(
            [
                np.clip((b - abs(t - a)) / 5, 0, 1)
                for a, b in [(42, 46), (191, 43), (342, 48)]
            ]
        )
        illum = (0.46 + 0.52 * shafts) * (0.86 + 0.14 * np.clip((y - 31) / 77, 0, 1))
        patina = grain_field(w, h, 16, 4, 31) * 0.7 + grain_field(w, h, 7, 7, 271) * 0.3
        pigment = np.clip((patina - 0.61) * 27, 0, 8)
        light = [1.23, 1.055, 0.88]
        shadow = [0.48, 0.69, 0.78]
    else:
        # Daylight through clerestory mullions: concentrated gold-green on one
        # face, blue bounce from the sump on the lower faces.
        t = x - y * 1.25
        shafts = np.maximum.reduce(
            [
                np.clip((b - abs(t - a)) / 8, 0, 1)
                for a, b in [(-121, 31), (-46, 18), (17, 26), (103, 24), (175, 18)]
            ]
        )
        illum = 0.38 + 0.53 * shafts + 0.16 * np.clip(1 - y / 168, 0, 1)
        patina = (
            grain_field(w, h, 7, 19, 55) * 0.58 + grain_field(w, h, 16, 6, 47) * 0.42
        )
        pigment = np.clip((patina - 0.57) * 42, 0, 12)
        light = [1.22, 1.15, 0.91]
        shadow = [0.44, 0.73, 0.81]
    illum = np.clip(illum + (broad - 0.5) * 0.13, 0, 1)
    factor = np.array(shadow) + (np.array(light) - np.array(shadow)) * illum[:, :, None]
    response = uv * factor + (broad[:, :, None] - 0.5) * 6 - pigment[:, :, None]
    # The deepest recesses stay cool. High points carry a little warm reflected light.
    response += (np.clip((luminance - 0.48) * 2, 0, 1) * illum * 12)[
        :, :, None
    ] * np.array([1, 0.72, 0.38])
    response -= np.maximum(0, 0.42 - luminance)[:, :, None] * 24
    raw[:, :, :3] = np.clip(np.round(response / 3) * 3, 0, 255).astype("uint8")
    p.im.paste(Image.fromarray(raw))
    return p
