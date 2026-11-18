"""West Branch pump hall. The dry sump is drawn down to the last drain slot."""

import math
import random
import numpy as np
from PIL import Image

from pixels import H, Paint, TAU, W, arc, cable, curve, fern, finish, quad
from estuary import landscape, value_noise
from bridge import gauge


def arch(p, x, y, w, h):
    opening = (
        [(x, y + h), (x, y + h * 0.38)]
        + arc(x + w / 2, y + h * 0.38, w / 2, h * 0.38, 180, 360, 22)
        + [(x + w, y + h)]
    )
    p.poly(opening, "303e43")
    inner = (
        [(x + 2, y + h - 2), (x + 2, y + h * 0.4)]
        + arc(x + w / 2, y + h * 0.4, w * 0.45, h * 0.33, 180, 360, 22)
        + [(x + w - 2, y + h - 2)]
    )
    p.poly(inner, "b6bd9b")
    # Light comes through trees of different heights outside each bay.
    r = random.Random(round(x + y))
    for n in range(4):
        xx = x + r.uniform(0.12, 0.86) * w
        yy = y + r.uniform(0.54, 0.90) * h
        p.line([(xx, y + h - 2), (xx - 1, yy + 5), (xx - 3, yy)], "a1af91")
        for k in range(4):
            jx = xx + r.uniform(-0.08, 0.08) * w
            jy = yy + r.randrange(-3, 4)
            p.poly(
                [
                    (jx - 3, jy),
                    (jx, jy - 3),
                    (jx + 3, jy - 2),
                    (jx + 4, jy),
                    (jx + 1, jy + 2),
                ],
                "a8b69a",
            )
    for i in range(1, 5):
        xx = x + w * i / 5
        top = (
            y
            + h * 0.38
            - math.sqrt(max(0, 1 - ((xx - x - w / 2) / (w / 2)) ** 2)) * h * 0.33
        )
        p.line([(xx, top), (xx, y + h)], "657e72", 2)
    for v in [0.46, 0.72]:
        p.line([(x + 1, y + h * v), (x + w - 1, y + h * v)], "708676", 2)
    p.line(arc(x + w / 2, y + h * 0.38, w / 2 + 2, h * 0.40, 180, 360, 24), "a89575", 2)
    if int(x) % 3 == 0:
        p.poly(
            [
                (x + w * 0.33, y + h * 0.48),
                (x + w * 0.49, y + h * 0.47),
                (x + w * 0.48, y + h * 0.70),
                (x + w * 0.43, y + h * 0.63),
                (x + w * 0.4, y + h * 0.70),
            ],
            "5b756d",
        )


def vines(p, x, y, length, seed):
    r = random.Random(seed)
    pts0 = []
    for i in range(length):
        xx = x + math.sin(i * 0.16 + seed) * 2 + math.sin(i * 0.05) * 3
        pts0.append((xx, y + i))
        if i % 4 == 0 and r.random() > 0.2:
            k = r.choice([-1, 1])
            sz = r.choice([2, 3, 4])
            p.poly(
                [
                    (xx, y + i),
                    (xx + k * sz, y + i - 1),
                    (xx + k * (sz + 1), y + i + 2),
                    (xx + k, y + i + 3),
                ],
                r.choice(["63775a", "75825f", "536c53", "8a9068"]),
            )
    p.line(pts0, "4c604e")


