"""Fit page-7 back-view hairstyles onto page-8 back-view outfits.

Usage: python3 -I tools/build_combat.py assets/hero
Writes cbody_<outfit>.png (head removed), chead_<hair>.png (scaled head layer)
and combat.json with the per-outfit placement.
"""
import json, os, sys
from PIL import Image

D = sys.argv[1]
L = lambda p: (p[0] * 3 + p[1] * 5 + p[2] * 2) / 10
purple = lambda p: p[2] > p[0] + 4 and L(p) < 150
hairc = lambda p: p[0] > p[2] + 14 and L(p) < 150
skin = lambda p: p[0] > p[2] + 60 and L(p) >= 150
HAIRS = [f"M{i}" for i in range(1, 6)] + [f"F{i}" for i in range(1, 6)]

def load(n):
    return Image.open(os.path.join(D, n + ".png")).convert("RGBA")

def head_layer(name):
    im = load("combat_hair_" + name); w, h = im.size; px = im.load()
    rows = [sum(1 for x in range(w) if px[x, y][3] and purple(px[x, y])) for y in range(h)]
    hood = next(y for y in range(h) if rows[y] > w * 0.3)
    left = min(x for x in range(w) for y in range(h) if px[x, y][3] and purple(px[x, y]))
    keep = set((x, y) for x in range(w) for y in range(hood + 1) if px[x, y][3] and not purple(px[x, y]))
    # hair continuing down the back (ponytail, braid, long): grow through hair colours
    st = [p for p in keep if p[1] >= hood - 2]
    while st:
        x, y = st.pop()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                X, Y = x + dx, y + dy
                if 0 <= X < w and 0 <= Y < h * 0.8 and (X, Y) not in keep and px[X, Y][3] and hairc(px[X, Y][:3]) and not (px[X, Y][0] > px[X, Y][1] * 1.9):
                    keep.add((X, Y)); st.append((X, Y))
    # dark outline around the grown hair
    for (x, y) in list(keep):
        if y > hood:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    X, Y = x + dx, y + dy
                    if 0 <= X < w and 0 <= Y < h and px[X, Y][3] and L(px[X, Y]) < 55: keep.add((X, Y))
    out = Image.new("RGBA", (w, h)); o = out.load()
    for (x, y) in keep: o[x, y] = px[x, y]
    top = [ (x, y) for (x, y) in keep if y < hood ]
    hb = (min(x for x, _ in top), min(y for _, y in top), max(x for x, _ in top), hood)
    return out, left, hood, hb

def outfit_head(im):
    w, h = im.size; px = im.load()
    lim = int(h * 0.16)
    pts = [(x, y) for x in range(w) for y in range(lim) if px[x, y][3] and (hairc(px[x, y]) or L(px[x, y]) < 60)]
    xs = [x for x, _ in pts]; ys = [y for _, y in pts]
    return min(xs), min(ys), max(xs), max(ys)

heads = {n: head_layer(n) for n in HAIRS}
_, m_left, m_hood, m_hb = heads["M1"]
mw = m_hb[2] - m_hb[0] + 1
res = {"outfits": [], "heads": {}}
scales = []
info = []
for i in range(1, 10):
    im = load(f"combat_outfit_{i}")
    hb = outfit_head(im); info.append((im, hb))
    scales.append((hb[2] - hb[0] + 1) / mw)
s = sum(scales) / len(scales)

# scaled head layers in a shared frame: origin = M1 hair box top-centre
for n, (lay, left, hood, hb) in heads.items():
    dx, dy = left - m_left, hood - m_hood         # align bodies across page-7 crops
    bb = lay.getbbox(); crop = lay.crop(bb)
    sw, sh = max(1, round(crop.width * s)), max(1, round(crop.height * s))
    sm = crop.resize((sw, sh), Image.LANCZOS)
    a = sm.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    sm = sm.convert("RGB").convert("RGBA"); sm.putalpha(a)
    sm.save(os.path.join(D, f"chead_{n}.png"))
    cx0 = (m_hb[0] + m_hb[2]) / 2
    res["heads"][n] = {"x": round((bb[0] - dx - cx0) * s, 1), "y": round((bb[1] - dy - m_hb[1]) * s, 1)}

for i, (im, hb) in enumerate(info, 1):
    w, h = im.size; px = im.load()
    body = im.copy(); b = body.load()
    # remove the old head: hair, ear/neck skin and outline inside the head box
    for x in range(max(0, hb[0] - 1), min(w, hb[2] + 2)):
        for y in range(0, min(h, hb[3] + 2)):
            p = px[x, y]
            if p[3] and (hairc(p) or skin(p) or L(p) < 60 or (L(p) > 150 and max(p[:3]) - min(p[:3]) < 70)): b[x, y] = (0, 0, 0, 0)
    body.save(os.path.join(D, f"cbody_{i}.png"))
    res["outfits"].append({"w": w, "h": h, "hx": round((hb[0] + hb[2]) / 2, 1), "hy": hb[1]})
res["scale"] = round(s, 3)
json.dump(res, open(os.path.join(D, "combat.json"), "w"), indent=1)

# preview sheet
cell = 110
sheet = Image.new("RGBA", (cell * 10, cell * 9), (60, 70, 90, 255))
for i, o in enumerate(res["outfits"]):
    for j, n in enumerate(HAIRS):
        c = Image.new("RGBA", (cell, cell))
        hd = Image.open(os.path.join(D, f"chead_{n}.png"))
        ox, oy = 15, 10
        c.alpha_composite(Image.open(os.path.join(D, f"cbody_{i+1}.png")), (ox, oy))
        c.alpha_composite(hd, (int(ox + o["hx"] + res["heads"][n]["x"]), int(oy + o["hy"] + res["heads"][n]["y"])))
        sheet.alpha_composite(c, (j * cell, i * cell))
sheet.save(sys.argv[2] if len(sys.argv) > 2 else "/dev/null", "PNG") if len(sys.argv) > 2 else None
print(res["scale"], scales)
open(os.path.join(D, "combat.js"), "w").write("window.PV_COMBAT = " + json.dumps(res) + ";\nwindow.PV_PALETTE = " + open(os.path.join(D, "palette.json")).read() + ";\n")
