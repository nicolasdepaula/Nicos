"""Build the game's sprite assets from the raw cut-outs in art/raw.

    python3 -I tools/build_sprites.py            (from the repo root)

Every sprite goes through tools/polish.py (clean silhouette, small palette,
uniform outline). On top of that this script composes what the reference
sheets don't draw directly:

- portrait_<hair>.png    creator/HUD bust with the sketchy face marks cleaned off
- fbody_<body>_<o>.png    front full-body outfit without its head, per build width
- fhead_<hair>.png        the portrait head shrunk to body scale (head swap)
- cbody_<body>_<o>.png    combat back view per build; the feminine builds are
                          dressed from the page-6 bodies so the silhouette fits
- chead_<hair>.png        back-view hairstyle for combat
- mask_<ctx>_<mask>[_<hair>].png  mask overlays for portrait / front / combat
- manifest.js             anchors for all of the above (window.PV_ART)
"""
import json, os, sys
from collections import Counter
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from polish import polish, quantize, cleanup, outline, strip_halo, islands, specks  # noqa: E402

RAW = "art/raw"
OUT = "assets"
HERO = os.path.join(OUT, "hero")
os.makedirs(HERO, exist_ok=True)
os.makedirs(os.path.join(OUT, "enemies"), exist_ok=True)

INK = (28, 20, 28, 255)
L = lambda p: p[0] * 0.3 + p[1] * 0.5 + p[2] * 0.2
isSkin = lambda p: (p[0] - p[2]) / max(p[0], 1) > 0.34 and L(p) >= 150 and p[1] > p[2] + 15
isHair = lambda p: p[0] > p[2] + 14 and L(p) < 165 and not isSkin(p)
isHairStrict = lambda p: isHair(p) and p[0] > p[1] + 8 and p[1] > p[2] - 4
HAIRS = [f"M{i}" for i in range(1, 6)] + [f"F{i}" for i in range(1, 6)]
BODIES = {"M1": 0.92, "M2": 1.0, "M3": 1.12, "F1": 0.94, "F2": 1.0, "F3": 1.08}
MASKS = ["hockey", "bandana", "ski", "respirator", "plague", "wrap"]
HIDES_HAIR = {"ski", "wrap"}
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
MAN = {}


def load(path):
    return Image.open(path).convert("RGBA")


def raw(name):
    return load(os.path.join(RAW, "hero", name + ".png"))


def save(im, name):
    im.save(os.path.join(HERO, name + ".png"))


def resample_xy(im, sx, sy):
    """Box-resample with premultiplied alpha and a hard alpha threshold."""
    if sx == 1 and sy == 1:
        return im.copy()
    w, h = im.size
    W, H = max(1, round(w * sx)), max(1, round(h * sy))
    rgb = Image.new("RGB", im.size, (0, 0, 0)); rgb.paste(im, mask=im.getchannel("A"))
    rs = rgb.resize((W, H), Image.BOX); ra = im.getchannel("A").resize((W, H), Image.BOX)
    out = Image.new("RGBA", (W, H)); op = out.load(); rp = rs.load(); ap = ra.load()
    for y in range(H):
        for x in range(W):
            a = ap[x, y]
            if a >= 120:
                f = 255 / a; r, g, b = rp[x, y]
                op[x, y] = (min(255, int(r * f)), min(255, int(g * f)), min(255, int(b * f)), 255)
    return out


def clean(im, colors=24, halo=True, line=True):
    """polish() without cropping, so anchors measured on the raw art stay valid."""
    im = im.convert("RGBA")
    if halo: im = strip_halo(im)
    im = quantize(im, min(colors, 20))
    im = specks(islands(im))
    im = cleanup(im)
    if line: im = outline(im)
    return im


def pad(im, n):
    c = Image.new("RGBA", (im.width + 2 * n, im.height + 2 * n)); c.alpha_composite(im, (n, n)); return c


def crop(im):
    """crop to content, return (image, (dx, dy)) where dx,dy is the removed offset."""
    bb = im.getbbox() or (0, 0, 1, 1)
    return im.crop(bb), (bb[0], bb[1])


