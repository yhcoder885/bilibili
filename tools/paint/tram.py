"""Paint the wreck of the No. 06 workmen's tram, at native street coordinates."""

from pathlib import Path
import random
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SIZE = (576, 324)
paint = Image.new("RGBA", SIZE)
draw = ImageDraw.Draw(paint)
rng = random.Random(206)

# Scales of oxides, soot, enamel, dirty chrome and desilvered safety glass.
soot = "#211e25"
deep = "#30252a"
ox0 = "#482b2c"
ox1 = "#62342e"
red0 = "#71372e"
red1 = "#964733"
red2 = "#af5739"
red3 = "#cb6c43"
red4 = "#df8651"
rust = "#854832"
rust_light = "#be7750"
tar = "#363033"
cream0 = "#816248"
cream1 = "#aa8058"
cream2 = "#c99565"
cream3 = "#e4b47a"
cream4 = "#f2ce91"
blue0 = "#343e40"
blue1 = "#465859"
blue2 = "#607273"
blue3 = "#8c9990"
blue4 = "#adad96"
glass = "#514d47"
glass2 = "#756756"
clear = (0, 0, 0, 0)


def ip(p):
    return tuple(round(n) for n in p)


def polygon(points, col):
    draw.polygon([ip(p) for p in points], fill=col)


def line(points, col, width=1):
    draw.line([ip(p) for p in points], fill=col, width=width)


def pixel(x, y, col):
    draw.point((round(x), round(y)), fill=col)


def ellipse(box, col):
    draw.ellipse(ip(box), fill=col)


# Front face coordinates follow the two leaning corner posts. Side coordinates
# use projected distances, with each carriage resting at a slightly different pitch.
def nose(u, v):
    return (20.5 + u + 0.022 * v, 149 - 0.118 * u + 1.045 * v)


def side(x, v):
    if x < 175:
        top = 139.5 + (x - 94) * 0.177
        bottom = 236.2 - (x - 94) * 0.307
    else:
        top = 154.3 + (x - 177) * 0.128
        bottom = 211.4 - (x - 177) * 0.213
    return x, top + v * (bottom - top) / 96


def surface(transform, pts, col, stroke=False):
    (line if stroke else polygon)([transform(*pt) for pt in pts], col)


def front(pts, col, stroke=False):
    surface(nose, pts, col, stroke)


def flank(pts, col, stroke=False):
    surface(side, pts, col, stroke)


def fp(x, y, c):
    pixel(*nose(x, y), c)


# Underframe, truck castings, wheels and the flanges trailing into the dune.
polygon(
    [
        (22, 216),
        (89, 214),
        (171, 193),
        (243, 186),
        (250, 192),
        (238, 201),
        (189, 211),
        (119, 229),
        (73, 245),
        (48, 248),
        (29, 242),
    ],
    soot,
)
line([(31, 240), (48, 245), (68, 244), (124, 226), (166, 215)], blue0, 2)
for x, y, rx, ry in [
    (105, 225, 8, 12),
    (136, 215, 7, 9),
    (197, 201, 5, 7),
    (224, 195, 4, 6),
]:
    ellipse((x - rx, y - ry, x + rx, y + ry), soot)
    ellipse((x - rx + 1, y - ry + 2, x + rx - 1, y + ry - 1), blue0)
    ellipse((x - rx + 2, y - ry + 2, x + rx - 2, y + ry - 2), deep)
    line(
        [
            (x - rx + 2, y + 2),
            (x - rx + 3, y + ry - 4),
            (x, y + ry - 2),
            (x + rx - 2, y + ry - 4),
        ],
        blue1,
    )
    ellipse((x - 2, y - 3, x + 2, y + 2), cream0)
    pixel(x, y - 1, blue2)
for x1, x2, v in [(101, 142, 91), (110, 152, 87), (191, 230, 91)]:
    flank([(x1, v), (x2, v), (x2 - 2, v + 4), (x1 + 1, v + 4)], tar)
    flank([(x1, v), (x2, v)], blue1, True)
for x in [113, 118, 128, 135, 198, 211, 220]:
    flank([(x, 87), (x + 3, 85), (x + 3, 94), (x, 95)], blue0)

# Roof, clerestory and the hollowed-out articulated trailing car.
polygon(
    [
        (165, 155),
        (174, 149),
        (189, 150),
        (236, 157),
        (248, 160),
        (255, 165),
        (250, 168),
        (184, 159),
    ],
    ox0,
)
polygon(
    [
        (176, 152),
        (185, 150),
        (201, 152),
        (238, 158),
        (247, 161),
        (248, 163),
        (185, 156),
    ],
    cream1,
)
line([(184, 150), (194, 151), (210, 153), (235, 157)], cream3)
for x in [192, 206, 220, 233]:
    y = 151 + (x - 189) * 0.15
    line([(x, y), (x + 4, y + 2), (x + 5, y + 4)], rust)
