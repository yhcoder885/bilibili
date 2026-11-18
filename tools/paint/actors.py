"""Original native-pixel character animation for the Cinder District street.

Each 96×64 cell contains a single pose of a right-facing character. The silent
second half is the matching set of cast-shadow mattes used by actors.js.
"""

from pathlib import Path
from math import cos, sin, pi, radians, hypot
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
W, H, FX, FY = 96, 64, 47, 59
INK = "#20272b"
SOOT = "#30353a"
IRON = "#42494a"
STEEL = "#657775"
CHROME = "#a8b2a2"
BONE = "#d5bd92"
PALE = "#f8d9a1"
BROWN = "#563b35"
RUST = "#885440"
EARTH = "#a67752"
COPPER = "#c39668"
TEAL0 = "#32444a"
TEAL1 = "#3e5c61"
TEAL2 = "#547b78"
TEAL3 = "#79988b"
TEAL4 = "#9eb0a0"
HOOD0 = "#765238"
HOOD1 = "#ad8252"
HOOD2 = "#d6aa6e"
HOOD3 = "#efcd8b"
RED0 = "#733c36"
RED1 = "#a64b39"
RED2 = "#d4774e"


def raster(p):
    return round(FX + p[0]), round(FY + p[1])


class Brush:
    def __init__(self):
        self.canvas = Image.new("RGBA", (W, H + 12))
        self.pen = ImageDraw.Draw(self.canvas)

    def poly(self, pts, c):
        self.pen.polygon([raster(p) for p in pts], fill=c)

    def line(self, pts, c, width=1):
        self.pen.line([raster(p) for p in pts], fill=c, width=width)

    def dot(self, pt, c):
        self.pen.point(raster(pt), fill=c)

    def disk(self, center, radius, c):
        x, y = center
        self.pen.ellipse(
            (*raster((x - radius, y - radius)), *raster((x + radius, y + radius))),
            fill=c,
        )

    def taper(self, p, q, a, b, c):
        dx, dy = q[0] - p[0], q[1] - p[1]
        mag = hypot(dx, dy) or 1
        nx, ny = dy / mag, -dx / mag
        self.poly(
            [
                (p[0] + a * nx, p[1] + a * ny),
                (q[0] + b * nx, q[1] + b * ny),
                (q[0] - b * nx, q[1] - b * ny),
                (p[0] - a * nx, p[1] - a * ny),
            ],
            c,
        )


class Space:
    def __init__(self, origin, angle=0):
        self.x, self.y = origin
        self.c = cos(radians(angle))
        self.s = sin(radians(angle))

    def __call__(self, x, y):
        return self.x + x * self.c - y * self.s, self.y + x * self.s + y * self.c

    def polygon(self, brush, points, col):
        brush.poly([self(x, y) for x, y in points], col)

    def line(self, brush, points, col):
        brush.line([self(x, y) for x, y in points], col)


def plus(p, x, y):
    return (p[0] + x, p[1] + y)


def boots(b, knee, ankle, near, tilt=0):
    boot = Space(ankle, tilt)
    p = lambda pts, c: boot.polygon(b, pts, c)
    l = lambda pts, c: boot.line(b, pts, c)
    b.taper(knee, ankle, 2.8 if near else 2.1, 1.8, INK)
    b.taper(plus(knee, 0, 0), plus(ankle, 0, -1), 2, 1.25, TEAL1 if near else IRON)
    b.line([plus(knee, 1, 1), plus(ankle, 1, -3)], STEEL if near else TEAL0)
    p([(-2, -4), (1, -4), (2, -1), (5, 0), (5, 2), (-2, 2), (-3, 1)], INK)
    p(
        [(-2, -3), (0, -4), (2, -1), (4, 0), (4, 1), (0, 1), (-2, 0)],
        BROWN if near else SOOT,
    )
    if near:
        l([(-2, -3), (1, -3)], COPPER)
        l([(2, -1), (4, 0)], EARTH)
    l([(-2, 2), (1, 2), (4, 1)], IRON if near else TEAL0)