def keep_main(im, frac=0.15):
    """drop loose bits (ground-shadow strokes, specks): keep the main blob and big parts."""
    w, h = im.size; px = im.load(); seen = set(); comps = []
    for y0 in range(h):
        for x0 in range(w):
            if (x0, y0) in seen or not px[x0, y0][3]:
                continue
            comp, st = [], [(x0, y0)]
            while st:
                x, y = st.pop()
                if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or not px[x, y][3]:
                    continue
                seen.add((x, y)); comp.append((x, y))
                st += [(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
            comps.append(comp)
    big = max(len(c) for c in comps)
    for c in comps:
        if len(c) < big * frac:
            for q in c:
                px[q] = (0, 0, 0, 0)
    return im.crop(im.getbbox())


# ---------------------------------------------------------------- enemies
def build_enemies():
    d = os.path.join(RAW, "enemies")
    for f in sorted(os.listdir(d)):
        if f.endswith(".png"):
            # already scaled & quantised once by extract_enemies.py; tidy + outline again
            im = load(os.path.join(d, f)); px = im.load(); w, h = im.size
            # paper showing between the feet
            for y in range(int(h * 0.75), h):
                for x in range(w):
                    p = px[x, y]
                    if p[3] and L(p) > 190 and max(p[:3]) - min(p[:3]) < 40:
                        px[x, y] = (0, 0, 0, 0)
            im = keep_main(polish(im, 1.0, 20))
            im.save(os.path.join(OUT, "enemies", f))


# ---------------------------------------------------------------- creator thumbnails
def build_thumbs():
    for b in BODIES:
        for v in ("default",):
            save(polish(raw(f"body_{b}_{v}"), 1.0, 20), f"body_{b}_{v}")
    for k in range(1, 5):
        for g in "MF":
            for kind in ("eyes", "mouth"):
                save(clean(raw(f"{kind}_{g}{k}"), 12, line=False), f"{kind}_{g}{k}")


# ---------------------------------------------------------------- portraits
# measured on the raw page-2 busts: eye line, near/far eye x, mouth x,y, face L/R, chin
FACE = {
    "M1": (30, 28, 35, 33, 38, 22, 39, 42), "M2": (29, 28, 36, 34, 38, 20, 40, 42),
    "M3": (28, 29, 38, 35, 37, 20, 40, 41), "M4": (25, 29, 37, 34, 35, 24, 39, 41),
    "M5": (19, 26, 35, 32, 27, 20, 40, 34), "F1": (30, 41, 48, 46, 38, 36, 51, 42),
    "F2": (29, 29, 35, 33, 37, 24, 39, 41), "F3": (25, 28, 34, 32, 33, 23, 38, 37),
    "F4": (26, 33, 40, 38, 35, 28, 43, 39), "F5": (26, 27, 35, 32, 34, 23, 39, 38),
}
PPAD = 2


def wipe_face(im, h):
    """Paint over the sketchy brow/eye marks so the game draws clean features."""
    ey, n, f, mx, my, l, r, chin = FACE[h]
    px = im.load(); w, H = im.size
    for _ in range(3):
        ch = []
        for y in range(max(0, ey - 4), chin - 1):
            for x in range(l + 1, r):
                p = px[x, y]
                if not p[3] or isSkin(p):
                    continue
                left = any(isSkin(px[x - k, y]) for k in range(1, 4) if x - k >= 0)
                right = any(isSkin(px[x + k, y]) for k in range(1, 4) if x + k < w)
                below = any(isSkin(px[x, y + k]) for k in range(1, 3) if y + k < H)
                if left and right and below:
                    cs = [px[x + dx, y + dy] for dx, dy in N4 if isSkin(px[x + dx, y + dy])]
                    if cs:
                        ch.append((x, y, Counter(cs).most_common(1)[0][0]))
        for x, y, c in ch:
            px[x, y] = c
    return im


def build_portraits():
    MAN["portrait"] = {}
    for h in HAIRS:
        im = pad(raw(f"hair_{h}"), PPAD)
        im = clean(im, 26)
        im = wipe_face(im, h) if h[0] == "M" else im
        save(im, f"portrait_{h}")
        ey, n, f, mx, my, l, r, chin = [v + PPAD for v in FACE[h]]
        MAN["portrait"][h] = {"ey": ey, "near": n, "far": f, "mx": mx, "my": my, "l": l, "r": r, "chin": chin}
        save(polish(raw(f"hair_{h}"), 1.0, 20), f"hair_{h}")  # creator thumbnail


# ---------------------------------------------------------------- front full body (head swap)
# outfit sprites: chin row and face centre x (raw coords)
OUTF = {"M1": (21, 25), "M2": (19, 25.5), "M3": (20, 25.5), "M4": (21, 24.5), "M5": (20, 23.5), "M6": (19, 23),
        "M7": (20, 25), "M8": (19, 25), "M9": (19, 26), "F1": (24, 26), "F2": (23, 31), "F3": (24, 30),
        "F4": (23, 27.5), "F5": (23, 29), "F6": (23, 28.5), "F7": (23, 29.5), "F8": (20, 27)}
HS = 0.52  # portrait -> body scale
FPAD = 4
# hooded feminine vigilante: the hood stays, the face wrap goes. Face rows painted by hand.
F9_FACE = {9: (35, 38), 10: (34, 39), 11: (33, 39), 12: (33, 39), 13: (33, 39), 14: (33, 39), 15: (33, 38), 16: (34, 38), 17: (35, 37)}


def strip_head(im, key):
    px = im.load(); w, h = im.size
    chin, cx = OUTF[key]
    hairy = isHairStrict
    seeds = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] and y < chin - 1:
                if y == chin - 2 and hairy(px[x, y]):
                    seeds.append((x, y + 1))
                px[x, y] = (0, 0, 0, 0)
    if key[0] == "F":
        # the ponytail hanging over the shoulder: everything hair-coloured connected to the head
        lim = lambda x, y: 0 <= x < w and chin - 1 <= y < chin + 16 and x < cx - 3
        seen = set(); st = [s_ for s_ in seeds if lim(*s_)]
        for x in range(w):  # also seed from the top of the left side
            if lim(x, chin - 1) and px[x, chin - 1][3] and hairy(px[x, chin - 1]):
                st.append((x, chin - 1))
        while st:
            x, y = st.pop()
            if (x, y) in seen or not lim(x, y):
                continue
            seen.add((x, y))
            p = px[x, y]
            if not p[3] or not (hairy(p) or L(p) < 62):
                continue
            if not hairy(p) and not any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] and hairy(px[x + dx, y + dy])
                                        for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                continue
            px[x, y] = (0, 0, 0, 0)
            st += [(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
    # specks left behind around the neck
    seen = set()
    for y0 in range(max(0, chin - 1), min(h, chin + 18)):
        for x0 in range(w):
            if (x0, y0) in seen or not px[x0, y0][3]:
                continue
            comp, st = [], [(x0, y0)]
            while st:
                x, y = st.pop()
                if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or not px[x, y][3]:
                    continue
                seen.add((x, y)); comp.append((x, y))
                st += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            if len(comp) < 40:
                for q in comp:
                    px[q] = (0, 0, 0, 0)
    return im


def rebuild_shoulder(im, chin, cx):
    """the ponytail covered the near shoulder: redraw its slope from the neck to the arm."""
    px = im.load(); w, h = im.size
    op = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3]
    yn = chin + 2
    xn = next((x for x in range(int(cx), -1, -1) if not op(x, yn)), None)
    if xn is None:
        return
    xn += 1
    arm = [(x, y) for x in range(0, xn - 4) for y in range(chin - 1, chin + 26) if op(x, y)]
    if not arm:
        return
    ya = min(y for _, y in arm)
    xa = min(x for x, y in arm if y <= ya + 1)
    ref = next((px[x, y] for y in range(chin + 6, chin + 14) for x in range(xn, int(cx) + 4) if op(x, y) and L(px[x, y]) >= 62 and not isSkin(px[x, y])), None)
    for x in range(xa, xn):
        t = (xn - x) / max(1, xn - xa)
        yt = round(yn + (ya - yn) * t ** 0.6)
        cur = next((y for y in range(yt, h) if op(x, y)), h)
        col = next((px[x, y] for y in range(cur, min(h, cur + 6)) if op(x, y) and L(px[x, y]) >= 62), None)
        if col is None or (cur - yt > 3 and ref is not None and not isSkin(col)):
            col = ref or col
        if col is None:
            continue
        for y in range(yt, min(cur, h)):
            px[x, y] = col


def paint_f9(im):
    px = im.load()
    sk = (250, 200, 150, 255); sh = (226, 170, 124, 255)
    for y, (a, b) in F9_FACE.items():
        for x in range(a, b + 1):
            px[x, y] = sh if (x == a or y == 9) else sk
    for x in range(35, 38):
        px[x, 18] = INK
    px[34, 17] = INK; px[38, 17] = INK; px[32, 14] = INK; px[32, 13] = INK
    return im


def snap_face(im, a):
    """at body scale a pixel of drift puts an eye on the fringe: nudge the eye line and each
    eye onto bare skin (both the lid row and the eye row), and the mouth too."""
    px = im.load(); w, h = im.size
    sk = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] and isSkin(px[x, y])
    ey, n, f = round(a["ey"]), round(a["near"]), round(a["far"])
    best = None
    for dy in (0, 1, 2, -1, 3):
        y = ey + dy
        ok = []
        for x0 in (n, f):
            dx = next((d for d in (0, 1, -1, 2) if sk(x0 + d, y) and sk(x0 + d, y - 1)), None)
            ok.append(dx)
        if None not in ok and (n + ok[0]) < (f + ok[1]) - 2:
            best = (dy, ok); break
    if best:
        dy, (dn, df) = best
        a["ey"], a["near"], a["far"] = ey + dy, n + dn, f + df
    mx, my = round(a["mx"]), round(a["my"])
    if best:
        my = max(my, a["ey"] + 3)
    for dy in (0, 1, -1, 2):
        if sk(mx, my + dy) and sk(mx - 1, my + dy):
            a["my"], a["mx"] = my + dy, mx; break


