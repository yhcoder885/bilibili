"""Paint the wheelset shop at its native game resolution."""

from math import cos, sin, pi
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[2] / "art"
SIZE = (576, 324)
rng = Random(6074)


def sheet(color=(0, 0, 0, 0)):
    global im, d
    im = Image.new("RGBA", SIZE, color)
    d = ImageDraw.Draw(im)


def poly(points, color):
    d.polygon(points, fill=color)


def line(points, color, w=1):
    d.line(points, fill=color, width=w)


def box(x, y, xx, yy, color):
    d.rectangle((x, y, xx, yy), fill=color)


def oval(x, y, xx, yy, color, outline=None):
    d.ellipse((x, y, xx, yy), fill=color, outline=outline)


def save(name):
    # Pull cool cast steel and copper haze apart while holding their local values.
    lut = {}
    for rgba in im.getcolors(SIZE[0] * SIZE[1]):
        (r, g, b, a) = rgba[1]
        if not a:
            continue
        if g >= r:
            new = (
                max(0, round(r * 0.91 - 5)),
                min(255, round(g * 1.06 - 1)),
                min(255, round(b * 1.19 - 1)),
                a,
            )
        else:
            warm = min(1, (r - g) / 28)
            new = (
                min(255, round(r * (1 + 0.12 * warm))),
                round(g * (1 - 0.055 * warm)),
                round(b * (1 - 0.16 * warm)),
                a,
            )
        lut[(r, g, b, a)] = new
    graded = im.copy()
    pixels = (
        im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata()
    )
    graded.putdata([lut.get(px, px) for px in pixels])
    graded.save(OUT / ("shop-" + name + ".png"), optimize=True)


def jagged_region(shape, detail):
    """Keep weathering at its material boundaries."""
    global im, d
    target = im
    mask = Image.new("L", SIZE)
    ImageDraw.Draw(mask).polygon(shape, fill=255)
    sheet()
    detail()
    layer = im
    im = target
    d = ImageDraw.Draw(im)
    im.alpha_composite(Image.composite(layer, Image.new("RGBA", SIZE), mask))