flank(
    [
        (178, 0),
        (244, -1),
        (252, 4),
        (255, 14),
        (252, 54),
        (252, 78),
        (245, 90),
        (222, 87),
        (213, 95),
        (197, 95),
        (192, 99),
        (178, 95),
    ],
    ox1,
)
flank([(179, 4), (245, 3), (252, 10), (252, 55), (180, 56)], cream2)
flank(
    [(179, 56), (251, 52), (250, 83), (240, 88), (224, 86), (207, 92), (180, 92)], red1
)
flank([(181, 1), (245, 0), (251, 6), (247, 8), (181, 7)], cream3)
flank([(182, 47), (249, 46), (251, 51), (181, 53)], cream3)
flank([(181, 72), (249, 68), (249, 72), (181, 77)], cream2)
for a, b in [(182, 193), (195, 207), (209, 221), (223, 233), (235, 244), (246, 251)]:
    flank([(a, 11), (b, 12), (b, 45), (a, 47)], ox0)
    flank([(a + 1, 14), (b - 1, 16), (b - 1, 43), (a + 1, 44)], blue0)
    if a in [182, 209, 235]:
        flank(
            [
                (a + 2, 15),
                (b - 1, 16),
                (b - 2, 23),
                (b - 4, 25),
                (b - 4, 31),
                (b - 2, 29),
                (b - 1, 40),
                (a + 2, 42),
            ],
            clear,
        )
    else:
        flank([(a + 2, 16), (b - 1, 17), (a + 2, 39)], glass2)
        flank([(a + 1, 18), (a + 4, 16), (a + 1, 27)], cream2)
    flank([(a, 12), (b - 1, 12)], cream0, True)
    flank([(a + 1, 46), (b - 1, 44)], cream3, True)
flank([(249, 9), (253, 12), (251, 81), (248, 86)], ox1)
flank([(250, 17), (252, 18), (251, 40), (249, 41)], blue0)
flank([(251, 51), (253, 49), (253, 55), (251, 57)], red4)
flank(
    [
        (182, 83),
        (191, 81),
        (198, 83),
        (204, 80),
        (208, 82),
        (214, 79),
        (221, 81),
        (228, 76),
        (232, 77),
        (235, 74),
        (244, 75),
        (242, 86),
        (223, 85),
        (209, 92),
        (182, 94),
    ],
    ox1,
)
for x in [195, 208, 221, 235]:
    flank([(x, 53), (x, 69)], rust, True)
    flank([(x, 77), (x, 84)], red0, True)

# Buckled accordion. The offset black outlines retain the profile of the rubber ribs.
flank(
    [
        (162, 1),
        (166, -4),
        (173, -2),
        (179, 1),
        (183, 6),
        (182, 45),
        (184, 75),
        (181, 95),
        (165, 95),
        (163, 46),
    ],
    deep,
)
for x in [165, 168, 171, 174, 177, 180]:
    flank([(x, 1), (x + 1, 4), (x, 25), (x - 1, 51), (x + 1, 75), (x, 94)], blue0, True)
    flank(
        [(x + 1, 7), (x + 1, 24), (x, 51), (x + 2, 76)],
        cream0 if x in (171, 177) else "#524644",
        True,
    )
flank([(165, 0), (169, -2), (175, 0), (180, 2), (182, 5)], cream1, True)

# Main carriage. Torn skirt alternately exposes a wheel arch and the iron chassis.
flank(
    [
        (91, 0),
        (160, 0),
        (165, 4),
        (166, 46),
        (164, 93),
        (155, 96),
        (150, 95),
        (145, 92),
        (140, 95),
        (137, 90),
        (133, 86),
        (124, 86),
        (120, 90),
        (117, 98),
        (99, 99),
        (91, 95),
    ],
    ox0,
)
flank([(94, 4), (162, 3), (165, 7), (164, 57), (92, 57)], cream2)
flank(
    [
        (92, 55),
        (165, 51),
        (163, 88),
        (155, 94),
        (148, 93),
        (140, 92),
        (136, 85),
        (129, 82),
        (124, 84),
        (118, 89),
        (115, 96),
        (95, 97),
    ],
    red2,
)
flank(
    [
        (95, 65),
        (160, 56),
        (162, 58),
        (161, 77),
        (147, 81),
        (143, 75),
        (133, 76),
        (129, 79),
        (121, 82),
        (112, 89),
        (96, 90),
    ],
    red1,
)
flank([(95, 51), (164, 46), (164, 54), (95, 58)], cream3)
flank([(95, 71), (164, 65), (164, 69), (95, 75)], cream2)
flank([(95, 74), (161, 69)], rust_light, True)
flank([(96, 90), (116, 86), (115, 94), (96, 97)], ox1)
flank([(94, 0), (162, 0), (165, 4), (163, 7), (94, 7)], cream3)
flank([(94, 6), (164, 6), (164, 9), (94, 10)], cream0)
# Side glass. A pane is first recessed in a cast frame, then the remaining shards
# are painted around large punched-out areas. Poles and seat backs remain in view.
for a, b, kind in [(112, 130, 0), (132, 148, 1), (150, 162, 2)]:
    flank(
        [(a, 12), (b - 1, 11), (b, 13), (b, 45), (b - 2, 47), (a + 1, 50), (a, 48)], ox0
    )
    flank([(a + 1, 15), (b - 1, 14), (b - 1, 45), (a + 1, 48)], blue0)
    flank([(a + 2, 16), (b - 2, 15), (b - 2, 43), (a + 2, 46)], clear)
    if kind == 0:
        flank(
            [
                (a + 2, 16),
                (b - 2, 15),
                (b - 2, 30),
                (b - 6, 25),
                (b - 7, 30),
                (b - 9, 23),
                (b - 12, 24),
            ],
            glass2,
        )
        flank([(a + 3, 16), (b - 6, 15), (b - 12, 23)], cream2)
        flank(
            [
                (a + 2, 23),
                (a + 4, 29),
                (a + 4, 35),
                (a + 8, 39),
                (a + 10, 38),
                (a + 13, 42),
                (a + 15, 40),
                (b - 2, 43),
                (a + 2, 46),
            ],
            blue0,
        )
    elif kind == 1:
        flank([(a + 2, 16), (a + 9, 15), (a + 7, 21), (a + 5, 20), (a + 3, 29)], glass2)
        flank(
            [
                (b - 3, 17),
                (b - 2, 16),
                (b - 2, 43),
                (b - 7, 44),
                (b - 9, 40),
                (b - 6, 34),
                (b - 4, 35),
            ],
            blue1,
        )
    else:
        flank(
            [
                (a + 2, 15),
                (b - 2, 15),
                (b - 3, 25),
                (b - 5, 29),
                (b - 6, 25),
                (a + 2, 37),
            ],
            glass2,
        )
        flank([(a + 2, 16), (a + 7, 15), (a + 2, 24)], cream2)
    # Faded mohair bench and iron grip set far back in the body.
    flank(
        [
            (a + 3, 36),
            (a + 6, 35),
            (a + 8, 38),
            (a + 8, 43),
            (b - 2, 40),
            (b - 2, 45),
            (a + 3, 46),
        ],
        ox0,
    )
    flank([(a + 3, 36), (a + 6, 35), (a + 7, 37)], rust_light, True)
    flank([(b - 5, 18), (b - 5, 35)], blue2, True)
    flank([(a, 14), (a, 47)], cream0, True)
    flank([(a + 1, 50), (b, 46)], cream4, True)
    flank([(a + 2, 49), (b - 1, 46)], ox1, True)
    flank([(a + 1, 23), (b - 1, 21)], ox0, True)
