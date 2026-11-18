"""Layered ferry wheelhouse. Compass, pilothouse glazing, chart, radio and helm."""

import math
from PIL import Image

from pixels import H, Paint, TAU, W, arc, cable, finish, quad, ring
from estuary import landscape


def gauge(p, x, y, r, face="d4c6a0", needle=235):
    p.oval((x - r - 1, y - r + 1, x + r + 1, y + r + 2), "343d43")
    p.oval((x - r, y - r, x + r, y + r), "a6977e")
    p.oval((x - r + 1, y - r + 1, x + r - 1, y + r - 1), "4f504d")
    p.oval((x - r + 2, y - r + 2, x + r - 2, y + r - 2), face)
    for deg in range(145, 407, 27):
        a = math.radians(deg)
        p.line(
            [
                (x + (r - 2) * math.cos(a), y + (r - 2) * math.sin(a)),
                (x + (r - 4) * math.cos(a), y + (r - 4) * math.sin(a)),
            ],
            "655d50",
        )
    a = math.radians(needle or 0)
    if needle is not None:
        p.line(
            [(x, y + 1), (x + (r - 3) * math.cos(a), y + (r - 3) * math.sin(a))],
            "a45f47",
        )
    p.oval((x - 1, y - 1, x + 1, y + 1), "4e4b43")
    p.line(arc(x, y, r, r, 198, 262, 12), "dbb893")