def hall(night=False):
    p = Paint(base="3d5959")
    # Back wall with its flanking structural bays.
    p.poly([(0, 11), (512, 3), (490, 172), (0, 205)], "77887a")
    p.poly([(0, 14), (178, 32), (179, 164), (0, 205)], "536d63")
    p.poly([(387, 22), (512, -9), (512, 203), (375, 167)], "5f7064")
    p.poly([(15, 3), (433, 0), (377, 34), (158, 43)], "4f6964")
    # Roof joists converge on the far gable.
    for x in [-100, -17, 78, 181, 290, 402, 524]:
        p.poly(
            [
                (x - 7, -2),
                (x + 9, -2),
                (279 + (x - 271) * 0.49, 47),
                (268 + (x - 271) * 0.49, 47),
            ],
            "354e50",
        )
        p.line([(x + 8, 0), (279 + (x - 271) * 0.49, 47)], "849484", 2)
    for end in [(191, 38), (349, 35), (477, 30)]:
        p.line([(end[0] - 121, 0), end], "304b4d", 3)
    # Clerestory groups are separated by piers, with a small dead pane in each.
    for j, (x, y, w, h) in enumerate(
        [
            (8, 32, 48, 59),
            (76, 38, 39, 49),
            (130, 41, 30, 40),
            (187, 39, 32, 41),
            (232, 38, 37, 42),
            (283, 37, 39, 42),
            (345, 33, 35, 45),
        ]
    ):
        arch(p, x, y, w, h)
        p.poly(
            [
                (x + w * 0.62, y + h * 0.75),
                (x + w * 0.80, y + h * 0.75),
                (x + w * 0.79, y + h * 0.96),
                (x + w * 0.62, y + h * 0.96),
            ],
            ["82988a", "9eae93"][j % 2],
        )
    # Large fields of directed light: shadows of mullions travel down the wall.
    for shape, c in [
        ([(0, 89), (43, 88), (155, 161), (119, 172)], "83937c"),
        ([(68, 90), (101, 88), (201, 154), (175, 159)], "94a087"),
        ([(191, 82), (212, 81), (277, 139), (257, 141)], "a3aa8c"),
    ]:
        p.poly(shape, c)
    for x in [28, 39, 80, 89]:
        p.line([(x, 89), (x + 100, 163)], "647c70", 2)
    for x, y, w in [
        (63, 22, 8),
        (119, 29, 7),
        (164, 32, 9),
        (222, 34, 6),
        (273, 34, 6),
        (328, 29, 10),
        (382, 18, 11),
    ]:
        p.poly([(x, y), (x + w, y - 2), (x + w, 171), (x, 173)], "687c70")
        p.line([(x, y), (x, 172)], "a6a58b", 2)
        p.poly([(x + w, 82), (x + w + 3, 82), (x + w + 2, 167), (x + w, 170)], "506961")
    # Old trunking takes two doglegs round the pillars. Cast elbows protrude,
    # junction boxes have a lip, and the disconnected branch hangs slack.
    for dy in (0, 4):
        path = [
            (2, 124 + dy),
            (52, 119 + dy),
            (64, 123 + dy),
            (151, 115 + dy),
            (161, 108 + dy),
            (222, 106 + dy),
        ]
        p.line(path, "3f605d", 2)
        p.line([(x, y - 1) for x, y in path], "8a9983")
    for x, y in [(63, 120), (152, 113), (219, 104)]:
        p.rect((x - 3, y - 3, x + 3, y + 6), "4d6a60")
        p.line([(x - 3, y - 3), (x + 3, y - 3)], "b2b496")
    cable(p, (218, 108), (248, 104), 12, "4e685f")
    # A faded sluice number, a wall manometer and its thin copper line.
    p.label(248, 90, "西汊", 13, "748879", True)
    p.rect((181, 128, 207, 145), "7b8570")
    p.rect((182, 129, 205, 142), "d0bb8d")
    p.label(187, 132, "02", 9, "766952")
    p.line([(196, 146), (196, 157), (203, 162)], "7a7961")
    p.oval((240, 134, 249, 143), "5e7567")
    p.oval((241, 134, 247, 140), "beb99a")
    p.line([(245, 138), (243, 135)], "6d7566")
    # Plaster breaks reveal staggered grey brick, not random flecks.
    for x, y, wide in [
        (111, 112, 20),
        (193, 94, 24),
        (272, 125, 12),
        (380, 90, 20),
        (5, 108, 20),
    ]:
        for row in range(3):
            for col in range(3 - row):
                xx = x + col * 6 + row * 2
                p.rect(
                    (xx, y + row * 3, xx + 4, y + row * 3 + 1),
                    ["7d7867", "8d826b", "67766c"][(row + col) % 3],
                )
    # Maintenance crane, underhung trolley and hooked chain.
    p.poly([(9, 102), (384, 78), (400, 80), (16, 108)], "80683f")
    p.line([(9, 100), (386, 76)], "c5a06b", 3)
    p.line([(11, 107), (390, 82)], "454f46", 2)
    for k in range(18):
        x = 12 + k * 21
        y = 101 - k * 1.32
        p.line([(x, y + 3), (x + 15, y - 1)], "a88b5d")
    p.rect((275, 84, 288, 89), "58665b")
    p.line([(281, 89), (281, 113)], "505b52")
    p.line([(278, 113), (278, 118), (282, 119), (286, 115)], "7c694e", 2)
    # Aperture faces the evening river on the other side of the plant.
    outside = (
        landscape(night)
        .im.crop((109, 100, 230, 182))
        .resize((62, 49), Image.Resampling.NEAREST)
    )
    p.im.paste(outside, (312, 104))
    p.poly([(306, 100), (371, 100), (372, 105), (308, 106)], "4c5850")
    p.poly([(309, 106), (319, 110), (319, 149), (309, 154)], "426b62")
    p.line([(308, 152), (367, 151)], "d8b58a", 2)
    p.poly([(351, 103), (367, 104), (367, 149), (356, 146)], "516f61")
    p.line([(355, 108), (355, 145)], "8b937b")
    # A narrow inspection gallery on the left gives the crane a human scale.
    p.poly([(0, 145), (121, 134), (151, 135), (14, 152)], "52675c")
    p.line([(0, 145), (147, 133)], "aa936e", 2)
    for x in (3, 31, 57, 81, 102, 124, 145):
        y = 145 - x * 0.087
        p.line([(x, y), (x, y - 10 + x * 0.035)], "726f55")
    p.line([(0, 134), (146, 128)], "b8a276")
    p.line([(150, 140), (150, 165)], "7d795d", 2)
    p.line([(156, 139), (156, 165)], "8c8668", 2)
    for yy in range(143, 165, 4):
        p.line([(150, yy), (156, yy - 1)], "b4a17b")
    # Old tide line and white salt crust across the basin walls.
    p.poly([(0, 184), (311, 155), (375, 158), (360, 205), (0, 253)], "64766a")
    p.poly([(0, 194), (311, 165), (340, 165), (334, 174), (0, 218)], "8b8070")
    p.line([(0, 198), (159, 182), (311, 168)], "b39d80", 2)
    p.poly([(0, 222), (330, 181), (333, 198), (0, 261)], "475e59")
    p.poly([(0, 237), (328, 188), (356, 246), (76, 288), (0, 288)], "7e826e")
    for a, b in [
        ((0, 263), (334, 205)),
        ((86, 288), (347, 228)),
        ((35, 231), (57, 288)),
        ((133, 217), (196, 279)),
        ((238, 201), (295, 244)),
    ]:
        p.line([a, b], "56685d")
    for x, y, rx, ry in [(82, 251, 23, 6), (177, 230, 14, 4), (240, 216, 10, 3)]:
        p.oval((x - rx - 1, y - ry - 1, x + rx + 1, y + ry + 1), "515e53")
        p.oval((x - rx, y - ry, x + rx, y + ry), "b19669")
        p.oval((x - rx + 2, y - ry + 1, x + rx - 2, y + ry - 1), "665e4e")
        for k in np.linspace(-0.8, 0.8, 7):
            yh = math.sqrt(1 - k * k) * (ry - 1)
            p.line([(x + k * rx - 1, y - yh), (x + k * rx + 1, y + yh)], "b29a72")
    for xx in [24, 26, 45, 123, 126, 181, 221, 296]:
        y = 193 - xx * 0.1
        p.line([(xx, y), (xx + 1, y + 6 + xx % 9)], "687869")
    # Green weed strata emerge below the old salt tide-line.
    for x, y, h, seed in [
        (9, 213, 16, 5),
        (31, 210, 9, 7),
        (53, 208, 12, 19),
        (105, 201, 11, 2),
        (172, 191, 14, 12),
        (202, 189, 8, 53),
        (282, 177, 12, 29),
    ]:
        rr = random.Random(seed)
        for i in range(6):
            xx = x + i * 2
            depth = h * rr.uniform(0.21, 1)
            p.poly(
                [
                    (xx, y),
                    (xx + 2, y - 2),
                    (xx + 3, y + depth * 0.4),
                    (xx + 1, y + depth),
                    (xx, y + depth * 0.5),
                ],
                rr.choice(["4a6456", "6e785e", "5d715d"]),
            )
    for x, y in [(22, 258), (121, 239), (140, 235), (212, 226), (189, 235)]:
        p.oval((x, y, x + 4, y + 2), "a39d7d")
        p.line([(x + 1, y), (x + 3, y + 1)], "c3b38d")
    # A tide staff can be read at either water level.
    p.poly([(147, 171), (152, 171), (152, 218), (147, 219)], "d5c69e")
    for i in range(7):
        p.rect((148, 173 + i * 6, 150, 175 + i * 6), "ad6b52")
    for x, y, l in [
        (37, 14, 24),
        (130, 13, 43),
        (137, 14, 23),
        (209, 29, 17),
        (299, 8, 36),
        (303, 14, 21),
        (388, 20, 52),
    ]:
        vines(p, x, y, l, x)
    return p


