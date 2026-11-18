"""The two approaches to the plant. Foreground rails frame the live windsock."""

import numpy as np
from PIL import Image

from pixels import cable, quad, reeds, ring
from estuary import landscape
from pump import arch


def crossing(night=False):
    p = landscape(night)
    # Green-tile floodgate facade, seen beyond the outfall.
    p.poly([(319, 105), (385, 73), (389, 207), (319, 182)], "718a7d")
    p.poly([(385, 74), (512, 68), (512, 218), (387, 201)], "8f9885")
    for y in [90, 117, 144, 169, 196]:
        p.line([(386, y), (511, y - 6 + ((y - 90) * 0.09))], "7f8b78")
    for x in [391, 432, 481, 510]:
        p.line([(x, 75), (x + 2, 202)], "a2a18a", 2)
    for x, y, w, h in [(398, 86, 27, 36), (446, 84, 34, 37)]:
        arch(p, x, y, w, h)
    p.poly(
        [(315, 105), (383, 70), (512, 63), (512, 70), (385, 77), (314, 110)], "515e5c"
    )
    p.line([(315, 104), (382, 69), (512, 62)], "dbc09b", 2)
    for x in [322, 341, 360]:
        y = 105 - (x - 319) * 0.45
        p.poly([(x, y + 8), (x + 8, y + 4), (x + 9, y + 24), (x + 1, y + 29)], "4c6d67")
        p.line([(x, y + 17), (x + 8, y + 14)], "9b9d83")
    p.poly([(378, 126), (418, 124), (419, 163), (378, 164)], "3b5050")
    p.poly([(381, 129), (392, 130), (392, 162), (381, 163)], "657c69")
    p.poly([(397, 125), (417, 124), (418, 164), (404, 159)], "526c60")
    p.label(430, 131, "西汊泵站", 11, "586c60", True)
    p.poly([(371, 161), (512, 158), (512, 174), (366, 170)], "67796e")
    p.line([(371, 161), (512, 158)], "d9b78a", 2)
    for x in [389, 447, 491]:
        p.poly([(x, 172), (x + 11, 173), (x + 12, 205), (x + 2, 207)], "4c665f")
        p.line([(x, 191), (x + 10, 191)], "b5a085", 2)
    # Capstan hull runs outside the left rail, with water behind the tide post.
    p.poly(
        [
            (-3, -4),
            (52, 0),
            (79, 37),
            (86, 98),
            (74, 148),
            (54, 183),
            (17, 201),
            (-3, 202),
        ],
        "3a5d65",
    )
    p.poly([(-3, 10), (59, 14), (77, 44), (86, 96), (0, 78)], "d1ba98")
    p.poly([(-2, 80), (85, 97), (82, 114), (0, 106)], "748780")
    p.poly([(-2, 143), (73, 149), (55, 180), (18, 199), (0, 200)], "324d5a")
    for x in [14, 42, 64]:
        p.oval((x, 38 + x * 0.28, x + 11, 51 + x * 0.28), "536970")
    p.line([(-2, 107), (83, 116)], "847969", 3)
    p.line([(61, 124), (63, 145), (57, 163)], "9b7763", 2)
    p.oval((26, 125, 39, 134), "263e48")
    cable(p, (34, 132), (2, 231), 4, "4a4a49", 3)
    for i in range(11):
        y = 162 + i * 3
        p.rect((124, y, 127, y + 2), ["a67060", "cdbb99"][i % 2])
    p.line([(125, 162), (125, 154)], "545c63")
    p.dot(125, 153, "f5bd81")
    # Perspective follows a slight dogleg where the bridge meets the landing.
    deck = [(12, 288), (433, 288), (400, 159), (377, 159)]
    p.poly(deck, "775f56")
    p.line([deck[0], deck[3]], "d2ab80", 3)
    for i in range(22):
        u = i / 21
        p.line([quad(deck, u, 0), quad(deck, u, 1)], "514f52")
    for i in range(32):
        t = 1 - (1 - i / 31) ** 1.8
        p.line([quad(deck, 0, t), quad(deck, 1, t)], "b49378", 2 if t < 0.4 else 1)
    for u in [0, 1]:
        for t in [0, 0.29, 0.54, 0.70, 0.85, 1]:
            x, y = quad(deck, u, t)
            p.line([(x, y), (x, y - 55 + 44 * t)], "5f5e53", 4 if t < 0.5 else 2)
            p.line(
                [(x - 1, y), (x - 1, y - 55 + 44 * t)], "bd9965", 2 if t < 0.4 else 1
            )
        for f in [1, 0.46]:
            a, b = quad(deck, u, 0)
            c, d = quad(deck, u, 1)
            p.line([(a, b - 55 * f), (c, d - 11 * f)], "745e49", 4)
            p.line([(a, b - 55 * f - 1), (c, d - 11 * f - 1)], "e7b57a", 2)
    ring(p, 309, 171, 6, 9)
    # The sock is drawn per frame around a rigid swivel.
    p.line([(319, 184), (319, 116)], "555d59", 2)
    p.line([(319, 117), (325, 117)], "ba9f78")
    p.oval((317, 112, 321, 116), "d7b07b")
    for i in range(5):
        reeds(
            p,
            474 + i * 9,
            241 + i * 2,
            23 + i * 5,
            42 + i,
            ["495f54", "687964", "a09870"],
        )
    if night:
        raw = np.asarray(p.im).copy()
        # The tower and shore lights remain visible above the rail at night.
        raw[:, :, :3] = np.clip(
            raw[:, :, :3].astype(float) * np.array([0.61, 0.71, 0.86])
            + np.array([4, 5, 10]),
            0,
            255,
        )
        p.im.paste(Image.fromarray(raw))
        for x, y in [(392, 126), (445, 123)]:
            p.rect((x, y, x + 2, y + 2), "f5c387")
    return p


if __name__ == "__main__":
    crossing().save("crossing")
