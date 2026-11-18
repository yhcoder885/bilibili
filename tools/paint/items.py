"""Paint the field equipment at its native inventory resolution."""

from pathlib import Path

from PIL import Image, ImageDraw

ART = Path(__file__).resolve().parents[2] / "art"
SIZE = (48, 36)
INK = "#172126"
DEEP = "#2b2a27"
RUST = "#854e3b"
COPPER = "#bc7950"
OCHRE = "#d69d62"
SAND = "#dfbb8c"
BONE = "#efe1b6"
JADE = "#70a89a"
PETROL = "#406d68"


def canvas():
    image = Image.new("RGBA", SIZE)
    return image, ImageDraw.Draw(image)


def belt():
    image, d = canvas()
    # The whole belt is a continuous leather ring with a visible inner wall.
    outer = [
        (3, 20),
        (5, 16),
        (10, 12),
        (22, 7),
        (31, 5),
        (38, 5),
        (43, 7),
        (45, 10),
        (45, 16),
        (42, 20),
        (35, 24),
        (23, 29),
        (15, 31),
        (8, 31),
        (4, 28),
        (3, 25),
    ]
    inner = [
        (9, 21),
        (12, 18),
        (23, 13),
        (32, 10),
        (37, 10),
        (40, 11),
        (39, 14),
        (34, 17),
        (22, 22),
        (14, 24),
        (10, 24),
    ]
    d.polygon(outer, fill=DEEP, outline=INK)
    d.polygon(
        [
            (4, 21),
            (6, 17),
            (11, 13),
            (23, 8),
            (32, 6),
            (38, 6),
            (42, 8),
            (44, 10),
            (44, 13),
            (40, 17),
            (31, 22),
            (21, 26),
            (12, 28),
            (7, 27),
            (4, 25),
        ],
        fill="#795741",
    )
    d.line([(5, 20), (7, 17), (12, 13), (24, 8), (32, 6), (38, 6), (42, 8)], fill=OCHRE)
    d.polygon(inner, fill=INK)
    d.polygon(
        [
            (10, 21),
            (15, 17),
            (25, 13),
            (32, 11),
            (37, 11),
            (39, 12),
            (36, 14),
            (28, 18),
            (20, 21),
            (13, 23),
            (10, 23),
        ],
        fill="#493e34",
    )
    hole = [
        (12, 22),
        (18, 18),
        (25, 15),
        (33, 12),
        (37, 12),
        (35, 14),
        (27, 18),
        (20, 21),
        (14, 23),
        (12, 23),
    ]
    d.polygon(hole, fill=(0, 0, 0, 0))
    d.line([(5, 24), (8, 26), (13, 27), (20, 25), (24, 24)], fill="#aa7955")
    d.line([(24, 24), (34, 20), (41, 16), (43, 14)], fill=OCHRE)
    d.line([(7, 29), (10, 30), (15, 30), (20, 28)], fill="#584537")
    for x, y in [
        (12, 15),
        (15, 14),
        (19, 12),
        (24, 10),
        (29, 8),
        (39, 18),
        (34, 21),
        (21, 27),
        (15, 28),
    ]:
        d.point((x, y), fill="#c89969")
    # Double-plate belt splice with two copper rivets.
    d.polygon([(24, 22), (28, 20), (32, 23), (32, 25), (28, 27), (24, 24)], fill=INK)
    d.polygon([(25, 22), (28, 21), (31, 23), (28, 25)], fill=PETROL)
    d.line([(25, 22), (27, 24), (29, 25)], fill=JADE)
    d.point((27, 22), fill=BONE)
    d.point((30, 23), fill=OCHRE)
    d.line([(28, 26), (31, 24)], fill="#7a6b4f")
    return image


