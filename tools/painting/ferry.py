"""Baisha berth. Hull, quay, tide cabinet and the returning launch have separate plates."""

import math
import random
import numpy as np
from PIL import Image

from pixels import (
    H,
    Paint,
    W,
    arc,
    bollard,
    cable,
    curve,
    fern,
    finish,
    quad,
    reeds,
    ring,
)
from estuary import landscape


def ship():
    p = Paint()
    # Far stern to near forward quarter. Each tier shares the same four stations.
    side = [(215, 150), (421, 130), (427, 208), (225, 171)]
    p.poly(side, "294a51")
    p.q(side, 0, 0, 1, 0.33, "d4b68f")
    p.q(side, 0, 0.20, 1, 0.24, "865b4c")
    p.q(side, 0, 0.32, 1, 0.44, "617974")
    p.q(side, 0, 0.42, 1, 0.84, "395d63")
    p.q(side, 0, 0.64, 1, 0.92, "34565e")
    p.q(side, 0, 0.9, 1, 0.96, "895f59")
    p.q(side, 0, 0.96, 1, 1, "344752")
    p.line([side[0], side[1]], "fff0b8", 2)
    for v, col in [
        (0.39, "202f3a"),
        (0.425, "a7a293"),
        (0.68, "42646a"),
        (0.85, "263f4c"),
    ]:
        p.line([quad(side, 0, v), quad(side, 1, v)], col)
    for u in [0.095, 0.21, 0.39, 0.64, 0.88]:
        p.line([quad(side, u, 0.45), quad(side, u + 0.012, 0.86)], "3b565c")
    for u, v, w, h in [
        (0.12, 0.39, 0.07, 0.06),
        (0.18, 0.44, 0.025, 0.11),
        (0.42, 0.36, 0.085, 0.08),
        (0.48, 0.41, 0.018, 0.12),
        (0.7, 0.36, 0.04, 0.08),
        (0.845, 0.4, 0.06, 0.03),
        (0.86, 0.43, 0.011, 0.16),
        (0.98, 0.82, 0.02, 0.09),
    ]:
        p.q(side, u, v, u + w, v + h, "866658")
        p.q(side, u + w * 0.2, v, u + w * 0.48, v + h * 0.42, "b58a69")
    bow = [
        (421, 130),
        (447, 124),
        (471, 120),
        (493, 118),
        (507, 120),
        (504, 141),
        (496, 165),
        (481, 187),
        (459, 201),
        (427, 208),
    ]
    p.poly(bow, "436969")
    p.poly(
        [(421, 130), (471, 120), (506, 120), (501, 139), (474, 146), (424, 155)],
        "dcc59a",
    )
    p.poly([(424, 152), (504, 137), (501, 146), (425, 163)], "9e8872")
    p.poly([(426, 165), (502, 145), (494, 163), (474, 168), (427, 179)], "547778")
    p.poly(
        [(426, 192), (471, 181), (495, 162), (480, 187), (459, 201), (427, 208)],
        "2c4b56",
    )
    p.poly(
        [(427, 203), (461, 195), (481, 181), (475, 190), (458, 200), (427, 208)],
        "966b61",
    )
    p.line(curve((421, 130), (447, 126), (478, 114), (506, 119)), "fce6ae", 2)
    p.line([(423, 152), (459, 145), (485, 139), (502, 137)], "6a5550")
    p.line([(421, 133), (427, 205)], "9c9279")
    p.oval((469, 145, 477, 149), "282f39")
    p.line([(469, 149), (476, 148)], "aa9a77")
    p.line([(487, 134), (482, 150), (475, 158)], "ac7d60")
    p.line([(484, 137), (482, 146)], "cf9a71")
    p.label(436, 161, "03", 13, "c9c8a3")
    # Loop of the anchor chain follows the curve of the stem.
    p.line([(494, 134), (489, 150), (484, 159), (483, 170)], "293c46")
    for x, y in [(491, 143), (489, 149), (486, 154), (484, 160)]:
        p.dot(x, y, "ae956f")

    def gallery(tier, bays):
        q = tier
        p.poly(q, "ded0a5")
        p.q(q, 0, 0.15, 1, 0.89, "a88870")
        p.q(q, 0, 0.2, 1, 0.77, "32434b")
        for i in range(bays):
            u = (i / bays) ** 1.48
            v = ((i + 1) / bays) ** 1.48
            inset = (v - u) * 0.12
            p.q(q, u + inset, 0.17, v - inset, 0.8, "283b44")
            p.q(q, u + inset * 1.8, 0.23, v - inset, 0.56, "475c67")
            p.q(q, u + inset * 2, 0.26, v - inset, 0.36, "688089")
            if i % 4 == 1:
                p.q(q, u + inset * 1.8, 0.24, u + (v - u) * 0.53, 0.72, "a48c7a")
                p.q(q, u + inset * 2, 0.24, u + (v - u) * 0.35, 0.57, "c5ae91")
            if i in (3, 8, 9):
                p.q(q, u + inset * 2, 0.62, v - inset, 0.76, "977a68")
            p.q(q, v - inset * 0.6, 0.12, v + inset * 0.22, 0.95, "e5c799")
            p.line([quad(q, u + 0.01, 0.85), quad(q, v, 0.85)], "815f57")
        p.line([q[0], q[1]], "3c4851", 3)
        p.line([(q[0][0], q[0][1] - 2), (q[1][0], q[1][1] - 3)], "edc393", 2)
        p.line([q[3], q[2]], "cbb08d", 2)

    # Roof coaming, ventilator, flue and deck hatches cast long shadows.
    p.poly([(226, 125), (393, 79), (431, 83), (262, 129)], "c59878")
    p.line([(226, 124), (391, 79), (433, 83)], "f1cb98")
    p.poly([(287, 111), (286, 84), (295, 82), (303, 86), (304, 108)], "b1785d")
    p.poly([(288, 87), (298, 86), (298, 109), (289, 111)], "d4a37a")
    p.rect((287, 81, 298, 86), "3a424a")
    p.poly([(308, 102), (306, 94), (317, 92), (322, 96), (321, 100)], "57676b")
    p.poly([(245, 120), (245, 113), (266, 108), (269, 114)], "d4b08b")
    gallery([(218, 138), (412, 105), (417, 135), (217, 153)], 11)
    gallery([(230, 126), (399, 83), (399, 108), (224, 141)], 10)
    # Forward end of the enclosed saloon, below the bridge overhang.
    front = [(397, 90), (471, 94), (475, 128), (412, 135)]
    p.poly(front, "ab957e")
    p.q(front, 0, 0.19, 1, 0.38, "675957")
    p.q(front, 0.03, 0.37, 0.99, 0.84, "647275")
    for u, v in [(0.035, 0.19), (0.225, 0.40), (0.47, 0.64), (0.70, 0.88)]:
        p.q(front, u, 0.38, v, 0.69, "344650")
        p.q(front, u + 0.012, 0.40, v - 0.012, 0.51, "687883")
        p.q(front, u, 0.71, v, 0.76, "b6a28a")
    p.line([front[3], front[2]], "ebc899", 2)
    p.poly([(412, 108), (468, 106), (475, 111), (414, 114)], "847468")
    p.line([(418, 117), (420, 130)], "b8ac90", 2)
    # Pilothouse wraps around the bow; two faces have different reflected skies.
    port = [(357, 77), (409, 60), (409, 99), (354, 108)]
    p.poly(port, "c6b397")
    p.q(port, 0, 0.12, 1, 0.61, "405865")
    for i in range(4):
        q0 = (i + 0.07) / 4
        q1 = (i + 0.92) / 4
        p.q(port, q0, 0.18, q1, 0.53, "687e86")
        p.q(port, q0, 0.21, q1, 0.29, "9b9290")
        p.q(port, q0, 0.47, q1, 0.57, "3d5863")
        p.q(port, q1, 0.13, q1 + 0.021, 0.63, "ddbf95")
    face = [(409, 60), (472, 63), (474, 100), (409, 99)]
    p.poly(face, "ead2a6")
    p.q(face, 0, 0.08, 1, 0.59, "776b62")
    for i in range(4):
        a = (i + 0.07) / 4
        b = (i + 0.91) / 4
        p.q(face, a, 0.15, b, 0.56, "536c78")
        p.q(face, a, 0.18, b, 0.29, "a88b8b")
        p.q(face, a, 0.40, b, 0.55, "344e61")
        p.poly(
            [
                quad(face, a, 0.51),
                quad(face, b, 0.30),
                quad(face, b, 0.45),
                quad(face, a + 0.08, 0.53),
            ],
            "748594",
        )
    p.poly([(353, 76), (407, 58), (473, 60), (477, 64), (408, 62), (353, 80)], "49555a")
    p.line([(353, 76), (407, 58), (474, 60)], "ffe0a6", 2)
    p.line([(410, 84), (472, 85)], "976f61")
    p.line([(410, 89), (473, 90)], "d2a582")
    p.label(418, 89, "YUE DU", 7, "776450")
    p.poly([(394, 103), (409, 98), (474, 99), (481, 103), (409, 104)], "b28d73")
    # A sailcloth repair is tied to the outboard bridge wing. Fold shapes
    # follow its three ties; the shadow sits on the windows underneath.
    p.poly(
        [
            (368, 92),
            (384, 88),
            (392, 92),
            (392, 102),
            (389, 105),
            (374, 106),
            (372, 103),
            (368, 104),
        ],
        "555756",
    )
    p.poly(
        [
            (368, 90),
            (383, 86),
            (392, 89),
            (391, 99),
            (388, 103),
            (375, 102),
            (372, 100),
            (369, 101),
        ],
        "938877",
    )
    p.poly([(368, 90), (383, 86), (379, 96), (375, 102), (374, 96)], "c1aa8a")
    p.poly([(383, 86), (392, 89), (385, 95), (388, 101), (380, 99)], "ad967d")
    p.line([(369, 90), (382, 87), (391, 89)], "edd0a1")
    # Shadow and flaking blue-green paint on the hull run with each course.
    for u, v, length in [
        (0.08, 0.62, 0.07),
        (0.15, 0.79, 0.16),
        (0.41, 0.57, 0.12),
        (0.52, 0.74, 0.09),
        (0.68, 0.64, 0.16),
        (0.84, 0.77, 0.06),
    ]:
        p.poly(
            [
                quad(side, u, v),
                quad(side, u + length * 0.62, v - 0.018),
                quad(side, u + length, v - 0.011),
                quad(side, u + length * 0.7, v + 0.012),
                quad(side, u + 0.03, v + 0.015),
            ],
            "547471",
        )
    p.poly(
        [(427, 171), (459, 164), (474, 158), (469, 163), (452, 169), (434, 174)],
        "668780",
    )
    for x, y in [(435, 152), (443, 150), (455, 147), (463, 145), (478, 140)]:
        p.line([(x, y), (x - 1, y + 4), (x - 1, y + 6)], "b08665")
    for x, y in [(417, 69), (441, 70)]:
        p.line([(x, y), (x + 2, y + 2), (x + 1, y + 4), (x + 4, y + 6)], "89969a")
    p.rect((410, 89, 415, 97), "b0987b")
    p.line([(411, 90), (414, 90)], "f6deb6")
    # Posts and cables continue around the narrow forward promenade.
    for start, end, n in [
        ((217, 146), (414, 125), 17),
        ((413, 126), (504, 116), 8),
        ((230, 135), (356, 107), 12),
    ]:
        x0, y0 = start
        x1, y1 = end
        for i in range(n + 1):
            t = (i / n) ** 1.25
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t
            h = (3 + 5 * t) if x0 < 300 else 8
            p.line([(x, y), (x, y - h)], "545859")
        for h in [1, 0.46]:
            p.line([(x0, y0 - (3 if x0 < 300 else 8) * h), (x1, y1 - 8 * h)], "bcaa88")
    for x, y, rx in [(274, 137, 2), (342, 126, 4), (397, 118, 5)]:
        ring(p, x, y, rx, rx + 1)
    # Open deck fittings live in front of the cabin wall.
    for x, y in [(454, 121), (482, 117)]:
        p.oval((x - 2, y - 2, x + 3, y + 1), "6c7470")
        p.line([(x, y), (x, y - 3)], "797162", 2)
    p.line([(358, 140), (387, 136)], "ccb58e")
    p.label(369, 137, "III", 7, "806b54")
    # Slender afterdeck ladder and its shadow against the warm wall.
    for x in (257, 262):
        p.line([(x, 118), (x, 144)], "525758")
    for y in range(119, 143, 4):
        p.line([(257, y), (262, y - 1)], "b5a185")
    # The open boarding gate and its warm light interrupt the run of windows.
    p.poly([(314, 139), (328, 137), (328, 156), (314, 158)], "262f39")
    p.poly([(315, 140), (319, 139), (319, 155), (315, 156)], "956a52")
    p.line([(318, 154), (328, 153)], "d2ab76")
    p.rect((321, 138, 324, 139), "ffe1a0")
    for x, y, r in [(243, 159, 2), (347, 168, 5), (401, 176, 6)]:
        cable(p, (x - 3, y - 12), (x + 2, y - 6), 1, "504749")
        p.oval((x - r, y - r * 1.33, x + r, y + r * 1.33), "293943")
        p.oval((x - r * 0.48, y - r * 0.75, x + r * 0.5, y + r * 0.55), "617272")
        p.line(arc(x, y, r, r * 1.33, 160, 266, 12), "8c8375")
    # Salt sits on the spray rail. Runs gather only below port drains and
    # the fairlead; much of the curved teal plating is left as a single mass.
    for pts0 in [
        [(426, 191), (435, 189), (440, 189)],
        [(449, 187), (455, 184), (461, 183)],
        [(385, 186), (394, 188), (399, 187)],
        [(289, 165), (300, 167), (304, 167)],
    ]:
        p.line(pts0, "64817c")
    for x, y in [
        (245, 153),
        (290, 151),
        (374, 147),
        (405, 144),
        (446, 146),
        (482, 138),
    ]:
        p.line([(x, y), (x + 2, y + 1), (x + 1, y + 5)], "b39170")
        p.line([(x, y), (x + 3, y - 1)], "8c6f59")
    for i in range(7):
        x = 437 + i * 8
        y = 151 - i * 1.4
        p.dot(x, y, "a79174")
    # Copper navigation lamp, the bridge wiper and its fine resting shadow.
    p.rect((467, 91, 475, 94), "727868")
    p.rect((470, 90, 473, 92), "a85b4a")
    p.line([(427, 79), (434, 71), (437, 70)], "344e59")
    p.line([(447, 80), (452, 72), (455, 71)], "3a525d")
    # Heavier abrasion is concentrated where the timber fenders repeatedly
    # hit the prow. Exposed primer has a raised light lip on its upper edge.
    for shape, lip in [
        (
            [
                (430, 180),
                (437, 178),
                (440, 179),
                (447, 177),
                (445, 180),
                (439, 181),
                (439, 183),
                (433, 183),
            ],
            [(430, 179), (437, 177), (440, 178)],
        ),
        (
            [(470, 156), (476, 153), (481, 153), (478, 155), (475, 155), (474, 157)],
            [(470, 155), (476, 152)],
        ),
        (
            [
                (400, 169),
                (404, 166),
                (408, 166),
                (410, 163),
                (415, 164),
                (414, 167),
                (409, 168),
                (407, 171),
            ],
            [(401, 168), (404, 165), (409, 165)],
        ),
        (
            [(279, 162), (287, 162), (291, 160), (294, 161), (289, 163), (281, 164)],
            [(280, 161), (286, 161)],
        ),
    ]:
        p.poly(shape, "8c705b")
        p.line(lip, "ab9980")
    for xx, yy in [(435, 182), (440, 181), (406, 169), (475, 155)]:
        p.line([(xx, yy), (xx - 1, yy + 4), (xx - 1, yy + 7)], "746c5c")
    # Breast plate and two angled hawse pipes, cream enamel flaked back to black.
    p.line([(428, 133), (450, 129), (471, 125), (498, 122)], "eed4a5")
    p.oval((472, 130, 483, 136), "ae9b80")
    p.oval((474, 131, 482, 135), "414a4c")
    p.line([(474, 135), (480, 134)], "6a6154")
    # A folded fire hose and the old starboard canvas blind.
    p.poly([(331, 115), (345, 112), (345, 118), (333, 122)], "a6a899")
    p.line([(332, 117), (344, 114)], "ded0a9")
    p.line([(333, 120), (343, 117)], "808a7d")
    p.line([(371, 86), (377, 81), (376, 87), (380, 85)], "acb8ac")
    # Freshwater streak directly below the ferry's rooftop funnel and soot cap.
    p.line([(290, 87), (291, 102)], "c99b76")
    p.line([(294, 88), (294, 97)], "b08366")
    p.line([(299, 85), (300, 105)], "8f715e")
    # Mast and radar. Rigging is backlit on its port side.
    p.line([(425, 59), (426, 22)], "87796b", 2)
    p.line([(425, 58), (425, 24)], "f1c895")
    p.line([(417, 40), (437, 40)], "8f796a")
    p.line([(410, 58), (426, 25), (453, 59)], "837582")
    p.rect((421, 36, 429, 37), "dad0aa")
    p.line([(421, 36), (418, 32)], "8f8274")
    p.oval((424, 20, 428, 24), "d7a56d")
    p.dot(426, 20, "ffe2a0")
    p.line([(448, 61), (448, 47), (456, 47)], "6e6865")
    p.poly([(455, 46), (463, 43), (464, 48), (455, 48)], "bc9e79")
    return p


