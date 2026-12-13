"""Slice the player-character art out of the character reference PDF pages.

Usage: python3 -I tools/extract_hero.py <dir with p-000.png..p-008.png> <outdir>
(`pdfimages -png Super_Random_Character_Reference.pdf p`)
Boxes are in source-image pixels (each page image is ~416x420).
"""
import json, os, sys
from collections import deque
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
page = lambda n: Image.open(os.path.join(src, f"p-00{n-1}.png")).convert("RGB")

def cut(img, box, pad=2, keep_bg=False):
    x0, y0, x1, y1 = box
    cell = img.crop((x0 - pad, y0 - pad, x1 + pad + 1, y1 + pad + 1))
    if keep_bg:
        return cell.convert("RGBA")
    w, h = cell.size; px = cell.load()
    loose = lambda p: min(p) > 150 and max(p) - min(p) < 70
    bg = [[False] * h for _ in range(w)]
    q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while q:
        x, y = q.popleft()
        if 0 <= x < w and 0 <= y < h and not bg[x][y] and loose(px[x, y]):
            bg[x][y] = True
            q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # enclosed paper pockets (between legs / arms)
    hole = lambda p: min(p) > 228 and max(p) - min(p) < 50
    seen = [[False] * h for _ in range(w)]
    for sx in range(w):
        for sy in range(h):
            if bg[sx][sy] or seen[sx][sy] or not hole(px[sx, sy]):
                continue
            comp, st = [], [(sx, sy)]
            while st:
                x, y = st.pop()
                if 0 <= x < w and 0 <= y < h and not seen[x][y] and not bg[x][y] and hole(px[x, y]):
                    seen[x][y] = True; comp.append((x, y))
                    st.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            if len(comp) >= 5:
                for x, y in comp: bg[x][y] = True
    # paper pockets near the feet (between legs) that the edge fill could not reach
    seen2 = [[False] * h for _ in range(w)]
    pale = lambda p: min(p) > 205 and max(p) - min(p) < 55
    for sx in range(w):
        for sy in range(int(h * 0.6), h):
            if bg[sx][sy] or seen2[sx][sy] or not pale(px[sx, sy]):
                continue
            comp, st = [], [(sx, sy)]
            while st:
                x, y = st.pop()
                if 0 <= x < w and 0 <= y < h and not seen2[x][y] and not bg[x][y] and pale(px[x, y]):
                    seen2[x][y] = True; comp.append((x, y))
                    st.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            if len(comp) >= 6 and sum(y for _, y in comp) / len(comp) > h * 0.72:
                for x, y in comp: bg[x][y] = True
    # keep the main figure: largest blob plus blobs touching its box (drops labels / specks)
    lab = [[-1] * h for _ in range(w)]; blobs = []
    for sx in range(w):
        for sy in range(h):
            if bg[sx][sy] or lab[sx][sy] >= 0: continue
            k = len(blobs); st = [(sx, sy)]; pts = []
            while st:
                x, y = st.pop()
                if 0 <= x < w and 0 <= y < h and not bg[x][y] and lab[x][y] < 0:
                    lab[x][y] = k; pts.append((x, y))
                    st.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1), (x + 1, y + 1), (x - 1, y - 1), (x + 1, y - 1), (x - 1, y + 1)))
            blobs.append(pts)
    if blobs:
        main = max(blobs, key=len)
        bx0 = min(x for x, _ in main); bx1 = max(x for x, _ in main); by0 = min(y for _, y in main); by1 = max(y for _, y in main)
        for pts in blobs:
            if pts is main: continue
            inside = sum(1 for x, y in pts if bx0 <= x <= bx1 and by0 <= y <= by1)
            if len(pts) < 12 or inside < len(pts) * 0.8:
                for x, y in pts: bg[x][y] = True
    res = Image.new("RGBA", (w, h)); rp = res.load()
    for x in range(w):
        for y in range(h):
            rp[x, y] = (0, 0, 0, 0) if bg[x][y] else px[x, y] + (255,)
    return res.crop(res.getbbox())

