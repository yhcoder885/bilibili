"""Original portable scenery for the brickworks, workshop and draft hall."""

from math import cos, sin, pi
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[2] / "art"
random = Random(130919)


def sheet(w, h):
    global image, pen
    image = Image.new("RGBA", (w, h))
    pen = ImageDraw.Draw(image)


def poly(points, col):
    pen.polygon(points, fill=col)


def box(b, c):
    pen.rectangle(b, fill=c)


def line(points, c, w=1):
    pen.line(points, fill=c, width=w)


def oval(b, c):
    pen.ellipse(b, fill=c)


def save(id):
    image.save(out / f"cover-{id}.png", optimize=True)


def rivet(x, y, light="#bbb197", shade="#4a5750"):
    box((x - 1, y - 1, x + 1, y + 1), shade)
    line([(x - 1, y - 1), (x, y - 1)], light)


def wear(n, quad, pal):
    a, b, c, d = quad
    for i in range(n):
        u = random.uniform(0.035, 0.93)
        v = random.uniform(0.09, 0.93)
        x = round(
            (a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v
        )
        y = round(
            (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v
        )
        line(
            [
                (x, y),
                (x + random.choice([0, 0, 1, 2, 3]), y + random.choice([0, 0, 0, 1])),
            ],
            random.choice(pal),
        )


def frame(points, light, shadow):
    line(points[:2], light)
    line(points[1:3], shadow)
    line(points[2:], shadow)
    line([points[3], points[0]], light)


# Street switchgear: an old, split cast-iron lineside cabinet with two knife
# switch doors, a ceramic isolator and the broken cable trunk at the right end.
sheet(75, 48)
poly(
    [(0, 39), (19, 32), (53, 29), (74, 36), (70, 41), (24, 47), (8, 46)],
    (39, 37, 34, 94),
)
poly([(5, 37), (51, 32), (67, 34), (66, 39), (20, 45), (4, 42)], "#52564a")
front = [(14, 15), (61, 10), (61, 34), (14, 40)]
poly(front, "#a58a60")
poly([(4, 10), (14, 15), (14, 40), (4, 34)], "#796548")
poly([(4, 10), (52, 5), (62, 10), (14, 16)], "#c1ae81")
poly([(4, 10), (16, 14), (62, 9), (63, 12), (14, 18), (3, 13)], "#615e49")
line([(4, 9), (52, 4), (62, 9)], "#d8be90")
line([(15, 38), (61, 33)], "#6c674e", 2)
for x, dy in [(17, 0), (38, -2)]:
    q = [(x, 18 + dy), (x + 18, 16 + dy), (x + 18, 33 + dy), (x, 35 + dy)]
    poly(q, "#867a53" if dy else "#99885b")
    frame(q, "#b6a170", "#655c46")
    for j in range(3):
        line([(x + 3, 21 + dy + j * 2), (x + 12, 20 + dy + j * 2)], "#655f48")
    line([(x + 15, 24 + dy), (x + 15, 29 + dy)], "#4b5043", 2)
    line([(x + 15, 24 + dy), (x + 16, 24 + dy)], "#c3b28d")
    wear(29, q, ["#ac9468", "#7c6e50", "#998359", "#b49d75"])
for x, y in [(7, 16), (7, 29), (17, 19), (34, 17), (40, 17), (57, 15), (57, 31)]:
    rivet(x, y, "#d4bc8c", "#605a43")
box((20, 25, 26, 30), "#4b574c")
line([(22, 26), (24, 26), (22, 28), (24, 28)], "#c2ae7f")
# Fractured stoneware bushing, copper conductor and a draped cable.
box((48, 2, 51, 7), "#554e40")
for x, y in [(46, 3), (46, 5), (47, 7)]:
    line([(x, y), (53, y - 1)], "#b6b09a", 2)
line([(50, 1), (53, 0), (57, 1)], "#695d4a")
for path, c in [
    ([(61, 20), (64, 21), (66, 25), (65, 33), (69, 36), (73, 35)], "#494f47"),
    ([(60, 24), (63, 26), (62, 34), (66, 37), (70, 37)], "#716c53"),
]:
    line(path, c, 2)
save("switchbox")

# Workshop trolley: rolled handles, battered enamel drawers, a lower shelf
# carrying bearing races, individual casters and a dirty canvas apron.
sheet(66, 46)
poly([(0, 38), (40, 30), (65, 36), (51, 42), (18, 45)], (20, 34, 34, 104))
for x, y in [(14, 38), (47, 34), (58, 34), (25, 39)]:
    box((x - 1, y - 5, x + 1, y - 1), "#263c3b")
    oval((x - 3, y - 2, x + 2, y + 3), "#283b39")
    line([(x - 2, y - 1), (x, y - 2)], "#8c9682")
poly([(7, 27), (48, 23), (59, 26), (59, 30), (17, 36), (7, 32)], "#4a665b")
line([(16, 34), (56, 29)], "#8b9983", 2)
for x, y in [(9, 13), (16, 17), (49, 9), (57, 14)]:
    line([(x, y), (x, y + 18)], "#435e57", 3)
    line([(x - 1, y), (x - 1, y + 17)], "#8b9985")
poly([(9, 12), (48, 8), (58, 13), (58, 23), (16, 29), (9, 25)], "#49665d")
poly([(16, 17), (57, 12), (57, 23), (16, 29)], "#738779")
for j in range(2):
    line([(18, 21 + 5 * j), (55, 16 + 5 * j)], "#435d55")
    line([(32, 21 + 5 * j), (40, 20 + 5 * j)], "#bec0a2", 2)
poly([(4, 10), (48, 5), (63, 10), (18, 17)], "#9a9f85")
poly([(4, 10), (17, 15), (62, 9), (62, 12), (16, 19), (4, 14)], "#53685b")
line([(5, 10), (47, 5), (61, 9)], "#b8b69a")
line([(16, 16), (61, 10)], "#b8b495")
line([(6, 10), (5, 5), (9, 3), (15, 5), (15, 10)], "#809085", 2)
line([(6, 5), (9, 3), (14, 5)], "#c0bea0")
for x, y in [(24, 8), (38, 7), (46, 9)]:
    line([(x - 4, y), (x + 4, y - 1)], "#485b54", 2)
    box((x + 3, y - 3, x + 5, y - 1), "#52645c")
for x, y in [(24, 30), (32, 29), (41, 28)]:
    oval((x - 5, y - 1, x + 5, y + 1), "#b1ad91")
    oval((x - 2, y - 1, x + 2, y), "#526861")
poly([(42, 9), (48, 9), (54, 11), (55, 17), (51, 20), (48, 17), (48, 13)], "#ad8a6a")
line([(47, 10), (51, 13), (52, 18)], "#d0ad83")
wear(26, [(18, 19), (56, 14), (56, 23), (18, 28)], ["#7f8f7d", "#63786f", "#999e83"])
save("trolley")

# Dismounted rectangular return duct. The distorted flanged throat, seams and
# inspection plate distinguish it from the circular axial fan in the rear.
sheet(87, 49)
poly([(1, 33), (51, 25), (85, 33), (80, 41), (27, 48), (4, 42)], (16, 34, 43, 125))
top = [(4, 13), (52, 5), (77, 13), (28, 23)]
side = [(28, 23), (77, 13), (77, 31), (28, 43)]
poly(top, "#849592")
poly(side, "#566e72")
poly([(4, 13), (28, 23), (28, 43), (4, 30)], "#3d545d")
poly([(6, 15), (24, 23), (24, 36), (8, 29)], "#192e39")
poly([(7, 15), (24, 23), (23, 26), (8, 19)], "#647c7c")
poly([(7, 20), (10, 21), (11, 29), (8, 28)], "#3f5962")
line([(5, 14), (27, 23), (27, 41), (4, 31), (4, 14)], "#aaa68d", 2)
line([(7, 16), (23, 23), (23, 36)], "#425a60", 2)
for dx, dy in [(12, -2), (29, -5), (45, -8)]:
    seam = [(4 + dx, 13 + dy), (27 + dx, 22 + dy), (27 + dx, 41 + dy)]
    line(seam, "#465c61", 3)
    line([(x - 1, y - 1) for x, y in seam], "#a0aaa0")
line([(4, 13), (52, 5), (77, 13), (28, 23)], "#b6b59c")
line([(28, 41), (77, 30)], "#879489", 2)
wear(63, top, ["#8fa19a", "#6f8789", "#9aa49a", "#7e8b81"])
wear(75, side, ["#637c7c", "#70827e", "#485e65", "#827a66"])
poly([(40, 25), (51, 23), (51, 29), (40, 31)], "#7c877b")
line([(41, 26), (49, 24)], "#ada791")
for x, y in [
    (5, 16),
    (5, 29),
    (25, 25),
    (25, 37),
    (33, 25),
    (33, 37),
    (73, 17),
    (73, 29),
]:
    rivet(x, y, "#bbbaa1", "#43575d")
# Loose strip of asbestos-free woven air seal, folded over a rib.
poly(
    [
        (55, 7),
        (62, 9),
        (64, 12),
        (63, 16),
        (59, 19),
        (57, 22),
        (54, 20),
        (55, 15),
        (58, 12),
    ],
    "#8f735f",
)
line([(56, 9), (60, 11), (58, 15)], "#b79a79")
save("duct")

# Filter bank transport rack on low skids. Four individually spaced V-shaped
# pleated mats ride under a bent lifting handle.
sheet(59, 43)
poly([(2, 33), (41, 25), (58, 32), (44, 39), (18, 42)], (18, 35, 43, 105))
for j in range(4):
    x = 9 + j * 9
    y = 12 - j
    poly(
        [
            (x, y),
            (x + 6, y - 2),
            (x + 14, y + 3),
            (x + 13, y + 22),
            (x + 7, y + 24),
            (x, y + 20),
        ],
        "#7a796a",
    )
    poly([(x + 5, y), (x + 12, y + 3), (x + 11, y + 19), (x + 5, y + 16)], "#a49778")
    for k in range(3):
        line([(x + 5 + k * 2, y + 2 + k), (x + 5 + k * 2, y + 15 + k)], "#645f55")
    line([(x, y), (x + 6, y - 2), (x + 13, y + 2)], "#c2ad87")
poly([(4, 22), (17, 27), (52, 20), (52, 27), (17, 36), (4, 30)], "#4d6264")
line([(4, 22), (17, 27), (51, 20)], "#a3a894", 2)
line([(6, 30), (18, 35), (51, 27)], "#849687")
for x, y in [(5, 29), (17, 34), (48, 28)]:
    line([(x, y), (x - 1, y + 4)], "#36494e", 3)
    line([(x - 3, y + 4), (x + 3, y + 3)], "#a49b82")
for x, y in [(7, 23), (17, 28), (49, 22)]:
    rivet(x, y, "#c4b292", "#4a6061")
line([(10, 14), (11, 8), (15, 6), (42, 2), (45, 4), (44, 9)], "#6d8181", 2)
line([(12, 8), (15, 6), (41, 2)], "#a9b2a0")
save("filter")

# Occlusion silhouettes carry only alpha. At runtime they cut the *current*
# painted scene, including its lighting and collected-item state, into depth
# slices. No opaque background rectangle can conceal a character.
from PIL import ImageChops

atlas = Image.new("RGBA", (576, 972))


def silhouette(scene, source, regions):
    source_alpha = (
        Image.open(out / source)
        .convert("RGBA")
        .getchannel("A")
        .point(lambda v: 255 if v >= 210 else 0)
    )
    shapes = Image.new("L", (576, 324))
    draw = ImageDraw.Draw(shapes)
    for region in regions:
        draw.polygon(region, fill=255)
    alpha = ImageChops.multiply(source_alpha, shapes)
    band = atlas.crop((0, 324 * scene, 576, 324 * (scene + 1))).getchannel("A")
    combined = Image.new("RGBA", (576, 324), (255, 255, 255, 255))
    combined.putalpha(ImageChops.lighter(alpha, band))
    atlas.paste(combined, (0, 324 * scene))


silhouette(
    0,
    "tram.png",
    [
        [
            (16, 104),
            (258, 104),
            (258, 193),
            (206, 209),
            (148, 223),
            (81, 239),
            (25, 240),
            (16, 225),
        ]
    ],
)
silhouette(0, "street-snag.png", [[(497, 104), (575, 104), (575, 320), (497, 320)]])
silhouette(
    1,
    "shop-machines.png",
    [
        [
            (145, 155),
            (276, 137),
            (377, 143),
            (384, 188),
            (384, 200),
            (369, 203),
            (368, 219),
            (345, 227),
            (325, 228),
            (320, 221),
            (245, 240),
            (237, 247),
            (206, 257),
            (183, 258),
            (178, 248),
            (178, 237),
            (153, 228),
            (153, 206),
        ],
        [
            (393, 208),
            (506, 176),
            (551, 182),
            (552, 204),
            (542, 207),
            (541, 237),
            (536, 239),
            (536, 211),
            (525, 215),
            (524, 246),
            (518, 247),
            (518, 216),
            (459, 234),
            (450, 250),
            (440, 253),
            (439, 239),
            (418, 245),
            (405, 241),
            (405, 231),
            (395, 230),
        ],
        [(406, 323), (413, 296), (499, 259), (575, 252), (575, 323)],
        [
            (0, 259),
            (47, 259),
            (63, 272),
            (45, 281),
            (60, 290),
            (62, 301),
            (48, 310),
            (57, 323),
            (0, 323),
        ],
    ],
)
silhouette(
    2,
    "shaft-hall.png",
    [
        [
            (487, 228),
            (500, 220),
            (516, 220),
            (517, 205),
            (534, 205),
            (534, 214),
            (552, 213),
            (553, 223),
            (575, 227),
            (575, 238),
            (569, 242),
            (575, 290),
            (568, 294),
            (560, 245),
            (532, 242),
            (532, 256),
            (526, 266),
            (519, 268),
            (514, 264),
            (512, 242),
            (508, 241),
            (503, 267),
            (499, 268),
            (501, 238),
        ],
        [
            (0, 250),
            (13, 249),
            (31, 259),
            (40, 272),
            (46, 289),
            (36, 305),
            (29, 323),
            (0, 323),
        ],
    ],
)
atlas.save(out / "cover-silhouettes.png", optimize=True)