# Bifold entrance. One lower leaf has stove in and its metal tread now hangs open.
flank([(95, 12), (109, 11), (111, 14), (111, 88), (105, 91), (97, 94), (94, 89)], ox0)
flank([(96, 13), (100, 14), (101, 55), (101, 89), (96, 90)], cream0)
flank([(102, 13), (109, 13), (109, 87), (103, 88)], red0)
flank([(97, 17), (99, 17), (100, 52), (97, 53)], blue0)
flank([(103, 17), (108, 16), (108, 49), (103, 53)], blue0)
flank([(104, 18), (108, 18), (106, 24), (106, 28), (104, 31)], cream1)
flank([(104, 33), (107, 28), (108, 44), (103, 48)], clear)
flank([(97, 55), (100, 54), (100, 84), (97, 85)], red1)
flank([(104, 56), (108, 54), (108, 84), (104, 85)], red1)
flank([(102, 16), (102, 87)], cream2, True)
flank([(108, 60), (109, 59), (109, 66), (108, 67)], blue3, True)
flank([(96, 91), (110, 87), (112, 89), (110, 93), (97, 98), (94, 96)], soot)
flank([(97, 92), (110, 88)], blue2, True)
flank([(96, 95), (108, 92)], blue1, True)
# Window sills and upper body framing continue up to the rounded front corner.
for x in (111, 131, 149, 163):
    flank([(x, 9), (x, 46)], cream3, True)
    flank([(x, 57), (x, 66)], red0, True)
for x in range(114, 161):
    if rng.random() < 0.70:
        y = rng.choice([82, 85, 87, 89, 94])
        flank(
            [(x, y), (x + rng.randrange(1, 4), y - 1)],
            rng.choice([ox1, red0, rust_light]),
            True,
        )

# Main roof crown, shoulder and rain gutter. Its overlapping metal skin reflects
# sunset in long broad planes, interrupted by longitudinal seams and tar patches.
polygon(
    [
        (18, 156),
        (19, 149),
        (24, 142),
        (32, 137),
        (53, 132),
        (63, 131),
        (78, 130),
        (91, 132),
        (115, 136),
        (141, 142),
        (161, 147),
        (168, 151),
        (168, 155),
        (160, 156),
        (94, 145),
        (35, 155),
    ],
    ox0,
)
polygon(
    [
        (20, 151),
        (24, 144),
        (33, 138),
        (54, 134),
        (73, 131),
        (84, 132),
        (97, 134),
        (119, 139),
        (151, 146),
        (161, 149),
        (163, 151),
        (96, 141),
        (52, 145),
    ],
    cream1,
)
polygon(
    [
        (31, 140),
        (40, 137),
        (61, 133),
        (72, 132),
        (84, 133),
        (138, 145),
        (147, 148),
        (133, 145),
        (78, 135),
        (54, 137),
    ],
    cream3,
)
polygon(
    [(80, 133), (93, 134), (116, 139), (135, 144), (130, 144), (94, 137), (85, 137)],
    cream4,
)
polygon(
    [
        (20, 150),
        (28, 144),
        (44, 141),
        (73, 137),
        (85, 137),
        (93, 139),
        (95, 144),
        (49, 150),
        (27, 156),
        (19, 155),
    ],
    red0,
)
line([(21, 150), (28, 145), (46, 141), (72, 137), (83, 137), (93, 140)], cream3)
line([(94, 141), (115, 144), (161, 153), (165, 153)], cream4)
line([(94, 144), (113, 147), (161, 155)], ox0)
for x, y in [(97, 135), (113, 139), (127, 142), (142, 145)]:
    line([(x, y), (x + 4, y + 1), (x + 7, y + 4), (x + 8, y + 6)], cream0)
    pixel(x + 6, y + 2, cream3)