def pipes():
    p = Paint()
    # Outfall, flanged elbow and plinth. The circumferential ribs wrap around
    # the pipe, with a narrow top specular edge and a broad oxidised face.
    p.poly([(0, 166), (43, 160), (142, 174), (136, 190), (0, 208)], "68776a")
    p.poly([(0, 207), (136, 189), (136, 214), (0, 236)], "4f655e")
    route = curve((-26, 126), (41, 121), (103, 135), (155, 151)) + curve(
        (155, 151), (193, 161), (185, 175), (194, 196)
    )
    p.shaded_tube(route, 30, ["2a484e", "426764", "658476", "9aab85"])
    for x, y, rx, ry in [
        (22, 126, 5, 18),
        (53, 130, 6, 18),
        (143, 148, 6, 17),
        (191, 190, 15, 4),
    ]:
        p.line(arc(x, y, rx, ry), "345556", 4)
        p.line(arc(x - 1, y - 1, rx, ry, 166, 324), "92a187", 2)
        for a in [60, 135, 224, 290]:
            t = math.radians(a)
            p.dot(x + rx * math.cos(t), y + ry * math.sin(t), "bdab83")
    p.poly([(61, 160), (120, 151), (120, 177), (60, 185)], "526758")
    # Pump volute in three cast sections, radial bolts, inspection door and grease cup.
    p.oval((53, 90, 141, 173), "344e50")
    p.oval((52, 88, 135, 168), "769182")
    p.oval((55, 91, 130, 165), "4b7169")
    p.line(arc(92, 128, 36, 36, 172, 330), "a3ad8e", 3)
    p.oval((66, 102, 119, 154), "3c605e")
    p.oval((71, 108, 115, 150), "7f8c75")
    for deg in range(0, 360, 30):
        a = math.radians(deg)
        x = 92 + 34 * math.cos(a)
        y = 129 + 33 * math.sin(a)
        p.rect((x - 1, y - 1, x + 1, y + 1), "465e57")
        p.dot(x - 1, y - 1, "c0b594")
    for x, y in [(63, 145), (83, 160), (124, 137), (140, 153)]:
        p.line([(x, y), (x + 2, y + 2), (x + 1, y + 6)], "9b7b5b")
    p.line([(71, 92), (72, 77), (82, 73), (100, 75)], "526a62", 3)
    gauge(p, 74, 76, 8, "ccc4a4")
    # Radial ribs on the cast-iron volute and irregular exposed undercoat.
    for a in [16, 55, 113, 148, 202, 296]:
        t = math.radians(a)
        p.line(
            [
                (92 + 24 * math.cos(t), 128 + 22 * math.sin(t)),
                (92 + 31 * math.cos(t), 128 + 30 * math.sin(t)),
            ],
            "668477",
            2,
        )
    for x, y, dx in [
        (16, 115, 7),
        (35, 121, 8),
        (110, 103, 4),
        (133, 141, 8),
        (164, 149, 6),
        (179, 167, 5),
    ]:
        p.poly(
            [
                (x, y),
                (x + 3, y - 2),
                (x + dx, y - 1),
                (x + dx - 2, y + 1),
                (x + 2, y + 2),
            ],
            "a09570",
        )
        p.line([(x + 2, y + 2), (x + 4, y + 1)], "956f50")
    p.poly([(135, 143), (153, 147), (152, 154), (134, 150)], "a89d78")
    p.line([(137, 146), (149, 149)], "55695d")
    cable(p, (56, 126), (41, 170), 5, "3c534d", 2)
    p.poly([(35, 164), (45, 161), (50, 176), (42, 181)], "b49d6f")
    p.line([(39, 167), (45, 166)], "886e51")
    # Cable tray drops from pump base into the sump.
    p.line([(129, 166), (142, 171), (144, 196)], "354e50", 3)
    return p