def windows():
    p = Paint()
    # Paint the room around the glass. The river plate remains visible through
    # each opening, including the door; no screen-space reflection mask needed.
    ceiling = [
        (0, 0),
        (512, 0),
        (512, 28),
        (493, 38),
        (338, 46),
        (211, 58),
        (86, 71),
        (71, 57),
        (0, 53),
    ]
    p.poly(ceiling, "30484c")
    p.poly([(0, 0), (490, 0), (334, 20), (179, 33), (0, 41)], "425953")
    for x, y in [(16, 44), (147, 31), (286, 20), (433, 7)]:
        p.poly([(x - 19, -3), (x - 7, -3), (x + 49, y - 3), (x + 28, y)], "27393e")
        p.line([(x - 7, 0), (x + 47, y - 3)], "718075")
    cable(p, (5, 39), (257, 20), 13, "1d3139", 2)
    cable(p, (83, 33), (313, 10), 15, "25383c")
    p.poly([(243, 17), (278, 14), (289, 18), (250, 24)], "25343c")
    p.poly([(246, 18), (277, 15), (282, 18), (251, 22)], "c7b699")
    p.poly([(28, 16), (57, 11), (73, 17), (47, 23)], "293e42")
    for i in range(5):
        p.line([(35 + i * 4, 16 - i * 0.5), (44 + i * 4, 20 - i * 0.6)], "798579")
    # Arched companionway cut from the port bulkhead.
    p.poly([(0, 35), (78, 51), (102, 73), (88, 198), (0, 221)], "536c64")
    p.poly([(0, 48), (70, 61), (79, 76), (72, 185), (4, 202)], "283e42")
    cut = [
        (8, 188),
        (10, 83),
        (15, 66),
        (25, 61),
        (59, 68),
        (66, 74),
        (68, 82),
        (62, 174),
        (55, 181),
    ]
    p.poly(cut, (0, 0, 0, 0))
    p.line(cut + [cut[0]], "2e4244", 3)
    p.line([(9, 186), (11, 84), (16, 67), (26, 63), (58, 69)], "b99b74")
    p.poly([(0, 188), (59, 170), (60, 182), (0, 203)], "546264")
    p.line([(0, 188), (60, 170)], "d0af82")
    for x, y, h in [(16, 177, 28), (47, 169, 19)]:
        p.line([(x, y), (x, y - h)], "586567", 2)
    p.line([(9, 152), (62, 142)], "c9a982", 2)
    p.line([(10, 158), (62, 150)], "67716d")
    ring(p, 38, 156, 7, 9)
    # Muntins cant inward towards the roof; each gets a dark gasket, light bevel and rivets.
    for bottom, top in [(81, 103), (223, 236), (367, 373), (505, 504)]:
        p.poly(
            [
                (top - 4, 47 if top < 310 else 30),
                (top + 6, 45 if top < 310 else 28),
                (bottom + 6, 148),
                (bottom - 7, 150),
            ],
            "35484c",
        )
        p.line([(top + 4, 45 if top < 310 else 29), (bottom + 3, 147)], "92a18c", 4)
        p.line([(top + 5, 45 if top < 310 else 29), (bottom + 5, 146)], "e4be89")
        for y in [74, 114]:
            p.dot(top + (bottom - top) * (y - 38) / 111 + 3, y, "c6bc94")
    p.poly(
        [
            (71, 58),
            (214, 47),
            (358, 34),
            (512, 21),
            (512, 37),
            (348, 48),
            (212, 60),
            (82, 72),
        ],
        "4d625d",
    )
    p.line([(82, 69), (215, 56), (356, 44), (512, 33)], "dcb582", 2)
    p.line([(79, 72), (218, 60), (351, 49), (511, 38)], "263d43", 2)
    p.line([(87, 141), (230, 139), (371, 130), (511, 126)], "d5bc91", 3)
    # Wiper linkage and small parked blade. A torn crossing permit hangs from the frame.
    p.line([(229, 140), (184, 112), (153, 110)], "374952")
    p.line([(142, 108), (170, 112)], "43505a", 2)
    p.poly([(309, 49), (321, 47), (320, 61), (316, 64), (310, 62)], "c4b397")
    p.line([(310, 51), (318, 50)], "a26b55")
    p.line([(311, 54), (317, 53)], "8d8e7c")
    # National signal pennants left rolled under the deckhead.
    cable(p, (173, 17), (336, 8), 15, "635f53")
    for x, y, c, w, h in [
        (198, 23, "b38464", 13, 22),
        (223, 25, "b3aaa0", 15, 18),
        (253, 24, "a46757", 13, 23),
        (283, 19, "828f87", 12, 19),
    ]:
        p.poly(
            [
                (x, y),
                (x + w, y - 2),
                (x + w - 2, y + h),
                (x + w * 0.57, y + h - 4),
                (x + 4, y + h),
            ],
            c,
        )
        p.poly(
            [
                (x + w * 0.65, y - 1),
                (x + w, y - 2),
                (x + w - 2, y + h),
                (x + w * 0.62, y + h - 4),
            ],
            "776e65",
        )
        p.line([(x + 2, y), (x + 4, y + h - 3)], "c5ad8e")
    p.poly([(74, 91), (83, 92), (80, 120), (71, 118)], "d3c2a0")
    p.line([(75, 95), (81, 96)], "956c56")
    p.line([(73, 111), (79, 112)], "8b9482")
    # A few surviving streaks sit directly on the glass edges.
    for x, y, h in [(220, 69, 12), (361, 52, 9), (499, 47, 19), (94, 90, 11)]:
        p.line([(x, y), (x - 1, y + h)], "a8a39c")
        p.dot(x - 1, y + h + 2, "cec1a9")
    return p