def build_front():
    MAN["fbody"] = {}
    for b, sx in BODIES.items():
        g = b[0]
        for o in range(1, 10):
            key = f"{g}{o}"
            im = raw(f"outfit_{key}")
            if key == "F9":
                im = paint_f9(im)
            else:
                im = strip_head(im, key)
            im = resample_xy(im, sx, 1.0)
            im = clean(pad(im, FPAD), 28)
            im, (dx, dy) = crop(im)
            save(im, f"fbody_{b}_{o}")
            if key == "F9":
                ent = {"hood": 1, "cx": round(36 * sx + FPAD - dx, 1), "chin": 18 + FPAD - dy,
                       "ey": 12 + FPAD - dy, "near": round(34.5 * sx + FPAD - dx), "far": round(38 * sx + FPAD - dx),
                       "mx": round(36.5 * sx + FPAD - dx), "my": 16 + FPAD - dy, "w": 7}
            else:
                chin, cx = OUTF[key]
                ent = {"cx": round(cx * sx + FPAD - dx, 1), "chin": chin + FPAD - dy}
            MAN["fbody"][f"{b}_{o}"] = ent
    # heads: page-2 bust down to the chin (+ long hair) at body scale
    MAN["fhead"] = {}
    for h in HAIRS:
        src = strip_halo(raw(f"hair_{h}"))
        ey, n, f, mx, my, l, r, chin = FACE[h]
        px = src.load(); w, H = src.size
        lay = Image.new("RGBA", src.size); lp = lay.load()
        for y in range(H):
            for x in range(w):
                p = px[x, y]
                if p[3] and (y <= chin + 1 or (isHair(p) and (x < l + 1 or x > r - 1) and y < chin + 12)):
                    lp[x, y] = p
        lay = wipe_face(lay, h) if h[0] == "M" else lay
        sm = resample_xy(lay, HS, HS)
        sm = clean(pad(sm, 2), 22, halo=False)
        sm, (dx, dy) = crop(sm)
        s = lambda v, d: round(v * HS + 2 - d, 1)
        MAN["fhead"][h] = {"ax": s((l + r) / 2, dx), "ay": s(chin + 1, dy), "ey": s(ey, dy), "near": s(n, dx), "far": s(f, dx),
                           "mx": s(mx, dx), "my": s(my, dy), "w": round((r - l) * HS, 1)}
        snap_face(sm, MAN["fhead"][h])
        save(sm, f"fhead_{h}")


