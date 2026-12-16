"""20-inch ribbed spinner. The model origin is on the floor below its grip."""
import math

STEEL, SHELL = 11, 22
rubber, chrome, coal = 0x1B1C20, 0xC7CAD0, 0x35363A


def build(Part, swatch):
    p = Part('suitcase', (-32, 9, 0))
    # Rounded corners continue around both lips of a zipped clamshell.
    def section(w, d, r, z):
        pts = []
        for i in range(4):
            a = i * math.pi / 2
            x, y = w * (1 if i in (0, 3) else -1), d * (1 if i < 2 else -1)
            for j in range(4):
                angle = a + j * math.pi / 6
                pts.append((x + r * math.cos(angle), y + r * math.sin(angle), z))
        return pts

    rings = [(0.067, .004), (.072, .021), (.085, .033), (.105, .04),
             (.544, .04), (.563, .033), (.574, .02), (.58, .004)]
    shell = swatch(0xF0F2F7, SHELL)
    last = None
    for z, r in rings:
        pts = section(.146, .076, r, z)
        if last is None:
            p.face(pts[::-1], shell)
        else:
            for i in range(len(pts)):
                p.face([last[i-1], last[i], pts[i], pts[i-1]], shell)
        last = pts
    p.face(pts, shell)
    for k in (-1, 1):
        # Recessed ribs, corner protectors and small pull handles.
        for j in range(-3, 4):
            x = j * .042
            p.box(x, k * .114, .312, .019, .012, .419, 0xDDE0E1, SHELL, bevel=.005)
        p.box(k * .184, .009, .322, .011, .018, .439, rubber, bevel=.003)
        for j in (-1, 1):
            p.box(k*.135, j*.072, .06, .066, .052, .055, coal, bevel=.01)
            for w in (-1, 1):
                p.disc(k*.135, j*.072 + w*.015-.006, .033, .032, .012, rubber, 0, sides=10)
            p.disc(k*.135, j*.072+.021, .033, .014, .004, chrome, sides=9)
        p.box(.175*k, .056, .354, .037, .027, .133, rubber, bevel=.009)
        p.box(.197*k, .056, .354, .014, .018, .107, coal, bevel=.004)
        p.box(.174*k, .013, .529, .028, .035, .025, chrome, STEEL, bevel=.008)
        p.box(.19*k, .008, .501, .009, .014, .051, chrome, STEEL)
    p.box(0, .009, .577, .29, .021, .011, rubber)
    p.box(0, .123, .464, .103, .014, .038, chrome, STEEL, bevel=.005)
    p.box(0, .132, .464, .084, .006, .026, 0x373B40, STEEL)
    p.finish('行李 · 圆角箱壳与四只万向轮')
    for k in (-1, 1):
        x = k*.073
        p.box(x, -.066, .597, .035, .027, .065, coal, bevel=.006)
        p.box(x, -.066, .729, .024, .016, .231, chrome, STEEL, bevel=.004)
        p.box(x, -.066, .717, .026, .021, .014, rubber, bevel=.004)
    p.box(0, -.066, .845, .181, .036, .028, rubber, bevel=.011)
    p.box(0, -.066, .862, .039, .019, .009, 0x8B8989, STEEL)
    p.box(0, .052, .584, .128, .035, .022, rubber, bevel=.009)
    for x in (-.046, .046):
        p.box(x, .052, .597, .018, .026, .029, chrome, STEEL, bevel=.005)
    p.box(0, .052, .613, .11, .031, .018, coal, bevel=.006)
    # The checked paper tag wraps the short handle and folds over a rib.
    p.box(-.024, .096, .621, .048, .115, .005, 0xEAE6D5)
    p.box(-.024, .149, .568, .048, .005, .108, 0xEAE6D5)
    p.box(-.024, .153, .597, .049, .003, .014, 0xD25C1E)
    for i in range(7):
        p.box(-.024, .153, .523 + .006*i, .031, .003, .002 if i%2 else .004, rubber)
    p.finish('行李 · 伸缩杆与托运签')