def valve(angle=0):
    p = Paint()
    x, y = 85, 125
    p.oval((x - 10, y - 9, x + 13, y + 13), "344d4d")
    for k in range(6):
        a = k * TAU / 6 + angle
        u = math.cos(a)
        v = math.sin(a)
        p.line([(x + 3 * u, y + 3 * v), (x + 31 * u, y + 32 * v)], "794f42", 5)
        p.line(
            [(x + 4 * u - 1, y + 4 * v - 1), (x + 29 * u - 1, y + 31 * v - 1)],
            "c57850",
            2,
        )
    p.line(arc(x + 1, y + 2, 30, 32), "543f3a", 6)
    p.line(arc(x, y, 30, 32), "ab6346", 5)
    p.line(arc(x - 1, y - 1, 30, 32, 174, 315), "e29d63", 2)
    for a in [20, 55, 133, 248]:
        p.line(arc(x, y, 30, 32, a, a + 10, 6), "8b6c54", 2)
    p.oval((x - 7, y - 7, x + 7, y + 7), "a96d47")
    p.poly(
        [
            (x - 4, y - 2),
            (x - 1, y - 5),
            (x + 3, y - 4),
            (x + 4, y),
            (x + 1, y + 4),
            (x - 3, y + 3),
        ],
        "d1ab73",
    )
    p.dot(x - 1, y - 2, "ebc996")
    return p