# ---------------------------------------------------------------- combat
hairc = lambda p: p[0] > p[2] + 14 and L(p) < 150
purple = lambda p: p[2] > p[0] + 4 and L(p) < 150


def head_layer(name):
    """Page-7 back view: keep the head (and hair hanging down the back), drop the hoodie."""
    im = raw("combat_hair_" + name); w, h = im.size; px = im.load()
    rows = [sum(1 for x in range(w) if px[x, y][3] and purple(px[x, y])) for y in range(h)]
    hood = next(y for y in range(h) if rows[y] > w * 0.3)
    left = min(x for x in range(w) for y in range(h) if px[x, y][3] and purple(px[x, y]))
    keep = set((x, y) for x in range(w) for y in range(hood + 1) if px[x, y][3] and not purple(px[x, y]))
    st = [p for p in keep if p[1] >= hood - 2]
    while st:
        x, y = st.pop()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                X, Y = x + dx, y + dy
                if 0 <= X < w and 0 <= Y < h * 0.8 and (X, Y) not in keep and px[X, Y][3] and hairc(px[X, Y]) and not (px[X, Y][0] > px[X, Y][1] * 1.9):
                    keep.add((X, Y)); st.append((X, Y))
    for (x, y) in list(keep):
        if y > hood:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    X, Y = x + dx, y + dy
                    if 0 <= X < w and 0 <= Y < h and px[X, Y][3] and L(px[X, Y]) < 55:
                        keep.add((X, Y))
    out = Image.new("RGBA", (w, h)); o = out.load()
    for (x, y) in keep:
        o[x, y] = px[x, y]
    top = [(x, y) for (x, y) in keep if y < hood]
    hb = (min(x for x, _ in top), min(y for _, y in top), max(x for x, _ in top), hood)
    return out, left, hood, hb


def outfit_head(im):
    w, h = im.size; px = im.load()
    lim = int(h * 0.16)
    pts = [(x, y) for x in range(w) for y in range(lim) if px[x, y][3] and (hairc(px[x, y]) or L(px[x, y]) < 60)]
    xs = [x for x, _ in pts]; ys = [y for _, y in pts]
    return min(xs), min(ys), max(xs), max(ys)


def remove_head(im, hb):
    w, h = im.size; px = im.load()
    for x in range(max(0, hb[0] - 1), min(w, hb[2] + 2)):
        for y in range(0, min(h, hb[3] + 2)):
            p = px[x, y]
            if p[3] and (hairc(p) or isSkin(p) or L(p) < 60 or (L(p) > 150 and max(p[:3]) - min(p[:3]) < 70)):
                px[x, y] = (0, 0, 0, 0)
    return im


def track_m7(im):
    """the back-view track suit was navy; the front one is a maroon jacket with black pants."""
    px = im.load(); w, h = im.size
    waist = int(h * 0.56)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and b > g + 8 and L(px[x, y]) < 140:
                f = L(px[x, y]) / 70
                c = (128, 40, 44) if y < waist else (44, 40, 46)
                px[x, y] = tuple(min(255, int(v * f)) for v in c) + (255,)
    return im


# feminine page-6 bodies: landmarks (raw px) neck, shoulder, waist, crotch, knee, ankle, arm split L/R
FB = {"F1": dict(neck=16, sh=21, waist=40, crotch=54, knee=68, ankle=84, armL=14, armR=34),
      "F2": dict(neck=18, sh=21, waist=40, crotch=54, knee=70, ankle=84, armL=17, armR=33),
      "F3": dict(neck=17, sh=21, waist=40, crotch=54, knee=70, ankle=85, armL=18, armR=36)}
FSCALE = 1.0

# outfit materials for the feminine back view (matches the page-5 front designs)
DRESS = {
    1: dict(top=(122, 46, 52), crop=0, sleeve="long", bottom=(58, 52, 58), legs="pants", shoes=(150, 90, 80), hood=1),
    2: dict(top=(46, 42, 46), crop=0, sleeve="long", bottom=(92, 102, 132), legs="shorts", tights=(50, 40, 46), shoes=(118, 80, 54)),
    3: dict(top=(46, 42, 46), crop=0, sleeve="long", bottom=(38, 34, 40), legs="skirt", fishnet=1, shoes=(96, 66, 48)),
    4: dict(top=(98, 104, 66), crop=0, sleeve="long", bottom=(70, 70, 76), legs="pants", shoes=(84, 64, 52)),
    5: dict(top=(40, 38, 44), crop=1, sleeve="none", bottom=(100, 98, 70), legs="cargo", shoes=(84, 64, 52)),
    6: dict(top=(56, 58, 90), crop=0, sleeve="off", bottom=(80, 86, 120), legs="shorts", tights=(44, 40, 48), ripped=1, shoes=(84, 64, 52)),
    7: dict(top=(56, 62, 100), crop=0, sleeve="long", stripe=1, bottom=(40, 38, 46), legs="pants", pstripe=1, shoes=(224, 220, 214)),
    8: dict(top=(120, 120, 124), crop=1, sleeve="none", bottom=(100, 98, 70), legs="cargo", shoes=(84, 64, 52)),
    9: dict(top=(52, 46, 52), crop=0, sleeve="long", bottom=(36, 34, 40), legs="pants", shoes=(48, 40, 40), coat=1),
}