# Roof equipment, with a collapsed collector shoe and torn catenary brush.
polygon(
    [(93, 136), (97, 131), (101, 129), (121, 132), (127, 136), (126, 140), (119, 140)],
    deep,
)
polygon([(96, 133), (101, 130), (117, 132), (122, 134), (120, 136)], cream1)
line([(101, 133), (118, 137), (125, 138)], blue1)
for x, y in [(98, 132), (113, 136), (119, 136)]:
    line([(x, y), (x + 1, y - 4), (x + 3, y - 4), (x + 3, y)], soot)
    line([(x, y - 3), (x + 4, y - 3)], blue2)
    pixel(x + 2, y - 5, cream2)
line([(100, 131), (112, 123), (126, 113), (116, 129), (114, 133)], ox0, 2)
line([(100, 131), (112, 122), (125, 112)], blue1)
line([(105, 131), (117, 125), (130, 116), (119, 132)], deep)
line([(112, 123), (125, 113)], cream1)
line([(115, 132), (124, 118)], cream0)
line([(118, 111), (121, 109), (130, 111), (136, 114), (138, 113)], deep)
line([(121, 109), (130, 110), (136, 112)], cream2)
line([(126, 112), (129, 114), (131, 116)], soot)
line([(139, 139), (142, 134), (146, 132), (149, 126), (151, 126), (153, 123)], ox1)
line([(141, 137), (145, 134), (149, 129), (150, 129)], cream0)
# Pair of slatted roof vents in front of the pantograph.
polygon(
    [(66, 134), (69, 130), (77, 128), (87, 129), (89, 131), (88, 133), (78, 132)], ox1
)
line([(70, 130), (77, 128), (85, 129)], cream2)
for x in [72, 75, 78, 81, 84]:
    line([(x, 131), (x + 1, 130)], soot)