def walkway():
    p = Paint()
    deck = [(87, 298), (450, 298), (363, 151), (316, 151)]
    p.poly(deck, "495b58")
    p.line([deck[0], deck[3]], "c4ac83", 3)
    for k in range(16):
        u = k / 15
        p.line([quad(deck, u, 0), quad(deck, u, 1)], "7e8170")
    # Cross grating closes towards the vanishing point.
    for k in range(39):
        t = 1 - (1 - k / 38) ** 1.75
        p.line(
            [quad(deck, 0, t), quad(deck, 1, t)],
            "a2977c" if k % 4 else "434f50",
            1 if t > 0.55 else 2,
        )
    # Cut the expanded-metal apertures right through the plate. Through the
    # near grating the player can see the sump fall during the bypass sequence.
    for row in range(18):
        a = 1 - (1 - row / 27) ** 1.65
        b = 1 - (1 - (row + 1) / 27) ** 1.65
        for col in range(1, 15):
            u0 = (col + 0.12) / 16
            u1 = (col + 0.81) / 16
            p.q(deck, u0, a + (b - a) * 0.20, u1, a + (b - a) * 0.78, (0, 0, 0, 0))
    for k in [5, 10, 13, 19, 25]:
        t = k / 29
        p.line([quad(deck, 0, t), quad(deck, 0.72, t + 0.12)], "4c5451", 2)
    for u, start in [(0, 0), (1, 0.35)]:
        for t in [start, 0.29, 0.53, 0.72, 0.86, 1]:
            x, y = quad(deck, u, t)
            h = 37 - 29 * t
            p.line([(x + 1, y), (x + 1, y - h)], "56594d", 3 if t < 0.5 else 2)
            p.line([(x, y), (x, y - h)], "c69961", 1)
        for f in [1, 0.4]:
            x, y = quad(deck, u, start)
            a, b = quad(deck, u, 1)
            p.line([(x, y - (37 - 29 * start) * f), (a, b - 8 * f)], "745f46", 3)
            p.line([(x, y - 1 - (37 - 29 * start) * f), (a, b - 9 * f)], "dfb276")
    for x, y, h in [
        (1, 247, 38),
        (12, 257, 29),
        (375, 202, 15),
        (399, 240, 27),
        (453, 252, 43),
    ]:
        fern(p, x, y, h, -h * 0.8, ["41604f", "6e835f", "8c976b"])
        fern(p, x, y, h * 0.86, h * 0.71, ["506b52", "819369", "a0a475"])
    return p