def shade(c, p, ref=205.0, lo=0.55, hi=1.25):
    f = max(lo, min(hi, L(p) / ref))
    return tuple(min(255, int(v * f)) for v in c) + (255,)


def dress(body, spec):
    m = FB[body]
    im = raw(f"combat_body_{body}"); w, h = im.size; px = im.load()
    # 1. remove the drawn head + hair down the back
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] and (y < m["neck"] - 1 or (y < m["waist"] - 8 and hairc(p) and not isSkin(p))):
                px[x, y] = (0, 0, 0, 0)
    for _ in range(2):
        kill = [(x, y) for y in range(m["waist"]) for x in range(w) if px[x, y][3] and L(px[x, y]) < 62 and
                not any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] and L(px[x + dx, y + dy]) >= 62 for dx, dy in N4)]
        for x, y in kill:
            px[x, y] = (0, 0, 0, 0)
    src = im.copy(); sp = src.load()
    out = Image.new("RGBA", (w + 12, h + 4)); op = out.load(); OX = 6
    top, bot = spec["top"], spec["bottom"]
    topEnd = m["waist"] - (5 if spec["crop"] else -2)
    legEnd = {"shorts": m["crotch"] + 4, "skirt": m["crotch"] + 6}.get(spec["legs"], m["ankle"])
    shoeY = m["ankle"] - (3 if spec["shoes"][0] < 200 else 0)

    def is_arm(x, y):
        return m["sh"] - 3 <= y <= m["waist"] + 4 and (x >= m["armR"] or x < m["armL"])

    for y in range(h):
        for x in range(w):
            p = sp[x, y]
            if not p[3]:
                continue
            ink = L(p) < 62
            c = None
            arm = is_arm(x, y)
            if y >= shoeY:
                c = shade(spec["shoes"], p)
            elif arm:
                sl = spec["sleeve"]
                if sl == "long" or (sl == "off" and y > m["sh"]):
                    c = shade(top, p)
            elif y < topEnd:
                if spec["sleeve"] == "off" and y < m["sh"] + 1:
                    c = None
                else:
                    c = shade(top, p)
            elif y < legEnd or (spec["legs"] in ("pants", "cargo") and y < shoeY):
                c = shade(bot, p)
            elif y < shoeY:
                if spec.get("fishnet"):
                    c = shade((40, 34, 38), p) if (x + y) % 3 == 0 or (x - y) % 3 == 0 else None
                elif spec.get("tights"):
                    c = shade(spec["tights"], p, lo=0.7)
                    if spec.get("ripped") and ((x * 7 + y * 3) % 11 == 0 or (y in (m["knee"] - 1, m["knee"]) and x % 4 < 2)):
                        c = None
            if ink:
                op[x + OX, y] = INK
            elif c:
                op[x + OX, y] = c
            else:
                op[x + OX, y] = p
    # hems & details
    def row_has(y):
        return [x for x in range(w) if sp[x, y][3] and L(sp[x, y]) >= 62]
    hem = lambda c: tuple(int(v * 0.62) for v in c) + (255,)
    for x in row_has(topEnd - 1) if topEnd - 1 < h else []:
        if not is_arm(x, topEnd - 1):
            op[x + OX, topEnd - 1] = hem(top)
    for x in row_has(m["waist"] + 2):
        if not is_arm(x, m["waist"] + 2) and m["waist"] + 2 >= topEnd:
            op[x + OX, m["waist"] + 2] = hem(bot)  # waistband
    if spec["legs"] in ("shorts", "skirt"):
        for x in row_has(legEnd - 1):
            op[x + OX, legEnd - 1] = hem(bot)
    # baggy trouser legs / skirt flare: grow the silhouette outward
    grow = []
    if spec["legs"] in ("pants", "cargo"):
        for y in range(m["crotch"], shoeY):
            xs = row_has(y)
            if xs:
                grow += [(min(xs) - 1, y), (max(xs) + 1, y)]
    if spec["legs"] == "skirt":
        for y in range(m["waist"] + 2, legEnd):
            xs = row_has(y)
            if xs:
                k = 1 + (y - m["waist"]) // 6
                grow += [(min(xs) - i, y) for i in range(1, k + 1)] + [(max(xs) + i, y) for i in range(1, k + 1)]
    for x, y in grow:
        if 0 <= x + OX < out.width and not op[x + OX, y][3]:
            op[x + OX, y] = shade(bot, (205, 205, 205), lo=0.5) if True else None
    # track stripes along the outer edges
    if spec.get("pstripe"):
        for y in range(m["crotch"] - 6, shoeY):
            xs = [x for x in range(w) if op[x + OX, y][3] and op[x + OX, y] != INK]
            if xs:
                op[min(xs) + OX + 0, y] = (214, 214, 214, 255)
    if spec.get("stripe"):
        for y in range(m["sh"], m["waist"] + 3):
            xs = [x for x in range(m["armR"], w) if op[x + OX, y][3] and op[x + OX, y] != INK]
            if xs:
                op[max(xs) + OX, y] = (214, 214, 214, 255)
    # hood lump on the upper back
    if spec.get("hood"):
        cx = sum(row_has(m["sh"])) / max(1, len(row_has(m["sh"])))
        for y in range(m["neck"] - 2, m["sh"] + 5):
            for x in range(int(cx) - 7, int(cx) + 8):
                if ((x - cx) / 7.5) ** 2 + ((y - m["sh"] - 0.5) / 5) ** 2 <= 1:
                    op[x + OX, y] = shade(top, (180, 180, 180)) if ((x - cx) / 7.5) ** 2 + ((y - m["sh"] - 0.5) / 5) ** 2 < 0.55 else hem(top)
    # long coat with tails + red sash for the vigilante
    if spec.get("coat"):
        red = (150, 46, 44)
        for y in range(m["waist"] - 2, m["knee"] + 6):
            xs = row_has(min(y, h - 1)) if y < m["crotch"] else None
            if y < m["crotch"]:
                if not xs:
                    continue
                a, b = min(xs) - 1, max(xs) + 1
                lastab = (a, b)
            else:
                a, b = lastab
                f = (y - m["crotch"]) / 8
                a, b = int(a - f), int(b + f)
            for x in range(a, b + 1):
                if 0 <= x + OX < out.width:
                    edge = x in (a, b) or y == m["knee"] + 5
                    op[x + OX, y] = INK if edge else shade(top, (200, 200, 200) if x > (a + b) / 2 else (170, 170, 170))
        for y in range(m["waist"] - 1, m["waist"] + 2):
            for x in row_has(y):
                if not is_arm(x, y):
                    op[x + OX, y] = shade(red, (200, 200, 200))
        # sash tail streaming to the left
        xs = row_has(m["waist"]); x0 = min(xs) + 3
        for i in range(0, 22):
            y = m["waist"] + 1 + i
            for k in range(3):
                X = x0 - i // 2 - k
                if 0 <= X + OX < out.width and y < h:
                    op[X + OX, y] = INK if k == 2 or i == 21 else shade(red, (210, 210, 210) if k == 0 else (170, 170, 170))
        # scarf at the nape
        for y in range(m["neck"] - 1, m["neck"] + 3):
            xs = row_has(y)
            for x in xs:
                op[x + OX, y] = shade(red, (200, 200, 200))
    return out, OX


