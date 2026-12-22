"""Cut an enemy's new, finer sheet (art/enemies/<nn>_<id>.png: a portrait, then standing, hit and defeated
on white cards) into the game's sprites, and their portrait for the dialogue.

These sheets are drawn about three times finer than art/enemy_sheet.png. The sprites are kept at the
sheet's own resolution and drawn smoothly: assets/enemies/hd.js gives each one's .res (sheet pixels per
art pixel), worked out so the figure stands as tall in the game as HEIGHT says (in the old sheet's
pixels, which the game draws at 2.3 per art pixel). The small "hit" burst marks and the floor shadows
are dropped; sprites are mirrored to face left, toward the heroes, like the rest.

    python3 tools/build_enemies_hd.py   -> assets/enemies/{id}.png, {id}_hit.png, {id}_down.png,
                                           {id}_portrait.jpg, and assets/enemies/hd.js
"""
import glob
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from sprite_clean import clean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "enemies")
ERES = 2.3  # js/art.js: the old sheet's pixels per art pixel
# how tall each one stands in the game, in the old sheet's pixels (their old sprites' heights; the
# boss enforcer, the prologue's big possessed thug: as tall as they are, and twice as wide)
HEIGHT = {"street_thug": 151, "gang_member": 154, "boss_enforcer": 155,
          "witch_velvet": 156, "witch_lace": 142, "witch_leather": 150, "witch_goth": 146, "witch_fang": 152,
          "infant_revenant": 104, "stitched_girl": 134, "showman": 151, "lady": 146, "patriarch": 178}
# sheets whose floor shadow is darker than the rest's, or lies under the figure: any flat grey patch near the ground goes
SHADOW = {"showman", "patriarch"}
CARDS = [(596, 963), (984, 1350), (1371, 1739)]  # standing, hit, defeated: the white cards' insides
CARD_Y = (293, 825)
PORTRAIT = (44, 242, 553, 818)  # inside the portrait's frame
STATES = ["", "_hit", "_down"]
# sheets laid out differently (the witches, chapter 3): where each part is, (x0, y0, x1, y1). On a sheet
# with no frame round the portrait (cut: True) the portrait is a figure on white too: cut out, and set on
# a dark backdrop like the framed ones
LAYOUT = {
    "witch_velvet": {"cut": True, "portrait": (0, 0, 580, 724), "cards": [(640, 0, 1030, 724), (1060, 0, 1540, 724), (1540, 300, 2172, 724)]},
    "witch_lace": {"cut": True, "portrait": (0, 0, 600, 724), "cards": [(660, 0, 1010, 724), (1100, 0, 1580, 724), (1540, 350, 2172, 724)]},
    "witch_leather": {"cut": True, "portrait": (0, 0, 700, 724), "cards": [(720, 0, 1030, 724), (1100, 0, 1580, 724), (1560, 350, 2172, 724)]},
    "witch_goth": {"portrait": (42, 172, 508, 680), "cards": [(560, 210, 1050, 690), (1100, 210, 1600, 690), (1640, 210, 2130, 690)]},
    "witch_fang": {"portrait": (40, 120, 552, 686), "cards": [(610, 160, 1040, 690), (1080, 160, 1590, 690), (1620, 160, 2140, 690)]},
    # a ghost (ghost: True, cut by ghost() below): no portrait on the sheet, so one is cropped from a story
    # scene (scene: art/scenes/<file>, and the box)
    "infant_revenant": {"ghost": True, "scene": ("revenant.png", (600, 140, 1120, 660)), "cards": [(110, 212, 705, 695), (725, 212, 1320, 695), (1340, 212, 2125, 698)]},
    # a sheet with real transparency (alpha: True, cut by alpha() below), and two more poses (more: crouching, staggering)
    "stitched_girl": {"alpha": True, "portrait": (0, 0, 484, 681), "cards": [(505, 40, 775, 680), (1140, 80, 1400, 680), (1730, 440, 2172, 680)],
                      "more": {"_crouch": (780, 250, 1132, 684), "_stagger": (1424, 120, 1770, 682)}},
    # the people of the end of act 1: each sheet has several poses on a card, and the box takes one of them
    "showman": {"portrait": (40, 212, 390, 680), "cards": [(428, 262, 586, 690), (1330, 262, 1600, 690), (1625, 380, 1926, 690)]},
    # transparent, but with a pale glow round the figures (floor: a higher threshold keeps it off them); her portrait is framed
    "lady": {"alpha": True, "floor": 170, "framed": True, "portrait": (44, 212, 418, 680), "cards": [(458, 280, 645, 660), (1366, 280, 1606, 660), (1634, 400, 1846, 660)]},
    # both: beaten, his axe lies apart from him, and stays
    "patriarch": {"both": True, "portrait": (32, 214, 392, 686), "cards": [(421, 262, 578, 655), (1358, 262, 1616, 655), (1838, 440, 2150, 680)]},
}
BACKDROP = (58, 42, 44)  # behind a cut-out portrait: the framed portraits' dark sepia