def desk():
    p = Paint()
    plane = [(75, 145), (512, 126), (522, 201), (64, 223)]
    p.poly(plane, "68827b")
    p.q(plane, 0, 0, 1, 0.09, "9dad95")
    p.q(plane, 0, 0.79, 1, 0.91, "516d68")
    p.poly([(99, 146), (203, 141), (278, 208), (217, 213)], "879487")
    p.poly([(296, 138), (361, 133), (432, 203), (367, 207)], "ac9f81")
    p.poly([(369, 134), (385, 132), (455, 202), (440, 203)], "92947f")
    for u in (0.09, 0.36, 0.65, 0.93):
        a = quad(plane, u, 0.15)
        b = quad(plane, u + 0.022, 0.81)
        p.line([a, b], "425e60")
        for v in (0.2, 0.75):
            x, y = quad(plane, u + 0.004, v)
            p.oval((x - 1, y - 1, x + 1, y + 1), "a4a58e")
    p.poly([(61, 220), (512, 195), (512, 288), (46, 288)], "43635e")
    p.poly([(65, 219), (512, 193), (512, 201), (62, 228)], "97876d")
    p.line([(64, 219), (512, 194)], "d6b48b", 2)
    p.poly([(377, 206), (410, 204), (468, 288), (453, 288)], "626e5e")
    for x, y, w, h in [(244, 224, 75, 47), (349, 214, 50, 48), (427, 211, 72, 62)]:
        p.poly(
            [(x, y), (x + w, y - 4), (x + w - 2, y + h), (x - 3, y + h + 4)], "304f50"
        )
        p.poly(
            [(x + 2, y + 2), (x + w - 3, y - 1), (x + w - 4, y + h - 2), (x, y + h)],
            "536f65",
        )
        p.line([(x + w * 0.58, y + 8), (x + w * 0.79, y + 7)], "c1a684", 2)
    for i in range(5):
        p.line([(459, 227 + i * 4), (487, 225 + i * 4)], "304c4c", 2)
    # Engraved escutcheons, bronze screws and rag-worn paint on the desk lip.
    for x, y in [(89, 151), (161, 150), (206, 197), (247, 192), (353, 154), (483, 184)]:
        p.line([(x - 3, y), (x + 6, y - 1)], "aeaa8e")
        p.dot(x - 4, y, "446761")
    for x, y in [(99, 210), (177, 208), (258, 199), (340, 199), (454, 191)]:
        p.poly(
            [(x, y), (x + 4, y - 2), (x + 10, y - 1), (x + 8, y + 1), (x + 3, y + 2)],
            "9c8e70",
        )
    for i in range(5):
        p.line([(328 + i * 5, 139), (332 + i * 5, 145)], "465d59", 2)
    p.rect((265, 189, 292, 194), "46564e")
    p.label(267, 189, "ENGINE", 6, "d6c394")
    # Cluster the engine dials into a single instrument panel.
    face = [(185, 148), (302, 142), (309, 181), (182, 190)]
    p.poly(face, "3a5457")
    p.line([face[0], face[1], face[2]], "b4af92")
    gauge(p, 213, 166, 10)
    gauge(p, 238, 163, 8, "d3bf95", 298)
    gauge(p, 264, 160, 8, "aea993", 276)
    for i in range(3):
        gauge(p, 229 + i * 17, 180 - i, 4, "b6b09a", 256 - i * 12)
    p.rect((278, 151, 298, 157), "213e42")
    p.line([(280, 154), (293, 153)], "9ab094")
    for x in [281, 287, 293]:
        p.oval((x, 165, x + 3, 168), "bb9166")
    for x, y in [(186, 151), (298, 146), (187, 182), (302, 175)]:
        p.dot(x, y, "c1b596")
    p.rect((191, 179, 211, 183), "263e42")
    p.line([(193, 181), (204, 180)], "91a58f")
    # Bronze engine telegraph with offset hub and a sliding brass thumb lever.
    p.poly([(304, 186), (320, 185), (329, 203), (295, 206)], "565e56")
    p.oval((290, 152, 333, 193), "3b5051")
    p.oval((292, 149, 333, 189), "b69b72")
    p.oval((295, 151, 330, 186), "6f7263")
    p.oval((297, 153, 328, 185), "c7b589")
    for a in range(157, 351, 18):
        t = math.radians(a)
        p.line(
            [
                (312 + 14 * math.cos(t), 169 + 14 * math.sin(t)),
                (312 + 9 * math.cos(t), 169 + 9 * math.sin(t)),
            ],
            "686650",
        )
    p.line(arc(312, 169, 10, 10, 189, 250), "aa6550", 3)
    p.line([(312, 170), (321, 145)], "56594d", 3)
    p.line([(311, 169), (319, 144)], "d5b780")
    p.oval((316, 140, 324, 146), "625844")
    p.oval((308, 165, 316, 174), "9b805b")
    p.dot(311, 167, "e5ca8c")
    return p