# The rounded nose. Horizontal zones follow the crowned sheet metal and rake of
# the windscreens. Negative space around the skirt leaves the coupler exposed.
front(
    [
        (-2, 9),
        (0, 3),
        (7, -1),
        (24, -3),
        (48, -4),
        (63, -3),
        (72, -1),
        (74, 3),
        (74, 78),
        (69, 85),
        (57, 87),
        (54, 90),
        (31, 91),
        (15, 90),
        (5, 87),
        (0, 80),
        (-2, 61),
    ],
    ox0,
)
front(
    [
        (0, 7),
        (5, 3),
        (24, -1),
        (49, -2),
        (64, -1),
        (72, 2),
        (73, 46),
        (67, 51),
        (42, 54),
        (15, 54),
        (3, 49),
        (-1, 45),
    ],
    cream1,
)
front(
    [
        (8, 46),
        (9, 8),
        (24, 2),
        (49, -1),
        (64, 0),
        (69, 3),
        (70, 44),
        (61, 48),
        (38, 50),
    ],
    cream2,
)
front(
    [
        (7, 7),
        (12, 3),
        (26, 0),
        (47, -2),
        (62, -2),
        (70, 0),
        (72, 4),
        (67, 5),
        (58, 3),
        (29, 5),
    ],
    cream3,
)
front(
    [
        (-1, 45),
        (6, 49),
        (17, 50),
        (39, 50),
        (63, 47),
        (71, 44),
        (74, 42),
        (73, 75),
        (66, 82),
        (45, 88),
        (23, 90),
        (10, 87),
        (2, 82),
        (0, 69),
    ],
    red1,
)
front(
    [
        (4, 51),
        (16, 54),
        (39, 54),
        (62, 51),
        (72, 47),
        (72, 62),
        (62, 66),
        (38, 70),
        (17, 69),
        (6, 65),
    ],
    red2,
)
front(
    [
        (1, 47),
        (7, 49),
        (16, 51),
        (37, 51),
        (62, 48),
        (73, 44),
        (73, 47),
        (62, 51),
        (37, 54),
        (16, 54),
        (7, 52),
        (1, 50),
    ],
    cream3,
)
front([(1, 49), (6, 52), (16, 54), (38, 54), (61, 51), (72, 48)], cream0, True)
front(
    [
        (3, 73),
        (11, 77),
        (24, 79),
        (40, 78),
        (57, 75),
        (69, 71),
        (72, 68),
        (72, 72),
        (61, 77),
        (42, 81),
        (24, 82),
        (10, 80),
        (3, 76),
    ],
    ox1,
)
front(
    [
        (1, 66),
        (7, 69),
        (15, 71),
        (30, 72),
        (44, 70),
        (61, 65),
        (71, 62),
        (71, 65),
        (60, 68),
        (43, 73),
        (30, 75),
        (17, 74),
        (7, 72),
        (1, 69),
    ],
    cream2,
)
front(
    [(3, 67), (11, 69), (22, 71), (30, 71), (41, 69), (59, 65), (70, 61)], cream3, True
)
# Corner pillar, edge soft enough to turn the nose into the long side.
front([(68, 3), (72, 2), (75, 5), (74, 44), (71, 48), (68, 48)], cream0)
front([(71, 7), (73, 8), (72, 42), (70, 44)], cream3)
front([(72, 48), (74, 45), (73, 75), (69, 81), (69, 66)], red0)
front([(71, 50), (73, 49), (72, 60), (70, 62)], red3)
# Recess, weatherstripping and the warm rim of the two windshields.
front(
    [
        (3, 12),
        (6, 9),
        (21, 7),
        (45, 6),
        (62, 5),
        (68, 7),
        (68, 39),
        (64, 44),
        (43, 47),
        (16, 48),
        (6, 45),
        (3, 42),
    ],
    ox0,
)
front(
    [
        (4, 13),
        (7, 10),
        (21, 8),
        (45, 7),
        (62, 6),
        (66, 8),
        (67, 39),
        (63, 43),
        (43, 46),
        (16, 47),
        (7, 44),
        (4, 41),
    ],
    blue0,
)
front(
    [(6, 13), (9, 11), (31, 8), (32, 10), (32, 44), (17, 45), (8, 42), (6, 39)], glass
)
front([(37, 10), (40, 8), (60, 7), (64, 9), (63, 39), (60, 42), (37, 44)], blue1)
# Shadows at the top of the cab, empty glass, angular remaining shards.
front([(8, 14), (11, 13), (29, 10), (30, 13), (30, 42), (16, 43), (9, 40)], clear)
front([(38, 12), (43, 10), (60, 9), (62, 10), (61, 39), (59, 40), (38, 42)], clear)
front(
    [
        (6, 13),
        (10, 10),
        (28, 9),
        (27, 13),
        (23, 14),
        (21, 18),
        (17, 17),
        (15, 22),
        (13, 21),
        (12, 25),
        (6, 31),
    ],
    glass2,
)
front([(8, 12), (24, 10), (17, 15), (13, 15), (10, 19), (8, 19)], blue3)
front([(7, 11), (19, 10), (13, 13), (8, 15)], cream3)
front(
    [
        (9, 38),
        (12, 36),
        (16, 37),
        (18, 36),
        (20, 39),
        (23, 37),
        (24, 34),
        (27, 32),
        (28, 28),
        (31, 26),
        (31, 43),
        (18, 45),
        (9, 42),
    ],
    blue0,
)
front(
    [
        (38, 10),
        (46, 8),
        (61, 7),
        (64, 9),
        (64, 16),
        (61, 16),
        (58, 21),
        (57, 18),
        (54, 21),
        (53, 18),
        (48, 23),
        (47, 20),
        (44, 26),
        (41, 26),
        (38, 30),
    ],
    glass2,
)
front([(38, 11), (47, 9), (56, 8), (45, 16), (44, 15), (39, 21)], cream1)
front([(38, 12), (46, 10), (48, 10), (42, 14), (40, 14), (39, 16)], cream3)
front(
    [(57, 41), (60, 37), (61, 32), (63, 30), (64, 39), (61, 42), (48, 44), (45, 42)],
    blue0,
)
# Copper grip visible through the broken cab, a rear seat and wood partition.
front([(20, 21), (21, 20), (21, 36)], cream0, True)
front([(21, 20), (23, 17), (26, 17)], deep, True)
front([(9, 32), (12, 31), (16, 32), (19, 35), (19, 39), (8, 38)], ox0)
front([(10, 32), (13, 31), (16, 33)], rust_light, True)
front(
    [
        (39, 39),
        (43, 37),
        (49, 36),
        (50, 34),
        (54, 31),
        (56, 32),
        (57, 35),
        (60, 35),
        (60, 41),
        (39, 43),
    ],
    deep,
)
front([(45, 39), (50, 37), (56, 37), (60, 38)], blue1, True)
# Wipers extend from the weathered lower sill. One blade hangs into the aperture.
front([(7, 44), (15, 46), (31, 45), (33, 43), (33, 11), (31, 9)], cream0, True)
front([(34, 9), (35, 11), (35, 43), (34, 45)], cream3, True)
front([(36, 44), (57, 42), (62, 40)], cream2, True)
front([(12, 43), (23, 31), (26, 29)], deep, True)
front([(17, 35), (24, 27)], blue1, True)
front([(44, 42), (48, 37), (57, 27)], deep, True)
front([(51, 33), (59, 23)], blue2, True)
front([(1, 10), (2, 15), (2, 38), (3, 42)], cream3, True)
# Side destination plaque and front number box. Glyphs are hand-drawn in tiny
# stencilled rows so their edges remain integrated with the pixel pitch.
glyphs = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "6": ["00111", "01000", "10000", "11110", "10001", "10001", "01110"],
    "2": ["1110", "0001", "0001", "0110", "1000", "1000", "1111"],
    "矿": ["1110100", "0101111", "1001000", "1111000", "1011000", "1111000", "0010000"],
    "区": ["1111111", "1000100", "1010100", "1001000", "1010100", "1000000", "1111111"],
    "电": ["0001000", "0111110", "0101010", "0111110", "0101010", "0111110", "0001111"],
    "车": ["0001000", "1111111", "0010000", "0101000", "1111110", "0001000", "1111111"],
}


def glyph(letter, x, y, transform, col):
    for yy, row in enumerate(glyphs[letter]):
        for xx, b in enumerate(row):
            if b == "1":
                pixel(*transform(x + xx, y + yy), col)