def leg(b, hip, knee, ankle, near, tilt=0):
    b.taper(hip, knee, 3.5 if near else 3, 2.4, INK)
    b.taper(plus(hip, 0, 1), knee, 2.8, 1.8, TEAL1 if near else "#354448")
    b.line([plus(hip, 1, 1), plus(knee, 2, -1)], STEEL if near else IRON)
    boots(b, knee, ankle, near, tilt)
    b.disk(knee, 2.1, IRON if near else SOOT)
    if near:
        b.line([plus(knee, -1, -1), plus(knee, 1, -1)], TEAL3)


walk_leg = [
    ((6, -10), (8, -2), -9),
    ((5, -10), (4, -2), 0),
    ((2, -12), (-1, -2), 0),
    ((-2, -12), (-6, -2), 5),
    ((-5, -12), (-9, -3), 25),
    ((-4, -13), (-7, -7), 37),
    ((1, -14), (-2, -7), 16),
    ((6, -13), (5, -6), -12),
]
run_leg = [
    ((10, -13), (13, -3), -13),
    ((7, -12), (6, -2), 0),
    ((1, -14), (-3, -2), 7),
    ((-5, -14), (-11, -4), 22),
    ((-7, -15), (-15, -9), 41),
    ((-6, -18), (-15, -16), 55),
    ((4, -20), (-5, -14), 23),
    ((10, -17), (6, -10), -15),
]


def runner_pose(pose, i):
    phase = i * pi / 4
    if pose in ("walk", "run"):
        fast = pose == "run"
        table = run_leg if fast else walk_leg
        cy = (
            [-22, -20, -21, -23, -22, -20, -21, -23]
            if fast
            else [-21, -20, -21, -22, -21, -20, -21, -22]
        )[i]
        return (0, cy), (18 if fast else 7), table[i], table[(i + 4) % 8]
    if pose == "crouch":
        return (
            (-3, -12),
            35 + 2 * sin(phase),
            ((7, -11), (6, -2), 0),
            ((-4, -8), (-10, -2), 8),
        )
    if pose == "dodge":
        hips = [
            (-3, -13),
            (-2, -11),
            (0, -9),
            (1, -7),
            (2, -7),
            (2, -8),
            (1, -10),
            (-1, -14),
        ]
        angles = [22, 1, -19, -38, -42, -32, -12, 17]
        near = [
            ((5, -11), (8, -2), 0),
            ((7, -10), (12, -2), -7),
            ((10, -9), (16, -2), -8),
            ((12, -7), (19, -2), -8),
            ((13, -7), (20, -2), -8),
            ((10, -8), (17, -2), -7),
            ((8, -9), (13, -2), -4),
            ((6, -10), (8, -2), 0),
        ]
        far = [
            ((-5, -9), (-9, -2), 0),
            ((-3, -8), (-8, -2), 0),
            ((1, -7), (-7, -2), 0),
            ((3, -7), (-6, -2), 0),
            ((4, -7), (-5, -2), 0),
            ((3, -8), (-6, -2), 0),
            ((1, -8), (-7, -2), 0),
            ((-3, -9), (-8, -2), 0),
        ]
        return hips[i], angles[i], near[i], far[i]
    if pose == "fall":
        hips = [
            (0, -19),
            (-1, -16),
            (-1, -12),
            (-2, -12),
            (-3, -12),
            (-4, -12),
            (-4, -12),
            (-4, -12),
        ]
        ang = [-10, -31, -53, -71, -81, -88, -91, -91][i]
        return (
            hips[i],
            ang,
            ((4 + i, -9 + i), (7 + 2 * i, -2), 0),
            ((0 + i, -8), (6 + i, -2), 4),
        )
    if pose == "use":
        return (
            (-1, -20),
            12 + 3 * sin(phase),
            ((4, -10), (3, -2), 0),
            ((-3, -11), (-5, -2), 0),
        )
    return (
        (0, -21 + (1 if i in (3, 4, 5) else 0)),
        1,
        ((4, -10), (3, -2), 0),
        ((-3, -11), (-6, -2), 0),
    )


