"""Cut the creatures of the side missions and free battle out of their sheets (art/enemies/terans.png, daemons.png and
ghosts.png): three poses each, standing, hit and beaten.

The paper is a flat white, a shade away from anything painted, so it's flooded from the outside and then out of every gap
(between the legs, through the hair, in the curl of some smoke). The edges are un-mixed from the paper: each edge pixel
keeps the colour of what it's the edge of, and only that thing's share of it. The orange "hit" marks go, and so does the
floor shadow, since the game has its own. Everybody is mirrored to face the party. The daemons' sheet has portraits
(assets/enemies/<id>_portrait.jpg); the other two have none.

The bloated mass and four of the ghosts were already in the game, from finer sheets of the same characters
(tools/build_spirits.py), so they aren't cut here.

    python3 tools/build_creatures.py && python3 tools/pack_sheets.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "enemies")
STATES = ["", "_hit", "_down"]
PAPER = 253.75
EIGHT = np.ones((3, 3))
# id: (the card's box, where the second and third pose start, how tall they stand on the stage in art pixels[, portrait box])
SHEETS = {
    "terans": {
        "feral_hound": ((8, 134, 506, 404), (196, 324), 47),
        "mantequero": ((1030, 134, 1528, 404), (1200, 1346), 41),
        "eggspawn": ((8, 590, 506, 856), (192, 374), 50),
        "winged_thrall": ((520, 590, 1018, 856), (686, 842), 64),
        "carnivorous_bloom": ((1031, 590, 1529, 856), (1194, 1346), 70),
    },
    "daemons": {
        "horned_fiend": ((232, 134, 758, 372), (414, 578), 78, (16, 139, 226, 371)),
        "infernal_cleric": ((996, 134, 1526, 372), (1170, 1338), 78, (784, 139, 991, 371)),
        "hellhound": ((232, 452, 758, 676), (420, 566), 46, (16, 456, 226, 674)),
        "succubus": ((998, 452, 1526, 676), (1176, 1330), 72, (784, 456, 992, 674)),
        "brimstone_brute": ((234, 756, 758, 1002), (430, 584), 86, (16, 760, 229, 1000)),
        "shadow_devil": ((996, 756, 1526, 1002), (1178, 1338), 82, (784, 760, 991, 1000)),
    },
    "ghosts": {
        "mad_scholar": ((10, 358, 504, 542), (178, 354), 66),
        "veiled_bride": ((1034, 358, 1526, 542), (1190, 1342), 67),
        "drowning_spirit": ((10, 602, 504, 773), (180, 330), 67),
        "railway_wraith": ((522, 602, 1016, 773), (694, 830), 69),
        "office_phantom": ((1034, 602, 1526, 773), (1192, 1362), 68),
        "phone_wraith": ((10, 832, 504, 1012), (178, 328), 66),
        "hospital_patient": ((522, 832, 1016, 1012), (684, 824), 66),
        "street_ghost": ((1034, 832, 1526, 1012), (1192, 1348), 67),
    },
}


def cut_card(a, box, skin=False):
    """A card without its paper: (colours, alpha, a label for every separate thing on it)."""
    x0, y0, x1, y1 = box
    c = a[y0:y1, x0:x1].astype(float)
    lum, sat = c.mean(2), c.max(2) - c.min(2)
    far = PAPER - c.min(2)  # how far from the paper, by the channel it shows in most
    near = far < 9
    lab, n = nd.label(near)
    size = nd.sum(near, lab, range(1, n + 1))
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    keep = set()
    for i, sl in enumerate(nd.find_objects(lab), 1):  # the white middle of a lamp isn't paper: what's round it is yellow
        big = tuple(slice(max(0, s.start - 3), s.stop + 3) for s in sl)
        m = lab[big] == i
        ring = nd.binary_dilation(m, iterations=3) & ~m
        if i not in edge and (c[big][ring][:, 2].mean() < 150 and c[big][ring][:, 0].mean() > 200):
            keep.add(i)
    paper = np.isin(lab, [i + 1 for i, s in enumerate(size) if i + 1 not in keep and (i + 1 in edge or s >= 7)])
    lamp = np.isin(lab, list(keep))
    if skin:  # the ghosts are nearly as pale as the paper: only its edge, a little way in
        for _ in range(2):
            paper |= nd.binary_dilation(paper, structure=EIGHT) & (far < 26) & (sat < 7) & ~lamp
    else:
        pale = (far < 34) & (sat < 13) & ~lamp  # the glare round the lines, and the slivers between them
        lab, n = nd.label(pale)
        size, lowest = nd.sum(pale, lab, range(1, n + 1)), nd.minimum(far, lab, range(1, n + 1))
        paper |= np.isin(lab, [i + 1 for i in range(n) if (paper & (lab == i + 1)).any() or (2 < size[i] < 60 and lowest[i] < 12)])
    # the floor's shadow: dark, along the bottom, with paper just above it
    solid = far > 60
    gone, floor = np.zeros(paper.shape, bool), np.where(solid.sum(1) > 6)[0].max()
    for px0, px1 in spans(solid):
        foot = np.where(solid[:, px0:px1].any(1))[0].max()
        tops = {}
        for x in range(px0, px1):
            col = np.where(lum[foot - 16:foot + 1, x] < 92)[0]
            if not len(col):
                continue
            y = top = foot - 16 + col.max()
            while top > foot - 24 and lum[top, x] < 92 and not paper[top, x]:
                top -= 1
            soft = top
            while soft > top - 4 and not paper[soft, x]:  # its soft edge
                soft -= 1
            if paper[soft, x] and y - top <= 14 and foot - y < 12:
                tops[x] = soft
        for x in tops:  # (but not the outline of the foot it touches: the last two columns stay)
            if all(x + d in tops or not solid[foot - 16:foot + 1, min(max(x + d, 0), solid.shape[1] - 1)].any() for d in (-2, -1, 1, 2)):
                paper[tops[x]:, x] = gone[tops[x]:, x] = True
    # and the rest of it, up against the feet: whatever has its flat colour and touches what's gone already (not the ghosts: their shoes are that colour)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    shade = (lum > 32) & (lum < 84) & (r - g > 5) & (r - g < 25) & (r - b > -7) & (r - b < 19) & ~paper
    shade[:floor - 26] = False
    for _ in range(0 if skin else 16):
        more = nd.binary_dilation(gone, iterations=2) & shade & ~gone
        if not more.any():
            break
        gone |= more
    paper |= gone
    for x in np.where(gone.any(0))[0]:  # with its own outline, above and below
        ys = np.where(gone[:, x])[0]
        if not solid[ys.max() + 1:ys.max() + 9, x].all() or ys.max() > floor - 3:
            paper[ys.max():, x] = True
        for y in range(ys.min(), ys.min() - 4, -1):
            if paper[y, x] and not gone[y, x]:
                paper[y:ys.min(), x] = True
                break
    # what each edge pixel is the edge of: the darkest thing by it. It keeps that colour, and that thing's share
    rim = nd.binary_dilation(paper, structure=EIGHT, iterations=2) & ~paper
    alpha = np.where(paper, 0.0, 1.0)
    out = c.copy()
    P = np.array([PAPER] * 3)
    ys, xs = np.where(rim)
    H, W = lum.shape
    for y, x in zip(ys, xs):
        w = (slice(max(0, y - 1), min(H, y + 2)), slice(max(0, x - 1), min(W, x + 2)))
        l = np.where(paper[w], 999, lum[w])
        i = np.unravel_index(int(l.argmin()), l.shape)
        ink = c[w][i]
        if lum[y, x] - lum[w][i] < 12:
            continue
        d = ink - P
        alpha[y, x] = np.clip(((c[y, x] - P) @ d) / (d @ d), 0, 1)
        out[y, x] = ink
    alpha[alpha < 0.08] = 0
    lab, n = nd.label(alpha > 0, structure=EIGHT)
    return out, alpha, lab, n, lum, sat


def spans(solid):
    """The stretches of columns with something standing on the card's floor."""
    foot = np.where(solid.sum(1) > 6)[0].max()
    on = nd.binary_dilation(solid[foot - 14:foot + 1].any(0), iterations=6)
    lab, n = nd.label(on)
    return [(np.where(lab == i)[0].min(), np.where(lab == i)[0].max() + 1) for i in range(1, n + 1)]