def quay():
    p = Paint()
    rand = random.Random(81)
    floor = [(-12, 207), (249, 184), (409, 288), (-12, 296)]
    p.poly(floor, "6a6768")
    p.poly([(-12, 216), (248, 187), (395, 283), (390, 291), (0, 291)], "777475")
    p.poly([(248, 184), (411, 282), (411, 288), (390, 288), (246, 191)], "454a54")
    p.line([(0, 207), (249, 184), (405, 280)], "c0a389", 2)
    # Wet slabs are broken by expansion joints. Puddles have a lip, a dark
    # contact edge and a long interrupted reflection on the windward side.
    for start, end in [
        ((79, 288), (188, 191)),
        ((253, 288), (218, 188)),
        ((0, 231), (279, 206)),
        ((0, 268), (326, 235)),
    ]:
        p.line([start, end], "565b64")
        p.line([(start[0], start[1] + 1), (end[0], end[1] + 1)], "96928b")
    pools = [
        [
            (73, 219),
            (105, 216),
            (144, 216),
            (153, 214),
            (183, 215),
            (166, 218),
            (129, 220),
            (101, 220),
            (91, 221),
        ],
        [
            (140, 242),
            (158, 238),
            (167, 238),
            (177, 235),
            (219, 234),
            (232, 236),
            (220, 239),
            (192, 240),
            (184, 243),
            (153, 245),
        ],
        [
            (220, 273),
            (255, 267),
            (287, 264),
            (305, 265),
            (293, 271),
            (266, 274),
            (257, 277),
            (234, 278),
        ],
        [(69, 265), (77, 260), (115, 253), (134, 253), (124, 258), (102, 262)],
    ]
    for i, shape in enumerate(pools):
        p.poly(shape, "655e66")
        p.poly(
            [(x, y - 1) for x, y in shape], ["a69087", "af8c84", "8c8186", "91848a"][i]
        )
        x, y = shape[1]
        p.line([(x + 1, y), (x + 12, y - 1)], "c2a391")
    for coords in [
        [(106, 287), (114, 280), (126, 277), (133, 274), (139, 274)],
        [(242, 193), (236, 195), (238, 196), (233, 198)],
        [(306, 240), (295, 243), (295, 246), (286, 247)],
    ]:
        p.line(coords, "545760")
    for x, y, s in [
        (128, 203, 0.38),
        (170, 198, 0.34),
        (215, 191, 0.29),
        (353, 259, 1.2),
    ]:
        bollard(p, x, y, s)
    # Ramp treads converge at the gap cut in the passenger deck.
    deck = [(223, 209), (245, 212), (330, 154), (314, 153)]
    p.poly([(220, 211), (244, 217), (333, 157), (330, 152)], "383d47")
    p.poly(deck, "a7836c")
    for i in range(25):
        t = (i / 24) ** 0.76
        p.line([quad(deck, 0, t), quad(deck, 1, t)], "625957")
        if i % 3 != 0:
            p.line([quad(deck, 0.1, t + 0.009), quad(deck, 0.84, t + 0.009)], "d0a47f")
    for u in [0, 1]:
        for k in range(5):
            t = k / 4
            x, y = quad(deck, u, t)
            h = 16 - 9 * t
            p.line([(x, y), (x, y - h)], "4f5154", 2 if t < 0.5 else 1)
        for off in [0, 6]:
            x, y = quad(deck, u, 0)
            a, b = quad(deck, u, 1)
            p.line(
                [(x, y - 16 + off), (a, b - 7 + off * 0.5)],
                "c79c75",
                2 if off == 0 else 1,
            )
    # Cast shadows of the gangway converge with its slats on the wet dock.
    for k in range(6):
        t = k / 7
        x = 224 + (245 - 224) * t
        p.line([(x, 213), (x + 20, 221)], "5e6068")
    # A militia-grey roadster, rear carrier, chain guard, kickstand and spokes.
    for x, y, r in [(82, 219, 10), (112, 216, 10)]:
        p.line(arc(x, y, r, r), "343d45", 2)
        p.line(arc(x, y, r - 1, r - 1, 185, 350), "b6ad96")
        for deg in range(0, 360, 45):
            a = math.radians(deg)
            p.line([(x, y), (x + math.cos(a) * 8, y + math.sin(a) * 8)], "7e807c")
        p.dot(x, y, "d0b38b")
    p.line(
        [(82, 219), (92, 202), (98, 218), (82, 219), (104, 202), (91, 204)], "364d49", 2
    )
    p.line([(98, 217), (104, 202), (112, 216)], "485f57", 2)
    p.line([(104, 202), (102, 197), (106, 196)], "b6b099")
    p.line([(91, 204), (90, 200)], "7d8279")
    p.line([(86, 200), (93, 199)], "3e4245", 2)
    p.line([(73, 208), (84, 207), (89, 213)], "424948")
    p.line([(96, 218), (100, 222), (103, 222)], "98937e")
    # Painted curb, warped drainage cover and the last wet boot prints.
    gutter = [(284, 222), (297, 229), (284, 233), (271, 226)]
    p.poly(gutter, "494b53")
    p.line([gutter[0], gutter[1], gutter[2]], "a39a85")
    for i in range(7):
        p.line([quad(gutter, i / 7, 0.2), quad(gutter, i / 7, 0.8)], "7a776f")
    for x, y in [(208, 218), (204, 223), (195, 226), (191, 232)]:
        p.oval((x, y, x + 3, y + 1), "626168")
        p.dot(x - 1, y + 2, "5c5d65")
    p.poly([(81, 194), (89, 189), (184, 206), (182, 208), (154, 212)], "585b61")
    for x, y in [(208, 204), (213, 204), (218, 203)]:
        p.line([(x, y), (x + 8, y - 1)], "a48a7b")
    # Split concrete, drain gaps and an old block number painted at the lip.
    p.poly([(188, 192), (195, 190), (201, 190), (198, 192), (191, 193)], "696358")
    p.poly(
        [(264, 197), (274, 202), (274, 204), (271, 202), (270, 203), (266, 201)],
        "535a56",
    )
    for x, y in [(90, 214), (144, 232), (165, 244), (236, 250), (260, 259), (86, 237)]:
        p.line([(x, y), (x + 6, y - 1), (x + 10, y)], "86817c")
    for x, y in [(116, 272), (112, 275), (143, 258), (332, 259)]:
        p.poly([(x, y), (x + 6, y - 2), (x + 8, y), (x + 2, y + 1)], "66675e")
    # Coiled spare rope and the sheave on the landing.
    for i in range(4):
        p.line(
            arc(197 + i, 196 + i * 0.42, 8 - i * 0.55, 2.6, 0, 337, 31),
            ["6f6353", "a18a6c"][i % 2],
        )
    p.line([(203, 196), (208, 197), (210, 195), (217, 196)], "9d8568")
    # A light tubular handrail has lost its centre span after the last flood.
    for x, y, h in [(89, 204, 19), (137, 199, 13), (165, 197, 11)]:
        p.line([(x, y), (x, y - h)], "515957", 2)
        p.line([(x - 1, y - 1), (x - 1, y - h)], "b19777")
    p.line([(87, 185), (120, 185), (132, 184)], "af9576", 2)
    p.line([(137, 186), (155, 186), (165, 186)], "8b8472", 2)
    # Mooring line hangs above the gangway; a second coil lies on the quay.
    cable(p, (471, 148), (352, 243), 18, "2a343f", 3)
    cable(p, (471, 147), (352, 242), 18, "ab8e72")
    for i in range(5):
        p.line(
            arc(352 + i, 265 + i * 0.7, 13 - i, 3 + i * 0.2, 0, 344),
            ["a28d72", "585959"][i % 2],
        )
    for i in range(10):
        x = rand.randint(60, 213)
        y = round(206 - (x - 60) * 0.1)
        reeds(p, x, y, rand.randint(3, 10), 121 + i, ["46594f", "757959", "9c8f65"])
    return p