def draw_runner(pose, i):
    b = Brush()
    phase = i * pi / 4
    hip, angle, near, far = runner_pose(pose, i)
    a = Space(hip, angle)
    p = lambda pts, c: a.polygon(b, pts, c)
    l = lambda pts, c: a.line(b, pts, c)
    d = lambda x, y, c: b.dot(a(x, y), c)
    charge = pose in ("run", "dodge")
    breeze = round(sin(phase) * 1.5)
    leg(b, a(-2, -1), *far[:2], False, far[2])
    leg(b, a(1, 0), *near[:2], True, near[2])
    # A loose end of the surveyor's red necktie emerges behind the dust wrap.
    tail = -17 if charge else -12
    p(
        [
            (-3, -15),
            (-8, -15),
            (tail, -12 + breeze),
            (tail - 3, -13 + breeze),
            (tail - 2, -10 + breeze),
            (tail + 1, -9 + breeze),
            (-8, -11),
            (-3, -12),
        ],
        RED0,
    )
    l([(-7, -14), (tail + 2, -12 + breeze), (tail - 2, -12 + breeze)], RED2)
    # Canvas haversack, its rolled storm cover, brass closure and side flask.
    p([(-4, -16), (-8, -16), (-11, -13), (-12, -4), (-11, 0), (-5, 1), (-2, -3)], INK)
    p([(-7, -15), (-10, -13), (-11, -5), (-9, -2), (-5, -3), (-5, -14)], BROWN)
    p([(-8, -14), (-10, -12), (-10, -9), (-6, -10), (-5, -13)], RUST)
    l([(-10, -12), (-8, -14), (-6, -14)], COPPER)
    p([(-11, -7), (-9, -8), (-8, -6), (-9, -2), (-12, -3)], IRON)
    l([(-11, -6), (-10, -7), (-9, -7)], CHROME)
    l([(-8, -10), (-8, -6)], EARTH)
    d(-8, -8, BONE)
    # Dark tunic below the raised cape. The pouch and sling stay visible while
    # the cape and the free arm trade places throughout a stride.
    p([(-3, -15), (1, -16), (5, -12), (5, -5), (7, -1), (4, 2), (-3, 2), (-6, -1)], INK)
    p([(-2, -14), (3, -14), (4, -11), (3, -6), (5, -1), (-2, 0), (-3, -6)], TEAL1)
    p([(-3, -3), (4, -5), (5, -3), (-3, -1)], BROWN)
    d(2, -4, COPPER)
    p([(2, -4), (5, -5), (7, -3), (6, 0), (3, 0)], BROWN)
    l([(3, -4), (5, -4)], EARTH)
    # The outside arm swings from the shoulder. Gloves are leather with a small
    # pale cuff and an angular thumb, even in the compact rolling silhouette.
    if pose == "use":
        elbow = a(7, -11)
        hand = a(11 + round(2 * cos(phase)), -15 + round(sin(phase)))
    elif pose in ("run", "walk"):
        z = cos(phase)
        elbow = a(2 - z * (7 if charge else 5), -7 + 2 * z)
        hand = a(3 - z * (10 if charge else 6), -6 - abs(z) * (4 if charge else 1))
    elif pose == "crouch":
        elbow = a(7, -6)
        hand = a(10, -9)
    elif pose == "dodge":
        elbow = (hip[0] - 7, hip[1] - 4)
        hand = (hip[0] - 11, hip[1] + 4)
    elif pose == "fall":
        elbow = a(6, -8)
        hand = a(9, -5)
    else:
        elbow = a(5, -8)
        hand = a(5, -3)
    sh = a(2, -14)
    b.taper(sh, elbow, 2.7, 2.1, INK)
    b.taper(sh, elbow, 2, 1.4, TEAL2)
    b.taper(elbow, hand, 2.1, 1.8, INK)
    b.taper(elbow, hand, 1.3, 1.1, TEAL1)
    b.disk(hand, 1.7, BROWN)
    b.line([plus(hand, 0, -1), plus(hand, 1, -1)], COPPER)
    if pose == "use":
        b.line([plus(hand, 1, 0), plus(hand, 3, -1)], HOOD2)
    # The outside of the waxed cape has a warm shoulder and a cold inner fold.
    flap = -8 - (2 if charge else 0) + (breeze if pose in ("crouch", "idle") else 0)
    p(
        [
            (-3, -18),
            (1, -17),
            (5, -14),
            (6, -11),
            (3, -10),
            (2, -7),
            (-1, -5),
            (-4, -3),
            (-5, 0),
            (flap + 1, -1),
            (flap - 2, 0),
            (flap, -4),
            (-8, -6),
            (-7, -10),
            (-6, -14),
        ],
        INK,
    )
    p(
        [
            (-3, -17),
            (1, -16),
            (4, -14),
            (5, -11),
            (2, -10),
            (1, -8),
            (-4, -4),
            (-6, -1),
            (flap, -2),
            (flap + 1, -4),
            (-7, -6),
            (-6, -12),
        ],
        TEAL1,
    )
    p(
        [
            (-2, -17),
            (1, -16),
            (4, -14),
            (4, -12),
            (1, -11),
            (-1, -9),
            (-4, -8),
            (-6, -5),
            (-5, -9),
            (-5, -13),
        ],
        TEAL2,
    )
    p([(-2, -16), (1, -16), (3, -14), (1, -13), (-1, -13), (-4, -10), (-4, -13)], TEAL3)
    l([(-3, -15), (-1, -16), (1, -16)], TEAL4)
    l([(-5, -8), (-7, -5), (-7, -3)], TEAL0)
    l([(-1, -9), (2, -11), (4, -11)], TEAL3)
    d(-6, -3, STEEL)
    # A cross-body strap and a stamped round service badge disappear behind
    # the split cloak at the waist, instead of continuing over the trouser leg.
    l([(1, -15), (0, -12), (-2, -10), (-3, -7)], BROWN)
    d(0, -13, HOOD2)
    d(3, -13, BONE)
    # Respirator hood: outer cowl, narrow dark face gasket, chipped goggles,
    # angled mask and a ceramic filter with blue-grey perforations.
    p(
        [
            (-5, -22),
            (-4, -26),
            (-1, -29),
            (3, -29),
            (6, -27),
            (7, -24),
            (6, -21),
            (7, -19),
            (5, -17),
            (1, -16),
            (-3, -16),
            (-6, -17),
            (-5, -20),
        ],
        INK,
    )
    p(
        [
            (-4, -23),
            (-3, -26),
            (0, -28),
            (3, -28),
            (5, -26),
            (6, -24),
            (3, -22),
            (1, -20),
            (0, -17),
            (-4, -17),
            (-5, -18),
        ],
        HOOD1,
    )
    p(
        [
            (-3, -24),
            (-2, -26),
            (0, -28),
            (3, -27),
            (5, -26),
            (5, -25),
            (1, -25),
            (-1, -23),
        ],
        HOOD2,
    )
    l([(-2, -26), (0, -28), (2, -28)], HOOD3)
    p(
        [(-4, -23), (-1, -24), (1, -24), (0, -21), (-2, -19), (-2, -17), (-5, -18)],
        HOOD0,
    )
    l([(-3, -22), (-1, -23)], COPPER)
    p(
        [
            (0, -24),
            (3, -25),
            (6, -25),
            (7, -23),
            (6, -21),
            (4, -21),
            (2, -19),
            (0, -20),
        ],
        INK,
    )
    p([(1, -23), (3, -24), (3, -22), (1, -21)], TEAL2)
    l([(4, -24), (6, -24), (5, -22)], CHROME)
    d(6, -24, PALE)
    p(
        [
            (2, -20),
            (4, -22),
            (6, -21),
            (6, -20),
            (8, -19),
            (7, -17),
            (5, -17),
            (3, -18),
        ],
        IRON,
    )
    l([(4, -21), (6, -21)], STEEL)
    d(7, -19, BONE)
    d(6, -18, STEEL)
    p(
        [
            (-3, -18),
            (-1, -18),
            (0, -17),
            (3, -17),
            (3, -15),
            (1, -14),
            (-1, -15),
            (-4, -15),
            (-5, -16),
        ],
        RED0,
    )
    l([(-4, -17), (-1, -16), (1, -16), (3, -17)], RED2)
    return b.canvas