# Roof-mounted box, a faceted timber-and-enamel box in its own perspective.
polygon(
    [
        (30, 153),
        (31, 144),
        (34, 142),
        (60, 138),
        (68, 138),
        (72, 140),
        (71, 149),
        (34, 154),
    ],
    ox0,
)
polygon(
    [
        (32, 151),
        (33, 145),
        (35, 144),
        (60, 140),
        (68, 140),
        (69, 141),
        (69, 147),
        (36, 152),
    ],
    soot,
)
line([(32, 144), (36, 142), (61, 138), (68, 138), (71, 140)], cream3)
line([(33, 153), (56, 150), (69, 148)], cream1)
route = lambda x, y: (x, y - ((x - 34) * 0.145))
glyph("0", 36, 145, route, cream4)
glyph("6", 43, 145, route, cream4)
# Old mine district lettering set on the far half of the destination blind.
glyph("矿", 51, 145, route, cream1)
glyph("区", 60, 145, route, cream1)
# Chipped lining, knocks and paint loss are grouped at stressed folded seams.
for ux, vy, rad, colors in [
    (9, 59, 6, [red0, cream0, rust_light]),
    (61, 59, 6, [rust, red3, cream2]),
    (4, 75, 3, [ox0, red0]),
    (56, 80, 7, [red0, ox1, cream0]),
    (26, 83, 5, [red0, blue0, ox1]),
    (68, 52, 3, [red1, cream0]),
]:
    for _ in range(rad * 3):
        px = rng.gauss(ux, rad / 2.4)
        py = rng.gauss(vy, rad / 3)
        front(
            [(px, py), (px + rng.choice([0, 1, 1, 2, 3]), py - rng.choice([0, 0, 1]))],
            rng.choice(colors),
            True,
        )
for p in [
    [(8, 54), (9, 57), (16, 56)],
    [(50, 57), (54, 56)],
    [(63, 68), (69, 66)],
    [(15, 75), (18, 76), (23, 76)],
    [(21, 61), (27, 60)],
]:
    front(p, rust_light, True)
front([(1, 14), (1, 45), (3, 47)], cream0, True)
for x in [5, 16, 29, 43, 58, 69]:
    fp(x, 49, cream4 if x > 36 else cream0)
# A cream maker's wing flanks the heavy nickel headlight housing.
front([(17, 58), (25, 59), (31, 58), (31, 62), (25, 62), (19, 61)], cream2)
front([(19, 62), (25, 63), (31, 62), (31, 64), (25, 65)], cream1)
front([(40, 57), (47, 54), (60, 52), (55, 55), (48, 56), (41, 59)], cream3)
front([(41, 61), (47, 58), (54, 57), (50, 60), (42, 62)], cream2)
x, y = ip(nose(35, 60))
ellipse((x - 7, y - 7, x + 6, y + 7), ox0)
ellipse((x - 6, y - 6, x + 6, y + 6), blue0)
ellipse((x - 5, y - 6, x + 5, y + 5), cream2)
ellipse((x - 4, y - 5, x + 4, y + 4), deep)
ellipse((x - 3, y - 4, x + 3, y + 3), blue2)
ellipse((x - 2, y - 3, x + 2, y + 2), cream1)
line([(x - 1, y - 2), (x + 1, y - 3), (x + 2, y - 2)], cream4)
line([(x - 3, y + 2), (x - 1, y + 3), (x + 2, y + 2)], blue3)
pixel(x + 3, y - 4, cream4)
# Lower motor-vent cover, tipped buffer beams, holes and ripped side cheeks.
front(
    [(12, 76), (17, 77), (34, 78), (43, 76), (43, 82), (34, 85), (17, 85), (12, 83)],
    ox0,
)
for x in range(15, 41, 4):
    front([(x, 79 if x < 35 else 78), (x, 83)], blue0, True)
    fp(x + 1, 80, cream0)
front(
    [
        (0, 76),
        (1, 80),
        (8, 84),
        (18, 86),
        (31, 87),
        (43, 85),
        (61, 80),
        (68, 76),
        (70, 77),
        (67, 81),
        (62, 84),
        (43, 89),
        (31, 91),
        (15, 90),
        (5, 87),
        (0, 84),
        (-1, 80),
    ],
    deep,
)
front(
    [(0, 77), (2, 80), (10, 83), (18, 85), (32, 86), (43, 84), (61, 79), (68, 76)],
    blue2,
    True,
)
front([(2, 80), (10, 84), (24, 87), (35, 87), (45, 85)], blue1, True)
front([(39, 85), (47, 82), (48, 84), (45, 86), (43, 90), (38, 91), (36, 90)], soot)
front([(38, 86), (44, 84), (45, 85), (43, 87), (38, 88)], cream0)
front([(37, 89), (40, 91), (44, 90)], blue1, True)
front([(60, 71), (68, 69), (67, 73), (61, 76), (60, 76)], red0)
for x in [5, 65]:
    xx, yy = ip(nose(x, 62 if x == 5 else 56))
    ellipse((xx - 2, yy - 1, xx + 2, yy + 2), ox0)
    pixel(xx, yy, red4)
# The carriage carries its fleet number behind the first door. Distorted stencil
# on a baked red panel. Long cream belt and sheared underbody complete the mass.
flank([(112, 54), (130, 53), (130, 65), (112, 68)], red1)
for x, c in [(114, "2"), (119, "0"), (125, "6")]:
    glyph(c, x, 56, side, cream3)
for x in [139, 143, 147, 151, 155, 159]:
    flank([(x, 79), (x + 1, 79), (x + 1, 83), (x, 84)], ox1)
    flank([(x, 79), (x + 1, 79)], rust_light, True)
flank(
    [(116, 95), (118, 90), (121, 85), (126, 82), (132, 81), (138, 85), (140, 90)],
    ox0,
    True,
)
flank([(120, 89), (123, 85), (128, 83), (133, 84), (136, 86)], cream0, True)
# Paired glazed ceramic running lights and crossed copper wires on the right post.
front([(66, 2), (69, 3), (70, 5), (68, 6), (65, 5)], ox1)
fp(67, 3, cream4)
line([(91, 154), (95, 153), (97, 151), (98, 151), (98, 158)], soot)
line([(96, 153), (98, 151)], blue2)
polygon([(96, 156), (99, 155), (100, 156), (100, 162), (98, 164), (96, 163)], deep)
line([(97, 157), (98, 156), (98, 161)], blue2)

