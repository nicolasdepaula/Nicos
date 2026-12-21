"""Cut the spirit enemies: the ghosts (art/ghost_sheet.png: restless worker, wailing woman, hanged man,
child spirit) and the possessed
construction worker (art/zombie_sheet.png), and the bloated mass (art/monster_sheet.png). Three states each: standing, hit, defeated.

The ghosts have their own cut (cut_ghost). Their skin is nearly the colour of the paper, so nothing inside the
outline is taken for paper unless GAPS names it. Their smoke is pale too: it gets soft transparency, its colour
un-mixed from the paper behind it, and so does the outline's edge. The drawn floor shadow goes (the game has its own).
The comic "hit" bursts (bright yellow strokes) are dropped. The others are scaled to match the other enemies' sheet
size; the ghosts keep the sheet's own size (js/art.js: GHOST_RES). All are turned to face left, toward the heroes.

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
                        [(45, 133, 228, 366), (272, 133, 478, 366), (510, 160, 750, 366)], 1.0, True),
    # chapter 2, the house on the hill: the children's ghosts, a woman and a man
    "wailing_woman": ("ghost_sheet.png", (243, 232, 222),
                      [(810, 131, 1025, 370), (1040, 131, 1265, 370), (1265, 150, 1515, 370)], 1.0, True),
    "hanged_man": ("ghost_sheet.png", (243, 232, 222),
                   [(45, 446, 228, 680), (272, 446, 488, 680), (500, 470, 750, 680)], 1.0, True),
    "child_spirit": ("ghost_sheet.png", (243, 232, 222),
                     [(45, 754, 240, 995), (272, 754, 488, 995), (500, 790, 750, 995)], 1.0, True),
    # the cellar under the house: a teran made of the dead (art/monster_sheet.png)
    "bloated_mass": ("monster_sheet.png", (251, 236, 228),
                     [(520, 185, 710, 382), (712, 165, 870, 382), (868, 280, 1016, 382)], 0.6, True),
    "possessed_worker": ("zombie_sheet.png", (254, 254, 254),
                         [(250, 40, 690, 722), (690, 20, 1255, 722), (1200, 380, 1990, 722)], 0.245, True),
}


# the ghosts: where paper shows through between the limbs, the hair or the smoke, a point (x, y) in each gap, per state
GAPS = {
    "restless_worker": [[(97, 202), (114, 178)], [(163, 100), (86, 117), (96, 131), (14, 142), (123, 204), (148, 177), (137, 192)],
                        [(74, 89), (100, 113), (89, 117), (87, 127)]],
    "wailing_woman": [[(74, 98), (106, 115), (99, 213), (127, 217), (157, 47)],
                      [(48, 65), (54, 88), (180, 93), (114, 109), (105, 100), (66, 107), (73, 112), (59, 114), (97, 213), (128, 216)],
                      [(119, 81), (90, 143), (56, 163), (79, 159)]],
    "hanged_man": [[(56, 98), (103, 196)], [(84, 101), (56, 134), (70, 135), (137, 156), (119, 197)],
                   [(102, 83), (93, 91), (115, 113), (95, 128), (42, 168)]],
    "child_spirit": [[(65, 67), (74, 85), (94, 122), (106, 197), (105, 217)],
                     [(157, 35), (57, 95), (100, 119), (75, 140), (59, 145), (146, 188), (104, 214)],
                     [(100, 71), (122, 97), (153, 102), (113, 103), (97, 116), (118, 119), (199, 138), (62, 165)]],
}
# and the scraps of paper still caught in the hair after that, by hand: (x, y), per state
SCRAPS = {
    "restless_worker": [[], [(87, 127)], []],
    "wailing_woman": [[(74, 33), (76, 37), (87, 128)], [(56, 59), (40, 88), (66, 100), (80, 107), (85, 112), (86, 122), (132, 54), (177, 112)], []],
    "hanged_man": [[(80, 108)], [(94, 107), (96, 112)], []],
    "child_spirit": [[(145, 50), (85, 89), (83, 95), (142, 74), (168, 188)],
                     [(44, 57), (47, 81), (50, 89), (125, 63), (201, 220), (194, 227), (172, 229)], []],
}
DARK = np.array([44.0, 36.0, 50.0])  # the ghosts' outline


def cut_ghost(a, box, paper, gaps, scraps=()):
    x0, y0, x1, y1 = box
    c = a[y0:y1, x0:x1].astype(float)
    P = np.array(paper, float)
    dist = np.sqrt(((c - P) ** 2).sum(2))
    sat, lum = c.max(2) - c.min(2), c.mean(2)
    near = dist < 14
    lab, _ = nd.label(near)
    bg = np.isin(lab, list(set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}))
    for gx, gy in gaps:  # the nearest paper-coloured patch to each named point
        ys, xs = np.where(near & ~bg)
        i = int(np.argmin((xs - gx) ** 2 + (ys - gy) ** 2))
        gap = lab == lab[ys[i], xs[i]]
        for _ in range(6):  # with the pale rim up to the lines around it
            gap |= nd.binary_dilation(gap) & (dist < 48) & (lum > 200)
        bg |= gap
    lab2, n = nd.label(near & ~bg)  # pinholes between the locks of hair: too small to name, but paper all the same
    for i in range(1, n + 1):
        m = lab2 == i
        mean = c[m].mean(0)
        if m.sum() < 10 and np.sqrt(((mean - P) ** 2).sum()) < 5.5 and mean.max() - mean.min() < 22:
            bg |= m
    for _ in range(9):  # the white glare the sheet has around its lines
        glare = nd.binary_dilation(bg, structure=np.ones((3, 3))) & ~bg & (lum > 214) & (sat < 26)
        if not glare.any():
            break
        bg |= glare
    # the figure: what's drawn in dark ink, closed up and filled, and the pale skin the lines enclose
    ink = lum < 118
    il, n = nd.label(ink, structure=np.ones((3, 3)))
    size = nd.sum(ink, il, range(1, n + 1))
    ink = np.isin(il, [i + 1 for i, s in enumerate(size) if s > 60])
    burst = nd.binary_dilation((sat > 90) & (c[..., 0] > 200) & (c[..., 2] < 90), iterations=6)
    ink &= ~burst
    body = nd.binary_fill_holes(nd.binary_closing(ink, structure=np.ones((3, 3)), iterations=2)) & ~bg
    skin = (near | (sat > 24) & (lum > 185)) & ~bg & ~burst
    body |= nd.binary_dilation(skin, iterations=3) & ~bg & ~burst
    # everything else that isn't paper is smoke
    alpha = np.where(body, 1.0, np.clip((dist - 4) / 80.0, 0, 1) ** 0.7)
    # the outline's soft edge, paper mixed with ink: only the ink's share stays
    by = nd.binary_dilation(bg, structure=np.ones((3, 3)), iterations=2)
    inky = nd.binary_dilation(lum < 85, structure=np.ones((3, 3)))
    mix = np.clip(((c - P) @ (DARK - P)) / ((DARK - P) ** 2).sum(), 0, 1)
    rim = by & inky & (lum > 85) & ~nd.binary_dilation(skin, iterations=1)
    alpha = np.where(rim, np.minimum(alpha, mix), alpha)
    alpha[burst | bg] = 0
    al, n = nd.label(alpha > 0.12, structure=np.ones((3, 3)))  # specks
    size = nd.sum(alpha > 0.12, al, range(1, n + 1))
    alpha[~np.isin(al, [i + 1 for i, s in enumerate(size) if s >= 14])] = 0
    out = c.copy()
    out[rim] = DARK
    pale, n = nd.label((alpha > 0.3) & (lum > 170), structure=np.ones((3, 3)))
    ys, xs = np.where(pale > 0)
    for sx, sy in scraps:
        i = int(np.argmin((xs - sx) ** 2 + (ys - sy) ** 2))
        m = pale == pale[ys[i], xs[i]]
        if m.sum() < 160:
            alpha[m] = 0
    # the floor shadow: a wide dark band under the feet. It goes wherever nothing stands on it
    foot = np.where((alpha > 0.5).any(1))[0].max()
    wide = [(lum[y] < 85).sum() for y in range(foot - 13, foot + 1)]
    rows = [foot - 13 + i for i, w in enumerate(wide) if w > 0.3 * c.shape[1]]
    if rows:
        top = rows[0]
        above = (alpha[top - 5: top - 2] > 0.5).any(0)
        above = nd.binary_closing(np.pad(above, 6), iterations=3)[6:-6]
        alpha[top - 2:, ~above] = 0
        alpha[top + 3:] = 0
    rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
    ys, xs = np.where(rgba[..., 3] > 6)
    return rgba[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]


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
            ghost = eid in GAPS
            img = (cut_ghost(a, box, paper, GAPS[eid][STATES.index(st)], SCRAPS[eid][STATES.index(st)]) if ghost
                   else cut(a, box, paper, False, 0 if sheet == "monster_sheet.png" else 0.3))
            if mirror:
                img = np.ascontiguousarray(img[:, ::-1])
            im = Image.fromarray(img, "RGBA").convert("RGBa")
            im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS).convert("RGBA")
            im.save(os.path.join(OUT, eid + st + ".png"))
            print(eid + st, im.size)


if __name__ == "__main__":
    import sys
    main(sys.argv[1:] or None)