# Gait samples give planted feet a long level sweep and a folded return arc.
# The rear hock runs in the opposite direction to the front pastern.
hound_walk = [(7, 0), (4, 0), (1, 0), (-3, 0), (-6, 1), (-7, 4), (-2, 6), (4, 4)]
hound_run = [(11, 0), (6, 0), (0, 0), (-6, 0), (-12, 2), (-12, 7), (-3, 9), (6, 6)]


def hound_leg(b, root, knee, hock, tip, near, rear):
    outer = INK if near else "#293235"
    mid = IRON if near else "#384446"
    bright = STEEL if near else "#495659"
    bisque = COPPER if near else "#78634f"
    # The hip shell hangs off an off-centre bearing, leaving a triangle of
    # daylight between the shock absorber and the proximal arm.
    b.taper(root, knee, 3.3 if rear else 2.5, 2.1, outer)
    b.taper(plus(root, 0, -1), plus(knee, 0, -1), 2.1, 1, mid)
    b.line([plus(root, 1, -1), plus(knee, 1, -1)], bisque if near else bright)
    b.taper(knee, hock, 1.8, 1.3, outer)
    b.line([plus(knee, 1, -1), plus(hock, 1, -1)], bright)
    b.line([plus(knee, -1, 0), plus(hock, -2, -1)], mid)
    b.disk(knee, 2.1, outer)
    b.disk(knee, 1.1, bisque)
    b.dot(knee, mid)
    b.disk(hock, 1.5, mid)
    b.dot(plus(hock, 0, -1), bright)
    b.line([hock, plus(tip, -1, -2)], outer, 2)
    b.line([plus(hock, 1, 0), plus(tip, 0, -2)], bright)
    x, y = tip
    b.poly(
        [
            (x - 2, y - 3),
            (x, y - 3),
            (x + 1, y - 2),
            (x + 3, y - 1),
            (x + 4, y),
            (x + 1, y),
            (x - 1, y - 1),
            (x - 2, y),
        ],
        outer,
    )
    b.line([(x, y - 2), (x + 2, y - 1)], bisque)
    if near:
        b.dot((x + 4, y), CHROME)