# Lifted roof sheets expose the internal bows on the rear section. The side
# plate split at the same impact, folding back to show its cooler reverse.
polygon(
    [
        (198, 153),
        (204, 151),
        (212, 153),
        (218, 154),
        (224, 156),
        (225, 160),
        (222, 160),
        (218, 159),
        (215, 160),
        (212, 158),
        (205, 158),
        (201, 156),
    ],
    clear,
)
line(
    [
        (195, 155),
        (201, 156),
        (205, 158),
        (211, 158),
        (216, 160),
        (222, 160),
        (226, 161),
    ],
    ox0,
)
for x, y in [(201, 153), (207, 155), (215, 156), (221, 158)]:
    line([(x, y + 3), (x + 1, y), (x + 3, y - 1), (x + 5, y + 1)], blue0)
    line([(x + 1, y), (x + 3, y - 1)], cream2)
polygon(
    [
        (193, 152),
        (196, 150),
        (200, 149),
        (205, 147),
        (203, 150),
        (199, 153),
        (201, 155),
        (198, 156),
    ],
    ox0,
)
polygon(
    [(194, 152), (197, 151), (203, 148), (201, 151), (198, 152), (198, 154)], cream2
)
line([(194, 151), (198, 150), (203, 147)], cream3)
flank(
    [
        (197, 44),
        (201, 46),
        (204, 41),
        (206, 44),
        (207, 39),
        (209, 43),
        (212, 40),
        (215, 42),
        (215, 47),
        (219, 49),
        (217, 55),
        (218, 58),
        (212, 61),
        (212, 64),
        (207, 61),
        (204, 66),
        (203, 61),
        (199, 63),
        (200, 53),
        (198, 55),
    ],
    deep,
)
flank(
    [
        (200, 49),
        (202, 47),
        (204, 50),
        (208, 45),
        (210, 48),
        (211, 46),
        (214, 47),
        (213, 53),
        (211, 52),
        (208, 58),
        (205, 53),
        (203, 57),
        (200, 58),
    ],
    clear,
)
flank([(202, 46), (202, 59), (204, 66)], blue2, True)
flank([(208, 44), (207, 53), (210, 61)], blue1, True)
flank([(199, 49), (199, 55), (197, 64), (195, 66), (195, 56), (196, 53)], cream0)
flank(
    [
        (209, 61),
        (215, 53),
        (215, 49),
        (218, 51),
        (218, 57),
        (220, 59),
        (217, 61),
        (213, 60),
        (210, 65),
    ],
    blue0,
)
flank([(211, 62), (215, 55), (217, 54)], blue2, True)
flank([(195, 66), (197, 63), (199, 56)], cream3, True)
flank([(203, 62), (204, 66), (207, 61)], rust_light, True)
# Splintered sections of cab glazing retain pale bevels where the rays catch
# them. Hand-painted chips follow the individual contours of the surviving glass.
front([(15, 20), (17, 18), (20, 18)], blue3, True)
front([(26, 13), (23, 16), (23, 19), (21, 23)], cream1, True)
front([(44, 25), (48, 20), (51, 19)], cream2, True)
front([(48, 11), (50, 14), (54, 16), (56, 19)], blue0, True)
front([(52, 15), (57, 13), (61, 12)], blue3, True)
front([(62, 32), (60, 36)], cream1, True)
front([(25, 40), (28, 38), (30, 38)], blue1, True)
front([(10, 40), (12, 41), (17, 42)], glass2, True)
flank([(114, 25), (118, 22), (120, 23)], blue3, True)
flank([(134, 26), (136, 21), (138, 20)], cream2, True)
flank([(142, 39), (145, 33)], blue3, True)
flank([(154, 26), (157, 22), (160, 21)], blue3, True)
# A leather strap, half of the fare box and the bent rail through the saloon.
flank([(121, 18), (120, 22), (122, 23), (123, 21), (122, 19)], ox0, True)
flank([(135, 17), (135, 22), (137, 24), (138, 21)], cream0, True)
front([(7, 38), (8, 33), (11, 31), (12, 32), (11, 36), (13, 39)], blue0)
front([(7, 33), (10, 31), (12, 32)], cream0, True)
front([(14, 37), (16, 35), (19, 36), (21, 39)], blue1, True)
flank([(150, 42), (155, 40), (159, 40)], red0, True)
flank(
    [(185, 35), (187, 32), (189, 33), (190, 40), (192, 39), (192, 43), (185, 44)], ox0
)
flank([(185, 34), (188, 33)], cream0, True)
flank([(233, 14), (234, 22), (233, 39)], cream0, True)
for h in [23, 31, 39]:
    flank([(236, h), (243, h - 1)], blue0, True)
# Rubber bellows have split. Warm dust is visible in the narrow tear.
flank(
    [
        (173, 17),
        (174, 23),
        (172, 34),
        (173, 40),
        (171, 48),
        (172, 56),
        (170, 62),
        (171, 49),
        (170, 41),
        (172, 32),
    ],
    soot,
)
flank([(173, 27), (173, 32), (172, 35), (172, 40), (171, 43), (171, 39)], clear)
for x in [167, 170, 174, 178]:
    for v in [8, 45, 68]:
        flank([(x, v), (x + 1, v + 2)], "#6d5a4e", True)
