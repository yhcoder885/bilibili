"""Close inspection plates: painted at the same pixel pitch as the world."""

import math

from pixels import Paint
from bridge import gauge

SW, SH = 288, 140


def screw(p, x, y):
    p.oval((x - 2, y - 2, x + 2, y + 2), "454a44")
    p.line([(x - 1, y - 1), (x + 1, y)], "c5bda1")


def locker():
    p = Paint((SW, SH), "263c3f")
    p.poly([(7, 9), (203, 4), (204, 132), (9, 137)], "8c805e")
    p.poly([(13, 13), (196, 9), (196, 127), (15, 132)], "374345")
    for i in [0, 1]:
        top = 16 + i * 56
        p.poly([(19, top), (190, top - 3), (187, top + 43), (22, top + 48)], "464b44")
        p.poly(
            [(21, top + 34), (186, top + 28), (195, top + 43), (16, top + 49)], "8f8467"
        )
        p.line([(16, top + 50), (197, top + 43)], "bfac7e", 2)
    for x in [22, 65, 101, 176]:
        p.line([(x, 19), (x + 2, 33), (x + 1, 39)], "575947")
    # Two empty seats in the shelf keep an imprint after their contents are lifted.
    p.poly([(65, 48), (107, 34), (128, 37), (87, 54)], "676550")
    p.poly([(92, 93), (128, 82), (157, 93), (122, 108)], "70694f")
    for i in range(4):
        dx = i % 2
        dy = i * 2
        p.poly(
            [(24 + dx, 97 + dy), (47, 90 + dy), (67, 97 + dy), (42, 106 + dy)], "c5b58f"
        )
        p.line([(33, 97 + dy), (46, 94 + dy)], "9e8971")
    # Hinged door carries an enamel duty plate and a clipped paper diagram.
    p.poly([(205, 6), (277, 19), (281, 125), (205, 134)], "bf9769")
    p.poly([(210, 13), (270, 24), (273, 120), (210, 125)], "9a805a")
    p.poly([(217, 25), (264, 32), (265, 55), (217, 50)], "424e49")
    p.label(224, 34, "备用", 12, "d5c59c", True)
    p.poly([(218, 65), (260, 69), (259, 101), (255, 107), (217, 103)], "c7b997")
    for i in range(4):
        p.line([(222, 71 + i * 6), (251 - i % 2 * 9, 74 + i * 6)], "8e907b")
    p.rect((207, 30, 210, 44), "71654d")
    p.rect((207, 98, 210, 110), "71654d")
    for x, y in [(11, 13), (198, 8), (13, 131), (201, 126), (218, 28), (262, 51)]:
        screw(p, x, y)
    return p


def fuse():
    p = Paint((SW, SH))
    # The axis and highlights of the ceramic tube follow the shelf perspective.
    p.poly([(62, 47), (105, 28), (116, 30), (121, 38), (76, 56), (64, 54)], "544d42")
    p.poly([(65, 46), (105, 29), (112, 32), (114, 38), (74, 54), (66, 52)], "adc2ac")
    p.poly([(68, 45), (105, 30), (110, 31), (73, 48)], "eef0cb")
    p.line([(78, 49), (87, 44), (90, 46), (98, 39), (104, 39)], "936b49")
    for a, b in [(64, 46), (104, 29)]:
        p.poly(
            [
                (a, b),
                (a + 6, b - 3),
                (a + 14, b + 2),
                (a + 14, b + 8),
                (a + 7, b + 10),
                (a, b + 5),
            ],
            "a78252",
        )
        p.line([(a, b), (a + 6, b - 2), (a + 12, b + 1)], "e6c991", 2)
    return p


def cotton():
    p = Paint((SW, SH))
    p.poly(
        [(86, 90), (126, 78), (155, 87), (155, 100), (119, 112), (86, 102)], "877e69"
    )
    p.poly([(86, 90), (125, 78), (153, 87), (117, 99)], "dbd0aa")
    p.poly([(86, 91), (117, 100), (117, 110), (86, 101)], "afa58a")
    p.poly([(119, 100), (154, 88), (154, 99), (119, 111)], "c3b89a")
    for k in [0, 3, 6]:
        p.line([(123, 102 + k), (150, 93 + k)], "a49d86")
    p.poly(
        [(99, 86), (108, 83), (139, 92), (139, 104), (131, 107), (131, 96)], "ae6a53"
    )
    p.line([(101, 85), (130, 94)], "d18b64")
    return p