def helm():
    p = Paint()
    x, y = 152, 167
    p.poly([(142, 181), (154, 178), (159, 220), (137, 222)], "3b4d4c")
    p.line([(146, 186), (145, 215)], "8b8d76", 3)
    for k in range(8):
        a = k * TAU / 8 + 0.15
        dx, dy = math.cos(a), math.sin(a)

        def at(r):
            return (x + r * dx * 0.89, y + r * dy)

        p.line([at(5), at(43)], "443f3d", 4)
        p.line([at(7), at(39)], "9d7859", 2)
        p.line([at(11), at(25)], "c49a6d")
        hx, hy = at(45)
        p.oval((hx - 2, hy - 3, hx + 2, hy + 3), "634e42")
    p.line(arc(x, y, 29, 34), "3e3d3c", 7)
    p.line(arc(x - 1, y - 1, 29, 34), "90664e", 5)
    p.line(arc(x - 1, y - 1, 29, 34, 175, 327), "c69768", 2)
    p.line(arc(x, y, 28, 33, 15, 108), "b1855f")
    p.oval((x - 8, y - 9, x + 8, y + 9), "473f37")
    p.oval((x - 8, y - 9, x + 5, y + 6), "c09c68")
    p.oval((x - 5, y - 6, x + 3, y + 3), "8c7655")
    p.oval((x - 3, y - 4, x, y - 1), "e1c188")
    return p


def chart_table():
    p = Paint()
    p.poly([(-5, 205), (110, 196), (324, 246), (320, 288), (0, 288)], "594c46")
    p.poly([(-5, 199), (103, 193), (325, 242), (265, 288), (0, 288)], "99765c")
    p.line([(-3, 199), (103, 193), (325, 242)], "d9ae7d", 3)
    for offset in [6, 17, 32, 42]:
        p.line(
            [(22 - offset, 205 + offset), (72, 200 + offset), (289, 247 + offset)],
            "81644f",
        )
    paper = [(12, 211), (101, 200), (280, 240), (218, 274), (8, 238)]
    p.poly([(x + 2, y + 2) for x, y in paper], "705e4f")
    p.poly(paper, "d2c199")
    # Survey chart drawn on the paper in its own perspective.
    q = [(16, 213), (101, 202), (271, 241), (218, 270)]
    p.q(q, 0, 0, 1, 1, "b5b8a0")

    def region(uv, c):
        p.poly([quad(q, u, v) for u, v in uv], c)

    region(
        [
            (0, 0),
            (1, 0),
            (1, 0.19),
            (0.76, 0.27),
            (0.64, 0.40),
            (0.43, 0.35),
            (0.36, 0.47),
            (0.20, 0.31),
            (0, 0.34),
        ],
        "ccbd98",
    )
    region(
        [
            (0, 0.77),
            (0.16, 0.64),
            (0.25, 0.71),
            (0.39, 0.57),
            (0.55, 0.75),
            (0.67, 0.62),
            (0.82, 0.64),
            (1, 0.54),
            (1, 1),
            (0, 1),
        ],
        "d6c7a3",
    )
    for u in [0.15, 0.35, 0.55, 0.75, 0.93]:
        p.line([quad(q, u, 0), quad(q, u, 1)], "a7aa93")
    for v in [0.24, 0.46, 0.69, 0.88]:
        p.line([quad(q, 0, v), quad(q, 1, v)], "b3ae91")
    p.line(
        [
            quad(q, u, v)
            for u, v in [(0, 0.58), (0.3, 0.53), (0.45, 0.49), (0.7, 0.54), (1, 0.36)]
        ],
        "a96b59",
    )
    for u in [0.28, 0.68]:
        a, b = quad(q, u, 0.52)
        p.line([(a - 2, b), (a + 2, b)], "9d6652")
    p.poly([(190, 224), (220, 231), (209, 241), (179, 234)], "e4cfa6")
    p.line([(184, 232), (205, 237)], "b38268")
    # Mudflats, soundings, light marks and the actual lead-in course.
    for i in range(24):
        u = 0.09 + ((i * 37) % 79) / 100
        v = 0.24 + ((i * 11) % 43) / 100
        x, y = quad(q, u, v)
        p.line([(x, y), (x + 1, y)], "929b87")
    for u, v in [(0.24, 0.52), (0.56, 0.53), (0.81, 0.45)]:
        x, y = quad(q, u, v)
        p.line([(x, y - 2), (x, y + 2)], "8f6653")
        p.dot(x - 1, y, "aa745c")
    # Surveyor's brass key has four unequal wards and a drilled bow.
    p.line(arc(105, 211, 4, 2, 0, 360, 18), "8d774d", 2)
    p.line([(108, 212), (123, 217)], "9a8052", 2)
    p.line([(117, 215), (117, 218), (120, 218)], "806d4c")
    p.line([(122, 216), (122, 220)], "8a7654", 2)
    # Pencil parallel to the chart edge, with worn red lacquer.
    p.line([(221, 240), (240, 231)], "8c6c57", 2)
    p.line([(222, 239), (237, 232)], "b27758")
    p.dot(240, 231, "4e534c")
    for x, y, k in [(13, 244, 29), (81, 255, 32), (143, 267, 25)]:
        p.line([(x, y), (x + 6, y - 1), (x + k, y + 4), (x + k + 3, y + 4)], "7a5e4d")
    p.poly([(237, 257), (266, 243), (293, 250), (272, 267)], "cfb893")
    for i in range(3):
        p.line([(248 + i * 3, 257 + i), (266 + i * 3, 249 + i)], "9c8872")
    # Chipped enamel cup. Distinct cool glaze, dark tea and a double blue rim.
    p.oval((58, 193, 72, 198), "3e514f")
    p.line(arc(69, 188, 5, 5, 235, 465), "c6c3a5", 2)
    p.poly([(53, 182), (68, 182), (67, 195), (64, 198), (55, 197)], "bcbda3")
    p.poly([(54, 184), (59, 186), (59, 196), (55, 195)], "dfd2ad")
    p.oval((52, 180, 68, 186), "5d7779")
    p.oval((54, 181, 66, 184), "67584a")
    p.line([(55, 194), (63, 196), (67, 195)], "6c8990")
    p.rect((59, 189, 62, 190), "779198")
    return p