# Brushed rust, former paint shades and blistered spots. The centre of each
# sheet stays quiet while dust and long gouges collect at the panel seams.
for a, b, k, colors in [
    (113, 128, 25, [rust, red0, red3]),
    (133, 160, 43, [red0, rust_light, red2, red3]),
    (182, 198, 20, [rust, red0, red2]),
    (217, 249, 30, [rust, red0, cream1, red3]),
]:
    for _ in range(k):
        x = rng.uniform(a, b)
        v = rng.choice([52, 53, 55, 65, 67, 69, 81, 82, 84, 86]) + rng.choice(
            [-1, 0, 1]
        )
        flank(
            [(x, v), (x + rng.choice([0, 1, 1, 1, 2]), v - 1)], rng.choice(colors), True
        )
for x, h in [
    (113, 5),
    (128, 3),
    (133, 5),
    (146, 8),
    (151, 3),
    (161, 6),
    (184, 7),
    (194, 4),
    (223, 9),
    (232, 3),
    (244, 9),
]:
    flank([(x, 47), (x + 1, 48), (x, 50 + h), (x, 51 + h)], cream0, True)
    flank([(x + 1, 48), (x + 2, 49)], cream4, True)
for x, y in [
    (110, 141),
    (117, 144),
    (145, 146),
    (147, 149),
    (158, 151),
    (190, 154),
    (234, 160),
    (28, 143),
    (35, 140),
    (64, 135),
    (78, 134),
]:
    for _ in range(5):
        xx = x + rng.randrange(-3, 4)
        yy = y + rng.randrange(-1, 2)
        line(
            [(xx, yy), (xx + rng.choice([0, 1, 2]), yy)],
            rng.choice([cream1, rust_light, cream0]),
        )
for u, v, r, colset in [
    (5, 39, 2, [ox1, cream1]),
    (6, 47, 4, [cream0, cream1, red2]),
    (21, 49, 4, [ox0, cream0]),
    (51, 47, 3, [cream1, cream0]),
    (66, 46, 2, [rust, cream3]),
    (66, 77, 4, [ox0, ox1, blue1]),
    (6, 81, 3, [ox1, blue0, rust]),
    (41, 76, 5, [rust, red2, cream1]),
    (20, 54, 3, [red1, cream1, rust]),
    (4, 9, 2, [rust, cream0]),
]:
    for _ in range(r * 3):
        px = u + rng.gauss(0, r / 2)
        py = v + rng.gauss(0, r / 3)
        front([(px, py), (px + rng.choice([0, 1, 1, 2]), py)], rng.choice(colset), True)
front([(12, 48), (12, 54), (13, 56)], cream0, True)
front([(54, 46), (54, 49), (53, 52)], rust, True)
front([(67, 46), (66, 49), (66, 54)], cream0, True)
front([(10, 78), (13, 79), (17, 79)], rust_light, True)
for x in [5, 20, 43, 60, 67]:
    fp(x, 80 if x < 40 else 79 - (x - 40) * 0.17, blue2)
# Axle cover and broken wheel guard with a torn metal hoop showing through.
flank([(118, 91), (122, 86), (128, 84), (134, 85), (138, 91)], blue0, True)
flank([(121, 89), (125, 85), (130, 85)], blue2, True)
flank([(124, 90), (129, 89), (134, 90)], cream0, True)
flank([(120, 94), (125, 92), (135, 91), (137, 93), (129, 96)], deep)
flank([(121, 94), (128, 92), (134, 92)], blue1, True)
flank([(219, 85), (223, 81), (229, 81), (231, 85)], blue1, True)
flank([(222, 84), (226, 82), (229, 83)], cream0, True)
# A stripe of afternoon light on the projecting drip rail and cab corner.
line([(94, 142), (101, 143), (106, 144)], cream4)
front([(68, 12), (68, 23)], cream3, True)
front([(62, 42), (65, 39), (66, 35)], cream3, True)

# A small cloth-wrapped salvage parcel hangs from a handrail beside the doors.
# Its silhouette and cord are separate so taking it reveals the original enamel.
paint.save(ROOT / "art/tram.png", optimize=True)
parcel = Image.new("RGBA", SIZE)
draw = ImageDraw.Draw(parcel)
line([(94, 196), (94, 199), (97, 202), (96, 207)], deep)
line([(95, 198), (97, 201), (97, 203)], cream1)
polygon(
    [
        (93, 202),
        (97, 201),
        (101, 205),
        (102, 209),
        (100, 214),
        (92, 216),
        (88, 214),
        (88, 208),
        (91, 206),
    ],
    deep,
)
polygon(
    [
        (94, 203),
        (97, 203),
        (100, 206),
        (100, 210),
        (98, 213),
        (91, 214),
        (89, 212),
        (90, 209),
    ],
    blue1,
)
polygon([(94, 204), (96, 204), (96, 207), (93, 208), (90, 211), (91, 207)], blue3)
polygon([(96, 204), (99, 206), (97, 207), (95, 207)], blue2)
line([(90, 211), (93, 209), (96, 209), (99, 206)], cream1)
line([(92, 214), (94, 212), (98, 211), (100, 209)], blue2)
line([(96, 202), (98, 204), (98, 207), (96, 210), (95, 213)], cream0)
pixel(96, 202, cream4)
parcel.save(ROOT / "art/tram-crate.png", optimize=True)