def wrap():
    image, d = canvas()
    # The free strip turns back on itself underneath the roll.
    d.polygon(
        [
            (3, 24),
            (9, 23),
            (14, 20),
            (21, 20),
            (29, 23),
            (34, 24),
            (38, 24),
            (36, 29),
            (33, 31),
            (25, 29),
            (19, 26),
            (14, 26),
            (9, 30),
            (5, 29),
            (7, 27),
            (3, 28),
        ],
        fill=INK,
    )
    d.polygon(
        [
            (5, 25),
            (10, 24),
            (15, 21),
            (20, 21),
            (28, 24),
            (36, 25),
            (33, 29),
            (27, 28),
            (19, 24),
            (14, 25),
            (8, 28),
        ],
        fill="#a78058",
    )
    d.line([(10, 25), (15, 22), (18, 22)], fill=SAND)
    d.line([(6, 26), (9, 26)], fill=OCHRE)
    d.line([(26, 26), (32, 28), (34, 27)], fill=PETROL)
    d.polygon(
        [
            (9, 14),
            (12, 10),
            (27, 6),
            (35, 5),
            (40, 7),
            (43, 12),
            (43, 17),
            (40, 21),
            (25, 25),
            (17, 27),
            (12, 24),
            (9, 20),
        ],
        fill=INK,
    )
    d.polygon(
        [
            (15, 10),
            (28, 7),
            (35, 6),
            (39, 8),
            (42, 12),
            (42, 16),
            (39, 20),
            (24, 24),
            (19, 24),
            (15, 19),
        ],
        fill="#b49771",
    )
    d.polygon(
        [(17, 10), (30, 7), (36, 7), (40, 11), (40, 12), (25, 16), (21, 16)],
        fill="#dbc79d",
    )
    d.line([(19, 10), (31, 7), (35, 7)], fill=BONE)
    d.line([(25, 19), (39, 15)], fill="#ad8a64")
    d.line([(23, 22), (38, 18)], fill="#806c54")
    # The two narrow blue-green woven bands cross rounded folds.
    for dx in [0, 5]:
        d.line(
            [(24 + dx, 8), (27 + dx, 9), (30 + dx, 13), (31 + dx, 17), (30 + dx, 21)],
            fill=PETROL,
        )
        d.line([(25 + dx, 8), (28 + dx, 10), (29 + dx, 11)], fill=JADE)
        d.line([(31 + dx, 16), (31 + dx, 18), (30 + dx, 21)], fill="#46665d")
    d.polygon(
        [
            (9, 14),
            (12, 11),
            (16, 10),
            (20, 12),
            (23, 16),
            (24, 21),
            (22, 24),
            (18, 26),
            (14, 25),
            (11, 22),
            (9, 19),
        ],
        fill="#725943",
        outline=DEEP,
    )
    d.line(
        [
            (10, 17),
            (11, 14),
            (14, 12),
            (17, 12),
            (20, 14),
            (22, 17),
            (22, 21),
            (20, 23),
            (17, 24),
            (14, 22),
            (12, 19),
            (12, 16),
            (14, 14),
            (17, 14),
            (19, 16),
            (20, 19),
            (19, 21),
            (17, 22),
            (15, 20),
            (14, 17),
            (16, 16),
            (18, 18),
            (18, 19),
        ],
        fill=SAND,
    )
    d.line([(11, 15), (13, 13), (16, 12)], fill=BONE)
    d.point((13, 16), fill=BONE)
    d.point((21, 21), fill=OCHRE)
    return image


def water():
    image, d = canvas()
    # A broad-bodied enamel flask, sitting at a slight angle.
    d.polygon(
        [
            (10, 18),
            (13, 14),
            (19, 12),
            (23, 10),
            (27, 8),
            (36, 11),
            (35, 14),
            (37, 18),
            (36, 24),
            (32, 29),
            (27, 32),
            (18, 33),
            (12, 30),
            (9, 26),
            (9, 21),
        ],
        fill=INK,
    )
    d.polygon(
        [
            (11, 19),
            (14, 15),
            (22, 13),
            (27, 10),
            (34, 12),
            (33, 15),
            (36, 18),
            (35, 23),
            (31, 28),
            (26, 31),
            (18, 32),
            (13, 29),
            (10, 25),
        ],
        fill="#3c605b",
    )
    d.polygon(
        [
            (12, 19),
            (16, 15),
            (23, 14),
            (29, 11),
            (32, 12),
            (32, 16),
            (34, 18),
            (32, 23),
            (27, 27),
            (22, 29),
            (17, 29),
            (13, 27),
            (11, 24),
        ],
        fill="#659486",
    )
    d.polygon(
        [(13, 19), (17, 16), (21, 16), (18, 18), (15, 20), (14, 23), (12, 23)],
        fill="#9cb6a1",
    )
    d.line([(12, 18), (15, 15), (19, 14)], fill="#c0c6a6")
    d.line([(17, 30), (20, 31), (25, 30), (29, 28)], fill="#759282")
    # Embossed ridge and worn patches.
    d.line([(17, 24), (19, 26), (23, 27), (27, 25), (29, 22)], fill=PETROL)
    d.line([(17, 23), (20, 25), (23, 26)], fill="#91ab93")
    d.line([(30, 17), (32, 18), (32, 20)], fill=PETROL)
    d.line([(26, 28), (28, 27)], fill=OCHRE)
    d.point((15, 26), fill=SAND)
    # Stopper and shallow rim.
    d.polygon(
        [(24, 8), (27, 3), (31, 2), (36, 4), (38, 7), (35, 11), (31, 12), (25, 10)],
        fill=INK,
    )
    d.polygon(
        [(26, 7), (28, 4), (31, 3), (35, 5), (36, 7), (33, 10), (30, 10), (26, 9)],
        fill="#8b7052",
    )
    d.line([(28, 5), (31, 4), (34, 5)], fill=SAND)
    d.line([(28, 7), (27, 8)], fill=DEEP)
    d.line([(31, 7), (29, 9)], fill=DEEP)
    d.line([(34, 7), (32, 10)], fill=DEEP)
    d.line([(24, 10), (28, 12), (32, 12)], fill="#b3ab85")
    # Short neck tether, wrapped diagonally around the left flank.
    d.line(
        [(25, 9), (22, 7), (18, 7), (14, 10), (11, 15), (9, 22), (11, 27)],
        fill=DEEP,
        width=3,
    )
    d.line([(25, 9), (22, 7), (18, 7), (15, 9), (12, 14)], fill=COPPER)
    d.line([(11, 16), (10, 20), (10, 24)], fill=OCHRE)
    d.point((18, 7), fill=SAND)
    return image


