"""Cut the weapon sheets (art/weapons/weapon_sheet.png, weapon_sheet2.png) into icons and swing frames.

The sheets are transparent: 5 rows of 4 groups (the second: 5), each group an icon (left) and the
same weapon mid-swing with a motion trail (right). Each row band is split into its pieces.

    python3 tools/build_weapons.py   -> assets/weapons/<id>.png, <id>_swing.png
    ONLY=2 python3 tools/build_weapons.py   just the second sheet
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET1 = [
    ["dagger", "broadsword", "sabre", "katana"],
    ["hunting_knife", "switchblade", "throwing_knife", "kunai"],
    ["club", "nail_bat", "mace", "sledgehammer"],
    ["bow", "crossbow", "sling", "spear"],
    ["knuckles", "axe", "chain", "whip"],
]
# the better weapons, sold by Purrsec once the Infant Revenant is down
SHEET2 = [
    ["crusader_sword", "shrine_blade", "rapier", "shamshir", "saw_cleaver"],
    ["rondel", "bowie", "seal_kunai", "shuriken", "karambit"],
    ["bound_club", "studded_cudgel", "morning_star", "flanged_mace", "chapel_maul"],
    ["recurve", "arbalest", "slingshot", "bolas", "javelin"],
    ["gilt_knuckles", "kusarigama", "halberd", "quarterstaff", "braided_whip"],
]
SHEETS = [("weapon_sheet.png", SHEET1, False), ("weapon_sheet2.png", SHEET2, True)]


def cut_grid(name, IDS):
    """A sheet laid out on an even grid (rows of icon, swing, icon, swing...) whose pieces reach into
    the next row: every piece goes to the cell its middle sits in."""
    a = np.array(Image.open(os.path.join(ROOT, "art", "weapons", name)).convert("RGBA"))
    a[..., 3] = np.where(a[..., 3] > 40, a[..., 3], 0)  # the faint haze round each piece
    al = a[..., 3] > 0
    ch, cw = a.shape[0] / len(IDS), a.shape[1] / (2 * len(IDS[0]))
    lab, n = nd.label(nd.binary_dilation(al, iterations=2))
    lab = lab * al
    com = nd.center_of_mass(al, lab, range(1, n + 1))
    cell = {i + 1: (int(y // ch), int(x // cw)) for i, (y, x) in enumerate(com) if y == y}
    out = os.path.join(ROOT, "assets", "weapons")
    for r, ids in enumerate(IDS):
        for k, wid in enumerate(ids):
            for c, suf in ((2 * k, ""), (2 * k + 1, "_swing")):
                m = np.isin(lab, [i for i in cell if cell[i] == (r, c)])
                ys, xs = np.where(m)
                p = a.copy()
                p[..., 3] = np.where(m, p[..., 3], 0)
                Image.fromarray(p[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]).save(os.path.join(out, wid + suf + ".png"))
        print("ok", ids)


def runs(mask):
    """[start, end) runs of True."""
    out, s = [], None
    for i, v in enumerate(list(mask) + [False]):
        if v and s is None:
            s = i
        elif not v and s is not None:
            out.append((s, i))
            s = None
    return out


def cut(name, IDS):
    a = np.array(Image.open(os.path.join(ROOT, "art", "weapons", name)).convert("RGBA"))
    al = a[..., 3] > 24
    H = a.shape[0]
    # row bands: rows of the sheet with any ink, merged across small gaps
    rows = runs(al.sum(1) > 0)
    bands = []
    for s, e in rows:
        if bands and s - bands[-1][1] < 14:
            bands[-1] = (bands[-1][0], e)
        else:
            bands.append((s, e))
    bands = [b for b in bands if b[1] - b[0] > 40]
    assert len(bands) == 5, bands
    out = os.path.join(ROOT, "assets", "weapons")
    os.makedirs(out, exist_ok=True)
    for (y0, y1), ids in zip(bands, IDS):
        # blobs: the 8 (or 10) biggest connected pieces are icons and swings; small bits (trail
        # streaks, a sling's stone) join whichever big piece is nearest
        band = al[y0:y1]
        lab, n = nd.label(nd.binary_dilation(band, iterations=3))
        sizes = nd.sum(band, lab, range(1, n + 1))
        big = list(np.argsort(sizes)[::-1][:2 * len(ids)] + 1)
        boxes = {i: nd.find_objects((lab == i).astype(int))[0] for i in range(1, n + 1)}
        cx = lambda i: (boxes[i][1].start + boxes[i][1].stop) / 2
        owner = {i: i for i in big}
        for i in range(1, n + 1):
            if i not in big:
                owner[i] = min(big, key=lambda j: abs(cx(j) - cx(i)) + (0 if boxes[j][1].start - 40 < cx(i) < boxes[j][1].stop + 120 else 1e4))
        big.sort(key=cx)
        for k, wid in enumerate(ids):
            for j, suf in zip(big[2 * k: 2 * k + 2], ["", "_swing"]):
                m = np.isin(lab, [i for i in owner if owner[i] == j]) & band
                ys, xs = np.where(m)
                c = a[y0:y1].copy()
                c[..., 3] = np.where(m | (nd.binary_dilation(m, iterations=2) & (c[..., 3] > 0)), c[..., 3], 0)
                c = c[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]
                Image.fromarray(c).save(os.path.join(out, wid + suf + ".png"))
        print("ok", ids)


def main():
    only = os.environ.get("ONLY")
    for i, (name, ids, grid) in enumerate(SHEETS, 1):
        if not only or only == str(i):
            (cut_grid if grid else cut)(name, ids)


if __name__ == "__main__":
    main()
