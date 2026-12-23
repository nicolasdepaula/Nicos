"""Cut the protagonist's and Aoife's sprites out of their reference sheets (art/hero/).

The sheet is drawn in a pixel style but not on an exact pixel grid, so the sprites are kept at
the sheet's resolution and drawn smoothly by the game ("faux pixel"). Each cut removes the
white grid background by flooding it in from the edges of the box, then peels off the pale
anti-aliased halo the background leaves around the dark outline.

    python3 tools/build_protagonist.py      -> assets/protagonist/, assets/aoife/, assets/grenkov/, assets/isabella/, assets/blanche/, assets/kaz/, assets/winnie/, assets/john/, assets/grenkov_full/, assets/blanche_full/ + manifest.js
    ONLY=outfits python3 tools/build_protagonist.py  -> assets/outfits/<principle>/ + manifest.js (the hero's oath outfits)
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from sprite_clean import clean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# name: (x0, y0, x1, y1, open_bottom) in sheet pixels. open_bottom: the art is cut off by its
# frame at the bottom (busts), so the bottom edge is not flooded.
HERO_BOXES = {
    "standard": (322, 160, 434, 430, False),
    "front": (475, 160, 586, 430, False),
    "side": (632, 160, 706, 429, False),
    "back": (746, 160, 852, 429, False),
    "punch": (877, 182, 1025, 429, False),
    "kick": (1041, 182, 1190, 427, False),
    "special": (1205, 182, 1381, 429, False),
    "item": (1392, 182, 1521, 429, False),
    "portrait": (14, 70, 276, 430, True),
}
# face close-ups, left to right: stern, soft smile, cocky grin, hurt (gritted teeth), shocked, wink
FACES = ["stern", "smile", "grin", "hurt", "shock", "happy"]
HERO_FACE_X = [(26, 166), (174, 310), (318, 455), (463, 599), (607, 754), (768, 903)]
# Sayu's sheet (art/hero/sayu_sheet.png): same idea, and its back-view combat poses are on the
# same row, so it needs no separate combat sheet. "combat (back)" is her fighting idle.
SAYU_BOXES = {
    "standard": (330, 158, 431, 438, False),
    "front": (457, 158, 556, 438, False),
    "side": (590, 158, 660, 438, False),
    "back": (706, 158, 797, 438, False),
    "c_punch": (819, 158, 965, 438, False),
    "c_kick": (976, 158, 1091, 438, False),
    "c_special": (1103, 158, 1254, 438, False),
    "c_item": (1259, 158, 1378, 438, False),
    "c_back": (1388, 158, 1530, 438, False),
    "portrait": (12, 66, 282, 432, True),
}
SAYU_FACE_X = [(20, 164), (174, 311), (317, 456), (462, 603), (608, 758), (763, 907)]
# combat sheet (art/hero/combat_sheet.png): back-view battle poses for the protagonist.
# Saved as c_<pose>; the game draws these in fights.
COMBAT_POSES = ["back", "punch", "kick", "special", "item"]
COMBAT_X = [(266, 505), (517, 761), (773, 1018), (1029, 1274), (1285, 1525)]
COMBAT_Y = {"protagonist": (101, 362)}  # Sayu's come from her own sheet
# Mr. Grenkov's sheet (art/hero/grenkov_sheet.png): same layout. His faces, left to right:
# tired, crooked grin, laughing wink, squint, shocked shout, calm (eyes closed)
GRENKOV_BOXES = {
    "standard": (322, 158, 432, 432, False),
    "front": (452, 158, 558, 432, False),
    "side": (588, 158, 668, 432, False),
    "back": (712, 158, 818, 432, False),
    "c_punch": (838, 158, 987, 432, False),
    "c_kick": (989, 158, 1123, 432, False),
    "c_special": (1125, 150, 1279, 432, False),
    "c_item": (1280, 158, 1378, 432, False),
    "c_back": (1392, 158, 1527, 432, False),
    "portrait": (10, 62, 282, 432, True),
}
GRENKOV_FACES = ["stern", "grin", "laugh", "squint", "shock", "calm"]
GRENKOV_FACE_X = [(18, 162), (168, 311), (314, 457), (459, 602), (604, 762), (764, 908)]
# Isabella's sheet (art/hero/isabella_sheet.png): Sayu's layout, sabre in its scabbard on her hip
# (drawn in, so the game adds no weapon); her punch is a sword swing. Faces, left to right:
# calm, stern, squint, angry (teeth), shocked (with a burst mark, removed), eyes closed
ISABELLA_BOXES = {
    "standard": (322, 158, 432, 438, False),
    "front": (452, 158, 556, 438, False),
    "side": (586, 158, 668, 438, False),
    "back": (704, 158, 818, 438, False),
    "c_punch": (822, 158, 997, 438, False),  # "sword (back)": her sabre swing
    "c_kick": (996, 158, 1118, 438, False),
    "c_special": (1112, 158, 1264, 438, False),
    "c_item": (1262, 158, 1388, 438, False),
    "c_back": (1388, 158, 1523, 438, False),
    "portrait": (12, 66, 282, 432, True),
}
ISABELLA_FACES = ["calm", "stern", "squint", "angry", "shock", "smile"]
ISABELLA_FACE_X = [(20, 164), (174, 311), (317, 456), (462, 603), (608, 758), (763, 907)]
# Blanche's sheet (art/hero/blanche_sheet.png): Sayu's layout. Faces, left to right: calm,
# stern, smile (teeth), gasp (open mouth), shocked (with a burst mark, removed), eyes closed happy
BLANCHE_BOXES = {
    "standard": (322, 158, 432, 438, False),
    "front": (452, 158, 560, 438, False),
    "side": (590, 158, 672, 438, False),
    "back": (704, 158, 812, 438, False),
    # her back-view combat poses (she joins the party from chapter 3)
    "c_punch": (812, 158, 984, 438, False),
    "c_kick": (962, 158, 1114, 438, False),
    "c_special": (1098, 158, 1268, 438, False),
    "c_item": (1256, 158, 1386, 438, False),
    "c_back": (1378, 158, 1532, 438, False),
    "portrait": (12, 66, 282, 436, True),
}
BLANCHE_FACES = ["calm", "stern", "smile", "gasp", "shock", "happy"]
BLANCHE_FACE_X = [(20, 163), (169, 311), (317, 460), (465, 606), (611, 758), (763, 908)]
# Kaz's sheet (art/hero/kaz_sheet.png): Sayu's layout. Faces, left to right: calm, grin,
# wink, stern, shocked shout (burst mark, removed), eyes closed smile
KAZ_BOXES = {
    "standard": (322, 158, 432, 432, False),
    "front": (452, 158, 562, 432, False),
    "side": (598, 158, 666, 432, False),
    "back": (712, 158, 820, 432, False),
    "c_punch": (828, 158, 996, 432, False),
    "c_kick": (996, 158, 1124, 432, False),
    "c_special": (1112, 158, 1280, 432, False),
    "c_item": (1280, 158, 1376, 432, False),
    "c_back": (1376, 158, 1526, 432, False),
    "portrait": (12, 62, 282, 436, True),
}
KAZ_FACES = ["calm", "grin", "wink", "stern", "shock", "smile"]
KAZ_FACE_X = [(16, 162), (165, 311), (312, 455), (457, 600), (601, 763), (763, 906)]
# Winnie Speyer's sheet (art/hero/winnie_sheet.png): the same rows, a little narrower, and her faces are
# smaller. Faces, left to right: calm, wink (grin), laugh (with a burst mark, removed), smile, shout, smug (eyes closed)
WINNIE_BOXES = {
    "standard": (316, 158, 424, 438, False),
    "front": (452, 158, 552, 438, False),
    "side": (588, 158, 668, 438, False),
    "back": (704, 158, 810, 438, False),
    "c_punch": (818, 158, 976, 438, False),
    "c_kick": (976, 158, 1106, 438, False),
    "c_special": (1106, 150, 1263, 438, False),
    "c_item": (1263, 158, 1386, 438, False),
    "c_back": (1386, 158, 1524, 438, False),
    "portrait": (10, 62, 282, 436, True),
}
WINNIE_FACES = ["calm", "wink", "laugh", "smile", "shout", "smug"]
WINNIE_FACE_X = [(10, 120), (120, 225), (225, 335), (335, 445), (445, 555), (555, 660)]
# John Bellarmine's sheet (art/hero/john_sheet.png): Winnie's layout. Faces, left to right: calm, stern, wry (the
# corner of his mouth, barely), flat, shout (burst mark, removed), eyes closed
JOHN_BOXES = {
    "standard": (306, 158, 420, 432, False),
    "front": (440, 158, 558, 432, False),
    "side": (574, 158, 668, 432, False),
    "back": (692, 158, 818, 432, False),
    "c_punch": (818, 158, 972, 432, False),
    "c_kick": (971, 158, 1103, 432, False),
    "c_special": (1099, 158, 1262, 432, False),
    "c_item": (1257, 158, 1382, 432, False),
    "c_back": (1385, 158, 1526, 432, False),
    "portrait": (12, 62, 278, 422, True),
}
JOHN_FACES = ["calm", "stern", "wry", "flat", "shout", "closed"]
JOHN_FACE_X = [(13, 122), (124, 229), (231, 337), (338, 442), (444, 549), (551, 656)]
# Mr. Grenkov and Blanche, not holding back any more (chapter 4, the last fight: grenkov_full_sheet.png, blanche_full_sheet.png). Grenkov's faces:
# stern, squint, glare, calm, shocked shout (burst mark, removed), eyes closed. Blanche's: calm, stern, smile, grin, gasp (burst mark), eyes closed happy
GRENKOV_FULL_BOXES = {
    "standard": (322, 156, 436, 434, False),
    "front": (448, 156, 566, 434, False),
    "side": (590, 156, 672, 434, False),
    "back": (706, 156, 826, 434, False),
    "c_punch": (832, 164, 987, 434, False),
    "c_kick": (984, 164, 1123, 434, False),
    "c_special": (1116, 156, 1282, 434, False),
    "c_item": (1280, 164, 1382, 434, False),
    "c_back": (1374, 164, 1528, 434, False),
    "portrait": (10, 62, 282, 438, True),
}
GRENKOV_FULL_FACES = ["stern", "squint", "glare", "calm", "shock", "closed"]
GRENKOV_FULL_FACE_X = [(16, 160), (160, 308), (308, 454), (454, 602), (602, 764), (758, 908)]
BLANCHE_FULL_BOXES = {
    "standard": (322, 156, 432, 434, False),
    "front": (452, 156, 560, 434, False),
    "side": (586, 156, 672, 434, False),
    "back": (706, 156, 816, 434, False),
    "c_punch": (822, 164, 986, 434, False),
    "c_kick": (972, 164, 1118, 434, False),
    "c_special": (1108, 156, 1278, 434, False),
    "c_item": (1275, 164, 1388, 434, False),
    "c_back": (1382, 164, 1530, 434, False),
    "portrait": (8, 62, 282, 438, True),
}
BLANCHE_FULL_FACES = ["calm", "stern", "smile", "grin", "gasp", "happy"]
BLANCHE_FULL_FACE_X = [(20, 157), (171, 306), (320, 455), (467, 601), (614, 757), (766, 904)]
CHARS = [
    ("protagonist_sheet.png", "protagonist", "DX_HERO", HERO_BOXES, HERO_FACE_X, (860, 1000)),
    ("sayu_sheet.png", "aoife", "DX_AOIFE", SAYU_BOXES, SAYU_FACE_X, (860, 1004)),
    ("grenkov_sheet.png", "grenkov", "DX_GRENKOV", GRENKOV_BOXES, GRENKOV_FACE_X, (852, 1006), GRENKOV_FACES),
    ("isabella_sheet.png", "isabella", "DX_ISABELLA", ISABELLA_BOXES, ISABELLA_FACE_X, (860, 1004), ISABELLA_FACES),
    ("blanche_sheet.png", "blanche", "DX_BLANCHE", BLANCHE_BOXES, BLANCHE_FACE_X, (860, 1004), BLANCHE_FACES),
    ("kaz_sheet.png", "kaz", "DX_KAZ", KAZ_BOXES, KAZ_FACE_X, (852, 1008), KAZ_FACES),
    ("winnie_sheet.png", "winnie", "DX_WINNIE", WINNIE_BOXES, WINNIE_FACE_X, (860, 1004), WINNIE_FACES),
    ("john_sheet.png", "john", "DX_JOHN", JOHN_BOXES, JOHN_FACE_X, (860, 1004), JOHN_FACES),
    ("grenkov_full_sheet.png", "grenkov_full", "DX_GRENKOV_FULL", GRENKOV_FULL_BOXES, GRENKOV_FULL_FACE_X, (854, 1006), GRENKOV_FULL_FACES),
    ("blanche_full_sheet.png", "blanche_full", "DX_BLANCHE_FULL", BLANCHE_FULL_BOXES, BLANCHE_FULL_FACE_X, (868, 1004), BLANCHE_FULL_FACES),
]


def drop_marks(img, left=False):
    """Remove a comic "burst" mark (bright orange-yellow strokes) from a face's top-right corner
    (left: its top-left corner, where the end of a neighbour's mark pokes in)."""
    rgb = img[..., :3].astype(int)
    sat = rgb.max(2) - rgb.min(2)
    h, w = img.shape[:2]
    m = (img[..., 3] > 0) & (sat > 90) & (rgb[..., 0] > 200) & (rgb[..., 2] < 90)
    if left:
        m[:, int(w * 0.25):] = False
    else:
        m[:, : int(w * 0.75)] = False
    m[int(h * 0.3):] = False
    m = nd.binary_dilation(m, iterations=2) & (img[..., 3] > 0)
    lab, n = nd.label(img[..., 3] > 0)
    out = img.copy()
    for i in range(1, n + 1):
        c = lab == i
        if (c & m).any() and c.sum() < 2000:
            out[c, 3] = 0
    ys, xs = np.where(out[..., 3] > 0)
    return out[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]


def drop_strays(img, near=2):
    """Kaz's poses overlap their neighbours' boxes: drop small bits of the next pose at the sides."""
    lab, n = nd.label(img[..., 3] > 0)
    if n < 2:
        return img
    sizes = nd.sum(np.ones(lab.shape), lab, range(1, n + 1))
    big = sizes.max()
    out = img.copy()
    w = img.shape[1]
    for i, sz in enumerate(sizes, 1):
        ys, xs = np.where(lab == i)
        if sz < big and sz < 0.15 * big and (xs.min() <= near or xs.max() >= w - 1 - near):
            out[lab == i, 3] = 0
    ys, xs = np.where(out[..., 3] > 0)
    return out[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]


def fill_collar(img, src, at, y0, y1):
    """John's clerical collar is as white as the paper, so it gets holes: put back what is closed in between y0 and y1
    (shares of the height). src: the box he was cut from; at: where the sprite sits in it."""
    clear = img[..., 3] == 0
    lab, n = nd.label(clear)
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist())
    h, w = clear.shape
    out = img.copy()
    for i in set(range(1, n + 1)) - edge:
        m = lab == i
        cy = np.where(m)[0].mean() / h
        if y0 <= cy <= y1:
            out[m, :3] = src[at[1]: at[1] + h, at[0]: at[0] + w][m]
            out[m, 3] = 255
    return out