def booth():
    p = Paint()
    p.poly(
        [(-3, -4), (34, 0), (90, 34), (92, 194), (84, 219), (85, 290), (0, 290)],
        "293d42",
    )
    p.poly([(4, 22), (77, 45), (81, 265), (0, 288)], "385450")
    # Vertical planking, shadow side of the uprights, and salt-cracked sill.
    for x in [4, 19, 37, 54, 70]:
        p.line([(x, 28 + x * 0.24), (x + 2, 276 - x * 0.16)], "294342", 2)
        p.line([(x + 2, 28 + x * 0.24), (x + 4, 276 - x * 0.16)], "527069")
    p.poly([(0, 61), (74, 76), (75, 194), (0, 201)], "273a3c")
    p.poly([(0, 73), (72, 84), (72, 178), (0, 184)], "484745")
    p.poly([(3, 78), (72, 89), (72, 100), (3, 94)], "333b3d")
    for x in [3, 22, 43, 61]:
        p.line([(x, 94 + x * 0.12), (x, 181 - x * 0.08)], "3a3b3c")
    p.poly([(1, 34), (74, 55), (74, 76), (0, 57)], "b69c75")
    p.poly([(0, 37), (73, 57), (73, 72), (0, 54)], "d7b98b")
    for i, ch in enumerate("白沙渡运"):
        p.label(2 + 17 * i, 39 + i * 4, ch, 13, "5a4a43", True)
    p.line([(0, 63), (76, 79)], "9b7460", 3)
    p.poly([(-5, -2), (40, -1), (117, 41), (117, 48), (87, 45), (0, 14)], "363e49")
    p.poly([(-5, -2), (41, -1), (118, 37), (116, 42), (87, 39), (0, 10)], "8b776d")
    for i in range(9):
        x = i * 13 - 15
        y = max(-1, (x - 40) * 0.47)
        p.line([(x, y), (x + 6, min(37, 8 + (x + 6) * 0.31))], "635d60", 2)
    p.line([(0, 10), (89, 40), (117, 42)], "c39c79", 2)
    p.line([(75, 45), (79, 194)], "715c4e", 5)
    p.line([(78, 47), (82, 192)], "c1a07a")
    p.poly([(0, 181), (70, 174), (90, 181), (89, 187), (0, 195)], "ac8e6f")
    p.line([(0, 191), (89, 183)], "453f41", 3)
    # Taped timetable and narrow red talisman.
    p.poly([(48, 100), (66, 102), (66, 128), (48, 126)], "b2a68a")
    for y in [105, 109, 112, 115, 118, 122]:
        p.line([(50, y), (63, y + 1)], "817b69")
    p.rect((69, 106, 71, 127), "985346")
    p.line([(70, 109), (70, 118)], "d1ab7c")
    for coords, c in [
        ([(4, 197), (17, 196), (20, 194), (27, 194)], "597266"),
        ([(46, 178), (51, 177), (55, 177)], "ddbd91"),
        ([(79, 83), (80, 110)], "946d55"),
        ([(13, 32), (22, 36), (31, 37)], "af846d"),
    ]:
        p.line(coords, c)
    # Creeping pepper vine follows the door lintel, hanging into the hatch.
    vine = curve((1, 24), (12, 44), (30, 23), (44, 56), 29)
    p.line(vine, "334f48")
    for i, (x, y) in enumerate(vine[2:-1:2]):
        end = (x + (4 if i % 2 else -3), y + 4 + i % 3)
        p.poly(
            [(x, y), (end[0] - 2, end[1] - 2), end, (end[0] + 1, end[1] - 3)],
            ["516d50", "73835b", "40594b"][i % 3],
        )
    # Cast iron desk radio and its retractable antenna.
    p.poly([(44, 159), (47, 154), (66, 153), (70, 157), (70, 174), (44, 177)], "292f35")
    p.poly([(45, 158), (67, 156), (67, 172), (45, 175)], "8f907a")
    p.rect((48, 161, 57, 169), "404b49")
    for y in [162, 164, 166, 168]:
        p.line([(49, y), (56, y - 1)], "6a7265")
    p.rect((60, 160, 65, 163), "c4a575")
    p.oval((60, 165, 64, 169), "3b4544")
    p.line([(65, 155), (72, 129)], "b3ab91")
    p.poly([(2, 191), (66, 184), (66, 226), (2, 243)], "35524d")
    for a, b in [((5, 203), (40, 196)), ((29, 216), (61, 209)), ((53, 194), (61, 190))]:
        p.line([a, b], "617568")
    for x, y in [(6, 248), (21, 246), (64, 235), (79, 225)]:
        reeds(p, x, y, 19, x, ["283e40", "476251", "827f52"])
    for seed, (x, y) in enumerate([(1, 274), (11, 282), (80, 260)]):
        fern(p, x, y, 26, -18 if seed % 2 else 21, ["3b5447", "50674e", "71805b"])
    # Water has lifted the bottom edges of the door boards.
    for x, y, w in [
        (4, 231, 9),
        (13, 227, 14),
        (37, 219, 10),
        (54, 212, 10),
        (72, 200, 5),
    ]:
        p.poly(
            [
                (x, y),
                (x + 2, y - 5),
                (x + 3, y - 2),
                (x + w, y - 4),
                (x + w - 1, y - 1),
                (x + 4, y + 2),
            ],
            "777c66",
        )
        p.line([(x + 2, y - 2), (x + 3, y - 5)], "ab9875")
    p.poly([(3, 103), (13, 103), (15, 112), (11, 112), (9, 115), (3, 112)], "aa8a71")
    p.line([(5, 106), (11, 107)], "8a635c")
    # Old ticket stubs on the bevel of the counter.
    for dx, dy in [(0, 0), (3, -2), (-1, -3)]:
        p.poly(
            [
                (10 + dx, 183 + dy),
                (22 + dx, 181 + dy),
                (27 + dx, 182 + dy),
                (15 + dx, 185 + dy),
            ],
            "c9b396",
        )
        p.line([(12 + dx, 183 + dy), (16 + dx, 182 + dy)], "967861")
    # Shade under the roof and a suspended enamel work light.
    cable(p, (0, 25), (69, 57), 13, "2c3238", 2)
    p.line([(40, 49), (40, 67)], "303438")
    p.poly([(32, 73), (37, 67), (43, 67), (49, 73), (46, 75), (34, 75)], "425759")
    p.line([(33, 74), (47, 74)], "cba680")
    return p