def hound_config(pose, i):
    phase = i * pi / 4
    if pose == "idle":
        return (0, -21.5 + (i in (3, 4, 5))), -2, 6, 0
    if pose == "walk":
        return (
            (0, -22 + 0.8 * cos(phase * 2)),
            -2 + 2 * sin(phase),
            5 + 3 * cos(phase),
            0,
        )
    if pose == "run":
        return (
            (0, -23 + 1.4 * cos(phase * 2)),
            1 + 4 * sin(phase),
            5 + 4 * cos(phase),
            1,
        )
    if pose == "search":
        return (0, -21 + cos(phase)), 10 + 2 * sin(phase), 26 + 12 * sin(phase), 1
    if pose == "windup":
        return (-4, -19 + cos(phase)), 11 + 2 * sin(phase), -10 - 3 * sin(phase), -1
    return [
        ((-3, -21), 5, 7, -1),
        ((0, -23), 0, -4, 1),
        ((3, -25), -3, -3, 2),
        ((5, -24), 2, 1, 3),
        ((5, -23), 6, 6, 3),
        ((3, -21), 7, 10, 2),
        ((1, -21), 5, 7, 1),
        ((0, -22), 3, 7, 0),
    ][i]


def draw_hound(pose, i):
    b = Brush()
    phase = i * pi / 4
    hip, angle, neck_tilt, extension = hound_config(pose, i)
    a = Space(hip, angle)
    p = lambda pts, c: a.polygon(b, pts, c)
    l = lambda pts, c: a.line(b, pts, c)
    d = lambda x, y, c: b.dot(a(x, y), c)
    legs = []
    for rear, near, offset in [
        (True, False, 4),
        (False, False, 0),
        (True, True, 0),
        (False, True, 4),
    ]:
        x = (-14 if rear else 10) + (0 if near else 4)
        root = a(x, 0 if rear else -2)
        if pose in ("walk", "run"):
            reach, lift = (hound_run if pose == "run" else hound_walk)[
                (i + offset + (1 if rear else 0)) % 8
            ]
        elif pose == "lunge":
            reach = (
                [-7, -10, -13, -16, -13, -8, -5, -3]
                if rear
                else [4, 7, 12, 15, 13, 9, 6, 4]
            )[i]
            lift = ([0, 0, 2, 4, 5, 4, 1, 0] if rear else [0, 4, 6, 5, 2, 0, 0, 0])[i]
            if not near:
                reach += 4 if rear else -6
                lift += 2
        elif pose == "windup":
            reach = -8 if rear else 9
            lift = 0 if near else 1
        elif pose == "search" and not rear and not near:
            reach = 5 + round(2 * sin(phase))
            lift = 6 + round(2 * cos(phase))
        else:
            reach = (-1 if rear else 0) + (0 if near else 4)
            lift = 0
        tip = (x + reach + (1 if rear else 3), -lift - (0 if near else 1))
        # Separate the nearer and farther legs at rest so all four toes and
        # their dog-leg actuators can be read against the ground.
        if not near:
            tip = plus(tip, 2, -1)
        if rear:
            knee = (root[0] + 5 + reach * 0.28, root[1] + 8 - lift * 0.36)
            hock = (tip[0] - 5 - reach * 0.17, tip[1] - 6 - lift * 0.3)
        else:
            knee = (root[0] - 2 + reach * 0.37, root[1] + 10 - lift * 0.31)
            hock = (tip[0] - 1 - reach * 0.18, tip[1] - 5 - lift * 0.28)
        legs.append((root, knee, hock, tip, near, rear))
    for vals in legs[:2]:
        hound_leg(b, *vals)
    # Cable tail and its worn ceramic counterweight. The whip curves up at
    # the end, changing direction while the rear suspension takes its weight.
    wave = round(2 * sin(phase))
    grow = 2 if pose in ("run", "lunge") else 0
    l(
        [
            (-16, -3),
            (-20, -6),
            (-23, -7 - wave),
            (-26, -7 - wave),
            (-29 - grow, -10 - wave),
        ],
        INK,
    )
    l([(-18, -4), (-22, -7 - wave), (-25, -8 - wave)], STEEL)
    p(
        [
            (-26, -7 - wave),
            (-29, -8 - wave),
            (-31 - grow, -11 - wave),
            (-30 - grow, -12 - wave),
            (-27, -10 - wave),
        ],
        IRON,
    )
    l([(-29, -10 - wave), (-31 - grow, -12 - wave)], COPPER)
    # Rectangular crankcase behind a broken shroud and the exposed flywheel.
    p(
        [
            (-19, -6),
            (-15, -9),
            (-10, -9),
            (-6, -7),
            (-4, -3),
            (-6, 2),
            (-10, 5),
            (-16, 5),
            (-20, 2),
            (-21, -1),
        ],
        INK,
    )
    p([(-19, -5), (-15, -8), (-10, -8), (-7, -6), (-7, -4), (-14, -3), (-19, 0)], BROWN)
    p([(-19, -4), (-15, -7), (-10, -7), (-13, -5), (-17, -2), (-19, -2)], EARTH)
    l([(-18, -5), (-15, -7), (-11, -7)], BONE)
    p([(-12, 0), (-4, -4), (7, -4), (11, 0), (8, 4), (3, 7), (-4, 5), (-9, 6)], INK)
    l([(-9, 3), (-6, 2), (-1, 5), (3, 4), (6, 2)], STEEL)
    l([(-7, 1), (-3, 0), (1, 3), (4, 1)], BROWN)
    d(-4, 3, CHROME)
    # Arched porcelain heat exchanger, scalloped into distinct ribs. Sun on
    # the crown falls away into green oxidised metal at its lower edge.
    p(
        [
            (-11, -7),
            (-8, -11),
            (-4, -13),
            (1, -14),
            (6, -13),
            (10, -11),
            (13, -7),
            (13, -3),
            (9, 2),
            (4, 4),
            (-1, 4),
            (-5, 1),
            (-9, -1),
        ],
        INK,
    )
    p(
        [
            (-10, -7),
            (-8, -10),
            (-4, -12),
            (1, -13),
            (6, -12),
            (10, -10),
            (12, -7),
            (9, -3),
            (4, 2),
            (0, 3),
            (-4, 0),
            (-8, -2),
        ],
        IRON,
    )
    p(
        [
            (-9, -7),
            (-6, -10),
            (-2, -12),
            (2, -12),
            (7, -11),
            (9, -9),
            (5, -9),
            (0, -8),
            (-5, -5),
            (-8, -4),
        ],
        EARTH,
    )
    l([(-8, -8), (-5, -11), (0, -13), (5, -12)], BONE)
    for n, (x, y) in enumerate([(-8, -8), (-5, -10), (-1, -11), (3, -11), (7, -10)]):
        h = 5 + (n in (2, 3)) * 2
        p(
            [
                (x, y),
                (x + 2, y - 1),
                (x + 3, y),
                (x + 1, y + 2),
                (x, y + h),
                (x - 1, y + h + 1),
                (x - 2, y + h),
            ],
            INK,
        )
        l(
            [(x + 2, y - 1), (x, y + 1), (x - 1, y + 3), (x - 1, y + h)],
            COPPER if n < 2 else BONE,
        )
        d(x + 1, y - 1, PALE)
        d(x - 1, y + h, STEEL)
    p([(-10, -10), (-9, -13), (-7, -15), (-7, -12)], IRON)
    p([(-5, -12), (-4, -16), (-2, -17), (-3, -13)], IRON)
    d(-3, -16, COPPER)
    # The near hip rotor, the shoulder seal, and the two exposed working legs.
    for vals in legs[2:]:
        hound_leg(b, *vals)
    b.disk(a(-14, 0), 4, INK)
    b.disk(a(-14, 0), 3, IRON)
    b.disk(a(-14, 0), 1.4, EARTH)
    l([(-17, -1), (-16, -3), (-14, -3)], CHROME)
    b.disk(a(10, -3), 4, INK)
    b.disk(a(10, -3), 3, BROWN)
    b.disk(a(10, -3), 1.4, STEEL)
    l([(8, -5), (10, -6), (12, -5)], BONE)
    d(10, -3, CHROME)
    # Neck and head are separate gimbals. The lamp always hangs vertically
    # from its pivot while the long upturned lower jaw follows the head pitch.
    neck = a(10, -8)
    mount = a(16 + extension, -8 + (8 if pose == "search" else 0))
    b.taper(neck, mount, 3.7, 2.5, INK)
    b.line([plus(neck, 0, -2), plus(mount, 0, -2)], STEEL)
    b.line([plus(neck, 0, 1), plus(mount, 0, 1)], EARTH)
    head = Space(mount, neck_tilt + angle)
    hp = lambda pts, c: head.polygon(b, pts, c)
    hl = lambda pts, c: head.line(b, pts, c)
    hd = lambda x, y, c: b.dot(head(x, y), c)
    # Twin bent receiver vanes make the steep canine ear silhouette.
    if pose in ("windup", "lunge"):
        hp([(-2, -3), (-7, -7), (-9, -10), (-7, -10), (-2, -8), (2, -4)], INK)
        hp([(1, -5), (-3, -8), (-4, -11), (-1, -10), (4, -7), (5, -4)], INK)
        hl([(-3, -10), (0, -8), (3, -7)], COPPER)
    else:
        hp([(-2, -3), (-5, -7), (-5, -10), (-3, -11), (0, -7), (1, -4)], INK)
        hl([(-4, -10), (-4, -8), (-2, -5)], STEEL)
        hp([(1, -5), (1, -8), (3, -11), (4, -10), (4, -6), (6, -4)], INK)
        hl([(3, -10), (3, -8), (4, -6)], COPPER)
    hp(
        [
            (-4, -4),
            (-2, -7),
            (3, -7),
            (7, -5),
            (8, -2),
            (12, -1),
            (14, 1),
            (13, 4),
            (9, 5),
            (5, 4),
            (1, 6),
            (-2, 5),
            (-4, 2),
        ],
        INK,
    )
    hp(
        [
            (-3, -4),
            (0, -6),
            (4, -6),
            (7, -4),
            (7, -1),
            (5, 0),
            (2, 0),
            (-1, 2),
            (-3, 1),
        ],
        EARTH,
    )
    hp([(-1, -5), (1, -6), (4, -5), (6, -4), (3, -3), (0, -3)], BONE)
    hp([(2, -2), (5, -3), (8, -2), (10, 0), (6, 1), (3, 2), (0, 2)], SOOT)
    hp([(7, 0), (11, 0), (13, 1), (12, 3), (7, 3), (5, 2)], IRON)
    hl([(8, 0), (11, 0), (13, 1)], COPPER)
    if pose in ("windup", "lunge", "run"):
        hl([(2, -2), (5, -3), (7, -3)], "#f48956")
        hd(5, -3, "#ffe7a4")
    else:
        hl([(3, -2), (5, -3), (6, -3)], "#c75a42")
        hd(5, -3, "#ffb266")
    jaw_open = 2 if pose in ("windup", "lunge") else 0
    hp(
        [
            (-1, 3),
            (2, 3),
            (5, 5 + jaw_open),
            (9, 5 + jaw_open),
            (12, 4 + jaw_open),
            (11, 6 + jaw_open),
            (7, 7 + jaw_open),
            (3, 7 + jaw_open),
            (0, 6),
        ],
        INK,
    )
    hl([(2, 5), (5, 6 + jaw_open), (9, 6 + jaw_open)], STEEL)
    hd(11, 4 + jaw_open, BONE)
    hd(7, 4, BONE)
    hd(12, 2, CHROME)
    # The caged inspection lamp swings from the jaw hinge, with a dark cage,
    # amber side and a single hot pale pixel visible across a dusty street.
    pin = head(1, 4)
    swing = round((2 if pose in ("run", "lunge") else 1) * sin(phase))
    q = plus(pin, swing, 5)
    b.line([pin, plus(q, 0, -2)], STEEL)
    x, y = q
    b.poly(
        [
            (x - 2, y - 2),
            (x + 1, y - 2),
            (x + 2, y),
            (x + 1, y + 3),
            (x - 2, y + 3),
            (x - 3, y),
        ],
        INK,
    )
    b.line([(x - 2, y - 1), (x, y - 1)], COPPER)
    b.line([(x - 1, y), (x - 1, y + 1)], "#ffcf70")
    b.dot((x, y), "#fff1ae")
    b.line([(x, y + 1), (x + 1, y)], "#ce793b")
    b.dot((x - 1, y + 2), RUST)
    return b.canvas


def write_sheet(name, poses, painter):
    rows = len(poses)
    sheet = Image.new("RGBA", (W * 8, H * rows * 2))
    for row, pose in enumerate(poses):
        for i in range(8):
            frame = painter(pose, i)
            bottom = frame.getbbox()[3]
            drop = max(0, bottom - (FY + 1))
            frame = frame.crop((0, drop, W, drop + H))
            matte = Image.new("RGBA", frame.size, "#1f252a")
            matte.putalpha(frame.getchannel("A"))
            sheet.paste(frame, (i * W, row * H))
            sheet.paste(matte, (i * W, (row + rows) * H))
    sheet.save(ROOT / f"art/{name}.png", optimize=True)


if __name__ == "__main__":
    write_sheet(
        "runner", ["idle", "walk", "run", "crouch", "dodge", "fall", "use"], draw_runner
    )
    write_sheet(
        "hound", ["idle", "walk", "run", "search", "windup", "lunge"], draw_hound
    )