def cut(a, x0, y0, x1, y1, open_bottom, close_up=False, keep_face=None, side_seeds=1.0):
    c = a[y0:y1, x0:x1].astype(int)
    lum = c.mean(2)
    sat = c.max(2) - c.min(2)
    paper = (lum > 150) & (sat < 30)
    lab, _ = nd.label(paper)
    sy = int(lab.shape[0] * side_seeds)  # a bust whose pale coat runs into the frame: flood its sides from the top part only
    edges = [lab[0], lab[:sy, 0], lab[:sy, -1]] + ([] if open_bottom else [lab[-1]])
    seeds = set(np.concatenate(edges).tolist()) - {0}
    bg = np.isin(lab, list(seeds))
    # halo: pale greys left between the paper and the outline
    for _ in range(3):
        halo = nd.binary_dilation(bg) & ~bg & (lum > 95) & (sat < 30)
        if not halo.any():
            break
        bg |= halo
    # anything left floating (grid specks, frame corners) smaller than a few pixels
    fg = ~bg
    lab, n = nd.label(fg)
    if n:
        sizes = nd.sum(fg, lab, range(1, n + 1))
        for i, s in enumerate(sizes, 1):
            ys, xs = np.where(lab == i)
            thin = min(np.ptp(ys), np.ptp(xs)) <= 2  # a panel border caught at the edge of the box
            if s < 40 or thin:
                fg[lab == i] = False
    opts = {'keep_box': (0.38, 0.72, 0.38, 0.62)} if close_up else {}
    if keep_face:  # a face whose teeth and eye whites sit in this box, and no earring fix
        opts = {'keep_box': keep_face, 'earring': False}
    rgba = clean(np.dstack([c, np.where(fg, 255, 0)]).astype(np.uint8), **opts)
    fg = rgba[..., 3] > 0
    ys, xs = np.where(fg)
    return rgba[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1], (int(xs.min()), int(ys.min()))


