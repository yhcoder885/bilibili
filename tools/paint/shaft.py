"""Paint the underground draft hall and its moving equipment at game resolution."""

from math import cos, sin, pi, sqrt
from pathlib import Path
import random
from PIL import Image, ImageDraw

WIDTH, HEIGHT = 576, 324
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art"
OUT.mkdir(exist_ok=True)
rng = random.Random(7280067)
TAU = 2 * pi


def mix(a, b, amount):
    a = bytes.fromhex(a.lstrip("#")) if isinstance(a, str) else a
    b = bytes.fromhex(b.lstrip("#")) if isinstance(b, str) else b
    return tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


class Paint:
    def __init__(self, size=(WIDTH, HEIGHT), color=None):
        self.im = Image.new("RGBA", size, color or (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def poly(self, points, color):
        self.d.polygon([(round(x), round(y)) for x, y in points], fill=color)

    def line(self, points, color, thickness=1):
        self.d.line(
            [(round(x), round(y)) for x, y in points], fill=color, width=thickness
        )

    def box(self, box, color):
        self.d.rectangle(tuple(round(v) for v in box), fill=color)

    def oval(self, x, y, rx, ry, color):
        self.d.ellipse(
            (round(x - rx), round(y - ry), round(x + rx), round(y + ry)), fill=color
        )

    def ring(self, x, y, rx, ry, color, width=1, arc=(0, 360)):
        self.d.arc(
            (round(x - rx), round(y - ry), round(x + rx), round(y + ry)),
            *arc,
            fill=color,
            width=width,
        )

    def save(self, name):
        self.im.save(OUT / ("shaft-" + name + ".png"), optimize=True)


def bolt(p, x, y, light="#9c9680", shade="#202b31"):
    p.box((x - 1, y - 1, x + 1, y + 1), shade)
    p.line([(x - 1, y - 1), (x, y - 1)], light)


def tube(p, points, size, colors):
    """Rolled metal with a narrow upper-left reflection, following the pipe."""
    p.line(points, colors[0], size)
    p.line([(x - 1, y - 1) for x, y in points], colors[1], max(1, size - 3))
    p.line([(x - 2, y - 2) for x, y in points], colors[2], max(1, size // 3))
    if len(colors) > 3:
        p.line([(x - 3, y - 3) for x, y in points], colors[3])


DIGITS = {
    "0": ["1111", "1001", "1001", "1001", "1001", "1001", "1111"],
    "2": ["1111", "0001", "0001", "1111", "1000", "1000", "1111"],
    "3": ["1111", "0001", "0001", "0111", "0001", "0001", "1111"],
    "4": ["1001", "1001", "1001", "1111", "0001", "0001", "0001"],
    "7": ["1111", "0001", "0010", "0010", "0100", "0100", "0100"],
    "V": ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
    "N": ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
    "F": ["1111", "1000", "1000", "1110", "1000", "1000", "1000"],
    "A": ["0110", "1001", "1001", "1111", "1001", "1001", "1001"],
    "-": ["000", "000", "000", "111", "000", "000", "000"],
}


def stencil(p, x, y, value, scale, color):
    for letter in value:
        dots = DIGITS[letter]
        for j, row in enumerate(dots):
            for i, dot in enumerate(row):
                if dot == "1":
                    p.box(
                        (
                            x + i * scale,
                            y + j * scale,
                            x + (i + 1) * scale - 1,
                            y + (j + 1) * scale - 1,
                        ),
                        color,
                    )
        x += (len(dots[0]) + 1) * scale


bg = Paint(color="#182835")
p = bg
# A black brick vault, widening rapidly toward the camera.
p.poly([(0, 0), (576, 0), (576, 64), (498, 91), (152, 66), (0, 117)], "#293437")
p.poly([(0, 25), (87, 41), (163, 63), (152, 76), (0, 106)], "#383939")
p.poly([(152, 64), (498, 74), (503, 233), (138, 219)], "#303c42")
p.poly([(0, 94), (152, 63), (144, 222), (0, 294)], "#383d42")
p.poly([(499, 73), (575, 38), (575, 285), (496, 229)], "#233842")


# Bond courses follow each wall plane. A small group of bricks shares each tide mark.
def brick_plane(quad, rows, cols, palette):
    tl, tr, br, bl = quad

    def point(u, v):
        return (
            tl[0] * (1 - u) * (1 - v)
            + tr[0] * u * (1 - v)
            + br[0] * u * v
            + bl[0] * (1 - u) * v,
            tl[1] * (1 - u) * (1 - v)
            + tr[1] * u * (1 - v)
            + br[1] * u * v
            + bl[1] * (1 - u) * v,
        )

    for row in range(rows):
        v = row / rows
        for col in range(-1, cols):
            u = max(0, (col + (row % 2) * 0.5) / cols)
            end = min(1, (col + 1 + (row % 2) * 0.5) / cols)
            if end <= u:
                continue
            chunk = (
                sin((col + 1) * 1.6 + row * 0.29) + sin(col * 0.4 - row * 0.83)
            ) * 0.1
            light = rng.uniform(0.05, 0.8) + chunk
            if row / rows > 0.64:
                light += 0.12
            fill = mix(*palette[:2], max(0, min(1, light)))
            a, b, c, d = (
                point(u, v),
                point(end, v),
                point(end, (row + 1) / rows),
                point(u, (row + 1) / rows),
            )
            p.poly(
                [(a[0] + 1, a[1] + 1), b, (c[0], c[1] - 1), (d[0] + 1, d[1] - 1)], fill
            )
            if rng.random() < 0.4:
                f = rng.uniform(0.18, 0.7)
                p.line(
                    [
                        (a[0] + 1, a[1] + 1),
                        (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 1),
                    ],
                    mix(fill, palette[2], 0.3),
                )
            if rng.random() < 0.13:
                sx, sy = point((u + end) * 0.5, (row + 0.6) / rows)
                p.line([(sx - 2, sy), (sx + 3, sy + 1)], mix(fill, palette[0], 0.7))


brick_plane(
    [(0, 96), (153, 65), (145, 221), (0, 286)], 16, 7, ("#35383c", "#66605a", "#b49e75")
)
brick_plane(
    [(151, 65), (501, 76), (500, 232), (145, 221)],
    22,
    23,
    ("#364048", "#696061", "#b7957d"),
)
brick_plane(
    [(500, 75), (575, 40), (575, 281), (498, 231)],
    19,
    5,
    ("#2a3840", "#4d4f52", "#807468"),
)

# Glazed wainscot with missing tiles, crust on failed grout, and damp stains.
brick_plane(
    [(0, 198), (151, 162), (145, 221), (0, 286)],
    5,
    12,
    ("#34484e", "#788376", "#c3bb93"),
)
brick_plane(
    [(146, 166), (500, 177), (500, 231), (145, 221)],
    6,
    32,
    ("#3f5656", "#849287", "#c6c3a1"),
)
brick_plane(
    [(500, 178), (575, 181), (575, 281), (498, 231)],
    6,
    7,
    ("#30464c", "#586e6b", "#a0aa90"),
)
for y in (160, 164):
    p.line([(0, y + 34), (150, y), (499, y + 11), (575, y + 16)], "#232f36", 2)
    p.line([(0, y + 35), (150, y + 1), (499, y + 12), (575, y + 17)], "#8b8976")
for base in (19, 50, 139, 177, 376, 394, 480, 525, 554):
    x = base
    for k in range(8):
        x = base + rng.randint(-8, 8)
        y = rng.randint(84, 155)
        p.line(
            [(x, y), (x + 1, y + 6), (x, y + rng.randint(9, 31))],
            rng.choice(("#41474c", "#484d4e", "#45494a")),
        )
# Ceiling steel I-beams. Receding flanges catch the slit skylight.
for poly, col in [
    ([(0, 0), (575, 0), (575, 10), (484, 46), (149, 44), (0, 29)], "#172832"),
    (
        [
            (0, 0),
            (23, 0),
            (156, 58),
            (485, 66),
            (575, 26),
            (575, 40),
            (497, 80),
            (147, 71),
            (0, 48),
        ],
        "#101f29",
    ),
    (
        [
            (0, 37),
            (150, 60),
            (489, 68),
            (575, 31),
            (575, 35),
            (493, 74),
            (147, 66),
            (0, 43),
        ],
        "#5d5c55",
    ),
    (
        [
            (0, 44),
            (148, 67),
            (493, 75),
            (575, 36),
            (575, 42),
            (492, 81),
            (148, 73),
            (0, 51),
        ],
        "#293b40",
    ),
    ([(107, 0), (131, 0), (207, 58), (193, 64)], "#233640"),
    ([(125, 0), (138, 0), (213, 56), (204, 60)], "#605e56"),
    ([(361, 0), (386, 0), (362, 60), (349, 64)], "#192935"),
    ([(378, 0), (385, 0), (364, 63), (358, 65)], "#435056"),
    ([(575, 0), (575, 9), (486, 60), (472, 61)], "#485457"),
]:
    p.poly(poly, col)
for x in range(6, 570, 16):
    y = (
        round(46 + x * 0.16)
        if x < 148
        else round(69 + (x - 148) * 0.023)
        if x < 489
        else round(76 - (x - 489) * 0.45)
    )
    bolt(p, x, y, "#686b62", "#1a2730")
# Glassless roof slit. Perspective glazing bars break the amber light into blades.
slit = [(14, 10), (89, 24), (143, 42), (75, 31)]
p.poly([(0, 5), (90, 19), (155, 43), (143, 49), (58, 31), (0, 19)], "#111f28")
p.poly(slit, "#e0a662")
p.poly([(23, 12), (83, 23), (133, 39), (74, 28)], "#ffe0a0")
for x in range(26, 114, 12):
    yy = 10 + (x - 14) * 0.22
    p.line([(x, yy - 4), (x + 9, yy + 4)], "#373939", 3)
p.line([(14, 10), (89, 24), (143, 42)], "#b9895e")
# A utility trunk and its couplings along the high right wall.
tube(
    p,
    [(355, 87), (406, 88), (419, 78), (497, 80), (575, 48)],
    8,
    ("#182a34", "#47575a", "#777d70"),
)
for x, y in [
    (376, 87),
    (399, 88),
    (436, 78),
    (469, 79),
    (498, 79),
    (526, 68),
    (550, 58),
]:
    p.line([(x, y - 4), (x + 2, y + 4)], "#252f36", 3)
    p.line([(x - 1, y - 4), (x + 1, y + 3)], "#939485")

# Left stairwell recessed through an arch. Exposed throat glows amber at its upper landing.
p.poly(
    [
        (41, 249),
        (41, 156),
        (46, 141),
        (60, 125),
        (80, 115),
        (105, 113),
        (123, 123),
        (128, 139),
        (124, 216),
    ],
    "#29343a",
)
p.poly(
    [
        (49, 242),
        (49, 158),
        (54, 142),
        (67, 130),
        (82, 123),
        (102, 122),
        (113, 130),
        (119, 143),
        (116, 216),
    ],
    "#111f29",
)
p.poly(
    [
        (55, 228),
        (55, 156),
        (63, 141),
        (77, 132),
        (94, 131),
        (105, 139),
        (108, 149),
        (107, 204),
    ],
    "#695848",
)
p.poly(
    [
        (61, 200),
        (61, 155),
        (68, 144),
        (79, 137),
        (93, 136),
        (101, 141),
        (103, 148),
        (103, 189),
    ],
    "#b48454",
)
p.poly([(65, 181), (65, 156), (73, 145), (90, 140), (95, 142), (96, 176)], "#e6b66e")
p.poly([(76, 146), (90, 141), (93, 162), (76, 165)], "#f1cd87")
p.poly([(81, 148), (87, 147), (87, 162), (81, 163)], "#403c37")
for i in range(9):
    near = i / 9
    x = 68 - i * 3.1
    y = 170 + i * 6.8
    ex = 98 + i * 2.6
    ey = 165 + i * 4.7
    p.poly(
        [(x, y), (ex, ey), (ex, ey + 2 + near * 2), (x, y + 3 + near * 2)],
        mix("#ac9469", "#536569", near),
    )
    p.line([(x, y), (ex, ey)], mix("#dbc48a", "#99a18c", near))
    p.line([(x, y + 3 + near * 2), (ex, ey + 2 + near * 2)], "#353e42")
p.line(
    [(38, 242), (41, 158), (49, 140), (61, 128), (82, 117), (102, 117), (118, 128)],
    "#877e6c",
    2,
)
for segment in [
    [(48, 143), (54, 148)],
    [(58, 129), (64, 136)],
    [(75, 120), (79, 129)],
    [(93, 116), (93, 125)],
    [(108, 119), (103, 127)],
    [(120, 129), (113, 134)],
]:
    p.line(segment, "#3c4145", 2)
p.line([(108, 158), (115, 206), (126, 222)], "#202f35", 2)
p.line([(102, 162), (81, 176), (52, 203), (39, 218)], "#a29575", 2)
p.line([(52, 202), (53, 231)], "#374447", 2)
p.line([(81, 175), (81, 193)], "#41473e", 2)
# Small electrical distribution fittings by the stairs.
p.box((129, 133, 145, 157), "#1c2b32")
p.box((130, 132, 144, 154), "#576667")
p.line([(131, 133), (142, 133)], "#9b9e86")
for yy in (138, 140, 142, 144):
    p.line([(133, yy), (141, yy)], "#2e4248")
p.box((127, 156, 147, 160), "#383b37")
tube(
    p,
    [(135, 132), (135, 114), (140, 107), (140, 87)],
    3,
    ("#202e32", "#6d6b61", "#8b8876"),
)

# The broad fan casing, angled corner gussets and heavy annular copper-steel throat.
cx, cy = 298, 133
p.poly(
    [
        (217, 76),
        (230, 64),
        (334, 62),
        (374, 77),
        (391, 95),
        (391, 189),
        (372, 208),
        (228, 207),
        (212, 193),
        (212, 95),
    ],
    "#1e2b32",
)
p.poly(
    [
        (217, 91),
        (234, 70),
        (338, 67),
        (371, 77),
        (384, 94),
        (384, 185),
        (365, 201),
        (230, 201),
        (218, 188),
    ],
    "#505d5d",
)
p.poly(
    [(219, 92), (236, 72), (339, 70), (369, 79), (378, 90), (229, 85), (220, 107)],
    "#7b7e70",
)
p.poly(
    [
        (220, 94),
        (233, 82),
        (360, 79),
        (379, 92),
        (379, 178),
        (364, 194),
        (234, 196),
        (222, 186),
    ],
    "#3b5155",
)
for j in range(120):
    x = rng.randrange(221, 380)
    y = rng.randrange(83, 193)
    if ((x - 298) / 65) ** 2 + ((y - 133) / 62) ** 2 > 1:
        p.line(
            [(x, y), (min(378, x + rng.randrange(1, 7)), y + rng.choice((0, 0, 1)))],
            rng.choice(("#4e6261", "#586763", "#344b50")),
        )
p.poly([(218, 172), (230, 185), (230, 201), (218, 188)], "#817365")
p.poly([(359, 198), (378, 177), (378, 187), (367, 198)], "#857768")
for x, y, rx, ry, color in [
    (cx + 1, cy + 3, 77, 72, "#1a2b34"),
    (cx, cy, 76, 70, "#a09578"),
    (cx, cy + 1, 75, 69, "#3d4a49"),
    (cx, cy, 72, 67, "#716f60"),
    (cx, cy - 1, 70, 65, "#7c8579"),
    (cx, cy + 1, 69, 64, "#253e46"),
    (cx, cy + 1, 66, 61, "#496365"),
    (cx, cy, 64, 60, "#162b37"),
    (cx + 1, cy + 1, 61, 56, "#0e2935"),
]:
    p.oval(x, y, rx, ry, color)
for start, end, col, w in [
    (185, 271, "#c9b38e", 2),
    (220, 287, "#b6b59c", 1),
    (10, 89, "#2e4148", 3),
    (76, 156, "#60665e", 2),
    (273, 311, "#7b7c72", 2),
]:
    p.ring(cx, cy, 74, 68, col, w, (start, end))
for n in range(20):
    a = n * TAU / 20
    x = cx + 72 * cos(a)
    y = cy + 66 * sin(a)
    bolt(p, round(x), round(y), "#c5b698" if sin(a) < 0.2 else "#959682", "#233841")
for x, y in [
    (225, 92),
    (235, 78),
    (369, 88),
    (377, 101),
    (376, 180),
    (231, 190),
    (362, 190),
]:
    bolt(p, x, y)
# Duct ribs deep behind the passive intake.
for n in range(16):
    a = n * TAU / 16
    p.line(
        [(cx + 22 * cos(a), cy + 19 * sin(a)), (cx + 61 * cos(a), cy + 56 * sin(a))],
        "#1b3844",
        2,
    )
p.ring(cx, cy, 58, 53, "#2f4c51", 2)
# Steel installation number, plus faded line lettering.
stencil(p, 160, 100, "03", 3, "#a29276")
p.line([(160, 126), (192, 126)], "#706d61")
for x, w in [(160, 4), (166, 2), (170, 5), (178, 2), (183, 6)]:
    p.line([(x, 130), (x + w, 130)], "#939182")
# Central impeller footings and plenum below it.
p.poly([(234, 196), (246, 196), (245, 214), (233, 215)], "#293f47")
p.poly([(343, 196), (359, 194), (364, 217), (347, 217)], "#253b43")
p.poly([(232, 212), (246, 211), (249, 215), (231, 217)], "#8a8977")
p.poly([(347, 214), (363, 213), (367, 218), (347, 220)], "#707e76")
p.box((253, 201, 336, 217), "#213944")
for x in range(257, 334, 5):
    p.poly([(x, 202), (x + 2, 201), (x + 1, 214), (x - 1, 215)], "#5e7270")

# Refuge portal; interior stays behind the lifting door.
p.poly(
    [(409, 132), (424, 118), (472, 119), (486, 133), (487, 233), (408, 234)], "#26383e"
)
p.poly(
    [(413, 132), (425, 122), (472, 123), (482, 135), (481, 229), (412, 231)], "#827962"
)
p.poly(
    [(419, 138), (427, 131), (469, 131), (476, 139), (476, 225), (417, 226)], "#152a35"
)
p.poly(
    [(424, 142), (430, 135), (466, 135), (472, 142), (472, 222), (423, 222)], "#6a5b49"
)
p.poly(
    [(425, 143), (431, 136), (466, 136), (470, 141), (470, 222), (425, 222)], "#9b8056"
)
p.poly([(427, 145), (440, 151), (440, 197), (426, 220)], "#735c48")
p.poly([(466, 139), (454, 152), (454, 197), (468, 219)], "#564e42")
p.box((440, 151, 454, 198), "#c8a56f")
p.box((444, 160, 452, 194), "#e5c38b")
p.box((448, 164, 450, 192), "#9c8c65")
p.poly([(425, 222), (441, 196), (454, 196), (470, 222)], "#c0a773")
for j in range(4):
    y = 203 + j * 5
    p.line([(436 - j * 3, y), (460 + j * 2, y)], "#817960")
for x in (430, 434, 461, 465):
    p.line([(x, 155), (x, 204)], "#897259")
# Cot frames, rolled blankets and a shaded inspection lamp inside the sleeping bay.
for yy in (166, 184):
    p.poly([(455, yy + 5), (469, yy - 1), (469, yy + 3), (455, yy + 8)], "#574e43")
    p.line([(455, yy + 5), (468, yy - 1)], "#dac190", 2)
    p.line([(456, yy + 7), (456, yy + 13)], "#615c4a")
    p.line([(467, yy + 2), (467, yy + 9)], "#615c4a")
p.poly([(462, 163), (466, 162), (468, 162), (469, 165), (463, 167)], "#87745a")
p.poly([(461, 181), (467, 179), (469, 180), (469, 183), (463, 186)], "#957d5a")
p.line([(433, 138), (433, 153)], "#514c41")
p.poly([(430, 154), (431, 152), (435, 152), (437, 154)], "#6e624e")
p.line([(431, 155), (435, 155)], "#ffe4a4", 2)
p.box((415, 226, 484, 231), "#232f36")
p.line([(413, 227), (482, 226)], "#a5a088", 2)
# External door casings with rollers.
for x in [414, 476]:
    p.box((x, 139, x + 4, 226), "#394c51")
    p.line([(x, 141), (x, 226)], "#9b967b")
    for y in (147, 177, 205, 220):
        bolt(p, x + 2, y, "#918f7a")
p.poly(
    [(413, 127), (422, 117), (477, 118), (485, 128), (482, 139), (414, 138)], "#26333c"
)
p.poly(
    [(417, 126), (425, 120), (473, 121), (480, 127), (480, 133), (417, 133)], "#927a59"
)
p.box((420, 125, 477, 131), "#4c4c43")
for dx in range(425, 477, 7):
    p.poly([(dx, 126), (dx + 3, 126), (dx, 131), (dx - 3, 131)], "#c2a06a")
p.box((433, 104, 465, 114), "#192d38")
stencil(p, 439, 106, "N-2", 1, "#b6b399")
p.box((486, 166, 495, 179), "#798173")
p.box((488, 168, 494, 176), "#273b40")
p.oval(491, 171, 1, 1, "#d69d63")

# The floor is laid in huge slabs. Puddles follow their slight depressions.
p.poly([(0, 288), (145, 219), (499, 229), (575, 280), (575, 323), (0, 323)], "#424d57")
floor_top = lambda x: (
    288 - (69 / 145) * x
    if x < 145
    else 219 + (x - 145) * 10 / 354
    if x < 499
    else 229 + (x - 499) * 51 / 76
)
for y in range(219, 324):
    yy = (y - 219) / 105
    xs = [x for x in range(576) if y >= floor_top(x)]
    if xs:
        p.line([(xs[0], y), (xs[-1], y)], mix("#626764", "#394451", yy))
for line in [
    [(0, 290), (145, 220), (499, 230), (575, 282)],
    [(0, 305), (132, 235), (510, 246), (575, 296)],
    [(0, 321), (103, 256), (518, 270), (575, 307)],
    [(56, 324), (77, 299), (530, 316)],
    [(62, 324), (184, 222)],
    [(275, 324), (264, 224)],
    [(504, 324), (368, 226)],
]:
    p.line([(x, y + 1) for x, y in line], "#78807b")
    p.line(line, "#39474c")
for _ in range(880):
    x = rng.randrange(576)
    y = rng.randrange(219, 324)
    if y < floor_top(x) + 1:
        continue
    n = (sin(y * 0.32 + x * 0.07) + sin(x * 0.05 - y * 0.29)) / 2
    if n < -0.24:
        continue
    p.line(
        [(x, y), (x + rng.choice([0, 1, 1, 2, 3, 6, 8]), y)],
        rng.choice(["#566268", "#66706e", "#737a71", "#47565c"]),
    )


# A long, rust-rimmed strip drain sets the floor perspective.
def strip(ax, ay, bx, by, width_a, width_b):
    p.poly(
        [
            (ax - width_a, ay),
            (ax + width_a, ay),
            (bx + width_b, by),
            (bx - width_b, by),
        ],
        "#263c46",
    )
    p.line([(ax - width_a, ay), (bx - width_b, by)], "#9c9381", 2)
    p.line([(ax + width_a + 1, ay), (bx + width_b + 1, by)], "#26383f", 2)
    for j in range(42):
        u = (j / 42) ** 1.6
        xx = ax + (bx - ax) * u
        yy = ay + (by - ay) * u
        ww = width_a + (width_b - width_a) * u
        p.line([(xx - ww, yy), (xx + ww, yy + 1)], "#7a7d71", 1 if u < 0.55 else 2)


strip(318, 224, 401, 324, 3, 11)
# Reflections and rust trails pooling under the skylight.
for _ in range(130):
    y = rng.randrange(229, 324)
    f = (y - 228) / 96
    mid = 132 + f * 6 + sin(y * 0.16) * 12
    x = round(rng.gauss(mid, 14 + f * 23))
    if y >= floor_top(x) + 4:
        p.line(
            [(x, y), (x + rng.randint(1, round(3 + f * 13)), y)],
            rng.choice(("#b49e7c", "#888c7b", "#797d70", "#a19679")),
        )
for path in [
    [(273, 323), (271, 318), (257, 314), (248, 311), (247, 306), (234, 303)],
    [(433, 283), (428, 278), (411, 274), (410, 270)],
    [(176, 251), (184, 248), (182, 245)],
    [(126, 285), (121, 281), (114, 281), (108, 277)],
]:
    p.line(path, "#323f46")
# A small secondary impeller and removable V-belt pulleys in front of the plenum.
p.poly(
    [
        (165, 208),
        (176, 194),
        (213, 188),
        (234, 197),
        (237, 212),
        (225, 218),
        (170, 219),
    ],
    "#283b43",
)
p.poly(
    [(169, 203), (177, 193), (214, 188), (229, 195), (226, 202), (177, 211)], "#647774"
)
p.poly(
    [(166, 209), (178, 203), (231, 200), (237, 209), (225, 216), (167, 217)], "#42575b"
)
for x in (167, 222):
    p.poly([(x, 215), (x + 8, 214), (x + 10, 222), (x - 3, 223)], "#263b42")
    p.line([(x - 4, 223), (x + 11, 222)], "#929283", 2)
p.poly(
    [
        (175, 183),
        (177, 172),
        (185, 163),
        (196, 161),
        (208, 165),
        (215, 178),
        (211, 191),
        (203, 196),
        (178, 198),
    ],
    "#2f484d",
)
p.oval(190, 179, 19, 18, "#7c8a79")
p.oval(190, 180, 17, 16, "#3d585e")
for i in range(6):
    a = i * TAU / 6
    p.line(
        [
            (190 + 14 * cos(a), 180 + 14 * sin(a)),
            (204 + 14 * cos(a), 184 + 14 * sin(a)),
        ],
        "#80938a",
        2,
    )
p.oval(205, 183, 16, 16, "#253f47")
p.ring(205, 182, 15, 15, "#8a9380", 2, (180, 310))
p.oval(204, 183, 12, 12, "#617674")
p.oval(204, 183, 10, 10, "#233c44")
# Smaller countershaft carried on a pedestal.
p.poly([(240, 207), (245, 178), (254, 177), (259, 209)], "#536768")
p.poly([(248, 181), (252, 181), (255, 207), (249, 207)], "#273e47")
p.oval(249, 178, 9, 9, "#243a42")
p.ring(249, 178, 9, 9, "#99a08c", 1, (180, 320))
# Louver housing and operating lever, linked to the airflow state.
p.poly([(382, 158), (402, 156), (407, 160), (407, 206), (382, 207)], "#1f343f")
p.box((383, 158, 404, 204), "#61716b")
p.box((385, 160, 402, 202), "#203541")
for x, y in [(384, 159), (402, 159), (384, 204), (402, 204)]:
    bolt(p, x, y, "#bab091")
# Hoist bracket on the left and prominent distribution pipes on the right.
p.poly(
    [(0, 7), (13, 12), (22, 37), (21, 170), (30, 211), (23, 255), (0, 274)], "#1c2c35"
)
p.poly([(4, 26), (13, 31), (14, 164), (9, 171), (1, 169)], "#4e5150")
p.line([(14, 34), (16, 166), (22, 194)], "#82745d", 2)
tube(
    p,
    [(-6, 90), (12, 98), (23, 111), (25, 138), (22, 145), (22, 243)],
    11,
    ("#182c38", "#47595b", "#797a67", "#9d9274"),
)
for x, y in [(17, 103), (24, 126), (22, 156), (22, 192), (22, 229)]:
    p.box((x - 6, y, x + 6, y + 3), "#283b41")
    p.line([(x - 6, y), (x + 5, y)], "#848878")
# Painted enamel arrow on a corroded right wall plate.
p.poly([(506, 126), (536, 116), (536, 134), (506, 143)], "#27373d")
p.poly([(508, 126), (533, 119), (533, 132), (508, 140)], "#777a68")
p.poly(
    [
        (512, 132),
        (522, 129),
        (522, 126),
        (529, 128),
        (522, 135),
        (522, 132),
        (512, 135),
    ],
    "#2e454b",
)
# Right inlet manifold, with raised joints and narrow strips of cold reflected light.
tube(
    p,
    [(577, 78), (557, 86), (547, 99), (547, 193), (553, 212), (577, 227)],
    19,
    ("#162935", "#34494f", "#526668", "#738078"),
)
tube(
    p,
    [(575, 152), (564, 160), (564, 206), (574, 216)],
    9,
    ("#192d37", "#40555a", "#677b77"),
)
for x, y in [(548, 109), (547, 153), (547, 187)]:
    p.box((x - 11, y - 2, x + 9, y + 2), "#233740")
    p.line([(x - 10, y - 3), (x + 8, y - 3)], "#677a73", 2)
# Vertical wall stanchion and shadowed foreground tool shelf.
p.poly(
    [(572, 4), (575, 0), (575, 323), (558, 323), (556, 245), (563, 218), (562, 82)],
    "#172731",
)
p.line([(564, 79), (563, 209), (559, 226)], "#485253", 3)
p.poly([(576, 228), (576, 254), (509, 244), (488, 229), (503, 222)], "#172b35")
p.poly([(489, 227), (501, 221), (576, 228), (576, 238), (507, 238)], "#526264")
p.line([(489, 228), (509, 237), (575, 238)], "#7c7d6c")
p.poly([(502, 238), (508, 239), (503, 267), (499, 268)], "#20343e")
p.poly([(561, 241), (569, 242), (575, 295), (568, 295)], "#1b303a")
p.box((519, 207, 532, 223), "#32454a")
p.oval(525, 207, 7, 2, "#929281")
p.box((534, 215, 549, 224), "#594c42")
p.line([(535, 216), (546, 217)], "#ae9472")
# Loose flakes and rubble accumulate only along margins.
for _ in range(160):
    x = rng.randrange(574)
    y = round(floor_top(x)) + rng.choice([0, 0, 1, 2, 2, 3, 5, 7]) + 1
    s = rng.choice([1, 1, 2, 2, 3, 4])
    tone = rng.choice(["#898675", "#9d947d", "#566063", "#4b5153"])
    p.poly([(x, y), (x + s, y - 1), (x + s + 1, y), (x + 1, y + 1)], tone)
    p.line([(x + 1, y + 1), (x + s, y + 1)], "#35454b")


# Atmospheric skylight, soft on the lit floor, harder along the slot's cast ribs.
def light_beam(poly, rgb, amount):
    layer = Image.new("RGBA", p.im.size)
    ImageDraw.Draw(layer).polygon(poly, fill=(*rgb, amount))
    p.im = Image.alpha_composite(p.im, layer)
    p.d = ImageDraw.Draw(p.im)


for n in range(9):
    light_beam(
        [(21 + n * 2, 17), (140 - n, 44), (337 - n * 5, 248), (171 + n * 4, 240)],
        (213, 173, 105),
        2,
    )
for a, b in [(29, 39), (57, 74), (92, 109)]:
    light_beam(
        [
            (a, 14 + int(a * 0.19)),
            (b, 14 + int(b * 0.19)),
            (b + 167, 233),
            (a + 149, 233),
        ],
        (250, 208, 132),
        6,
    )

# Reflection breaks at a puddle's irregular shoreline. The far rims catch more light.
for outline, color in [
    (
        [
            (32, 318),
            (65, 305),
            (82, 303),
            (93, 294),
            (113, 295),
            (126, 289),
            (159, 287),
            (174, 289),
            (151, 295),
            (149, 300),
            (122, 305),
            (117, 311),
            (77, 317),
            (74, 320),
            (36, 321),
        ],
        "#4a5b61",
    ),
    (
        [
            (79, 276),
            (119, 265),
            (135, 259),
            (150, 259),
            (162, 255),
            (191, 256),
            (190, 259),
            (158, 265),
            (148, 269),
            (135, 269),
            (113, 274),
        ],
        "#536467",
    ),
    (
        [
            (240, 269),
            (259, 261),
            (283, 260),
            (303, 252),
            (325, 253),
            (318, 258),
            (291, 260),
            (279, 266),
            (252, 266),
        ],
        "#4c6063",
    ),
    (
        [
            (428, 263),
            (456, 256),
            (470, 255),
            (485, 254),
            (500, 255),
            (486, 258),
            (463, 263),
        ],
        "#546161",
    ),
]:
    p.poly(outline, color)
    p.line(outline[:5], mix(color, "#9fa58b", 0.46))
    for k in range(35):
        x = rng.randrange(min(a for a, b in outline), max(a for a, b in outline) + 1)
        y = rng.randrange(min(b for a, b in outline), max(b for a, b in outline) + 1)
        if p.im.getpixel((x, y))[:3] == tuple(bytes.fromhex(color[1:])):
            p.line(
                [(x, y), (x + rng.choice((1, 2, 6, 9)), y)],
                mix(color, "#b7a47d", rng.random() * 0.6),
            )
# Ratchet, discarded insulation, stones, and chalk track marks beside the machine.
for bx, by in [
    (38, 269),
    (159, 240),
    (179, 224),
    (369, 230),
    (509, 248),
    (546, 272),
    (33, 311),
]:
    for _ in range(12):
        x = bx + rng.randrange(-9, 10)
        y = by + rng.randrange(-3, 5)
        s = rng.choice((1, 2, 2, 3, 4, 5))
        p.poly(
            [
                (x, y),
                (x + s // 2, y - 2),
                (x + s, y - 1),
                (x + s + 2, y + 1),
                (x + 1, y + 2),
            ],
            rng.choice(("#606965", "#81837a", "#88806e", "#555f61")),
        )
        p.line([(x + s // 2, y - 2), (x + s, y - 1)], "#9e9882")
        p.line([(x + 2, y + 2), (x + s + 2, y + 1)], "#3f4a4d")
p.line([(366, 284), (381, 288), (387, 289), (390, 287)], "#34454b", 3)
p.line([(367, 283), (380, 287), (387, 288)], "#9a9681")
# Floor cables drape down from the operating stand, then disappear under the sump.
for dx in (0, 3):
    path = [
        (166 + dx, 206),
        (159 + dx, 217),
        (144 + dx, 223),
        (140 + dx, 229),
        (143 + dx, 232),
        (162 + dx, 235),
        (168 + dx, 239),
        (165 + dx, 242),
        (136 + dx, 248),
        (117 + dx, 249),
        (101 + dx, 256),
        (85 + dx, 268),
        (62 + dx, 275),
        (39 + dx, 275),
    ]
    p.line([(x, y + 1) for x, y in path], "#273a42", 2)
    p.line(path, "#8c8472" if dx else "#536262")
# Paint scars and enamel loss around doorway and machine margins.
for x0, y0, w, h, palette in [
    (218, 94, 10, 90, ("#786b5a", "#a29477", "#817361")),
    (359, 79, 14, 14, ("#a4977c", "#8f785f", "#988b75")),
    (413, 144, 5, 60, ("#66584c", "#b8a27c", "#836e58")),
    (472, 137, 6, 83, ("#686050", "#93816a", "#a89576")),
    (164, 100, 29, 22, ("#656263", "#625e5b", "#8f8672")),
    (134, 166, 9, 49, ("#998d77", "#5b6663", "#7a7970")),
    (510, 145, 29, 28, ("#665852", "#5e5254", "#665e59")),
]:
    for _ in range(w * h // 26):
        x = x0 + rng.randrange(w)
        y = y0 + rng.randrange(h)
        p.line(
            [(x, y), (x + rng.choice([0, 1, 2]), y + rng.choice([0, 0, 1, 3]))],
            rng.choice(palette),
        )
# Riveted roof plates bend in perspective. Wires draped below run under the tram beam.
for j in range(4):
    y = 3 + j * 9
    start = 140 + y * 0.9
    end = 359 - y * 0.2
    p.line([(start, y), (end, y + 1)], "#26363d")
    for x in range(int(start + 6), int(end), 18):
        p.line([(x, y + 2), (x + 1, y + 2)], "#3b4548")
for x0, y0, x1, y1 in [
    (146, 0, 213, 57),
    (158, 0, 220, 55),
    (350, 0, 339, 57),
    (366, 0, 346, 55),
    (393, 0, 366, 61),
]:
    p.line([(x0, y0), (x1, y1)], "#35434a", 2)
for dd in (0, 4, 8):
    path = [
        (11, 48 + dd),
        (57, 63 + dd),
        (85, 69 + dd),
        (112, 70 + dd),
        (141, 66 + dd),
        (161, 61 + dd),
        (198, 68 + dd),
        (224, 69 + dd),
        (242, 67 + dd),
    ]
    p.line(path, "#151f2c", 2)
    p.line([(a, b - 1) for a, b in path], "#555751" if dd == 0 else "#353f43")
# Repeating hangers, an overhead valve line and a patched inspection band.
tube(
    p,
    [(207, 38), (323, 40), (373, 45), (407, 42), (473, 42), (527, 16)],
    5,
    ("#101e2b", "#37464a", "#626b64"),
)
for x, y in [
    (221, 38),
    (261, 39),
    (305, 40),
    (353, 43),
    (390, 43),
    (444, 42),
    (477, 40),
]:
    p.line([(x, y - 3), (x, y + 2)], "#687068", 2)
    p.line([(x + 2, y - 3), (x + 2, y + 3)], "#172a32")
for x in (229, 298, 431):
    p.line([(x, 0), (x, 39 if x != 431 else 42)], "#34454b")
# Deep foreground cast-iron inlet. Its handwheel lies partly outside the frame.
p.poly(
    [
        (0, 257),
        (9, 254),
        (22, 261),
        (32, 263),
        (44, 274),
        (47, 291),
        (36, 304),
        (29, 324),
        (0, 324),
    ],
    "#122532",
)
p.poly(
    [(0, 250), (13, 249), (31, 259), (39, 272), (37, 285), (18, 296), (0, 295)],
    "#364b52",
)
p.poly(
    [(0, 251), (12, 251), (27, 259), (32, 265), (24, 266), (13, 261), (0, 261)],
    "#75817b",
)
p.oval(5, 283, 29, 33, "#253b45")
p.ring(5, 283, 29, 33, "#5d716d", 3, (203, 322))
p.oval(4, 283, 21, 27, "#172b38")
p.ring(4, 283, 22, 27, "#77807a", 2, (214, 310))
for n in range(6):
    a = n * TAU / 6 + 0.22
    p.line([(4, 284), (4 + 22 * cos(a), 284 + 27 * sin(a))], "#47575a", 4)
    p.line([(3, 282), (3 + 20 * cos(a), 282 + 25 * sin(a))], "#6c736a")
p.oval(4, 283, 7, 7, "#233740")
p.oval(3, 281, 4, 4, "#837c6b")
# Rigid foreground girder and near-hand grips on the right, thrown into silhouette.
p.poly(
    [(546, 324), (551, 301), (556, 296), (569, 296), (575, 301), (575, 324)], "#152936"
)
p.line([(510, 324), (518, 303), (534, 288), (554, 282), (575, 284)], "#213641", 4)
p.line([(509, 323), (517, 302), (533, 287), (553, 281), (575, 283)], "#546267")
p.line([(537, 288), (536, 324)], "#20323d", 3)
# Freshwater scale has eaten through the original green tile glaze. The long
# vertical streaks start below missing grout and bead along the edge of a tile.
for sx, sy, depth in [
    (15, 166, 26),
    (38, 156, 24),
    (111, 118, 13),
    (137, 172, 37),
    (152, 173, 28),
    (151, 87, 12),
    (182, 77, 14),
    (207, 99, 30),
    (375, 96, 30),
    (405, 103, 27),
    (490, 155, 31),
    (512, 161, 38),
    (535, 179, 18),
]:
    for lane in range(rng.randrange(3, 7)):
        x = sx + rng.randrange(-4, 5)
        y = sy + rng.randrange(7)
        length = rng.randrange(4, depth)
        for k in range(length):
            if rng.random() > 0.22 + k / length * 0.36:
                pixel = p.im.getpixel((x, y + k))
                p.line(
                    [(x, y + k), (x + int(k < length * 0.22), y + k)],
                    mix(pixel[:3], "#a88b66", rng.uniform(0.17, 0.52)),
                )
# Old waterline, spalled corners, ragged salts. Each patch uses the local
# substrate color; brush marks stay in little clusters instead of uniform grain.
for sx, sy, sw, sh in [
    (34, 119, 14, 10),
    (126, 181, 13, 20),
    (151, 198, 12, 16),
    (181, 150, 22, 10),
    (195, 106, 10, 20),
    (377, 135, 6, 19),
    (394, 123, 14, 17),
    (487, 200, 9, 14),
    (524, 177, 16, 11),
    (539, 135, 5, 9),
]:
    for k in range(38):
        dx = round(rng.gauss(0, sw * 0.37))
        dy = round(rng.gauss(0, sh * 0.38))
        if abs(dx) > sw or abs(dy) > sh:
            continue
        x = sx + dx
        y = sy + dy
        tone = p.im.getpixel((x, y))[:3]
        salt = mix(
            tone,
            rng.choice(["#c1aa80", "#9a9e88", "#88705b", "#303a42"]),
            rng.uniform(0.15, 0.46),
        )
        p.line(
            [(x, y), (x + rng.choice([0, 1, 2, 3]), y + rng.choice([0, 0, 1]))], salt
        )
# A folded oil rag, a steel combination wrench and the ceramic lip of an old
# drinking cup rest on the bench. A coil of hose hangs from its broken frame.
for j in range(4):
    xy = [
        (509 + j, 241),
        (515 + j, 248),
        (514 + j, 259),
        (518 + j, 265),
        (524 + j, 266),
        (530 + j, 260),
        (531 + j, 250),
        (527 + j, 242),
    ]
    p.line(xy, "#1e323e", 2)
    p.line(xy[2:6], "#546163")
p.poly(
    [
        (512, 225),
        (520, 223),
        (529, 225),
        (530, 231),
        (526, 234),
        (523, 232),
        (517, 231),
    ],
    "#8a7161",
)
p.poly([(514, 225), (520, 224), (527, 226), (521, 228)], "#b09577")
p.line([(520, 226), (527, 228), (526, 232)], "#625e58")
p.line([(533, 229), (546, 230), (550, 229)], "#87908a", 2)
p.line([(548, 228), (551, 227)], "#b7b29b")
p.poly([(539, 213), (545, 213), (545, 220), (543, 221), (540, 220)], "#989482")
p.ring(546, 216, 2, 2, "#a1a28d", 1)
p.line([(539, 213), (545, 213)], "#d1c6a2")
# Isolated drain-side chips and a sheared cover plate on the foreground slab.
p.poly([(208, 303), (225, 296), (243, 299), (240, 302), (224, 309)], "#35464f")
p.poly([(208, 301), (223, 295), (243, 298), (239, 301), (222, 306)], "#676d68")
p.line([(209, 301), (224, 295), (241, 298)], "#989380")
p.poly([(218, 301), (225, 298), (231, 299), (223, 302)], "#3f5156")
bolt(p, 235, 299, "#929281", "#495358")
# Mineral flecks are brushed along the torn tread edges and corroded flanges.
for x, y in [
    (46, 201),
    (65, 188),
    (73, 176),
    (119, 135),
    (220, 97),
    (221, 177),
    (364, 194),
    (351, 197),
]:
    for j in range(9):
        dx = rng.randint(-3, 4)
        dy = rng.randint(-3, 3)
        orig = p.im.getpixel((x + dx, y + dy))[:3]
        p.line(
            [(x + dx, y + dy), (x + dx + rng.randint(0, 2), y + dy)],
            mix(orig, "#cca784", 0.45),
        )
# Pool the cool shadow toward the camera. A tint on masonry and reflections unifies the room.
pix = p.im.load()
for y in range(HEIGHT):
    for x in range(WIDTH):
        rgb = pix[x, y][:3]
        edge = min(
            1,
            ((x - 265) / 335) ** 2 * (0.12 + y / HEIGHT * 0.17)
            + max(0, (y - 238) / 85) * 0.32,
        )
        cold = max(0, min(1, (x - 355) / 220)) * 0.12
        sh = mix(rgb, "#112539", edge + cold)
        if y > 215:
            warm = max(
                0, 1 - abs(x - (121 + (y - 220) * 0.34)) / (65 + max(0, y - 220) * 0.5)
            )
            sh = mix(sh, "#bd9c6e", warm * 0.085)
        if 32 < y < 150 and x < 200:
            sh = mix(sh, "#91785e", 0.04)
        # Warm transmitted light at the stair landing and inside the bunks.
        if 424 <= x <= 471 and 139 <= y <= 223:
            sh = tuple(min(255, round(c * f)) for c, f in zip(sh, (1.13, 1.04, 0.91)))
        if x < 126 and 121 < y < 236:
            landing = max(0, 1 - ((x - 84) / 41) ** 2 - ((y - 158) / 63) ** 2)
            sh = mix(sh, "#efbd76", 0.12 * landing)
        # A cold cyan reflection from the intake and warm highlights from the slit.
        sh = (
            round(sh[0] * 0.99),
            min(255, round(sh[1] * 1.012)),
            min(255, round(sh[2] * 1.027)),
        )
        pix[x, y] = (*sh, 255)
bg.save("hall")

# Seven pitched axial blades. Highlights are calculated in room space so blade
# faces catch the same fixed slit of light as they rotate. Chip coordinates are in blade space.
FRAME, FRAMES, NCOL = 128, 112, 14
rotors = Paint((FRAME * NCOL, FRAME * (FRAMES // NCOL)))
chips = [
    [
        (rng.uniform(0.23, 0.94), rng.uniform(0.10, 0.9), rng.choice([0, 0, 1, 2]))
        for _ in range(8)
    ]
    for b in range(7)
]


def blade_xy(a, u, v):
    # u is span from root to tip, v is the chord, fore to aft.
    r = 10 + 50 * u
    front = -0.41 + 0.13 * u + 0.40 * u * u
    rear = 0.03 + 0.60 * u - 0.02 * u * u
    if u > 0.94:
        r -= ((u - 0.94) / 0.06) * v * 2.6
    angle = a + front + (rear - front) * v
    return (64 + r * cos(angle), 64 + r * 0.92 * sin(angle))


for frame in range(FRAMES):
    q = Paint((FRAME, FRAME))
    for blade in range(7):
        a = TAU * (frame / FRAMES + blade / 7)
        hi = (1 + cos(a + 2.45)) / 2
        mid = mix("#325d69", "#88a699", hi)
        for vi, (v0, v1, dark, brightness) in enumerate(
            [
                (0, 0.11, 0.34, 0.34),
                (0.11, 0.29, 0.15, 0.18),
                (0.29, 0.49, 0.03, 0.02),
                (0.49, 0.78, 0.08, 0),
                (0.78, 1, 0.37, 0),
            ]
        ):
            points = [blade_xy(a, u, v0) for u in (0, 0.2, 0.4, 0.6, 0.8, 0.94, 1)]
            points.extend(blade_xy(a, u, v1) for u in (1, 0.94, 0.8, 0.6, 0.4, 0.2, 0))
            color = mix(mid, "#152f3c", dark)
            if brightness:
                color = mix(color, "#c8c2a4", brightness * hi)
            q.poly(points, color)
        q.line(
            [blade_xy(a, u, 0.04) for u in (0.36, 0.56, 0.76, 0.94, 1)],
            mix("#739797", "#e0cfaa", hi * 0.8),
        )
        q.line(
            [blade_xy(a, 1, v) for v in (0, 0.25, 0.5, 0.75, 1)],
            mix("#445d61", "#b2ad8d", hi),
        )
        q.line([blade_xy(a, u, 1) for u in (0.33, 0.55, 0.78, 0.93, 1)], "#243f49")
        q.line(
            [blade_xy(a, 0.31, v) for v in (0.06, 0.33, 0.73, 0.98)],
            mix(mid, "#1c3f49", 0.3),
        )
        if blade == 2:
            # A riveted repair patch on a single blade makes the revolution legible.
            patch = [
                blade_xy(a, 0.64, 0.36),
                blade_xy(a, 0.83, 0.41),
                blade_xy(a, 0.83, 0.75),
                blade_xy(a, 0.64, 0.70),
            ]
            q.poly(patch, mix(mid, "#99836a", 0.58))
            q.line(patch[:2], mix(mid, "#c4b89a", 0.55))
            for u, v in ((0.66, 0.41), (0.8, 0.46), (0.67, 0.66), (0.8, 0.71)):
                q.d.point(tuple(round(i) for i in blade_xy(a, u, v)), fill="#40575a")
        for u, v, k in chips[blade]:
            pt = blade_xy(a, u, v)
            q.line(
                [pt, blade_xy(a, min(1, u + 0.018 * k), v)],
                mix(mid, "#aa9e82" if k else "#2a4952", 0.48),
            )
    q.oval(64, 65, 15, 13, "#122c36")
    q.oval(64, 63, 14, 13, "#a4ac94")
    q.oval(64, 64, 13, 12, "#365861")
    q.oval(62, 62, 10, 9, "#83968c")
    q.oval(60, 60, 7, 5, "#a3ad93")
    q.ring(63, 63, 11, 10, "#587878", 2, (0, 129))
    for n in range(3):
        a = TAU * (frame / FRAMES + n / 3)
        xx = 64 + 9 * cos(a)
        yy = 63 + 8 * sin(a)
        q.oval(xx, yy, 1.3, 1.3, "#415a5c")
    rotors.im.alpha_composite(q.im, ((frame % NCOL) * FRAME, (frame // NCOL) * FRAME))
rotors.save("rotor")

# Broken safety cage. Omit a sector of mesh where the wires have bent back.
guard = Paint()
for rr in [29, 45, 58]:
    guard.ring(cx + 1, cy + 2, rr, round(rr * 0.92), "#1d343e", 1, (0, 357))
    for ab in [(188, 248), (254, 293), (303, 336)]:
        guard.ring(
            cx,
            cy,
            rr,
            round(rr * 0.92),
            mix("#6a7d78", "#9a9b85", (rr - 29) / 60),
            1,
            ab,
        )
for a in [-2.57, -1.26, -0.33, 0.53, 1.40, 2.33]:
    x = cx + 64 * cos(a)
    y = cy + 59 * sin(a)
    xx = cx + 10 * cos(a)
    yy = cy + 9 * sin(a)
    if a == 0.53:
        guard.line(
            [(x, y), (x - 8, y - 5), (x - 15, y - 5), (x - 18, y - 13)], "#293c43", 2
        )
        guard.line([(x - 10, y - 6), (x - 15, y - 6), (x - 18, y - 14)], "#a09e88")
    else:
        guard.line([(xx + 0.5, yy + 1), (x + 1, y + 1)], "#1c353f", 2)
        guard.line([(xx, yy), (x, y)], "#737f75" if a < 0 else "#526968")
for a in [-2.5, -1.37, -0.32, 0.58, 1.4, 2.3]:
    x = cx + 64 * cos(a)
    y = cy + 60 * sin(a)
    guard.oval(x, y, 2, 2, "#425657")
    bolt(guard, round(x), round(y), "#b7af91")
# Door track lip sits in front of the moving shutter.
guard.box((418, 134, 474, 138), "#1e3037")
guard.line([(418, 137), (474, 137)], "#94917c")
guard.save("guard")

# Rolled counterweighted steel shutter, painted at its full travel height.
door = Paint((55, 90), "#806f55")
door.poly([(0, 0), (54, 0), (54, 89), (0, 89)], "#806647")
for n in range(12):
    yy = n * 8
    door.box((0, yy, 54, yy + 7), mix("#a18152", "#766147", n / 15))
    door.box((0, yy + 5, 54, yy + 7), "#554e42")
    door.line([(1, yy + 1), (52, yy + 1)], mix("#d1ac70", "#9c875e", n / 14))
    door.line([(2, yy + 4), (53, yy + 4)], "#836d4f")
for xx in [3, 49]:
    door.box((xx, 0, xx + 2, 89), "#665f4a")
    for y in range(9, 88, 16):
        bolt(door, xx + 1, y, "#aba181")
for i in range(115):
    x = rng.randrange(2, 54)
    y = rng.randrange(86)
    door.line(
        [(x, y), (min(54, x + rng.choice([0, 1, 2, 4, 6])), y + rng.choice([0, 0, 1]))],
        rng.choice(["#8e7958", "#6b5d49", "#9c8661", "#ab8a61"]),
    )
door.box((15, 26, 40, 42), "#6a5f47")
door.line([(16, 26), (39, 26)], "#b19b72")
stencil(door, 18, 30, "N-2", 1, "#d0bb8a")
door.line([(1, 85), (53, 85)], "#c0a071", 2)
door.line([(0, 88), (54, 88)], "#364548", 3)
door.save("shutter")

# Interior light is projected through the newly raised gate, with the threshold casting the near edge.
spill = Paint()
for n in range(11):
    # Accumulated translucent polygons keep the outer edges soft.
    layer = Paint()
    layer.poly(
        [
            (422 + n * 0.4, 225),
            (473 - n * 0.3, 224),
            (525 - n * 3, 299 - n * 2),
            (366 + n * 4, 280 - n),
        ],
        (255, 192, 93, 9),
    )
    spill.im = Image.alpha_composite(spill.im, layer.im)
# The door jambs pick up a narrow band of bounced amber light.
spill.d = ImageDraw.Draw(spill.im)
for x, amount in [(414, 51), (416, 75), (418, 112), (475, 99), (477, 58), (480, 27)]:
    spill.line([(x, 142), (x, 226)], (250, 177, 90, amount), 2)
spill.line([(419, 226), (475, 226)], (255, 208, 132, 160), 2)
for dx in (0, 3, 8):
    spill.line([(422 + dx, 230), (430 + dx, 230)], (255, 205, 132, 118))
for y in range(230, 287):
    if rng.random() < 0.48:
        f = (y - 227) / 61
        x = round(428 - 34 * f + rng.random() * (27 + 45 * f))
        spill.line(
            [(x, y), (x + rng.randrange(2, 12), y)],
            (244, 191, 114, rng.randrange(19, 81)),
        )
spill.save("spill")