def figure(c, mirror=True, pieces=1):
    """The one figure on a white card, as RGBA, mirrored to face left."""
    c = c.astype(int)
    lum, sat = c.mean(2), c.max(2) - c.min(2)
    paper = (lum > 165) & (sat < 35)  # the card, and the grey floor shadow
    lab, n = nd.label(paper)
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    bg = np.isin(lab, list(edge))
    for i in range(1, n + 1):  # enclosed pockets of card (between an arm and the body)
        if i in edge:
            continue
        m = lab == i
        if m.sum() >= 12 and sat[m].mean() < 4 and (lum[m] > 245).mean() > 0.5:
            bg |= m
    for _ in range(3):  # pale halo between the card and the outline
        halo = nd.binary_dilation(bg) & ~bg & (lum > 95) & (sat < 30)
        if not halo.any():
            break
        bg |= halo
    fg = ~bg
    low = int(fg.shape[0] * 0.9)  # a grey floor shadow under the boots (the boots themselves are dark)
    fg[low:] &= ~((sat[low:] < 14) & (lum[low:] > 105))
    lab, n = nd.label(fg)
    sizes = nd.sum(fg, lab, range(1, n + 1))
    big = [int(i) + 1 for i in np.argsort(sizes)[::-1][:pieces]]  # the figure; the burst marks are small and apart
    m = np.isin(lab, big)
    ys, xs = np.where(m)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    m = m[sl]
    rgba = np.dstack([c[sl], np.where(m, 255, 0)]).astype(np.uint8)
    return clean(np.ascontiguousarray(rgba[:, ::-1] if mirror else rgba))


def ghost(c, shadow=True, tol=34):
    """A ghost on its card, as RGBA, mirrored to face left. Its smoke is nearly the card's colour and drifts
    apart from the body, so: the card is flooded from the edges with a tight tolerance, and every sizeable
    piece is kept (not just the biggest). The hit burst goes; so does the floor shadow when shadow is set
    (not for the defeated pose, where it reads as the ground)."""
    c = c.astype(int)
    paper = np.array([242, 231, 221])
    dist = np.abs(c - paper).sum(2)
    lab, n = nd.label(dist < tol)
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    bg = np.isin(lab, list(edge))
    for _ in range(2):  # the pale fringe
        bg |= nd.binary_dilation(bg) & ~bg & (dist < tol * 2)
    fg = ~bg
    lum, sat = c.mean(2), c.max(2) - c.min(2)
    yel = (c[..., 0] > 190) & (c[..., 1] > 140) & (c[..., 2] < 110)  # the hit burst, and its outline
    fg &= ~(nd.binary_dilation(yel, iterations=4) & (yel | (lum < 120)))
    dark = fg & (lum < 140) & (sat < 45)
    H = fg.shape[0]
    for y in (range(int(H * 0.75), H) if shadow else []):  # the floor shadow: bottom rows that are mostly shadow
        if fg[y].sum() and dark[y].sum() > 0.55 * fg[y].sum():
            fg[y] &= ~dark[y]
            for yy in range(max(0, y - 4), y):  # its pale top edge: nothing above it
                fg[yy] &= fg[max(0, yy - 5)]
    fg = nd.binary_opening(fg, iterations=1) | (fg & ~dark)
    lab, n = nd.label(fg)
    keep = np.zeros_like(fg)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        m = lab[sl] == i
        if m.sum() < 250 or sl[0].stop - sl[0].start < 8:
            continue
        keep[sl] |= m
    ys, xs = np.where(keep)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    rgba = np.dstack([c[sl], np.where(keep[sl], 255, 0)]).astype(np.uint8)
    return clean(np.ascontiguousarray(rgba[:, ::-1]))