def cabinet():
    p = Paint()
    # Tall brick buttress at arm's length conceals the right hand end of the gantry.
    p.poly([(411, -8), (512, -5), (512, 288), (399, 288)], "6b5c50")
    p.poly([(420, 0), (512, 0), (512, 288), (410, 288)], "997a61")
    r = random.Random(509)
    for row in range(29):
        for i in range(6):
            x = 416 + i * 23 + (row % 2) * 11 - row * 0.30
            y = row * 10
            if x < 412 - row * 0.30:
                continue
            p.rect(
                (x, y, x + r.randrange(18, 23), y + 7),
                r.choice(["9c7e64", "8a705b", "a48366", "907461"]),
            )
    p.line([(407, 0), (397, 286)], "c0a683", 4)
    for xx in [426, 439]:
        p.line([(xx - 8, 0), (xx - 8, 34), (xx, 46), (xx, 72)], "526360", 4)
        p.line([(xx - 9, 0), (xx - 9, 34), (xx - 1, 47), (xx - 1, 71)], "a4a48a")
    # Enclosure's open hinged door is parallel to the viewer's left sightline.
    p.poly([(405, 76), (431, 64), (431, 199), (404, 212)], "536b61")
    p.poly([(407, 78), (426, 69), (426, 194), (406, 203)], "869383")
    for y in range(101, 126, 5):
        p.line([(410, y), (423, y - 5)], "4d6760", 2)
    p.poly(
        [(430, 60), (496, 50), (508, 58), (509, 198), (435, 207), (429, 201)], "718779"
    )
    p.poly([(434, 64), (495, 57), (501, 61), (501, 193), (435, 201)], "9ca38c")
    p.poly([(438, 70), (495, 64), (495, 190), (438, 195)], "3b4c4b")
    p.poly([(441, 74), (492, 69), (492, 187), (441, 191)], "68746b")
    gauge(p, 468, 91, 15, "d5c9a1", None)
    p.poly([(444, 112), (490, 108), (490, 118), (444, 122)], "384d4c")
    p.oval((464, 110, 471, 117), "c89153")
    p.oval((466, 111, 469, 114), "f6ca77")
    for xx in [447, 463, 479]:
        p.rect((xx, 132, xx + 9, 154), "364b4a")
        p.line([(xx, 132), (xx + 8, 132)], "9e9f84")
    p.poly([(446, 164), (486, 161), (486, 178), (446, 182)], "bcb698")
    for x in [454, 477]:
        p.oval((x - 3, 169, x + 3, 175), "776f5b")
        p.dot(x - 1, 170, "e1ca9a")
    p.label(447, 186, "5 A", 6, "d6c5a2")
    p.poly([(411, 137), (423, 133), (423, 158), (411, 163)], "d0b98d")
    for i in range(5):
        p.line([(413, 141 + i * 4), (420, 139 + i * 4)], "8e8a6d")
    for x, y in [(434, 68), (488, 61), (404, 187), (414, 198), (483, 195)]:
        p.poly(
            [(x, y), (x + 4, y - 2), (x + 6, y), (x + 4, y + 1), (x + 2, y + 5)],
            "9b7557",
        )
    p.line([(454, 76), (461, 72), (467, 72)], "c9b893")
    for xx in [444, 452, 472, 481]:
        p.line([(xx, 202), (xx, 225), (xx - 6, 237), (xx - 6, 288)], "405b59", 3)
    for x, y in [(433, 69), (488, 60), (433, 198), (500, 195)]:
        p.line([(x, y), (x + 2, y - 1)], "c8b298")
    return p