def tin():
    image, d = canvas()
    # Flanged steel can, its long front wall catching oxidised red.
    d.polygon(
        [
            (6, 14),
            (10, 10),
            (30, 6),
            (36, 6),
            (42, 10),
            (43, 14),
            (42, 23),
            (37, 26),
            (18, 30),
            (12, 30),
            (6, 25),
        ],
        fill=INK,
    )
    d.polygon(
        [
            (7, 17),
            (12, 20),
            (17, 21),
            (37, 17),
            (41, 14),
            (41, 22),
            (37, 25),
            (17, 29),
            (12, 28),
            (7, 24),
        ],
        fill=RUST,
    )
    d.polygon(
        [(8, 18), (13, 21), (15, 22), (15, 27), (11, 26), (8, 24)], fill="#a97251"
    )
    d.polygon(
        [(17, 22), (27, 20), (31, 19), (32, 24), (24, 26), (18, 27)], fill="#c29b69"
    )
    d.line([(20, 23), (23, 22), (25, 22)], fill="#785b40")
    d.line([(21, 25), (26, 24), (29, 23)], fill="#9b7651")
    d.point((30, 20), fill=SAND)
    d.line([(33, 19), (37, 18)], fill="#bc8057")
    d.line([(8, 24), (12, 27), (16, 28), (36, 24), (40, 22)], fill=DEEP)
    d.line([(8, 25), (12, 28), (16, 29), (36, 25), (40, 23)], fill="#819085")
    d.polygon(
        [
            (6, 14),
            (10, 10),
            (30, 6),
            (36, 6),
            (42, 10),
            (42, 13),
            (38, 16),
            (17, 21),
            (12, 20),
            (6, 16),
        ],
        fill="#626f65",
        outline=INK,
    )
    d.polygon(
        [
            (8, 14),
            (11, 11),
            (31, 7),
            (35, 7),
            (40, 10),
            (41, 12),
            (37, 15),
            (16, 19),
            (12, 18),
        ],
        fill="#a6a28a",
    )
    d.line([(8, 14), (11, 11), (31, 7), (35, 7), (39, 9)], fill=BONE)
    d.line([(9, 15), (13, 18), (17, 18), (36, 14), (39, 12)], fill="#d6caae")
    d.line([(12, 14), (15, 12), (31, 9), (35, 9), (37, 11)], fill="#747f72")
    d.line([(13, 15), (16, 16), (21, 15)], fill="#a58867")
    d.line([(24, 14), (35, 12)], fill="#c2b89b")
    # Steel key and central pull ring.
    d.polygon(
        [(18, 13), (19, 11), (24, 10), (26, 11), (25, 13), (21, 15), (18, 14)],
        fill=DEEP,
    )
    d.line([(19, 12), (23, 11), (25, 11)], fill=BONE)
    d.line([(20, 13), (21, 14), (24, 13)], fill="#828e7f")
    d.line([(25, 12), (30, 11)], fill="#53645d")
    d.point((29, 11), fill=BONE)
    return image


if __name__ == "__main__":
    ART.mkdir(parents=True, exist_ok=True)
    for name, paint in [("belt", belt), ("wrap", wrap), ("water", water), ("tin", tin)]:
        paint().save(ART / f"item-{name}.png", optimize=True)