def radio():
    p = Paint()
    p.poly(
        [(370, 145), (383, 129), (470, 125), (483, 131), (477, 176), (369, 183)],
        "334849",
    )
    p.poly([(373, 144), (384, 131), (470, 127), (478, 132), (467, 141)], "899384")
    p.poly([(371, 145), (468, 139), (466, 172), (368, 179)], "a4a08c")
    p.poly([(374, 147), (463, 141), (462, 169), (371, 174)], "646e66")
    for i in range(7):
        p.line([(377, 150 + i * 3), (395, 149 + i * 3)], "333f40")
    p.poly([(400, 147), (439, 144), (438, 155), (399, 158)], "2e443e")
    for i in range(9):
        p.line([(403 + i * 4, 150 - i * 0.3), (403 + i * 4, 152 - i * 0.3)], "93a688")
    p.oval((443, 145, 459, 161), "424b47")
    p.oval((444, 145, 456, 157), "8e927d")
    p.oval((446, 147, 454, 155), "59655e")
    p.line([(451, 147), (453, 148)], "d9c29b")
    for x in range(400, 440, 8):
        p.rect((x, 162 - (x - 400) * 0.06, x + 5, 166 - (x - 400) * 0.06), "c1a47b")
    # Handset and coiled lead meet a socket at the panel's lower edge.
    p.poly(
        [
            (478, 140),
            (486, 138),
            (491, 142),
            (489, 151),
            (487, 160),
            (485, 166),
            (478, 166),
            (475, 162),
            (478, 156),
            (480, 149),
        ],
        "324346",
    )
    p.line([(482, 142), (487, 142), (487, 149)], "889184")
    for i in range(8):
        p.line(arc(479 - i * 1.5, 170 + i * 1.5, 3, 2, 180, 488, 10), "34484c")
    cable(p, (468, 181), (454, 171), 5, "314447")
    return p


def build():
    for name, fn in [
        ("bridge-frame", windows),
        ("bridge-desk", desk),
        ("helm", helm),
        ("chart-table", chart_table),
        ("radio", radio),
    ]:
        finish(fn(), "bridge").save(name)
    # A different window view across the berth, with the horizon below the header.
    for night in (False, True):
        sky = landscape(night)
        sky.im = sky.im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        sky.im = sky.im.transform(
            (W, H),
            Image.Transform.AFFINE,
            (0.91, 0, 28, 0, 0.80, 39),
            resample=Image.Resampling.NEAREST,
        )
        sky.save("bridge-view-night" if night else "bridge-view")


if __name__ == "__main__":
    build()