# the hero's oath outfits (art/hero/outfit_<principle>.png): Sayu's layout, with his back-view combat
# poses on the same row, so no combat sheet. Their faces sit in a narrower row than his first sheet's:
# six equal cells between the panel's edges (found per sheet below)
OUTFITS = ["kratos", "metanoia", "harmonia", "genesis", "gnosis", "apeiron"]
OUTFIT_BOXES = {
    "standard": (312, 158, 434, 434, False),
    "front": (446, 158, 562, 434, False),
    "side": (578, 158, 672, 434, False),
    "back": (692, 158, 810, 434, False),
    "c_punch": (812, 170, 962, 434, False),
    "c_kick": (962, 170, 1096, 434, False),
    "c_special": (1096, 158, 1254, 434, False),
    "c_item": (1254, 170, 1378, 434, False),
    "c_back": (1378, 170, 1528, 434, False),
    "portrait": (12, 62, 282, 436, True),
}


def face_cells(a):
    """The six face close-ups: equal cells between the first and last paper gap of the face panel."""
    c = a[850:1010, 5:700].astype(int)
    paper = ((c.mean(2) > 200) & ((c.max(2) - c.min(2)) < 25)).mean(0) > 0.85
    xs = np.where(paper)[0] + 5
    left = xs[xs < 60].max() + 1
    right = xs[(xs > 600)].min()
    w = (right - left) / 6
    return [(int(left + i * w), int(left + (i + 1) * w)) for i in range(6)]