def cabinet(opened=False):
    p = Paint()
    p.poly([(4, 117), (32, 119), (40, 115), (40, 172), (32, 177), (4, 179)], "504d44")
    p.poly([(5, 118), (32, 120), (32, 176), (5, 178)], "ba925e")
    p.poly([(8, 121), (30, 123), (30, 173), (8, 175)], "373e3d")
    if not opened:
        p.poly([(6, 119), (31, 121), (31, 175), (6, 177)], "ab8052")
        p.poly([(7, 120), (29, 122), (29, 151), (7, 156)], "c19961")
        for y in [125, 128, 131]:
            p.line([(12, y), (24, y + 1)], "786447")
        p.rect((26, 150, 28, 156), "534b40")
        p.line([(7, 174), (24, 172)], "80654b")
    else:
        p.line([(8, 149), (30, 148)], "aa8e64", 2)
        p.line([(8, 166), (29, 165)], "957f59")
        p.poly([(5, 118), (0, 113), (-5, 114), (-3, 170), (6, 178)], "ad8657")
        p.line([(5, 119), (6, 177)], "d1ad72")
    return p


def barge():
    p = Paint()
    x, y = 123, 164
    p.poly(
        [(x, y), (x + 63, y - 1), (x + 60, y + 5), (x + 48, y + 8), (x + 10, y + 8)],
        "273d4c",
    )
    p.line([(x, y), (x + 61, y - 1)], "d29c72", 2)
    p.line([(x + 9, y + 6), (x + 51, y + 5)], "46696a")
    p.rect((x + 6, y - 12, x + 23, y - 1), "ba996e")
    p.rect((x + 8, y - 10, x + 20, y - 6), "f1bd79")
    p.rect((x + 13, y - 10, x + 14, y - 6), "635749")
    p.poly(
        [(x + 3, y - 13), (x + 22, y - 15), (x + 27, y - 12), (x + 6, y - 10)], "546260"
    )
    p.poly(
        [(x + 24, y - 7), (x + 48, y - 9), (x + 54, y - 6), (x + 26, y - 4)], "a45b52"
    )
    for i in range(4):
        p.rect((x + 26 + i * 5, y - 4, x + 30 + i * 5, y), "96836a")
    p.line([(x + 48, y - 9), (x + 48, y - 23)], "414b52")
    p.dot(x + 48, y - 23, "ffe6a7")
    p.rect((x + 55, y - 6, x + 57, y - 1), "e6bb65")
    p.dot(x + 56, y - 7, "c89a75")
    return p