def feeder():
    p = Paint((SW, SH), "425b54")
    p.poly([(5, 5), (278, 2), (285, 130), (9, 137)], "99a68c")
    p.poly([(11, 11), (274, 8), (277, 125), (13, 131)], "667d70")
    p.rect((19, 17, 111, 116), "3c5551")
    p.rect((22, 20, 108, 112), "8f9a81")
    gauge(p, 65, 54, 28, "d0c9a4", None)
    # Repaint the needle bed so the measuring needle can move with the load.
    p.oval((54, 45, 74, 63), "d0c9a4")
    p.label(60, 64, "A", 8, "626351")
    p.rect((39, 88, 92, 107), "647567")
    for i, (x, name, amps) in enumerate(
        [(141, "吊机", "8 A"), (190, "水泵", "6 A"), (239, "航标", "4 A")]
    ):
        p.rect((x - 20, 19, x + 21, 116), "425752")
        p.rect((x - 17, 22, x + 18, 113), "87937d")
        p.rect((x - 13, 24, x + 14, 40), "d1c39e")
        p.label(x - 9, 27, name, 10, "5c6556", True)
        p.rect((x - 9, 46, x + 10, 90), "354948")
        p.line([(x - 9, 46), (x + 10, 46)], "adb19a")
        p.label(x - 6, 98, amps, 8, "d9ceb0")
    for x, y in [(10, 8), (275, 9), (15, 128), (277, 120)]:
        screw(p, x, y)
    return p


def transceiver():
    p = Paint((SW, SH), "3d4e4b")
    p.poly([(7, 15), (277, 9), (284, 19), (281, 123), (12, 132), (5, 123)], "484c45")
    p.poly([(11, 15), (276, 12), (278, 118), (13, 126)], "9b9e86")
    p.poly([(16, 22), (269, 19), (270, 112), (17, 119)], "788675")
    p.rect((23, 30, 65, 98), "43514c")
    for y in range(34, 96, 4):
        p.line([(26, y), (62, y - 1)], "838d76", 2)
    p.rect((75, 28, 200, 75), "465846")
    p.rect((79, 32, 196, 71), "253f36")
    p.line([(80, 70), (196, 70), (196, 32)], "abb298")
    p.label(79, 80, "VHF  /  BAISHA RADIO", 7, "d2c6a3")
    p.rect((75, 98, 194, 107), "5a6c5d")
    for i in range(15):
        p.rect((78 + i * 8, 99, 79 + i * 8, 102 if i % 3 else 105), "b0b696")
    p.oval((205, 32, 263, 93), "53625a")
    p.oval((207, 31, 261, 87), "c4b890")
    p.oval((211, 35, 258, 83), "687568")
    p.oval((213, 36, 254, 78), "919c83")
    for deg in range(141, 405, 22):
        a = math.radians(deg)
        p.line(
            [
                (234 + 24 * math.cos(a), 58 + 23 * math.sin(a)),
                (234 + 21 * math.cos(a), 58 + 20 * math.sin(a)),
            ],
            "47594e",
        )
    p.oval((218, 41, 250, 75), "657565")
    for x in [211, 243]:
        p.rect((x, 96, x + 18, 107), "3e504b")
        p.rect((x + 1, 95, x + 17, 103), "b1a382")
    p.line([(216, 99), (223, 99)], "495748")
    p.line([(248, 99), (255, 99)], "495748")
    p.line([(251, 96), (251, 102)], "495748")
    for x, y in [(16, 18), (272, 16), (17, 121), (273, 115)]:
        screw(p, x, y)
    return p


def build():
    for n, fn in [
        ("inside-locker", locker),
        ("shelf-fuse", fuse),
        ("shelf-filter", cotton),
        ("feeder-face", feeder),
        ("radio-face", transceiver),
    ]:
        fn().save(n)


if __name__ == "__main__":
    build()