def outfits():
    out_all = {}
    for pr in OUTFITS:
        a = np.array(Image.open(os.path.join(ROOT, "art", "hero", f"outfit_{pr}.png")).convert("RGB"))
        out = os.path.join(ROOT, "assets", "outfits", pr)
        os.makedirs(out, exist_ok=True)
        man = {}
        for name, (x0, y0, x1, y1, ob) in OUTFIT_BOXES.items():
            img, _ = cut(a, x0, y0, x1, y1, ob, keep_face=(0.3, 0.88, 0.3, 1.0) if name == "portrait" else None)  # the portrait: keep its eye whites
            if name != "portrait":
                img = drop_strays(img)
            Image.fromarray(img).save(os.path.join(out, name + ".png"))
            man[name] = [img.shape[1], img.shape[0]]
        for name, (x0, x1) in zip(FACES, face_cells(a)):
            img, _ = cut(a, x0, 862, x1, 1002, True, False, (0.35, 0.95, 0.3, 0.85))
            img = drop_strays(img)
            if name == "shock":
                img = drop_marks(img)
            if (folder, name) == ("winnie", "smile"):  # the end of the laugh's burst mark
                img = drop_marks(img, left=True)
            Image.fromarray(img).save(os.path.join(out, "face_" + name + ".png"))
            man["face_" + name] = [img.shape[1], img.shape[0]]
        out_all[pr] = man
        print("ok outfit", pr, len(man), "sprites")
    with open(os.path.join(ROOT, "assets", "outfits", "manifest.js"), "w") as f:
        f.write("// generated by tools/build_protagonist.py: the hero's oath outfits, one per principle\nwindow.DX_OUTFITS = " + json.dumps(out_all) + ";\n")