def main():
    path = os.path.join(OUT, "hd.js")
    head, body = open(path).read().split("window.DX_ENEMY_HD = ")
    hd = json.loads(body.rstrip().rstrip(";"))
    for sheet, who in SHEETS.items():
        a = np.array(Image.open(os.path.join(ROOT, "art", "enemies", sheet + ".png")).convert("RGB"))
        for eid, (box, (s1, s2), tall, *face) in who.items():
            out, alpha, lab, n, lum, sat = cut_card(a, box, sheet == "ghosts")
            pose = [np.zeros(lab.shape, bool) for _ in STATES]
            for i, sl in enumerate(nd.find_objects(lab), 1):
                m = lab[sl] == i
                hot = (out[sl][m][:, 0] > 200) & (out[sl][m][:, 1] > 60) & (out[sl][m][:, 2] < 90)
                low = m.sum() < 45 and sl[0].stop > np.where(alpha.sum(1) > 6)[0].max() - 6 and sl[0].stop - sl[0].start < 9
                if low or m.sum() < 9 or hot.mean() > 0.22 or (box[1] + sl[0].stop < box[1] + 5):  # bits of floor, specks, the "hit" marks, and the card's own edge
                    continue
                cx = box[0] + sl[1].start + np.where(m)[1].mean()
                pose[0 if cx < s1 else 1 if cx < s2 else 2][sl] |= m
            for st, m in zip(STATES, pose):
                ys, xs = np.where(m)
                sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
                im = np.dstack([out[sl], np.where(m[sl], alpha[sl], 0) * 255]).round().astype(np.uint8)
                Image.fromarray(im[:, ::-1]).save(os.path.join(OUT, eid + st + ".png"), optimize=True)
                if not st:
                    hd[eid] = round(im.shape[0] / tall, 3)
                print(eid + st, im.shape[1], "x", im.shape[0])
            if face:
                im = Image.fromarray(a).crop(face[0])
                k = min(im.size)
                im = im.crop((0, 0, k, k)).resize((360, 360), Image.LANCZOS)
                im.save(os.path.join(OUT, eid + "_portrait.jpg"), quality=86, optimize=True)
    with open(path, "w") as f:
        f.write(head + "window.DX_ENEMY_HD = " + json.dumps(hd) + ";\n")


if __name__ == "__main__":
    main()