def twilight(p):
    a = np.asarray(p.im).copy()
    v = a[:, :, :3].astype(float)
    a[:, :, :3] = np.clip(
        v * np.array([0.49, 0.58, 0.72]) + np.array([4, 7, 18]), 0, 255
    ).astype("uint8")
    n = Paint()
    n.im.paste(Image.fromarray(a))
    return n


def reflected_hull(hull):
    rgba = np.array(hull.im)
    result = np.zeros_like(rgba)
    for x in range(210, 510):
        rows = np.where(rgba[:, x, 3] > 0)[0]
        if not rows.size:
            continue
        line = rows[-1] + 1
        for y in range(line, min(H, line + 65)):
            d = y - line
            dx = round((0.7 + d * 0.06) * math.sin(y * 1.39 + 0.045 * x))
            sample = max(
                0, round(line - 1 - d * 1.35 + math.sin(x * 0.06 + y) * d * 0.12)
            )
            src = rgba[sample, max(0, min(W - 1, x + dx))]
            if not src[3]:
                continue
            result[y, x, :3] = src[:3] * 0.52 + np.array([45, 64, 84]) * 0.48
            result[y, x, 3] = int(
                max(0, 180 - d * 2.1)
                * (1 if math.sin(y * 2 + 0.019 * x) > 0.1 else 0.55)
            )
    p = Paint()
    p.im.paste(Image.fromarray(result))
    return p


def build():
    land = landscape()
    land.save("river")
    landscape(True).save("river-night")
    ferry = finish(ship(), "ship")
    dock = finish(quay(), "quay")
    shed = finish(booth(), "timber")
    for name, obj in [
        ("hull", ferry),
        ("pier", dock),
        ("booth", shed),
        ("locker-shut", cabinet()),
        ("locker-open", cabinet(True)),
        ("barge", barge()),
    ]:
        obj.save(name)
    for name, obj in [
        ("hull-night", ferry),
        ("pier-night", dock),
        ("booth-night", shed),
    ]:
        n = twilight(obj)
        if name == "hull-night":
            for i in range(4):
                x = 412 + i * 15
                n.rect((x, 67, x + 9, 76), "cb945d")
                n.line([(x, 68), (x + 8, 68)], "f3c987")
        if name == "booth-night":
            n.oval((37, 74, 43, 77), "fadd9d")
        n.save(name)
    reflection = reflected_hull(ferry)
    reflection.save("hull-reflection")


if __name__ == "__main__":
    build()