def main():
    only = os.environ.get("ONLY")  # rebuild one character: ONLY=kaz, or ONLY=outfits
    if only == "outfits":
        return outfits()
    for sheet, folder, var, boxes, face_x, face_y, *names in CHARS:
        if only and folder != only:
            continue
        faces = names[0] if names else FACES
        a = np.array(Image.open(os.path.join(ROOT, "art", "hero", sheet)).convert("RGB"))
        out = os.path.join(ROOT, "assets", folder)
        os.makedirs(out, exist_ok=True)
        man = {"sprites": {}}
        for name, (x0, y0, x1, y1, ob) in boxes.items():
            # Isabella's portrait: keep its whites (eye shine, shirt collar)
            keep = (0.3, 0.88, 0.3, 1.0) if (folder, name) == ("isabella", "portrait") else None
            if (folder, name) == ("blanche_full", "portrait"):  # her eye whites
                keep = (0.45, 0.9, 0.2, 0.45)
            if folder == "blanche":  # her white lab coat: keep its flat whites, everywhere
                keep = (0, 1, 0, 1)
            img, at = cut(a, x0, y0, x1, y1, ob, keep_face=keep, side_seeds=0.6 if (folder, name) == ("blanche", "portrait") else 1.0)
            if folder == "john" and name in ("standard", "front", "side", "portrait"):
                img = fill_collar(img, a[y0:y1, x0:x1], at, *((0.6, 0.9) if name == "portrait" else (0.14, 0.24)))
            if folder.endswith("_full"):
                img = drop_strays(img, 14)
            if (folder in ("kaz", "blanche") and name.startswith("c_")) or (folder == "john" and name != "portrait"):
                img = drop_strays(img)
            Image.fromarray(img).save(os.path.join(out, name + ".png"))
            man["sprites"][name] = [img.shape[1], img.shape[0]]
        for name, (x0, x1) in zip(faces, face_x):
            img, at = cut(a, x0, face_y[0], x1, face_y[1], True, folder in ("aoife", "isabella", "blanche", "blanche_full"), (0.35, 0.95, 0.3, 0.85) if folder in ("grenkov", "kaz", "grenkov_full") else (0.4, 0.86, 0.2, 0.85) if folder == "blanche_full" else None)
            if folder.endswith("_full"):  # an edge of the face next door
                img = drop_strays(img, 6)
            if folder == "john":
                img = fill_collar(img, a[face_y[0]: face_y[1], x0:x1], at, 0.7, 1)
            if (folder in ("isabella", "blanche", "kaz") and name == "shock") or (folder, name) in (("winnie", "laugh"), ("john", "shout"), ("grenkov_full", "shock"), ("blanche_full", "gasp")):
                img = drop_marks(img)
            if (folder, name) in (("winnie", "smile"), ("john", "closed"), ("grenkov_full", "closed"), ("blanche_full", "happy")):  # the end of the laugh's (or the shout's) burst mark
                img = drop_marks(img, left=True)
            Image.fromarray(img).save(os.path.join(out, "face_" + name + ".png"))
            man["sprites"]["face_" + name] = [img.shape[1], img.shape[0]]
        cs = np.array(Image.open(os.path.join(ROOT, "art", "hero", "combat_sheet.png")).convert("RGB"))
        y0, y1 = COMBAT_Y.get(folder, (0, 0))
        for name, (x0, x1) in (zip(COMBAT_POSES, COMBAT_X) if folder in COMBAT_Y else []):
            img, _ = cut(cs, x0, y0, x1, y1, False)
            Image.fromarray(img).save(os.path.join(out, "c_" + name + ".png"))
            man["sprites"]["c_" + name] = [img.shape[1], img.shape[0]]
        with open(os.path.join(out, "manifest.js"), "w") as f:
            f.write(f"// generated by tools/build_protagonist.py\nwindow.{var} = " + json.dumps(man) + ";\n")
        print("ok", folder, len(man["sprites"]), "sprites")
    if not only:
        outfits()


if __name__ == "__main__":
    main()