def alpha(c, mirror=True, floor=40):
    """The biggest piece of a sheet that is already transparent (the hit burst and stray specks are apart from it)."""
    lab, n = nd.label(c[..., 3] > floor)
    big = int(np.argmax(nd.sum(c[..., 3] > floor, lab, range(1, n + 1)))) + 1
    m = nd.binary_dilation(lab == big) & ((lab == big) | (lab == 0))  # and its soft edge
    ys, xs = np.where(m)
    if floor > 40:  # the shadow on the floor is a little see-through; the figure isn't
        low = ys.max() - (ys.max() - ys.min()) // 8
        m[low:] &= c[low:, :, 3] > 243
        lab, n = nd.label(m)
        m = lab == int(np.argmax(nd.sum(m, lab, range(1, n + 1)))) + 1
        ys, xs = np.where(m)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    rgba = np.dstack([c[sl][..., :3], np.where(m[sl], c[sl][..., 3], 0)]).astype(np.uint8)
    return clean(np.ascontiguousarray(rgba[:, ::-1] if mirror else rgba))


def unshadow(f):
    c = f[..., :3].astype(int)
    grey = (f[..., 3] > 0) & (c.max(2) - c.min(2) < 18) & (c.mean(2) > 75) & (c.mean(2) < 172)  # (white hands stay)
    lab, n = nd.label(grey)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        m = lab[sl] == i
        if sl[0].start > f.shape[0] * (0.66 if f.shape[0] < 300 else 0.93) and m.sum() > 12:
            f[sl][m] = 0


def main():
    hd = json.loads(open(os.path.join(OUT, "hd.js")).read().split(" = ", 1)[1].rstrip().rstrip(";")) if os.path.exists(os.path.join(OUT, "hd.js")) else {}
    only = os.environ.get("ONLY")  # ONLY=witch_goth,witch_fang: just these (the rest are already packed)
    for path in sorted(glob.glob(os.path.join(ROOT, "art", "enemies", "*.png"))):
        eid = os.path.splitext(os.path.basename(path))[0].split("_", 1)[1]
        if only and eid not in only.split(","):
            continue
        lay, out = LAYOUT.get(eid), OUT
        im = Image.open(path).convert("RGBA" if lay and lay.get("alpha") else "RGB")
        a = np.array(im)
        boxes = lay["cards"] if lay else [(x0, CARD_Y[0], x1, CARD_Y[1]) for x0, x1 in CARDS]
        if lay and lay.get("alpha"):
            figs = [alpha(a[y0:y1, x0:x1], floor=lay.get("floor", 40)) for x0, y0, x1, y1 in boxes]
            for st, (x0, y0, x1, y1) in lay.get("more", {}).items():
                Image.fromarray(alpha(a[y0:y1, x0:x1])).save(os.path.join(out, eid + st + ".png"), optimize=True)
        elif lay and lay.get("ghost"):
            figs = [ghost(a[y0:y1, x0:x1], shadow=k < 2) for k, (x0, y0, x1, y1) in enumerate(boxes)]
        else:
            figs = [figure(a[y0:y1, x0:x1], pieces=2 if k == 2 and lay and lay.get("both") else 1) for k, (x0, y0, x1, y1) in enumerate(boxes)]
        for f, st in zip(figs, STATES):
            if eid in SHADOW:
                unshadow(f)
            Image.fromarray(f).save(os.path.join(out, eid + st + ".png"), optimize=True)
        res = round(figs[0].shape[0] / (HEIGHT[eid] / ERES), 3)
        hd[eid] = res
        if lay and lay.get("scene"):
            name, box = lay["scene"]
            por = Image.open(os.path.join(ROOT, "art", "scenes", name)).convert("RGB").crop(box)
        elif lay and (lay.get("cut") or lay.get("alpha")) and not lay.get("framed"):
            x0, y0, x1, y1 = lay["portrait"]
            f = Image.fromarray((alpha if lay.get("alpha") else figure)(a[y0:y1, x0:x1], mirror=False))
            por = Image.new("RGB", (x1 - x0, y1 - y0), BACKDROP)
            por.paste(f, (0, (y1 - y0) - f.height), f)  # the bust sits on the bottom edge
        else:
            por = im.crop(lay["portrait"] if lay else PORTRAIT).convert("RGB")
        por.thumbnail((420, 420), Image.LANCZOS)
        por.save(os.path.join(out, eid + "_portrait.jpg"), quality=88, optimize=True)
        print(eid, "standing", figs[0].shape[1], "x", figs[0].shape[0], "res", res)
    with open(os.path.join(OUT, "hd.js"), "w") as f:
        f.write("// enemies drawn from the finer sheets (art/enemies, by tools/build_enemies_hd.py): sheet pixels per art pixel.\n")
        f.write("// Each also has a painted portrait, <id>_portrait.jpg, for when they speak\n")
        f.write("window.DX_ENEMY_HD = " + json.dumps(hd) + ";\n")


if __name__ == "__main__":
    main()