def skin(x, y, xx, yy, colors, n, width, height):
    for _ in range(n):
        a, b = rng.randint(x, xx), rng.randint(y, yy)
        u, v = rng.randint(2, width), rng.randint(1, height)
        poly(
            [
                (a, b),
                (a + u // 2, b),
                (a + u // 2 + 1, b - 1),
                (a + u, b),
                (a + u - 2, b + v),
                (a + 1, b + v),
            ],
            rng.choice(colors),
        )


def bolt(x, y, bright="#8b9379"):
    box(x - 1, y - 1, x + 1, y + 1, "#233131")
    box(x - 1, y - 1, x, y - 1, bright)
    d.point((x - 1, y), fill=bright)


def wheel(x, y, rx, ry, coat, metal, rim):
    oval(x - rx + 2, y - ry + 1, x + rx + 3, y + ry + 2, "#142023")
    oval(x - rx, y - ry, x + rx, y + ry, coat, metal)
    oval(x - rx + 2, y - ry + 2, x + rx - 2, y + ry - 2, "#223437", rim)
    for a in (0.15, 2.24, 4.33):
        line(
            [(x, y), (round(x + (rx - 2) * cos(a)), round(y + (ry - 2) * sin(a)))],
            metal,
            2,
        )
    oval(x - 2, y - 2, x + 2, y + 2, rim)
    d.point((x - 1, y - 1), fill="#e2bf84")


def sign(x, y, width, height, txt):
    # Lettering is stamped through a binary mask to retain the native pixel grid.
    plate = Image.new("RGBA", (width, height), "#4f362b")
    p = ImageDraw.Draw(plate)
    p.rectangle((1, 1, width - 2, height - 2), outline="#a8885f")
    p.rectangle((3, 3, width - 4, height - 4), outline="#675547")
    font = ImageFont.truetype(
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 13, index=2
    )
    for i, ch in enumerate(txt):
        mask = Image.new("L", (15, 17))
        ImageDraw.Draw(mask).text((0, -4), ch, font=font, fill=255)
        mask = mask.point(lambda v: 255 if v >= 92 else 0)
        plate.paste("#d2b88a", (9 + 16 * i, 3), mask)
    for _ in range(29):
        xx, yy = (
            rng.randrange(width),
            rng.choice((0, 1, 2, height - 3, height - 2, height - 1)),
        )
        p.line((xx, yy, xx + rng.randrange(1, 5), yy), fill="#5d4737")
    for xx in (3, width - 5):
        for yy in (3, height - 5):
            p.point((xx, yy), fill="#c2a573")
    for xx in range(width):
        im.alpha_composite(
            plate.crop((xx, 0, xx + 1, height)), (x + xx, y - round(xx * 0.065))
        )


def stone(x, y, width, height, shade, middle, light, variant=0):
    # Six-sided irregular dry fractures: granular crown, a shadowed underside, one lit face.
    grid = (
        [(0, 7), (2, 4), (3, 1), (7, 0), (10, 3), (9, 7), (6, 10), (2, 9)],
        [(0, 6), (3, 5), (5, 0), (8, 1), (10, 6), (7, 7), (5, 10), (1, 9)],
        [(0, 7), (1, 5), (4, 3), (6, 0), (9, 2), (10, 5), (8, 8), (3, 10)],
    )[variant % 3]
    outline = [(x + int(a * width / 10), y + int(b * height / 10)) for a, b in grid]
    poly(outline, shade)
    ridge = (x + int(width * 0.52), y + int(height * 0.48))
    poly([outline[0], *outline[1:5], ridge], light)
    poly(
        [ridge, outline[4], outline[5], outline[6], (ridge[0] - 1, ridge[1] + 2)],
        middle,
    )
    if width > 12:
        line([outline[1], outline[2], (outline[2][0] + 3, outline[2][1])], middle)
        line([outline[4], (ridge[0] + 1, ridge[1])], shade)


def roof_fall():
    # The tear ran along the roof of the last two bays. Lit gaps separate the teeth
    # of the broken planks; the weighted bottom of a bent glazing bar hangs into the glass.
    notch = [
        (331, 42),
        (337, 37),
        (342, 37),
        (344, 31),
        (347, 30),
        (350, 18),
        (356, 18),
        (357, 13),
        (366, 12),
        (372, 7),
        (376, 7),
        (379, 1),
        (389, 0),
        (403, 0),
        (407, 4),
        (403, 7),
        (412, 9),
        (408, 15),
        (416, 13),
        (420, 18),
        (380, 29),
        (344, 40),
    ]
    poly(notch, "#e4bd84")
    poly(
        [
            (355, 19),
            (358, 14),
            (368, 13),
            (370, 11),
            (369, 16),
            (363, 17),
            (362, 22),
            (356, 23),
            (352, 29),
            (349, 29),
        ],
        "#a98f6a",
    )
    for pts in [
        [(338, 32), (345, 28), (347, 21)],
        [(354, 17), (359, 11), (363, 9)],
        [(378, 4), (382, 3), (390, 0)],
        [(390, 6), (400, 8), (405, 12)],
    ]:
        line(pts, "#333d37", 2)
        line(pts[:2], "#887c5f")
    poly(
        [
            (371, 7),
            (374, 6),
            (376, 10),
            (378, 12),
            (380, 23),
            (384, 32),
            (388, 37),
            (388, 42),
            (384, 40),
            (379, 34),
            (376, 26),
            (374, 22),
        ],
        "#394840",
    )
    line([(375, 10), (378, 21), (380, 28), (385, 37)], "#ba9265")
    poly(
        [
            (389, 1),
            (394, 0),
            (396, 5),
            (394, 12),
            (396, 20),
            (399, 25),
            (400, 31),
            (396, 29),
            (392, 22),
            (392, 14),
        ],
        "#485047",
    )
    for xx, yy in [(380, 5), (382, 9), (389, 17), (391, 23)]:
        line([(xx, yy), (xx + 5, yy + 4)], "#7b6950")
    # A free length of cold-bent rebar crosses the torn opening and continues down the pane.
    line(
        [
            (340, 33),
            (352, 27),
            (360, 26),
            (367, 22),
            (379, 21),
            (386, 25),
            (391, 35),
            (392, 54),
        ],
        "#695d48",
        2,
    )
    line([(351, 26), (360, 25), (365, 22)], "#b58e61")
    line([(389, 49), (395, 48)], "#726d52")
    # A shear crossing the last roof bay tore the cladding away from the concrete ring beam.
    # The modest exterior contrast keeps the ventilator and central lathe in focus.
    gap = [
        (471, -1),
        (552, -1),
        (566, 27),
        (562, 48),
        (556, 60),
        (565, 72),
        (559, 84),
        (558, 108),
        (548, 113),
        (552, 124),
        (544, 128),
        (541, 138),
        (527, 142),
        (518, 154),
        (507, 150),
        (512, 134),
        (506, 126),
        (509, 118),
        (503, 109),
        (508, 97),
        (508, 82),
        (499, 75),
        (495, 60),
        (486, 46),
        (488, 37),
        (479, 24),
        (478, 15),
    ]
    poly(gap, "#b2936d")

    def outside():
        poly([(460, 0), (575, 0), (575, 33), (466, 40)], "#c8a078")
        poly(
            [
                (460, 49),
                (490, 45),
                (503, 42),
                (520, 44),
                (539, 37),
                (551, 38),
                (575, 28),
                (575, 57),
                (465, 77),
            ],
            "#bca081",
        )
        # A dusty battery of coke ovens and the remaining head of its chimney.
        poly(
            [
                (485, 94),
                (485, 65),
                (501, 62),
                (501, 55),
                (510, 56),
                (519, 51),
                (535, 52),
                (535, 16),
                (538, 13),
                (541, 14),
                (543, 49),
                (557, 51),
                (566, 45),
                (574, 43),
                (575, 111),
            ],
            "#937c64",
        )
        line([(535, 19), (541, 18)], "#a58b6b")
        line([(535, 47), (535, 26)], "#b39a77")
        line([(487, 74), (557, 58)], "#6d7164", 2)
        for xx in range(488, 561, 12):
            yy = 74 - (xx - 488) // 4
            line([(xx, yy), (xx + 3, yy + 6), (xx + 11, yy - 2)], "#8a806c")
        poly(
            [
                (484, 118),
                (509, 93),
                (517, 89),
                (525, 93),
                (542, 81),
                (559, 83),
                (575, 74),
                (575, 160),
                (484, 163),
            ],
            "#737a69",
        )
        poly(
            [
                (495, 131),
                (518, 113),
                (531, 111),
                (553, 102),
                (565, 103),
                (575, 95),
                (575, 158),
                (492, 160),
            ],
            "#81826b",
        )

    jagged_region(gap, outside)
    # The far corner pier lost a strip of brick. It steps away from the roof opening.
    leftlip = [
        (466, -1),
        (474, -1),
        (484, 13),
        (481, 17),
        (490, 26),
        (490, 33),
        (499, 39),
        (499, 49),
        (507, 55),
        (510, 65),
        (520, 70),
        (517, 77),
        (522, 84),
        (514, 90),
        (505, 83),
        (507, 74),
        (499, 70),
        (496, 62),
        (489, 61),
        (487, 49),
        (480, 44),
        (480, 37),
        (475, 34),
        (476, 26),
        (471, 25),
    ]
    poly(leftlip, "#4e544a")
    poly(
        [
            (468, 0),
            (474, 0),
            (483, 13),
            (479, 16),
            (486, 25),
            (486, 30),
            (481, 28),
            (476, 20),
            (478, 16),
            (473, 13),
        ],
        "#897b65",
    )
    poly(
        [(484, 30), (489, 29), (490, 35), (498, 39), (497, 46), (491, 42), (488, 42)],
        "#a18b6b",
    )
    poly([(495, 49), (502, 50), (504, 55), (508, 58), (505, 64), (498, 59)], "#aa8965")
    poly([(503, 66), (511, 64), (519, 70), (515, 76), (509, 72)], "#b49673")
    for xx, yy, rr in [
        (481, 23, 5),
        (486, 36, 5),
        (495, 48, 7),
        (503, 61, 6),
        (511, 75, 7),
    ]:
        line([(xx, yy), (xx + rr, yy + 4)], "#725443", 2)
        line([(xx - 1, yy), (xx + rr - 2, yy + 3)], "#b08059")
    # Three long rebars curl out from the splintered concrete. Tie wire survives on two of them.
    for pts in [
        [(484, 15), (496, 19), (509, 20), (519, 28), (525, 43), (530, 47)],
        [(491, 25), (496, 26), (506, 28), (516, 38), (518, 52), (521, 58)],
        [(505, 69), (515, 80), (520, 92), (522, 93), (523, 86)],
    ]:
        line(pts, "#584a39", 2)
        line(pts[:3], "#ae8256")
    line([(505, 18), (505, 29), (508, 34), (507, 40)], "#655340")
    # The slab that remains hanging from the upper-right beam makes a coarse broken silhouette.
    hanging = [
        (532, -1),
        (575, -1),
        (575, 68),
        (564, 72),
        (564, 67),
        (555, 68),
        (554, 64),
        (545, 65),
        (547, 56),
        (541, 54),
        (542, 48),
        (536, 45),
        (538, 40),
        (529, 38),
        (530, 33),
        (524, 31),
        (526, 25),
        (520, 22),
        (522, 14),
        (517, 9),
        (522, 5),
    ]
    poly(hanging, "#3e4c46")
    poly(
        [
            (524, 1),
            (552, 0),
            (566, 8),
            (554, 13),
            (551, 19),
            (537, 19),
            (529, 26),
            (523, 21),
            (525, 16),
            (520, 10),
        ],
        "#77806d",
    )
    poly(
        [
            (530, 25),
            (541, 19),
            (547, 20),
            (547, 31),
            (541, 35),
            (535, 33),
            (532, 38),
            (526, 31),
        ],
        "#9d947b",
    )
    poly([(541, 36), (548, 32), (555, 36), (554, 46), (546, 48), (539, 43)], "#827c67")
    line([(523, 13), (530, 12), (534, 8), (541, 7)], "#a99e80", 2)
    for xx, yy, ll in [
        (529, 20, 3),
        (535, 17, 6),
        (544, 27, 4),
        (540, 31, 2),
        (550, 39, 4),
        (534, 8, 5),
    ]:
        line([(xx, yy), (xx + ll, yy - 1)], "#5d6659")
    # Underside of the concrete and twin snapped rods below the slab.
    for xx, yy in [(539, 43), (548, 50)]:
        line(
            [(xx, yy), (xx + 3, yy + 13), (xx - 1, yy + 25), (xx + 2, yy + 29)],
            "#474c3f",
            2,
        )
        line([(xx, yy + 2), (xx + 2, yy + 11)], "#bd986c")
    # The fallen masonry at the sill has two distinct broken faces, followed by buckled metal.
    pier = [
        (506, 115),
        (510, 120),
        (509, 128),
        (515, 129),
        (514, 137),
        (520, 134),
        (523, 129),
        (529, 131),
        (534, 122),
        (540, 120),
        (546, 107),
        (556, 106),
        (575, 91),
        (575, 197),
        (540, 196),
        (519, 184),
        (520, 174),
        (503, 161),
        (507, 147),
        (501, 144),
    ]
    poly(pier, "#596056")
    poly(
        [
            (508, 138),
            (516, 139),
            (520, 133),
            (528, 135),
            (532, 128),
            (541, 122),
            (548, 111),
            (558, 110),
            (558, 119),
            (550, 127),
            (546, 128),
            (539, 141),
            (533, 143),
            (528, 149),
            (518, 153),
            (512, 146),
        ],
        "#a18b6f",
    )
    poly(
        [
            (520, 153),
            (530, 148),
            (539, 142),
            (545, 132),
            (556, 126),
            (562, 118),
            (568, 120),
            (557, 143),
            (550, 146),
            (545, 154),
            (529, 155),
            (525, 162),
        ],
        "#85755e",
    )
    for xx, yy, ll in [
        (508, 145, 6),
        (514, 148, 8),
        (521, 152, 8),
        (534, 145, 8),
        (542, 142, 7),
        (548, 133, 8),
        (550, 126, 6),
        (529, 151, 5),
        (552, 129, 5),
    ]:
        line([(xx, yy), (xx + ll, yy - 3)], "#685b4a", 2)
        d.point((xx + ll - 1, yy - 4), fill="#c2a27e")
    # The lower lip of the break has a tilted lintel arrested in two brick courses.
    slab = [
        (495, 105),
        (501, 102),
        (509, 119),
        (518, 139),
        (532, 156),
        (530, 170),
        (524, 172),
        (515, 160),
        (506, 145),
        (500, 130),
    ]
    poly(slab, "#4a5148")
    poly(
        [
            (494, 104),
            (497, 100),
            (501, 103),
            (507, 119),
            (514, 130),
            (516, 139),
            (524, 151),
            (528, 162),
            (523, 160),
            (514, 147),
            (505, 135),
            (498, 119),
        ],
        "#858271",
    )
    line([(496, 105), (500, 116), (506, 129), (512, 139)], "#baa481", 2)
    line([(499, 106), (502, 118), (508, 128)], "#968269")
    line([(520, 164), (526, 174), (532, 179), (536, 175)], "#674e3d", 2)
    for xx, yy in [(501, 122), (506, 134), (519, 151)]:
        line([(xx, yy), (xx + 4, yy + 1)], "#4b5147")
    # Broken window sill below the rotating fan. A corner fell through, exposing mesh.
    poly(
        [
            (463, 68),
            (470, 68),
            (471, 66),
            (475, 66),
            (475, 63),
            (479, 63),
            (479, 75),
            (472, 77),
            (466, 75),
        ],
        "#4b564b",
    )
    line([(466, 69), (469, 71), (473, 68), (477, 69)], "#ac9874")
    line([(471, 72), (475, 78), (480, 81), (485, 79)], "#82674b")
    line([(474, 71), (478, 77), (483, 78)], "#ac855c")


def drift():
    # Dust came in from the collapsed wall and collected in the quiet slipstream of the bench.
    outline = [
        (575, 184),
        (557, 181),
        (548, 184),
        (541, 181),
        (528, 188),
        (516, 190),
        (505, 198),
        (491, 202),
        (482, 212),
        (471, 219),
        (465, 228),
        (454, 232),
        (451, 236),
        (436, 241),
        (411, 244),
        (406, 247),
        (391, 252),
        (380, 252),
        (369, 257),
        (351, 260),
        (350, 263),
        (324, 269),
        (307, 270),
        (302, 273),
        (283, 277),
        (280, 280),
        (261, 284),
        (266, 286),
        (256, 289),
        (277, 287),
        (294, 284),
        (309, 285),
        (321, 280),
        (345, 279),
        (367, 274),
        (382, 274),
        (398, 269),
        (417, 270),
        (442, 263),
        (465, 261),
        (482, 257),
        (495, 257),
        (521, 252),
        (544, 253),
        (575, 244),
    ]
    poly(outline, "#766f59")

    def ripples():
        poly(
            [
                (561, 178),
                (582, 178),
                (575, 225),
                (552, 236),
                (522, 238),
                (493, 250),
                (472, 249),
                (455, 254),
                (426, 255),
                (411, 258),
                (399, 256),
                (422, 248),
                (446, 240),
                (473, 228),
                (501, 212),
                (528, 202),
            ],
            "#9b8a68",
        )
        poly(
            [
                (573, 192),
                (575, 226),
                (544, 230),
                (527, 236),
                (512, 236),
                (490, 247),
                (481, 247),
                (498, 240),
                (509, 231),
                (525, 228),
                (541, 218),
            ],
            "#b19b74",
        )
        poly(
            [
                (415, 247),
                (469, 231),
                (497, 219),
                (475, 236),
                (453, 245),
                (438, 246),
                (420, 253),
                (395, 256),
                (384, 261),
                (371, 261),
                (381, 255),
            ],
            "#918165",
        )
        poly(
            [
                (343, 263),
                (399, 248),
                (395, 255),
                (367, 265),
                (353, 266),
                (332, 273),
                (309, 277),
                (305, 276),
            ],
            "#95876a",
        )
        poly(
            [
                (384, 265),
                (391, 265),
                (377, 270),
                (360, 271),
                (339, 278),
                (329, 278),
                (351, 270),
            ],
            "#8c7b60",
        )
        for xx, yy, le in [
            (520, 242, 22),
            (491, 240, 26),
            (469, 246, 17),
            (438, 248, 23),
            (415, 252, 16),
            (404, 260, 20),
            (386, 255, 23),
            (369, 266, 14),
            (344, 266, 19),
            (332, 275, 9),
            (296, 280, 10),
            (546, 218, 16),
        ]:
            line(
                [(xx - le, yy + 4), (xx - 4, yy + 1), (xx, yy + 1), (xx + 4, yy - 1)],
                "#ab9671",
            )
            line([(xx - le + 2, yy + 5), (xx - 4, yy + 2)], "#7f755c")
        for xx, yy in [
            (350, 266),
            (397, 257),
            (421, 259),
            (462, 245),
            (485, 240),
            (539, 216),
            (315, 278),
            (558, 237),
        ]:
            for _ in range(13):
                x = xx + rng.randrange(-12, 12)
                y = yy + rng.randrange(-3, 4)
                line(
                    [(x, y), (x + rng.randrange(1, 4), y)],
                    rng.choice(["#7b7159", "#85795e", "#a39371", "#b09e7a"]),
                )

    jagged_region(outline, ripples)
    # Pebbles sort by size downwind. Their contact shadows sit in the grit, not a tiled pattern.
    sandstones = [
        (559, 187, 17, 9),
        (523, 198, 18, 9),
        (503, 211, 10, 6),
        (546, 227, 13, 7),
        (486, 248, 14, 6),
        (465, 247, 8, 4),
        (430, 255, 12, 5),
        (410, 260, 6, 3),
        (374, 264, 10, 5),
        (366, 268, 4, 3),
        (337, 274, 6, 3),
        (319, 278, 4, 2),
        (296, 284, 4, 2),
        (474, 254, 5, 3),
        (399, 265, 5, 3),
        (423, 250, 8, 4),
    ]
    for i, (x, y, w, h) in enumerate(sandstones):
        poly(
            [
                (x - 3, y + h - 1),
                (x + w, y + h - 2),
                (x + w + 1, y + h),
                (x + 1, y + h + 2),
            ],
            "#5f604e",
        )
        stone(x, y, w, h, "#53584b", "#7c7961", "#ae9b79", i)
    # A half-covered lengths gauge, a fired brick, and sections of thin cable emerging from the ash.
    poly([(349, 273), (375, 264), (379, 264), (370, 268), (352, 275)], "#495449")
    line([(348, 273), (359, 270), (366, 267)], "#c0af85")
    line([(372, 265), (379, 263)], "#8e9b80")
    for i in range(5):
        d.point((351 + i * 3, 273 - i), fill="#527064")
    line([(280, 284), (287, 282), (293, 283), (300, 281)], "#4b5a4d", 2)
    line([(281, 283), (286, 282)], "#8e9273")
    stone(397, 251, 15, 7, "#584c40", "#82664e", "#a38465", 2)
    line([(397, 254), (401, 254), (407, 251)], "#bb9770")
    for x, y in [(382, 264), (456, 245), (526, 229), (343, 275)]:
        line([(x - 4, y + 3), (x + 2, y), (x + 7, y - 1)], "#b5a37d")
    # The lip of the door step has spalled: concrete skin, dark aggregate, steel lath.
    poly(
        [
            (75, 194),
            (81, 194),
            (85, 191),
            (92, 191),
            (92, 194),
            (88, 195),
            (87, 197),
            (81, 197),
            (78, 199),
            (73, 198),
        ],
        "#555f50",
    )
    line([(74, 195), (80, 196), (84, 193), (88, 193)], "#b7a37a")
    line([(78, 198), (81, 199), (84, 197), (86, 197)], "#65583f")
    stone(78, 200, 7, 4, "#565c4b", "#857d60", "#b8a67d")
    stone(71, 203, 4, 2, "#5a5f4e", "#807d60", "#ad9e78", 2)


def background():
    sheet("#263836")
    # Back wall, toe course and floor meet along the open shop door's perspective.
    wall = [(0, 0), (575, 0), (575, 196), (86, 179), (0, 201)]
    poly(wall, "#384a44")

    def wall_detail():
        poly([(0, 58), (576, 39), (576, 100), (159, 159), (0, 153)], "#42554c")
        poly([(108, 133), (408, 77), (529, 74), (529, 129), (108, 162)], "#526058")
        for i in range(17):
            x = 122 + i * 28
            top = 118 - int(i * 2.6)
            col = rng.choice(["#596052", "#4d5f54", "#45574e", "#525e51"])
            poly(
                [
                    (x, top),
                    (x + 28, top - 5),
                    (x + 27, 161 + i),
                    (x + 16, 158 + i),
                    (x + 13, 164 + i),
                    (x + 2, 160 + i),
                ],
                col,
            )
        x = 149
        while x < 575:
            y = 117 - round((x - 148) * 0.16)
            extent = rng.randint(15, 43)
            poly(
                [
                    (x, y),
                    (x + extent, y - 3),
                    (x + extent - 4, y + 1),
                    (x + 11, y + 5),
                    (x + 6, y + 12),
                    (x + 2, y + 11),
                ],
                "#637162",
            )
            x += rng.randint(26, 49)
        skin(0, 79, 575, 171, ["#586355", "#486050", "#424f48", "#62705e"], 90, 18, 3)
        # Remnants of limewash and exposed red firebrick at select patches.
        for x, y, w in [
            (161, 152, 39),
            (352, 127, 31),
            (463, 153, 62),
            (39, 151, 26),
            (286, 158, 39),
        ]:
            for row in range(3):
                for j in range(0, w, 10):
                    if rng.random() < 0.64:
                        xx = x + j + (row % 2) * 4
                        box(
                            xx,
                            y + row * 4,
                            xx + rng.randrange(5, 10),
                            y + row * 4 + 2,
                            rng.choice(["#695b4a", "#74624e", "#5a5549"]),
                        )
            line([(x - 4, y + 8), (x + 4, y + 3), (x + 12, y + 2)], "#758171")
        for x in [168, 216, 343, 403, 471, 506]:
            y = 111 - int((x - 155) * 0.15)
            line([(x, y), (x + 2, y + 15), (x + 1, y + 21), (x + 5, y + 28)], "#364b43")
        poly([(0, 164), (120, 159), (575, 166), (575, 201), (0, 205)], "#32463f")
        for y in (173, 179, 184):
            line([(0, y), (575, y + int((y - 165) * 0.38))], "#374940")
        for x in range(11, 577, 28):
            yy = 171 + (x // 96)
            line([(x, yy), (x, yy + 4)], "#293d38")
            line([(x + 13, yy + 6), (x + 13, yy + 11)], "#293d38")

    jagged_region(wall, wall_detail)
    floor = [(0, 200), (86, 179), (575, 194), (575, 323), (0, 323)]
    poly(floor, "#47534a")

    def floor_detail():
        poly(
            [(0, 199), (85, 178), (574, 194), (575, 210), (246, 201), (81, 190)],
            "#536052",
        )
        poly([(0, 222), (82, 188), (126, 188), (65, 235), (0, 263)], "#64705a")
        poly(
            [(0, 253), (134, 185), (162, 188), (56, 254), (39, 252), (0, 279)],
            "#6d745c",
        )
        poly([(136, 324), (192, 230), (443, 202), (562, 221), (575, 323)], "#3c4b43")
        for x in [-155, -52, 26, 110, 232, 382, 541, 702, 1025]:
            xx = 102 + (x - 102) * 0.27
            line([(xx, 192), (x, 324)], "#34463e", 2)
            line([(xx + 2, 193), (x + 3, 324)], "#63705c")
        for y in (195, 209, 233, 272, 320):
            line(
                [(0, y + 5), (191, y - 5), (575, y + int((y - 188) * 0.24))], "#34473e"
            )
        for x, y in [
            (48, 235),
            (117, 282),
            (358, 242),
            (84, 202),
            (464, 268),
            (261, 292),
            (380, 212),
        ]:
            line(
                [
                    (x - 9, y + 2),
                    (x - 6, y + 2),
                    (x - 3, y),
                    (x + 7, y),
                    (x + 10, y - 2),
                    (x + 15, y - 2),
                ],
                "#34443d",
            )
        for x, y in [
            (57, 255),
            (164, 230),
            (108, 256),
            (343, 244),
            (291, 290),
            (95, 298),
            (227, 285),
            (371, 219),
        ]:
            for _ in range(12):
                xx = rng.randint(x - 18, x + 18)
                yy = rng.randint(y - 5, y + 5)
                poly(
                    [(xx, yy), (xx + 5, yy - 1), (xx + 9, yy), (xx + 3, yy + 1)],
                    rng.choice(("#616957", "#56614f", "#3c4b43")),
                )

    jagged_region(floor, floor_detail)
    # Open door to the coke yard: warm haze, distant chimney and a conveyor crossing.
    door = [(66, 112), (127, 108), (127, 187), (66, 196)]
    poly(door, "#bc9465")

    def yard():
        poly([(60, 108), (131, 105), (131, 141), (61, 152)], "#d3b27c")
        for x, y, h, w in [
            (68, 148, 22, 5),
            (85, 147, 13, 7),
            (114, 148, 26, 4),
            (111, 137, 20, 3),
        ]:
            poly([(x, y), (x + 1, y - h), (x + w - 1, y - h), (x + w, y)], "#8f8269")
            line([(x + 1, y - h), (x + w - 1, y - h)], "#746e60")
        poly(
            [
                (61, 159),
                (83, 150),
                (91, 151),
                (99, 143),
                (104, 145),
                (117, 140),
                (138, 146),
                (138, 166),
                (61, 167),
            ],
            "#9b896a",
        )
        line([(57, 135), (132, 151)], "#776e5a", 2)
        line([(58, 139), (131, 156)], "#8e8065")
        for x in range(58, 133, 7):
            yy = 135 + (x - 58) // 4
            line([(x, yy + 1), (x + 4, yy + 4), (x + 6, yy + 1)], "#817963")
        poly(
            [
                (60, 157),
                (84, 153),
                (92, 156),
                (101, 151),
                (120, 155),
                (139, 150),
                (139, 174),
                (59, 174),
            ],
            "#697368",
        )
        poly([(57, 170), (86, 168), (130, 158), (130, 198), (55, 200)], "#ba9a6e")
        poly([(69, 189), (91, 173), (128, 165), (120, 175), (95, 181)], "#9c8d6b")
        for x, y in [(82, 180), (102, 169), (115, 171), (120, 178), (70, 188)]:
            line([(x, y), (x + 4, y - 1)], "#716f5d")

    jagged_region(door, yard)
    # Broad slant of sun from the open door across the shop floor.
    poly([(67, 196), (127, 186), (195, 200), (0, 271), (0, 237)], "#938a65")
    poly([(80, 195), (121, 189), (157, 198), (0, 255), (0, 243)], "#ae986b")
    poly([(0, 250), (129, 200), (135, 199), (6, 254)], "#c2aa78")
    for x, y, ll in [
        (36, 236, 11),
        (46, 229, 9),
        (75, 218, 12),
        (89, 215, 6),
        (63, 221, 5),
    ]:
        line([(x, y), (x + ll, y - 4)], "#8c8261")
    # Amber sky and distant gantries, viewed through the clerestory.
    aperture = [(148, 96), (507, -12), (508, 63), (148, 118)]
    poly(aperture, "#d4aa70")

    def glazing():
        poly([(130, 102), (510, -20), (510, 16), (131, 121)], "#efd28e")
        for x in range(150, 520, 32):
            y = int(122 - (x - 147) * 0.17)
            h = rng.randint(8, 27)
            poly(
                [
                    (x, y),
                    (x, y - h),
                    (x + 4, y - h - 3),
                    (x + 11, y - h - 3),
                    (x + 13, y - h),
                    (x + 15, y),
                ],
                "#ab8d67",
            )
            line([(x + 4, y - h - 2), (x + 9, y - h - 2)], "#bb9970")
        # The repeated asymmetric northlights trace the neighboring shed roofs through the glass.
        for x in range(192, 509, 34):
            yy = round(112 - (x - 148) * 0.155)
            poly(
                [
                    (x, yy),
                    (x + 22, yy - 13),
                    (x + 22, yy - 5),
                    (x + 34, yy - 8),
                    (x + 34, yy + 6),
                    (x, yy + 11),
                ],
                "#ad8761",
            )
            line([(x, yy), (x + 22, yy - 13)], "#a67e59")
            line([(x + 21, yy - 11), (x + 21, yy - 6)], "#d2ad79")
        line([(159, 112), (509, 31)], "#b19165", 2)
        for x in range(166, 502, 24):
            yy = int(112 - (x - 159) * 0.232)
            line([(x, yy), (x, yy + 5), (x + 22, yy - 5)], "#bb9968")

    jagged_region(aperture, glazing)
    # Tyre impressions, broken mortar and a shallow pool of cutting fluid.
    for i in range(9):
        x, y = 232 + i * 6, 272 - i * 2
        line([(x, y), (x + 4, y), (x + 7, y - 2)], "#53604f")
        line([(x + 1, y + 2), (x + 4, y + 1)], "#35473f")
    for x, y in [
        (65, 247),
        (117, 222),
        (138, 238),
        (89, 286),
        (294, 272),
        (382, 250),
        (137, 303),
    ]:
        path = [
            (x - 6, y + 3),
            (x, y + 1),
            (x + 4, y + 1),
            (x + 7, y - 2),
            (x + 12, y - 2),
            (x + 15, y - 4),
        ]
        line(path, "#37493f")
        line([(x + 3, y + 1), (x + 2, y + 4), (x - 1, y + 5)], "#37493f")
        line([(x + 7, y - 1), (x + 12, y - 1)], "#7e8268")
    oil = [
        (185, 269),
        (197, 267),
        (206, 268),
        (214, 267),
        (218, 264),
        (233, 263),
        (237, 261),
        (247, 261),
        (252, 263),
        (245, 266),
        (227, 268),
        (223, 271),
        (209, 272),
        (200, 273),
    ]
    poly(oil, "#3a4c44")
    line([(189, 269), (200, 269), (205, 270)], "#6a7868")
    line([(214, 269), (222, 267), (229, 267)], "#708171")
    # Two short lengths of threaded rebar lie in a parallel track below the tool bench.
    for x, y in [(307, 265), (312, 265)]:
        line([(x, y), (x + 41, y - 13)], "#30463f", 2)
        line([(x + 2, y - 1), (x + 40, y - 13)], "#7c836c")
    save("room")


def architecture():
    sheet()
    # Roof silhouette with underside and reflected edges of steel trusses.
    poly([(0, 0), (459, 0), (141, 95), (0, 119)], "#1b2b2d")
    poly([(0, 0), (281, 0), (118, 77), (0, 89)], "#293a39")
    for x in range(-120, 308, 30):
        poly([(x, 0), (x + 7, 0), (x - 61, 60), (x - 100, 75)], "#233434")
        line([(x + 7, 0), (x - 65, 61)], "#344440")
    poly([(0, 53), (192, 0), (225, 0), (0, 77)], "#15272a")
    line([(0, 76), (221, 0)], "#465248", 2)
    poly([(0, 89), (144, 66), (308, 16), (333, 11), (140, 77), (0, 104)], "#223332")
    line([(2, 99), (142, 73), (317, 17)], "#5b5d4c")
    # A gas line sags behind the rusting framing.
    line([(34, 37), (66, 62), (96, 78), (130, 85), (160, 81), (208, 59)], "#192c2e", 2)
    line([(34, 35), (69, 61), (96, 76), (130, 83), (160, 79)], "#536056")
    for offset, col in [(0, "#2e3934"), (3, "#88765b"), (5, "#283b3a")]:
        line([(140, 95 + offset), (504, -14 + offset)], col, 2)
    for offset, col in [(0, "#746c52"), (2, "#39443b"), (5, "#242f2d"), (7, "#635e49")]:
        line([(144, 118 + offset), (509, 61 + offset)], col, 2)
    line([(145, 108), (510, 30)], "#8c805f", 2)
    line([(145, 109), (510, 31)], "#5b614e")
    xs = [150, 168, 191, 218, 248, 282, 319, 361, 408, 458, 509]
    for i, x in enumerate(xs):
        up = round(96 - (x - 148) * 0.3)
        down = round(118 - (x - 148) * 0.152)
        line([(x - 2, up), (x, down)], "#535849", 3 if i < 4 else 4)
        line([(x + 1, up + 1), (x + 2, down - 1)], "#b69a6d")
        if i in (2, 5, 8):
            poly(
                [
                    (x, up + 1),
                    (x + 13, up - 3),
                    (x + 7, up + 10),
                    (x + 4, up + 5),
                    (x + 1, up + 15),
                ],
                "#65766a",
            )
            line([(x + 3, up + 13), (x + 7, up + 7), (x + 11, up + 2)], "#e6c48b")
        if i in (3, 7, 8):
            line(
                [
                    (x + 3, down - 1),
                    (x + 7, down - 8),
                    (x + 12, down - 6),
                    (x + 16, down - 13),
                ],
                "#f1d697",
            )
    # Fan cage in the clear right window, behind the descending hoist.
    oval(416, 12, 459, 58, None, "#6b6d53")
    oval(419, 15, 456, 55, None, "#998b65")
    line([(418, 32), (457, 38)], "#80775a")
    line([(438, 14), (437, 56)], "#8a7e5c")
    # Torn corrugated sheet, fixing plates and detached curled lower corners.
    sheetmetal = [
        (497, 0),
        (575, 0),
        (575, 125),
        (552, 127),
        (552, 122),
        (534, 125),
        (531, 113),
        (527, 121),
        (521, 119),
        (516, 130),
        (507, 132),
        (503, 120),
        (493, 123),
        (494, 89),
        (490, 85),
    ]
    poly(sheetmetal, "#4c5b51")

    def corrugations():
        for i in range(12):
            x = 487 + i * 8
            poly(
                [(x, 0), (x + 3, 0), (x + 1, 134), (x - 3, 137)],
                rng.choice(["#344a44", "#32433e", "#3c4c43"]),
            )
            line([(x + 4, 0), (x + 1, 135)], "#707260")
            yy = rng.randrange(6, 69)
            line([(x + 5, yy), (x + 4, yy + rng.randint(12, 38))], "#927451")
            line([(x + 5, yy), (x + 5, yy + 7)], "#ac8153")
        line([(491, 88), (576, 78)], "#383f36", 3)
        line([(491, 87), (576, 77)], "#91856b")
        for x in range(494, 578, 16):
            bolt(x, 86 - (x - 494) // 8)

    jagged_region(sheetmetal, corrugations)
    # Chipped flutes expose orange undercoat, still in strips where water tracked the folds.
    for x, y in [
        (502, 97),
        (509, 58),
        (519, 37),
        (525, 72),
        (537, 106),
        (545, 51),
        (556, 26),
    ]:
        line([(x, y), (x + 1, y + 4), (x, y + 12)], "#876344", 2)
        line([(x, y + 2), (x, y + 6)], "#b58454")
    # Massive roof braces and gusset plates emphasize workshop scale.
    for x, y, xx, yy, ww in [
        (16, 0, 106, 78, 9),
        (89, 0, 163, 72, 6),
        (234, 0, 195, 73, 5),
        (363, 0, 379, 22, 6),
        (538, 0, 493, 65, 8),
    ]:
        line([(x, y), (xx, yy)], "#14282a", ww)
        line([(x + 2, y), (xx + 2, yy)], "#4d5448", 2)
        line([(x - 2, y), (xx - 2, yy)], "#2d3c36")
    # Supports anchored into wall with rust and limewashed girders.
    for x, top, base, w in [
        (143, 83, 183, 7),
        (242, 90, 177, 7),
        (370, 70, 179, 10),
        (484, 56, 195, 11),
    ]:
        poly([(x, top), (x + w, top - 2), (x + w, base), (x, base + 1)], "#34483f")
        line([(x + 1, top), (x + 1, base)], "#748071", 2)
        line([(x + w, top), (x + w, base)], "#263934", 2)
        line([(x + 3, top + 6), (x + 3, top + 30)], "#9a8a66")
        for yy in range(top + 12, base - 3, 20):
            bolt(x + 3, yy, "#798370")
        box(x - 2, base - 4, x + w + 3, base, "#2d4038")
    # Street jamb, lintel, chipped paint; the opening remains warm.
    poly([(59, 111), (65, 110), (66, 194), (60, 197)], "#283a36")
    line([(64, 112), (65, 194)], "#d1a975", 2)
    poly([(126, 107), (137, 105), (137, 184), (127, 187)], "#273c37")
    line([(127, 110), (127, 185)], "#847b5e", 2)
    poly([(57, 109), (139, 102), (139, 109), (58, 117)], "#253932")
    line([(62, 110), (137, 103)], "#758170", 2)
    poly([(61, 197), (130, 185), (136, 187), (67, 200)], "#6d715a")
    for yy in [119, 135, 165, 178]:
        line([(131, yy), (132, yy + 4)], "#62705e")
    # A switchboard, conduit, gauges, workshop drawing and little tool hooks.
    line([(25, 91), (44, 96), (45, 162), (58, 161)], "#152b2c", 3)
    box(27, 117, 48, 141, "#203531")
    box(26, 115, 47, 140, "#5d6351")
    box(28, 117, 44, 137, "#3c4d41")
    for x in (31, 39):
        oval(x, 121, x + 3, 124, "#a49571")
        line([(x + 1, 128), (x + 2, 132)], "#202e29", 2)
    for x, y, w, h in [(159, 129, 16, 15), (181, 129, 12, 13), (336, 128, 16, 9)]:
        poly(
            [(x, y), (x + w, y - 2), (x + w - 1, y + h - 3), (x + 3, y + h)], "#a29c78"
        )
        for yy in range(y + 3, y + h - 3, 3):
            line([(x + 4, yy), (x + w - 4, yy - 1)], "#717460")
        d.point((x + 2, y + 1), fill="#d5bd8a")
    sign(395, 108, 82, 21, "车轴修配")
    line([(385, 141), (477, 135)], "#263d36", 3)
    line([(386, 139), (476, 133)], "#8b8b70")
    for i in range(8):
        x = 391 + 10 * i
        y = 139 - i
        if i in [0, 3, 4, 7]:
            line([(x, y), (x + 1, y + 13 + i % 4)], "#2b4139", 2)
            d.arc((x - 2, y + 10, x + 4, y + 17), 0, 182, fill="#a29773")
            line([(x, y + 2), (x, y + 8)], "#8d937a")
    # Long pipe running towards valve assembly.
    line([(147, 172), (215, 165), (361, 161), (386, 158), (480, 158)], "#21392f", 4)
    line([(148, 170), (215, 163), (361, 159), (386, 156), (480, 156)], "#676e55")
    for x, y in [(155, 170), (213, 164), (339, 161), (409, 157)]:
        box(x, y - 2, x + 3, y + 3, "#324838")
        line([(x, y - 2), (x + 2, y - 2)], "#909276")
    # Broken steel locker at the rear right.
    poly([(507, 147), (540, 143), (547, 148), (546, 196), (507, 198)], "#384c42")
    for x in [509, 525]:
        box(x, 149, x + 12, 193, "#566557")
        line([(x, 149), (x, 194)], "#879078")
        for yy in (154, 157, 160):
            line([(x + 3, yy), (x + 9, yy)], "#34483e")
        bolt(x + 10, 172)
    # Overhead travelling beam and chain trolley. Its hanging block swings in-game.
    beam = [(81, 42), (325, 8), (346, 5), (346, 12), (82, 50)]
    poly(beam, "#273e3a")
    line([(81, 42), (347, 4)], "#65705b", 2)
    line([(82, 51), (350, 12)], "#111f22", 3)
    line([(83, 48), (346, 9)], "#7a7259")
    for x in range(93, 345, 27):
        yy = 46 - round((x - 83) * 0.148)
        bolt(x, yy, "#8c8b6e")
    for x in [284, 301]:
        y = 20 - round((x - 284) * 0.15)
        oval(x - 4, y - 4, x + 4, y + 4, "#5a6756", "#172b2a")
        oval(x - 1, y - 2, x + 1, y, "#a5926c")
    poly([(281, 21), (308, 17), (306, 24), (297, 29), (288, 28)], "#3c4c40")
    line([(283, 21), (305, 18)], "#a28960")
    bolt(291, 24)
    # Insulators, water damage and riveted straps.
    for x, y in [(37, 52), (70, 57), (158, 52)]:
        box(x, y, x + 3, y + 5, "#737b63")
        line([(x - 1, y + 2), (x + 4, y + 2)], "#9a9473")
    line([(37, 56), (53, 69), (70, 62), (102, 72), (158, 57)], "#1a2b2c")
    for x, y in [(215, 107), (332, 89), (452, 70)]:
        line([(x, y), (x, y + 6), (x + 1, y + 7), (x + 1, y + 13)], "#8c7656")
        line([(x + 3, y), (x + 3, y + 8)], "#927753")
    # Wall charts, chalked dimensions, cable coils and folded oil rags.
    for x, y in [(203, 127), (311, 133)]:
        line([(x, y + 6), (x + 22, y + 4)], "#829380")
        line([(x + 1, y + 4), (x + 1, y + 7)], "#829380")
        line([(x + 20, y + 2), (x + 20, y + 5)], "#829380")
        for j in (3, 8, 17):
            line([(x + j, y), (x + j + 2, y - 1)], "#829380")
    for i in range(3):
        d.arc(
            (355 - i * 2, 128 + i, 368 + i, 150 + i),
            -83,
            270,
            fill=["#294038", "#7c775a", "#394d40"][i],
            width=2,
        )
    roof_fall()
    # Deep radial cracks end in branching hairlines around the sprung pier.
    for path in [
        [(499, 125), (489, 127), (486, 135), (479, 138), (476, 147)],
        [(503, 105), (499, 103), (496, 94), (487, 89), (485, 84), (474, 81)],
        [(543, 141), (535, 147), (534, 155), (527, 162)],
    ]:
        line(path, "#2f4038", 2)
        line([(x - 1, y - 1) for x, y in path[:3]], "#828573")
    # A flaked roof rib leans into the open cabinet at the impact point.
    beam = [
        (565, 92),
        (571, 91),
        (568, 113),
        (559, 125),
        (559, 130),
        (549, 140),
        (548, 150),
        (538, 157),
        (532, 168),
        (520, 177),
        (516, 174),
        (519, 163),
        (532, 148),
        (536, 137),
        (549, 123),
        (553, 111),
    ]
    poly(beam, "#424a40")
    poly(
        [
            (565, 93),
            (569, 93),
            (565, 109),
            (556, 121),
            (552, 130),
            (543, 140),
            (540, 150),
            (527, 163),
            (522, 172),
            (518, 173),
            (520, 165),
            (531, 149),
            (537, 137),
            (548, 124),
            (554, 111),
        ],
        "#a39479",
    )
    poly(
        [
            (558, 116),
            (553, 129),
            (545, 136),
            (540, 147),
            (534, 151),
            (536, 141),
            (546, 128),
        ],
        "#817c67",
    )
    for x, y, ll in [
        (556, 116, 7),
        (551, 126, 4),
        (540, 139, 5),
        (534, 151, 6),
        (525, 163, 4),
    ]:
        line([(x, y), (x + ll, y - 2)], "#655b4d", 2)
        line([(x, y - 1), (x + 3, y - 2)], "#c7ae86")
    # The last cabinet was gutted. Its shelves and tangs show through an open door.
    poly([(511, 161), (537, 158), (539, 187), (512, 194)], "#293c35")
    for xx, yy in [(514, 171), (514, 182)]:
        line([(xx, yy), (535, yy - 3)], "#827f65", 2)
        line([(xx, yy + 2), (535, yy - 1)], "#3c4a3f")
    poly([(537, 158), (549, 150), (552, 153), (553, 183), (539, 190)], "#4f6153")
    line([(538, 159), (549, 152), (550, 177)], "#82917a")
    for yy in (158, 161, 164):
        line([(541, yy + 3), (548, yy - 1)], "#2e443b")
    # An entire hollow-core roof panel sits diagonally across the blown-out corner.
    # Its snapped end shows two voids and the prestressing wire still protruding.
    top = [
        (478, 158),
        (481, 153),
        (484, 153),
        (485, 148),
        (490, 149),
        (495, 144),
        (501, 142),
        (529, 116),
        (534, 111),
        (555, 92),
        (568, 89),
        (566, 97),
        (555, 110),
        (534, 131),
        (506, 157),
        (497, 164),
        (487, 166),
    ]
    poly(top, "#888673")
    poly(
        [
            (485, 150),
            (493, 145),
            (498, 144),
            (528, 116),
            (533, 113),
            (554, 93),
            (562, 92),
            (551, 102),
            (545, 109),
            (532, 118),
            (517, 135),
            (503, 145),
            (495, 153),
            (485, 159),
            (480, 159),
        ],
        "#b5a180",
    )
    poly(
        [
            (492, 158),
            (500, 150),
            (525, 129),
            (536, 117),
            (558, 100),
            (552, 108),
            (543, 113),
            (529, 129),
            (520, 136),
            (508, 150),
            (497, 160),
        ],
        "#a19475",
    )
    poly(
        [
            (497, 164),
            (506, 155),
            (535, 127),
            (542, 123),
            (567, 95),
            (567, 109),
            (562, 114),
            (558, 121),
            (534, 143),
            (526, 147),
            (511, 160),
            (507, 166),
            (494, 173),
        ],
        "#60695b",
    )
    poly(
        [
            (500, 163),
            (511, 155),
            (518, 147),
            (526, 143),
            (541, 127),
            (551, 121),
            (544, 129),
            (532, 143),
            (522, 150),
            (512, 158),
            (506, 167),
            (496, 171),
        ],
        "#78806b",
    )
    # Ragged aggregate and snapped concrete ribs; two interior hollows read as dark elliptical slots.
    end = [
        (478, 157),
        (482, 153),
        (487, 154),
        (490, 151),
        (494, 154),
        (497, 153),
        (506, 159),
        (505, 165),
        (501, 168),
        (500, 172),
        (495, 174),
        (491, 172),
        (487, 174),
        (484, 168),
        (479, 168),
        (480, 163),
        (477, 162),
    ]
    poly(end, "#9c8c71")
    poly(
        [
            (479, 156),
            (482, 153),
            (486, 155),
            (490, 152),
            (495, 155),
            (498, 154),
            (505, 158),
            (501, 160),
            (497, 158),
            (492, 159),
            (488, 157),
            (482, 159),
        ],
        "#c1aa85",
    )
    poly(
        [
            (480, 160),
            (484, 158),
            (487, 159),
            (487, 163),
            (485, 165),
            (482, 165),
            (481, 163),
        ],
        "#354a42",
    )
    poly(
        [
            (491, 162),
            (495, 159),
            (499, 160),
            (500, 164),
            (498, 167),
            (495, 168),
            (492, 166),
        ],
        "#384a42",
    )
    line([(482, 163), (484, 164), (486, 163)], "#71745e")
    line([(494, 166), (496, 167), (498, 165)], "#78806a")
    li = [(480, 166), (476, 166), (470, 170), (464, 170)]
    line(li, "#5c5140", 2)
    line(li[:2], "#bb9768")
    line([(491, 173), (486, 177), (481, 178), (477, 180)], "#675742", 2)
    line([(492, 172), (487, 176)], "#b38e61")
    for xx, yy in [
        (501, 151),
        (514, 139),
        (526, 131),
        (539, 117),
        (547, 111),
        (553, 103),
    ]:
        line([(xx - 1, yy + 1), (xx + 2, yy), (xx + 6, yy - 4)], "#d0b994")
    for xx, yy in [
        (486, 166),
        (491, 157),
        (488, 170),
        (500, 164),
        (495, 170),
        (482, 156),
        (491, 161),
    ]:
        d.point((xx, yy), fill="#cfb38c")
    # Spalled courses, pieces of lintel and firebrick gather against the retaining wall.
    rubble = [
        (479, 195),
        (485, 190),
        (491, 191),
        (498, 186),
        (505, 185),
        (510, 178),
        (516, 179),
        (522, 168),
        (528, 166),
        (533, 169),
        (541, 160),
        (546, 160),
        (551, 151),
        (562, 150),
        (575, 140),
        (575, 206),
        (542, 211),
        (495, 202),
    ]
    poly(rubble, "#565e50")
    for i, (xx, yy, w, h) in enumerate(
        [
            (550, 151, 28, 22),
            (535, 164, 28, 16),
            (522, 168, 23, 18),
            (509, 181, 20, 13),
            (493, 188, 20, 10),
            (545, 175, 31, 19),
            (530, 183, 21, 15),
            (556, 190, 25, 12),
            (515, 190, 18, 10),
            (488, 194, 12, 6),
            (547, 192, 12, 9),
        ]
    ):
        stone(xx, yy, w, h, "#4c5345", "#77765f", "#a89575", i)
        if w > 20:
            line([(xx + 6, yy + 4), (xx + 10, yy + 4), (xx + 13, yy + 2)], "#b6a582")
            line([(xx + 9, yy + 7), (xx + 12, yy + 6)], "#7f7760")
    line([(512, 185), (516, 173), (520, 169), (527, 168)], "#69543e", 2)
    line([(513, 183), (516, 173)], "#b18b60")
    save("structure")


def contents():
    sheet()
    # A wall rack of heavy bar stock. Crooked ends break the otherwise straight bank.
    for x, y in [(147, 161), (193, 157)]:
        line([(x, y), (x + 8, y + 20)], "#243932", 3)
    for i in range(4):
        y = 163 + i * 4
        line([(117 + i * 3, y + 7), (202 + i * 5, y - 5)], "#283a32", 3)
        line(
            [(117 + i * 3, y + 6), (202 + i * 5, y - 6)],
            ["#87866b", "#777a60", "#737b65", "#88917b"][i],
        )
    # Long casting shadow and compact, dark contact patches.
    poly(
        [
            (145, 247),
            (185, 227),
            (339, 196),
            (396, 203),
            (381, 221),
            (267, 246),
            (201, 266),
            (125, 278),
            (103, 275),
        ],
        "#34463e",
    )
    poly(
        [(157, 251), (281, 217), (372, 210), (344, 229), (224, 257), (167, 264)],
        "#2c4039",
    )
    poly([(187, 250), (223, 245), (241, 251), (210, 262), (179, 261)], "#263b34")
    poly(
        [(324, 222), (356, 213), (370, 216), (368, 229), (334, 237), (315, 235)],
        "#263b34",
    )
    # Plinth, massive splayed cast iron standards, oil doors.
    leftfoot = [
        (185, 224),
        (212, 221),
        (226, 225),
        (224, 247),
        (230, 253),
        (210, 260),
        (184, 258),
        (185, 251),
    ]
    poly(leftfoot, "#273c38")
    poly(
        [
            (185, 225),
            (206, 222),
            (212, 228),
            (209, 252),
            (213, 256),
            (186, 254),
            (189, 249),
        ],
        "#476457",
    )
    poly([(209, 226), (225, 221), (225, 244), (230, 252), (211, 257)], "#345045")
    poly(
        [(190, 231), (202, 231), (204, 233), (202, 249), (190, 250), (193, 246)],
        "#365346",
    )
    line([(187, 227), (207, 225), (208, 248)], "#76846d")
    line([(190, 254), (210, 256), (226, 251)], "#6d7861")
    poly(
        [
            (327, 194),
            (348, 191),
            (361, 195),
            (357, 216),
            (364, 224),
            (346, 231),
            (323, 229),
            (329, 221),
        ],
        "#345046",
    )
    poly(
        [(329, 199), (346, 196), (343, 219), (348, 226), (326, 225), (332, 219)],
        "#4a6758",
    )
    poly(
        [(346, 196), (357, 195), (353, 216), (358, 222), (347, 226), (342, 222)],
        "#2d493f",
    )
    line([(329, 199), (345, 195), (344, 212)], "#7e8e73")
    line([(326, 226), (346, 228), (361, 223)], "#708168")
    for x, y in [(189, 255), (217, 254), (329, 225), (355, 224)]:
        bolt(x, y)
    # Chip pan, bed and polished ways, long axis tilted toward the upper right.
    poly(
        [(158, 215), (346, 177), (382, 188), (384, 195), (189, 239), (158, 231)],
        "#2b3d35",
    )
    poly([(158, 215), (346, 177), (382, 187), (192, 230)], "#8a7b59")
    poly([(163, 216), (347, 180), (374, 188), (192, 227)], "#435046")
    line([(158, 215), (191, 229), (381, 187)], "#aaa382", 2)
    poly(
        [(162, 223), (191, 234), (380, 192), (380, 198), (192, 242), (162, 233)],
        "#354b41",
    )
    line([(192, 235), (378, 194)], "#6e7b65", 2)
    for x in range(204, 379, 18):
        y = 234 - int((x - 193) * 0.226)
        line([(x, y - 1), (x + 1, y + 3)], "#314038", 2)
        d.point((x + 1, y), fill="#a59770")
    for dy in (0, 5):
        line([(184, 214 + dy), (355, 179 + dy)], "#202f2d", 4)
        line([(184, 212 + dy), (355, 177 + dy)], "#b5ab85", 2)
        line([(186, 213 + dy), (355, 178 + dy)], "#748172")
    # Headstock gearbox, inclined casting with contrasting machined flange and ribs.
    casting = [
        (164, 203),
        (167, 182),
        (178, 175),
        (196, 172),
        (210, 176),
        (219, 183),
        (219, 203),
        (204, 214),
        (177, 218),
        (165, 215),
    ]
    poly(casting, "#273b36")
    poly(
        [
            (166, 188),
            (176, 178),
            (192, 175),
            (201, 180),
            (203, 207),
            (178, 214),
            (165, 212),
        ],
        "#527467",
    )
    poly(
        [(178, 178), (194, 173), (207, 176), (215, 182), (199, 187), (191, 182)],
        "#86927b",
    )
    poly(
        [(166, 188), (177, 180), (190, 178), (194, 181), (179, 184), (171, 190)],
        "#92a188",
    )
    poly([(202, 187), (216, 182), (218, 204), (202, 212)], "#354f45")
    poly(
        [(167, 196), (178, 186), (194, 184), (197, 187), (195, 202), (169, 208)],
        "#47675c",
    )
    line([(166, 205), (178, 209), (199, 204)], "#7d8d74")
    line([(167, 212), (179, 216), (202, 210)], "#948b6b")
    for x in (171, 176, 181):
        line([(x, 199), (x + 5, 197)], "#2f4d45", 2)
        line([(x, 198), (x + 4, 196)], "#78917c")
    for x, y in [
        (166, 191),
        (191, 182),
        (194, 203),
        (175, 211),
        (208, 204),
        (213, 184),
    ]:
        bolt(x, y)
    # Oil inspection glass and selector with a worn ivory tip.
    oval(178, 183, 187, 190, "#40554d", "#98a18b")
    oval(180, 184, 185, 188, "#aa986b")
    line([(182, 187), (184, 185)], "#39453c")
    line([(187, 197), (191, 190)], "#202c29", 2)
    box(190, 188, 193, 191, "#b1aa86")
    # Displaced rear flywheel and bearing housings.
    oval(196, 174, 218, 201, "#2b3933", "#89917b")
    oval(198, 175, 219, 199, "#566c5f", "#98a58f")
    oval(202, 178, 219, 198, "#344d44", "#a4a98b")
    oval(205, 180, 222, 197, "#657669", "#343e36")
    # Chuck with staggered jaws, then the stock mounted between centers.
    for i, color in enumerate(["#526158", "#849184", "#516358", "#9b9f87"]):
        oval(211 + i * 2, 179, 223 + i * 2, 196, color)
    oval(218, 180, 231, 195, "#5b6b60", "#acac92")
    for pts in [
        [(222, 180), (225, 179), (227, 183), (223, 184)],
        [(220, 188), (223, 187), (225, 190), (223, 193)],
        [(226, 187), (231, 184), (232, 186), (228, 190)],
    ]:
        poly(pts, "#c2bd98")
    line([(226, 187), (317, 169)], "#3b473f", 6)
    line([(226, 184), (318, 166)], "#d0bf92", 2)
    line([(227, 187), (316, 169)], "#8c967e", 2)
    for x in range(229, 264, 3):
        y = 185 - round((x - 227) * 0.2)
        line([(x, y + 3), (x + 2, y - 1)], "#4a594e")
        d.point((x + 1, y), fill="#b4b293")
    # Tailstock has a crank, a pale top cap and a locking lever.
    poly(
        [
            (308, 168),
            (317, 162),
            (324, 154),
            (338, 153),
            (344, 156),
            (343, 169),
            (351, 174),
            (334, 181),
            (308, 178),
        ],
        "#35554b",
    )
    poly(
        [
            (310, 167),
            (318, 163),
            (326, 155),
            (339, 154),
            (337, 159),
            (325, 162),
            (320, 171),
            (308, 173),
        ],
        "#819582",
    )
    poly(
        [
            (322, 165),
            (330, 159),
            (340, 159),
            (338, 169),
            (345, 172),
            (334, 177),
            (321, 176),
        ],
        "#527568",
    )
    line([(312, 176), (333, 179), (350, 173)], "#acaa86", 2)
    line([(343, 159), (353, 157)], "#bcc0a0", 2)
    wheel(354, 157, 4, 8, "#465d53", "#899a85", "#a5a587")
    line([(355, 152), (359, 149)], "#a7a78c", 2)
    line([(327, 164), (329, 157), (334, 151)], "#34433a", 2)
    oval(332, 147, 337, 152, "#968d68", "#24382f")
    # Carriage saddle, tool post and raised handles.
    poly(
        [(252, 190), (285, 183), (300, 188), (300, 197), (269, 204), (251, 198)],
        "#3a5a4c",
    )
    poly([(251, 189), (280, 182), (297, 186), (269, 194)], "#91a18a")
    line([(253, 190), (269, 196), (299, 188)], "#c4bd97")
    poly(
        [
            (257, 193),
            (267, 194),
            (272, 196),
            (273, 207),
            (254, 212),
            (249, 208),
            (250, 197),
        ],
        "#58776a",
    )
    poly([(272, 196), (291, 191), (291, 200), (274, 206)], "#375447")
    line([(253, 207), (265, 205)], "#809380")
    poly([(255, 184), (274, 180), (287, 183), (269, 188)], "#536759")
    line([(254, 184), (269, 189), (285, 184)], "#bdba98", 2)
    poly([(262, 174), (270, 172), (276, 175), (274, 184), (263, 186)], "#384d42")
    poly([(260, 173), (270, 170), (277, 173), (268, 176)], "#aaab8a")
    line([(266, 172), (266, 167), (282, 164)], "#c7b28a", 2)
    oval(280, 161, 285, 165, "#745e46", "#39473b")
    line([(261, 177), (251, 177)], "#c5b18a", 2)
    wheel(263, 204, 7, 7, "#50695c", "#91a38c", "#bfb18b")
    oval(265, 207, 269, 211, "#9f9676", "#374b40")
    # Front leadscrew has clearly readable alternating thread and cut shadow.
    line([(197, 227), (369, 190)], "#1c312b", 4)
    line([(199, 225), (370, 188)], "#a6a284", 3)
    for x in range(199, 370, 3):
        y = 225 - round((x - 199) * 0.215)
        line([(x, y + 2), (x + 2, y - 2)], "#495c50")
        d.point((x + 2, y - 2), fill="#c2b58e")
    for x in [199, 208, 276, 364, 370]:
        y = 225 - round((x - 199) * 0.215)
        line([(x, y - 2), (x + 1, y + 3)], "#405c4d", 3)
        d.point((x - 1, y - 2), fill="#a3a284")
    # A catch tray with curled bronze swarf in front of the head.
    for _ in range(32):
        x = rng.randint(171, 245)
        y = 217 - round((x - 171) * 0.185) + rng.randint(0, 5)
        line(
            [(x, y), (x + 2, y), (x + 3, y - 1)],
            rng.choice(["#9e946e", "#68735b", "#a99b70", "#394e40"]),
        )
    # No. 4 stencil on the oil door.
    line([(194, 238), (191, 244), (197, 243)], "#a7a384")
    line([(195, 237), (195, 247)], "#a7a384")
    # Small stool with two nested discs, close enough to show cast rim and rivets.
    for x, y, xx, yy in [
        (372, 228, 367, 244),
        (384, 227, 391, 242),
        (378, 224, 380, 238),
    ]:
        line([(x, y), (xx, yy)], "#263d35", 3)
        line([(x, y), (xx - 1, yy)], "#647461")
    oval(365, 219, 387, 230, "#33493d")
    oval(365, 217, 387, 225, "#796c50", "#a89770")
    line([(369, 222), (379, 221), (384, 219)], "#a49773")
    # Bench, drawers and its cut timber lip. The nearest drawer remains readable.
    poly(
        [(397, 230), (443, 221), (554, 223), (572, 239), (512, 252), (420, 253)],
        "#2e4038",
    )
    drift()
    # The same legs cast cool shadows on the new ash layer. Grain remains visible between.
    poly(
        [
            (437, 241),
            (455, 237),
            (518, 222),
            (532, 222),
            (486, 241),
            (458, 250),
            (442, 250),
        ],
        "#5e604e",
    )
    poly([(414, 246), (426, 243), (444, 239), (435, 244), (418, 248)], "#6d6b55")
    for x, y, h in [(396, 211, 31), (451, 225, 33), (536, 205, 31), (519, 215, 35)]:
        poly([(x, y), (x + 6, y), (x + 4, y + h), (x, y + h + 1)], "#334539")
        line([(x + 1, y), (x + 1, y + h - 2)], "#7c7f61")
    poly([(393, 208), (476, 190), (545, 202), (457, 225)], "#a58d67")
    poly(
        [(394, 208), (456, 220), (543, 201), (545, 205), (457, 231), (393, 216)],
        "#5c5441",
    )
    line([(394, 208), (457, 221), (543, 201)], "#bdab80", 2)
    line([(399, 214), (453, 227)], "#927e58")
    for x, y in [
        (405, 209),
        (417, 205),
        (431, 203),
        (449, 211),
        (462, 212),
        (488, 204),
        (502, 199),
    ]:
        line([(x, y), (x + 9, y - 2)], "#887457")
    poly([(408, 217), (454, 228), (454, 242), (408, 231)], "#3f4f40")
    poly([(456, 227), (514, 212), (514, 228), (456, 243)], "#475a47")
    for x in range(461, 514, 16):
        y = 228 - round((x - 456) * 0.25)
        line([(x, y), (x, y + 10)], "#2f4837")
    line([(416, 221), (437, 226)], "#a49d79", 2)
    line([(467, 227), (477, 224)], "#a3a37e", 2)
    # Someone pulled out the left drawer and picked its tray clean. The pry bar scored
    # the paint around the lock. Rolled runners protrude over the darker, empty case.
    poly([(409, 218), (444, 227), (444, 239), (409, 230)], "#283e35")
    line([(410, 218), (443, 227)], "#807b60")
    line([(411, 229), (443, 238)], "#697560")
    line([(409, 227), (401, 230), (427, 237), (441, 234)], "#636752", 2)
    line([(404, 229), (427, 235), (439, 233)], "#b3a381")
    poly(
        [(397, 229), (409, 227), (428, 232), (433, 235), (426, 238), (396, 232)],
        "#8f8061",
    )
    poly([(396, 231), (425, 237), (426, 245), (396, 238)], "#5a5946")
    line([(398, 232), (425, 238)], "#baaa80")
    line([(406, 237), (412, 239)], "#938c6a")
    for xx, yy in [(437, 222), (438, 225), (442, 226)]:
        line([(xx - 3, yy - 1), (xx + 4, yy + 1)], "#b59b70")
    # Work gloves, with separate splayed fingers, dirty greased palm and welt.
    poly(
        [
            (406, 205),
            (411, 202),
            (418, 202),
            (420, 199),
            (422, 200),
            (421, 203),
            (426, 202),
            (428, 203),
            (424, 206),
            (419, 209),
            (413, 209),
        ],
        "#726e52",
    )
    poly(
        [
            (407, 204),
            (411, 201),
            (418, 201),
            (420, 198),
            (421, 199),
            (420, 202),
            (426, 200),
            (427, 201),
            (422, 204),
            (428, 203),
            (427, 205),
            (422, 206),
            (418, 208),
            (414, 207),
        ],
        "#c5b797",
    )
    line([(407, 204), (412, 206), (414, 204)], "#918b6b")
    poly(
        [
            (424, 204),
            (428, 201),
            (433, 202),
            (437, 199),
            (439, 200),
            (436, 203),
            (442, 201),
            (441, 203),
            (436, 205),
            (440, 204),
            (440, 206),
            (434, 208),
            (432, 210),
            (426, 208),
        ],
        "#b8aa85",
    )
    line([(426, 206), (429, 208), (432, 206)], "#827b5d")
    # Knotted grain, mortises and offset end-grain checks identify the old beech top.
    for x, y, l in [
        (432, 198, 10),
        (443, 201, 15),
        (461, 199, 11),
        (454, 208, 10),
        (472, 212, 8),
        (502, 206, 9),
        (516, 201, 7),
    ]:
        line([(x, y), (x + 3, y), (x + l, y - 2)], "#8a7657")
        line([(x + 4, y - 1), (x + l - 1, y - 3)], "#bb9f74")
    line(
        [(475, 205), (479, 203), (486, 202), (489, 203), (482, 205), (475, 205)],
        "#8f7957",
    )
    line([(479, 204), (483, 203)], "#705f49")
    for x, y in [(399, 210), (445, 220), (467, 219), (528, 206)]:
        bolt(x, y, "#c2b38c")
    # Vise and parts tins on the bench.
    for x, y in [(483, 197), (495, 199)]:
        box(x, y - 4, x + 7, y, "#495c4d")
        oval(x, y - 6, x + 7, y - 3, "#9a9978", "#546b58")
    poly(
        [
            (508, 196),
            (503, 189),
            (505, 183),
            (511, 182),
            (514, 188),
            (521, 186),
            (519, 195),
        ],
        "#587062",
    )
    line([(503, 183), (512, 181)], "#b1ae8c", 2)
    line([(515, 189), (526, 186)], "#a1a487", 2)
    poly(
        [(506, 193), (508, 189), (514, 187), (515, 192), (519, 193), (510, 195)],
        "#496455",
    )
    line([(503, 182), (511, 180)], "#b7aa87", 2)
    line([(509, 185), (511, 185)], "#d7b786")
    line([(519, 189), (521, 195)], "#495346", 2)
    oval(520, 194, 523, 197, "#9c8d68")
    # Scavenger's empty socket case: only its paper parts chart and one socket remain.
    poly([(473, 198), (484, 195), (496, 197), (486, 201)], "#3e5144")
    poly([(474, 196), (476, 190), (487, 188), (489, 193)], "#475c50")
    line([(475, 191), (486, 189)], "#a0a181")
    for xx, yy in [(476, 197), (480, 196), (484, 196)]:
        oval(xx, yy, xx + 2, yy + 1, "#263c34")
    d.point((489, 197), fill="#c7ba91")
    poly(
        [(434, 199), (445, 197), (451, 198), (448, 199), (451, 200), (439, 203)],
        "#c5b590",
    )
    line([(438, 200), (446, 198)], "#84856c")
    # Three slab corners sit in open view beyond the bench shadow, each a different scale.
    for i, (x, y, w, h) in enumerate(
        [
            (399, 256, 25, 10),
            (369, 264, 15, 7),
            (443, 247, 20, 9),
            (345, 270, 9, 5),
            (434, 253, 11, 5),
            (487, 242, 16, 9),
        ]
    ):
        poly(
            [
                (x - 8, y + h),
                (x + 2, y + h - 2),
                (x + w, y + h - 3),
                (x + w - 2, y + h),
                (x + 5, y + h + 2),
            ],
            "#5c604f",
        )
        stone(x, y, w, h, "#525a4d", "#797b64", "#ac9b7c", i)
    # The foremost spall has its original straight shuttered edge, sheared across by a crack.
    poly(
        [
            (387, 260),
            (390, 256),
            (398, 251),
            (401, 252),
            (408, 248),
            (420, 249),
            (424, 252),
            (420, 255),
            (416, 257),
            (412, 262),
            (406, 262),
            (401, 266),
            (389, 265),
        ],
        "#626d5d",
    )
    poly(
        [
            (387, 260),
            (390, 256),
            (399, 251),
            (402, 252),
            (408, 248),
            (419, 249),
            (418, 252),
            (412, 253),
            (407, 256),
            (402, 257),
            (398, 261),
            (391, 262),
        ],
        "#af9f80",
    )
    poly(
        [
            (399, 261),
            (404, 257),
            (410, 256),
            (413, 253),
            (422, 251),
            (420, 255),
            (414, 258),
            (411, 261),
            (406, 261),
            (401, 265),
        ],
        "#8e8c72",
    )
    line([(399, 252), (401, 254), (399, 256), (402, 257), (401, 260)], "#707462")
    line([(389, 260), (394, 257), (397, 257)], "#c5b391")
    for xx, yy in [(399, 254), (403, 255), (414, 252), (406, 253), (391, 260)]:
        d.point((xx, yy), fill="#817f67")
    line([(420, 253), (427, 251), (430, 247), (435, 246)], "#625b46", 2)
    line([(420, 252), (427, 250)], "#b39872")
    # Soot-dark foreground: sawn H-column, floor cable and a cropped parts pallet.
    line(
        [(-4, 297), (32, 283), (53, 286), (66, 292), (94, 295), (121, 289), (144, 276)],
        "#253831",
        3,
    )
    line([(2, 295), (32, 282), (53, 285), (66, 291), (94, 294), (117, 290)], "#78806a")
    poly(
        [(0, 0), (28, 0), (22, 118), (21, 220), (34, 231), (32, 240), (0, 255)],
        "#1a2a2a",
    )
    poly([(4, 0), (12, 0), (10, 192), (6, 237), (0, 240)], "#2e433c")
    line([(23, 0), (18, 170), (20, 221)], "#52604f", 2)
    for x, y in [(14, 55), (13, 91), (12, 131), (11, 169), (12, 202)]:
        bolt(x, y, "#62705a")
    poly(
        [
            (0, 273),
            (20, 260),
            (46, 261),
            (61, 273),
            (44, 279),
            (57, 288),
            (41, 304),
            (56, 324),
            (0, 324),
        ],
        "#243631",
    )
    poly(
        [(0, 278), (21, 267), (39, 268), (44, 273), (26, 276), (21, 273), (0, 283)],
        "#3e4e40",
    )
    poly([(0, 307), (46, 290), (58, 293), (60, 298), (0, 320)], "#3f4d3e")
    line([(0, 307), (46, 291), (57, 293)], "#67715a")
    # A low pallet holding new flanged wheel blanks is cut by the foreground frame.
    poly([(406, 324), (413, 297), (498, 260), (576, 253), (576, 324)], "#1b2b28")
    poly([(412, 298), (486, 263), (574, 252), (575, 258), (416, 308)], "#435044")
    line([(416, 298), (486, 265), (574, 253)], "#72745b", 2)
    for x, y, rx, ry in [
        (540, 273, 30, 10),
        (493, 286, 28, 10),
        (548, 292, 38, 13),
        (472, 306, 31, 11),
    ]:
        oval(x - rx, y - ry, x + rx, y + ry, "#273831", "#151f21")
        oval(x - rx, y - ry - 3, x + rx, y + ry - 5, "#526052", "#74806a")
        oval(x - rx + 5, y - ry - 2, x + rx - 5, y + ry - 7, "#35483d", "#69725b")
        oval(x - 10, y - 5, x + 9, y + 1, "#68725b")
        oval(x - 6, y - 4, x + 5, y, "#23372f")
    poly([(487, 324), (525, 310), (555, 304), (575, 302), (575, 324)], "#26362d")
    # Broken sheet from the loading crane in the near corner, backed by pipes.
    poly(
        [
            (548, 0),
            (575, 0),
            (575, 178),
            (570, 185),
            (563, 184),
            (564, 152),
            (557, 149),
            (560, 136),
            (551, 139),
            (553, 95),
            (548, 86),
        ],
        "#162626",
    )
    line([(553, 0), (552, 88), (555, 95), (551, 137)], "#4f5a4c", 2)
    for x, y in [(558, 31), (558, 68), (559, 105), (567, 149)]:
        bolt(x, y, "#716b52")
    poly(
        [
            (523, 0),
            (575, 0),
            (575, 17),
            (546, 25),
            (545, 22),
            (537, 24),
            (542, 17),
            (531, 20),
            (534, 11),
        ],
        "#25342f",
    )
    line([(533, 19), (541, 16), (534, 22)], "#65513a")
    # Oil sheen and chips on the gearbox, steel rollers and floor beside the plinth.
    for x, y in [
        (169, 193),
        (174, 188),
        (185, 178),
        (205, 208),
        (323, 172),
        (334, 160),
        (337, 157),
        (262, 191),
        (257, 204),
        (189, 240),
        (195, 253),
        (340, 218),
    ]:
        line([(x, y), (x + 2, y - 1), (x + 4, y - 1)], "#99a58a")
        d.point((x + 3, y), fill="#795f43")
    for x, y in [
        (144, 252),
        (163, 259),
        (235, 250),
        (124, 262),
        (287, 237),
        (205, 273),
        (369, 240),
    ]:
        line([(x, y), (x + 2, y - 1), (x + 4, y - 1)], "#77826b")
        line([(x + 2, y), (x + 4, y)], "#263d37")
    # Soft spots of red primer, chipped enamel and tooling lines stay on the castings.
    for x, y, col in [
        (167, 206, "#87654b"),
        (173, 191, "#8c7652"),
        (192, 190, "#668474"),
        (169, 202, "#5e7869"),
        (191, 209, "#ac8e64"),
        (191, 230, "#74846d"),
        (329, 167, "#8c7856"),
        (341, 169, "#6f7f66"),
        (331, 206, "#71816a"),
    ]:
        line([(x, y), (x + 2, y), (x + 3, y - 1)], col)
    for x, y in [
        (177, 196),
        (183, 193),
        (186, 203),
        (322, 167),
        (335, 157),
        (210, 228),
        (227, 223),
        (339, 203),
    ]:
        d.point((x, y), fill="#a5ae8c")
    # Cast-in lettering and feed dial, with bolts around the spindle flange.
    box(169, 199, 181, 203, "#365348")
    for x in [170, 173, 176, 178]:
        line([(x, 200), (x + 1, 201)], "#91a385")
    for x, y in [(208, 180), (209, 193), (216, 196), (215, 178)]:
        bolt(x, y, "#a8ad91")
    save("machines")


def loose_objects():
    sheet()
    # The removable drive belt has two oblong loops, a laced copper joint and frayed ends.
    belt = [
        (255, 195),
        (259, 191),
        (265, 190),
        (273, 192),
        (283, 199),
        (285, 205),
        (282, 211),
        (275, 217),
        (268, 219),
        (261, 216),
        (256, 209),
        (255, 202),
        (258, 197),
    ]
    line([(x + 1, y + 2) for x, y in belt], "#273a32", 5)
    line(belt, "#594331", 5)
    line(belt, "#b08856", 3)
    line(belt[:8], "#dbb476")
    line(belt[8:], "#92734e")
    line(
        [
            (254, 202),
            (253, 197),
            (256, 194),
            (262, 193),
            (271, 198),
            (278, 202),
            (283, 201),
        ],
        "#715436",
        3,
    )
    line([(254, 200), (254, 197), (258, 194), (263, 194), (271, 199)], "#c49b62")
    for x, y in [(265, 215), (267, 216), (270, 216)]:
        line([(x, y + 2), (x + 1, y - 1)], "#e8bd79")
    save("belt")
    sheet()
    # Canvas-covered water flask attached to the corner hook, removable with its lanyard.
    line(
        [(453, 219), (451, 212), (455, 206), (459, 205), (464, 208), (464, 215)],
        "#554c37",
        2,
    )
    line([(452, 216), (453, 211), (456, 207), (460, 207)], "#bbab7b")
    poly(
        [
            (452, 217),
            (456, 215),
            (462, 214),
            (465, 219),
            (465, 225),
            (459, 229),
            (453, 228),
            (450, 225),
        ],
        "#374d40",
    )
    poly(
        [
            (452, 218),
            (457, 215),
            (461, 215),
            (463, 218),
            (463, 225),
            (457, 227),
            (452, 225),
        ],
        "#899473",
    )
    poly(
        [(453, 219), (457, 217), (459, 217), (459, 222), (455, 224), (452, 223)],
        "#b2b394",
    )
    line([(454, 218), (458, 226)], "#686c4e", 2)
    box(455, 212, 459, 215, "#8e7954")
    box(454, 211, 459, 212, "#c3ad78")
    save("water")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    background()
    architecture()
    contents()
    loose_objects()
