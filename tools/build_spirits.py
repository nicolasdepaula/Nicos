"""Cut the spirit enemies: the ghosts (art/ghost_sheet.png: restless worker, wailing woman, hanged man,
child spirit) and the possessed
construction worker (art/zombie_sheet.png), and the bloated mass (art/monster_sheet.png). Three states each: standing, hit, defeated.

The ghost's smoke is part of the look: it is pale and blends into the paper, so instead of a
hard cut it gets soft transparency, its colour un-mixed from the paper behind it. The comic
"hit" bursts (bright yellow strokes) are dropped. Both are scaled to match the other enemies'
sheet size and turned to face left, toward the heroes.

    python3 tools/build_spirits.py [ids]  -> assets/enemies/{id}.png, {id}_hit.png, {id}_down.png
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "enemies")
STATES = ["", "_hit", "_down"]
# id: (sheet, paper colour, [boxes x0 y0 x1 y1 per state], scale, mirror)
SPIRITS = {
    "restless_worker": ("ghost_sheet.png", (243, 232, 222),
                        [(45, 133, 228, 366), (272, 133, 478, 366), (510, 160, 750, 366)], 0.68, True),
    # chapter 2, the house on the hill: the children's ghosts, a woman and a man
    "wailing_woman": ("ghost_sheet.png", (243, 232, 222),
                      [(810, 128, 1025, 370), (1040, 128, 1265, 370), (1265, 150, 1515, 370)], 0.68, True),
    "hanged_man": ("ghost_sheet.png", (243, 232, 222),
                   [(45, 446, 228, 680), (272, 446, 488, 680), (500, 470, 750, 680)], 0.68, True),
    "child_spirit": ("ghost_sheet.png", (243, 232, 222),
                     [(45, 754, 240, 995), (272, 754, 488, 995), (500, 790, 750, 995)], 0.48, True),
    # the cellar under the house: a teran made of the dead (art/monster_sheet.png)
    "bloated_mass": ("monster_sheet.png", (251, 236, 228),
                     [(520, 185, 710, 382), (712, 165, 870, 382), (868, 280, 1016, 382)], 0.6, True),
    "possessed_worker": ("zombie_sheet.png", (254, 254, 254),
                         [(250, 40, 690, 722), (690, 20, 1255, 722), (1200, 380, 1990, 722)], 0.245, True),
}


def cut(a, box, paper, soft, holes=0.3):
    x0, y0, x1, y1 = box
    c = a[y0:y1, x0:x1].astype(float)
    dist = np.sqrt(((c - np.array(paper)) ** 2).sum(2))
    rgb = c.astype(int)
    sat = rgb.max(2) - rgb.min(2)
    lum = rgb.mean(2)
    # burst marks: saturated orange-yellow
    burst = (sat > 90) & (rgb[..., 0] > 200) & (rgb[..., 2] < 90) & (rgb[..., 1] > 120)
    burst = nd.binary_dilation(burst, iterations=2)
    near = dist < 14
    lab, _ = nd.label(near)
    seeds = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    bg = np.isin(lab, list(seeds))
    for _ in range(2):  # the pale fringe around the outline
        halo = nd.binary_dilation(bg) & ~bg & (dist < 40) & (sat < 25)
        if not halo.any():
            break
        bg |= halo
    fg = ~bg
    # the burst strokes and anything touching them that's small
    lab, n = nd.label(fg)
    for i in range(1, n + 1):
        m = lab == i
        s = m.sum()
        if s < 30 or ((m & burst).any() and s < 3000):
            fg[m] = False
    # paper showing through gaps (between the legs, an arm and the body), below the face
    lab, n = nd.label(near & ~bg)
    H = near.shape[0]
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() >= (30 if holes else 4) and np.where(m)[0].mean() > holes * H:
            fg[m] = False
    # keep the figure: the biggest shape and whatever is close to it (not a neighbour's hand)
    lab, n = nd.label(fg)
    if n:
        sizes = nd.sum(fg, lab, range(1, n + 1))
        main = lab == (int(np.argmax(sizes)) + 1)
        close = nd.binary_dilation(main, iterations=12 if soft else 3)
        for i in range(1, n + 1):
            m = lab == i
            if not (m & close).any():
                fg[m] = False
        reach = nd.binary_dilation(main, iterations=30)
    alpha = np.where(fg, 1.0, 0.0)
    if soft:
        # the body: solid, clearly-not-paper pixels and a little around them
        solid = fg & (dist > 70)
        lab, n = nd.label(solid)
        sizes = nd.sum(solid, lab, range(1, n + 1))
        body = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 400])
        body = nd.binary_closing(body, iterations=4)
        body = nd.binary_fill_holes(body)
        body = nd.binary_dilation(body, iterations=2)
        smoke = (~body) & (sat < 40) & (lum > 110)
        # smoke over the paper: alpha from how far it is from the paper colour
        sa = np.clip(dist / 95.0, 0, 1) ** 0.8
        sa = np.where(smoke, sa, 1.0)
        alpha = np.where(fg, np.where(smoke, sa, 1.0), 0.0)
        # faint wisps the flood took with the paper
        alpha = np.where(bg & smoke & (dist > 10), np.clip(dist / 95.0, 0, 1) ** 0.8 * 0.8, alpha)
        alpha = np.where(nd.binary_dilation(burst, iterations=6) | ~reach | (dist < 10), 0.0, alpha)
        # un-mix the paper: observed = a*col + (1-a)*paper
        p = np.array(paper, float)
        a3 = np.maximum(alpha, 1e-3)[..., None]
        c = np.where(alpha[..., None] < 1, np.clip((c - (1 - a3) * p) / a3, 0, 255), c)
    rgba = np.dstack([c, alpha * 255]).astype(np.uint8)
    ys, xs = np.where(rgba[..., 3] > 6)
    return rgba[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]


def main(only=None):
    os.makedirs(OUT, exist_ok=True)
    for eid, (sheet, paper, boxes, scale, mirror) in SPIRITS.items():
        if only and eid not in only:
            continue
        a = np.array(Image.open(os.path.join(ROOT, "art", sheet)).convert("RGB"))
        for box, st in zip(boxes, STATES):
            # the monster sheet: paper shows through between tentacles all over, not just low down
            img = cut(a, box, paper, sheet == "ghost_sheet.png", 0 if sheet == "monster_sheet.png" else 0.3)
            if mirror:
                img = np.ascontiguousarray(img[:, ::-1])
            im = Image.fromarray(img, "RGBA").convert("RGBa")
            im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS).convert("RGBA")
            im.save(os.path.join(OUT, eid + st + ".png"))
            print(eid + st, im.size)


if __name__ == "__main__":
    import sys
    main(sys.argv[1:] or None)