def feature(img, box):
    """eye / mouth tiles: make the peach tile background transparent"""
    t = cut(img, box, pad=0, keep_bg=True); px = t.load(); w, h = t.size
    ref = [px[1, 1], px[w - 2, 1], px[1, h - 2], px[w - 2, h - 2]]
    base = tuple(sum(c[i] for c in ref) // 4 for i in range(3))
    for x in range(w):
        for y in range(h):
            r, g, b, a = px[x, y]
            d = abs(r - base[0]) + abs(g - base[1]) + abs(b - base[2])
            lum = (r + g + b) / 3
            if d < 70 and lum > 140: px[x, y] = (0, 0, 0, 0)
            elif x in (0, w - 1) or y in (0, h - 1): px[x, y] = (0, 0, 0, 0)
    return t.crop(t.getbbox() or (0, 0, w, h))

def save(img, name):
    img.save(os.path.join(out, name + ".png"))

p1, p2 = page(1), page(2)
rows = {"1": (86, 148), "2": (155, 219), "3": (227, 293)}
cols = {"M": [(60, 95), (102, 137), (144, 161), (169, 200)], "F": [(257, 291), (298, 328), (335, 353), (361, 393)]}
views = ["default", "front", "side", "back"]
for g in "MF":
    for r, (ya, yb) in rows.items():
        for v, (xa, xb) in zip(views, cols[g]):
            save(cut(p1, (xa, ya, xb, yb)), f"body_{g}{r}_{v}")

hair = {"M": (70, 125, [(17, 66), (77, 125), (137, 185), (196, 246), (254, 303)]),
        "F": (187, 241, [(12, 71), (84, 130), (143, 188), (196, 248), (259, 306)])}
for g, (ya, yb, xs) in hair.items():
    for i, (xa, xb) in enumerate(xs):
        save(cut(p2, (xa, ya, xb, yb)), f"hair_{g}{i+1}")

feat_x = {"M": [(16, 43), (51, 78), (86, 112), (120, 147)], "F": [(171, 198), (205, 231), (239, 265), (273, 299)]}
for g, xs in feat_x.items():
    for i, (xa, xb) in enumerate(xs):
        save(feature(p2, (xa + 1, 311, xb - 1, 326)), f"eyes_{g}{i+1}")
        save(feature(p2, (xa + 1, 379, xb - 1, 387)), f"mouth_{g}{i+1}")

outfits = {
    3: {"M": [(68, 69, 117, 169), (68, 177, 118, 277), (68, 285, 118, 390)], "F": [(241, 71, 289, 169), (237, 178, 288, 277), (238, 287, 289, 390)]},
    4: {"M": [(66, 78, 113, 177), (68, 185, 116, 285), (68, 295, 116, 395)], "F": [(245, 81, 292, 177), (243, 186, 293, 285), (244, 295, 294, 395)]},
    5: {"M": [(72, 78, 121, 177), (74, 186, 122, 285), (76, 294, 127, 390)], "F": [(240, 79, 290, 177), (241, 188, 290, 285), (234, 295, 298, 393)]},
}
for pg, d in outfits.items():
    img = page(pg)
    for g, boxes in d.items():
        for i, b in enumerate(boxes):
            save(cut(img, b), f"outfit_{g}{(pg - 3) * 3 + i + 1}")

p6, p7, p8 = page(6), page(7), page(8)
for i, b in enumerate([(19, 93, 75, 186), (87, 92, 142, 186), (154, 93, 207, 186), (222, 92, 268, 186), (284, 94, 331, 186), (345, 93, 395, 186)]):
    save(cut(p6, b), f"combat_body_{'MMMFFF'[i]}{i % 3 + 1}")
for g, (ya, yb, xs) in {"M": (86, 175, [(22, 89), (99, 164), (173, 238), (249, 315), (323, 387)]), "F": (260, 352, [(23, 92), (102, 168), (179, 243), (250, 317), (324, 389)])}.items():
    for i, (xa, xb) in enumerate(xs):
        save(cut(p7, (xa, ya, xb, yb)), f"combat_hair_{g}{i+1}")
for i, b in enumerate([(41, 54, 112, 133), (167, 53, 238, 133), (293, 53, 364, 133), (36, 166, 109, 245), (172, 166, 233, 245), (303, 166, 368, 245), (35, 279, 110, 371), (164, 279, 238, 371), (284, 280, 379, 371)]):
    save(cut(p8, b), f"combat_outfit_{i+1}")

# palettes sampled from the swatches (3x3 average)
def sample(img, x, y):
    ps = [img.getpixel((x + dx, y + dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
    return "#%02x%02x%02x" % tuple(sum(p[i] for p in ps) // 9 for i in range(3))
pal = {
    "skin": [sample(p1, x, 364) for x in (49, 89, 129, 170, 210)],
    "hair": [sample(p2, 343, y) for y in (107, 130, 152, 174, 197)],
    "eye": [sample(p2, 338, y) for y in (322, 339, 356, 373, 390)],
}
json.dump(pal, open(os.path.join(out, "palette.json"), "w"), indent=1)
print(pal)