def basin_reflection():
    # Sample the actual clerestory behind the sump. Each scan line samples
    # a different ray slope; reflected panes break into connected glints.
    wall = finish(hall(), "plant")
    view = np.array(wall.im)[:, :, :3].astype(float)
    yy, xx = np.mgrid[:H, :W]
    coarse = value_noise(23, 3, 113)
    fine = value_noise(9, 2, 808)
    waves = (
        0.49 * np.sin(yy * 1.76 + xx * 0.021 + 2 * coarse)
        + 0.82 * (coarse - 0.5)
        + 0.39 * (fine - 0.5)
    )
    depth = np.maximum(0, yy - 188 + xx * 0.079)
    sy = np.clip((184 - depth * 1.76 + waves * (3 + depth * 0.20)).astype(int), 0, 180)
    sx = np.clip((xx + waves * (2 + depth * 0.14)).astype(int), 0, W - 1)
    water = view[sy, sx] * np.array([0.50, 0.62, 0.59]) + np.array([9, 24, 26])
    water += (waves * 8)[:, :, None] * np.array([0.67, 1, 0.90])
    glints = np.maximum(0, waves - 0.2) * np.maximum(0, (view[sy, sx, 1] - 130) / 90)
    water += glints[:, :, None] * np.array([43, 33, 16])
    raw = np.clip(np.round(water / 4) * 4, 0, 255).astype("uint8")
    p = Paint()
    p.im.paste(Image.fromarray(raw))
    p.save("sump-water")


def build():
    after = finish(hall(True), "plant")
    raw = np.asarray(after.im).copy()
    yy, xx = np.mgrid[:H, :W]
    warmth = (
        np.exp(-(((xx - 247) / 63) ** 2 + ((yy - 84) / 55) ** 2)) * 0.5
        + np.exp(-(((xx - 353) / 31) ** 2 + ((yy - 119) / 32) ** 2)) * 0.47
    )
    raw[:, :, :3] = np.clip(
        raw[:, :, :3].astype(float) * np.array([0.44, 0.54, 0.69])
        + warmth[:, :, None] * np.array([95, 64, 24]),
        0,
        255,
    )
    after.im.paste(Image.fromarray(raw))
    for x, y in [(246, 82), (351, 106)]:
        after.rect((x - 2, y - 2, x + 2, y + 2), "ddaf75")
        after.rect((x - 1, y - 1, x + 1, y + 1), "ffe0a0")
    after.save("pump-hall-night")
    basin_reflection()
    for n, fn in [
        ("pump-hall", hall),
        ("pump-casting", pipes),
        ("pump-valve", valve),
        ("pump-grating", walkway),
        ("pump-feeder", cabinet),
    ]:
        finish(fn(), "plant").save(n)


if __name__ == "__main__":
    build()