def build_combat():
    heads = {n: head_layer(n) for n in HAIRS}
    _, m_left, m_hood, m_hb = heads["M1"]
    mw = m_hb[2] - m_hb[0] + 1
    infos = []
    scales = []
    for i in range(1, 10):
        im = raw(f"combat_outfit_{i}")
        hb = outfit_head(im); infos.append((im, hb))
        scales.append((hb[2] - hb[0] + 1) / mw)
    s = sum(scales) / len(scales)
    MAN["chead"] = {}
    cx0 = (m_hb[0] + m_hb[2]) / 2
    for n, (lay, left, hood, hb) in heads.items():
        dx, dy = left - m_left, hood - m_hood
        bb = lay.getbbox(); cr = lay.crop(bb)
        sm = resample_xy(cr, s, s)
        sm = clean(pad(sm, 1), 20, halo=False)
        save(sm, f"chead_{n}")
        MAN["chead"][n] = {"x": round((bb[0] - dx - cx0) * s - 1, 1), "y": round((bb[1] - dy - m_hb[1]) * s - 1, 1)}
    # bald reference: M5 (buzz) head box in the shared frame
    b5 = Image.open(os.path.join(HERO, "chead_M5.png")); hx5, hy5 = MAN["chead"]["M5"]["x"], MAN["chead"]["M5"]["y"]
    bb5 = b5.getbbox()
    MAN["cskull"] = {"x0": hx5 + bb5[0], "y0": hy5 + bb5[1], "x1": hx5 + bb5[2], "y1": hy5 + bb5[3]}
    MAN["cbody"] = {}
    for b, sx in BODIES.items():
        for o in range(1, 10):
            if b[0] == "M":
                im, hb = infos[o - 1]
                body = remove_head(im.copy(), hb)
                if o == 7:
                    body = track_m7(body)
                body = resample_xy(body, sx, 1.0)
                body = clean(pad(body, 2), 28)
                body, (dx, dy) = crop(body)
                hx, hy = (hb[0] + hb[2]) / 2 * sx + 2 - dx, hb[1] + 2 - dy
            else:
                body, OX = dress(b, DRESS[o])
                m = FB[b]
                # head box on the page-6 body: hair top/centre
                src = raw(f"combat_body_{b}"); sp = src.load()
                pts = [(x, y) for x in range(src.width) for y in range(m["neck"]) if sp[x, y][3]]
                xs = sorted(x for x, _ in pts)
                hcx = (xs[len(xs) // 10] + xs[-1]) / 2 + OX
                htop = min(y for _, y in pts)
                body = resample_xy(body, FSCALE, FSCALE)
                body = clean(pad(body, 2), 28, halo=False)
                body, (dx, dy) = crop(body)
                hx, hy = hcx * FSCALE + 2 - dx, htop * FSCALE + 2 - dy + 1
            save(body, f"cbody_{b}_{o}")
            MAN["cbody"][f"{b}_{o}"] = {"hx": round(hx, 1), "hy": round(hy, 1), "hood": 1 if (o == 9 and b[0] == "F") else 0}
    MAN["cscale"] = round(s, 3)


# ---------------------------------------------------------------- masks
MASK_DIR = os.path.join(RAW, "masks")
# head boxes in the native mask cells (front + combat views): x0, top, x1, eye line, chin
MASK_FRONT = {"hockey": (2, 1, 24, 15, 29), "bandana": (2, 1, 21, 15, 29), "ski": (2, 1, 23, 14, 29),
              "respirator": (5, 1, 24, 14, 26), "plague": (2, 1, 21, 12, 28), "wrap": (5, 5, 28, 15, 31)}
MASK_COMBAT = {"hockey": (5, 2, 22, 17), "bandana": (7, 0, 23, 17), "ski": (7, 0, 23, 17),
               "respirator": (7, 0, 23, 15), "plague": (7, 1, 23, 16), "wrap": (8, 2, 30, 20)}


def mask_overlay(name, view):
    """only the mask (no bald head / shoulders), plus the outline that borders it."""
    im = load(os.path.join(MASK_DIR, f"{name}_{view}.png")); w, h = im.size; px = im.load()
    # the sheet paints bare skin in one flat tone (~253,198,143); pale mask materials
    # (plague beak, hockey plastic) are close but duller, so match that tone tightly
    SK = (253, 198, 143)
    skinlike = lambda p: abs(p[0] - SK[0]) + abs(p[1] - SK[1]) + abs(p[2] - SK[2]) < 22
    skin_at = lambda x, y: skinlike(px[x, y])
    keep = set()
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] and not skin_at(x, y) and L(p) >= 60:
                keep.add((x, y))
    # drop strays (label bits): keep components of size >= 6
    seen = set(); comps = []
    for p0 in keep:
        if p0 in seen:
            continue
        st = [p0]; comp = []
        seen.add(p0)
        while st:
            x, y = st.pop(); comp.append((x, y))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q in keep and q not in seen:
                        seen.add(q); st.append(q)
        comps.append(comp)
    big = max(len(c) for c in comps)
    keep = set(p for c in comps if len(c) >= max(6, big * 0.2) for p in c)
    # outline pixels next to mask material
    ink = set()
    for (x, y) in keep:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                X, Y = x + dx, y + dy
                if 0 <= X < w and 0 <= Y < h and px[X, Y][3] and L(px[X, Y]) < 60:
                    ink.add((X, Y))
    keep |= ink
    # sheet eyes seen through a slot: dark bits with skin on both sides
    def slot(x, y):
        row = lambda k: 0 <= x + k < w and px[x + k, y][3] and skinlike(px[x + k, y])
        return any(row(-k) for k in range(1, 4)) and any(row(k) for k in range(1, 4)) and \
            any(0 <= y + k < h and skinlike(px[x, y + k]) for k in (-2, -1, 1, 2))
    keep = set(p for p in keep if not (L(px[p]) < 110 and slot(*p)))
    out = Image.new("RGBA", (w, h)); o = out.load()
    for p in keep:
        o[p] = px[p]
    # hood: cut off the shoulders below the drape
    return out


def warp_place(ov, box, tgt, sx_bias=0.0):
    """scale an overlay so the cell head box (x0,top,x1,eye,chin) lands on the target face.
    3/4 faces: squeeze the far (right) half, stretch the near half."""
    x0, top, x1, ey, chin = box
    tl, tr, tey, tchin, tsplit, ttop = tgt
    if ttop is not None:  # full-head masks: pin the skull top and the chin instead of the eye line
        sy = (tchin - ttop) / (chin - top); tey = ttop + (ey - top) * sy
    else:
        sy = (tchin - tey) / (chin - ey)
    w, h = ov.size; px = ov.load()
    cmid = (x0 + x1) / 2
    kl = (tsplit - tl) / (cmid - x0); kr = (tr - tsplit) / (x1 - cmid)
    ys = lambda y: tey + (y - ey) * sy
    def xs(x):
        return tsplit + (x - cmid) * (kl if x < cmid else kr)
    X0, X1 = int(min(xs(0), xs(w))) - 1, int(max(xs(0), xs(w))) + 2
    Y0, Y1 = int(ys(0)) - 1, int(ys(h)) + 2
    out = Image.new("RGBA", (X1 - X0, Y1 - Y0)); op = out.load()
    # inverse map with majority sampling
    for Y in range(Y0, Y1):
        for X in range(X0, X1):
            cy = ey + (Y + 0.5 - tey) / sy
            cx = cmid + (X + 0.5 - tsplit) / (kl if X + 0.5 < tsplit else kr)
            sxr = 0.5 / (kl if X + 0.5 < tsplit else kr); syr = 0.5 / sy
            votes = Counter()
            for fx in (-0.5, 0, 0.5):
                for fy in (-0.5, 0, 0.5):
                    xx, yy = int(cx + fx * sxr * 2), int(cy + fy * syr * 2)
                    if 0 <= xx < w and 0 <= yy < h and px[xx, yy][3]:
                        votes[px[xx, yy]] += 1
                    else:
                        votes[None] += 1
            c, n = votes.most_common(1)[0]
            if c is not None and n >= 3:
                op[X - X0, Y - Y0] = c
            elif votes[None] < 5 and len(votes) > 1:
                best = [k for k, _ in votes.most_common() if k is not None]
                if best:
                    op[X - X0, Y - Y0] = best[0]
    return out, (X0, Y0)


def head_top(name, a):
    im = Image.open(os.path.join(HERO, name + ".png")).convert("RGBA"); px = im.load()
    cols = range(max(0, int(a["l"]) + 2), min(im.width, int(a["r"]) - 1))
    return min(y for y in range(im.height) for x in cols if px[x, y][3]) - 0.5


def tidy_overlay(im, colors=14):
    im = quantize(im, colors)
    return cleanup(im)


def build_masks():
    MAN["mask"] = {"portrait": {}, "front": {}, "combat": {}}
    for mk in MASKS:
        save(polish(load(os.path.join(MASK_DIR, f"{mk}_icon.png")), 1.0, 20), f"maskicon_{mk}")
        fr = mask_overlay(mk, "front")
        # portrait: per hairstyle face box
        for h in HAIRS:
            base = "M5" if mk in HIDES_HAIR else h
            a = MAN["portrait"][base]
            tgt = (a["l"] - 1, a["r"] + 1, a["ey"], a["chin"], (a["near"] + a["far"]) / 2 + 0.5, head_top(f"portrait_{base}", a) if mk in HIDES_HAIR else None)
            ov, (x0, y0) = warp_place(fr, MASK_FRONT[mk], tgt)
            ov = tidy_overlay(ov)
            ov, (dx, dy) = crop(ov)
            save(ov, f"maskp_{mk}_{h}")
            MAN["mask"]["portrait"][f"{mk}_{h}"] = [x0 + dx, y0 + dy]
        # front body: relative to the body-scale head anchor (face centre, chin); M5 face as reference
        a = MAN["fhead"]["M5"]
        tl, tr = a["ax"] - a["w"] / 2 - 0.5, a["ax"] + a["w"] / 2 + 0.5
        chin = a["ay"] - 0.5
        ey = a["ey"]
        tgt = (tl, tr, ey, chin, (a["near"] + a["far"]) / 2 + 0.3, head_top("fhead_M5", {"l": tl, "r": tr}) if mk in HIDES_HAIR else None)
        ov, (x0, y0) = warp_place(fr, MASK_FRONT[mk], tgt)
        ov = tidy_overlay(ov, 10)
        ov, (dx, dy) = crop(ov)
        ov = outline_soft(ov)
        save(ov, f"maskf_{mk}")
        MAN["mask"]["front"][mk] = [round(x0 + dx - a["ax"], 1), round(y0 + dy - a["ay"], 1)]
        # combat: map cell skull box onto the M5 back-view skull box (shared head frame)
        cb = mask_overlay(mk, "combat")
        x0c, topc, x1c, chinc = MASK_COMBAT[mk]
        sk = MAN["cskull"]
        k = (sk["x1"] - sk["x0"]) / (x1c - x0c)
        sm = resample_xy(cb, k, k)
        sm = tidy_overlay(sm, 12)
        sm, (dx, dy) = crop(sm)
        save(sm, f"maskc_{mk}")
        MAN["mask"]["combat"][mk] = [round(sk["x0"] - x0c * k + dx, 1), round(sk["y0"] - topc * k + dy, 1)]
        if mk == "wrap":  # the feminine vigilante's own hood, in her coat colour
            hood = sm.copy(); hp = hood.load()
            for y in range(hood.height):
                for x in range(hood.width):
                    p = hp[x, y]
                    if p[3] and L(p) >= 60:
                        f = L(p) / 120
                        hp[x, y] = tuple(min(255, int(v * f)) for v in (74, 64, 70)) + (255,)
            save(hood, "maskc_hood")
            MAN["mask"]["combat"]["hood"] = MAN["mask"]["combat"]["wrap"]


def outline_soft(im):
    return im


def build_outfit_thumbs():
    """creator thumbnails: average build wearing the outfit with a default head."""
    for g, hd in (("M", "M1"), ("F", "F1")):
        h = MAN["fhead"][hd]
        head = Image.open(os.path.join(HERO, f"fhead_{hd}.png"))
        for o in range(1, 10):
            key = f"{g}2_{o}"; a = MAN["fbody"][key]
            body = Image.open(os.path.join(HERO, f"fbody_{key}.png"))
            c = Image.new("RGBA", (body.width + 8, body.height + 8)); c.alpha_composite(body, (4, 8))
            if not a.get("hood"):
                c.alpha_composite(head, (round(a["cx"] + 4 - h["ax"]), round(a["chin"] + 8 - h["ay"] + 1)))
            save(crop(c)[0], f"outfit_{g}{o}")


def main():
    build_enemies()
    build_thumbs()
    build_portraits()
    build_front()
    build_combat()
    build_masks()
    build_outfit_thumbs()
    MAN["palette"] = json.load(open(os.path.join(RAW, "hero", "palette.json")))
    MAN["hidesHair"] = sorted(HIDES_HAIR)
    js = "// generated by tools/build_sprites.py\nwindow.PV_ART = " + json.dumps(MAN, separators=(",", ":")) + ";\n"
    open(os.path.join(HERO, "manifest.js"), "w").write(js)
    print("ok", len(os.listdir(HERO)), "hero files")


if __name__ == "__main__":
    main()
