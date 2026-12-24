"""Remove leftover sheet paper (stray white pixels) from the finished sprites in assets/.

The figures were cut from drawings on paper, and some of the paper stayed: a pale fringe on the outline, and
specks or streaks wedged in the gaps of hair and limbs. Those show as white flecks on the dark stages.

A stray is a small patch of pale, colourless pixels (lum > LUM, sat < SAT) that either touches the transparency
(a fringe), or is a thin streak almost entirely surrounded by black outline or transparency (a gap). The art's
own whites are warm (laces, socks, a shirt) or compact (an eye's shine), so they stay.

The grey floor slab some sheets drew between the feet goes too: the game draws its own shadow.

Face sheets (faces.webp) only lose fringe: the whites inside a face are eyes and teeth. Each face's bottom rows
are kept too: the portraits are cut off there on purpose.

usage: python3 tools/clean_strays.py [--dry] [files...]   (no files: every sprite in FOLDERS)
Run it after the build_* and pack_faces tools. Running it twice changes nothing more.
What no rule can tell (a sliver in the hair, an eye cut out as paper) is named by hand in tools/stray_spots.py.
"""
import glob
import json
import os
import re
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from stray_spots import FLECKS, HOLES

LUM, SAT = 150, 18
ROOT = os.path.join(os.path.dirname(__file__), "..", "assets")
FOLDERS = ["protagonist", "aoife", "grenkov", "isabella", "blanche", "kaz", "winnie", "john", "grenkov_full", "blanche_full", "purrsec", "oldman", "daemon",
           "wren", "billy", "outfits/*", "enemies"]
# Pale on purpose: spirits drawn in white and grey, whose whole body would read as paper.
# Swings: the white swoosh of the trail is meant to be there. Colada: its glowing blade is see-through on purpose.
# Weapons: cut clean by tools/build_weapons.py, and a blade's bright edge would read as paper.
SKIP = re.compile(r"_swing|/fx/|colada|weapons/")
# White hair and glowing tears from head to foot: only its own fixes (ink_halo, HOLES), none of the rules.
# The same for everybody cut clean by their own tools (build_creatures.py, build_enemies_loop.py and the like): the rules
# take a ghost's smoke, pale skin and white fur for paper.
BY_HAND = re.compile(r"infant_revenant|enemies/(nightmare|will|veiled_bride|hospital_patient|mad_scholar|railway_wraith|street_ghost|office_phantom|phone_wraith|drowning_spirit|dead_man|dead_woman|dogwalker|bugler|landlord|pair|birthday_boy|hiker|swimmer|constable|tamer|acrobat|sommelier|stoker|headmistress|racer|spinner|vicar|feral_hound|patriarch|succubus|shadow_devil|carnivorous_bloom|stitched_girl|lady|mantequero|winged_thrall|hellhound|eggspawn|horned_fiend|brimstone_brute|infernal_cleric|showman)(_|\.)")
# Paper trapped inside a special move's ring: too big for the rules above, so named here (x, y seeds).
TRAPPED = {"blanche/c_special.png": [(126, 57), (56, 57), (117, 126)]}
# Bigger paper specks in a close-up's outline, named by hand: {file: {face box (x, y): [(x, y) in it]}}
SPECKS = {"kaz/faces.webp": {(0, 0): [(129, 37)]}}
# Paper caught between an arm and the body, or under the hair, too grey or too thin for the rules: (x, y) seeds.
PAPER = {"aoife/c_punch.png": [(51, 49)], "aoife/c_back.png": [(58, 48), (47, 57)], "aoife/back.png": [(59, 16), (60, 17)],
         "enemies/sniper.png": [(47, 76)], "enemies/executive.png": [(59, 74)], "isabella/standard.png": [(29, 99)],
         "apeiron/portrait.png": [(243, 142)], "gnosis/portrait.png": [(82, 204)], "harmonia/standard.png": [(29, 124)],
         "harmonia/front.png": [(73, 124), (23, 126)], "kratos/front.png": [(70, 120)], "kratos/back.png": [(69, 116)],
         "metanoia/standard.png": [(25, 119)], "metanoia/front.png": [(21, 122)]}
# Drawn in white and grey, and cut clean by their own tool (tools/build_spirits.py): only pure white specks on the edge go.
GHOSTS = re.compile(r"(restless_worker|child_spirit|wailing_woman|hanged_man)")


def strays(a, edge_only=False):
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    pale = op & (lum > LUM) & (sat < SAT)
    dark, clear = op & (lum < 75), ~op
    lab, n = nd.label(pale, structure=np.ones((3, 3)))
    out = np.zeros_like(pale)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        ys = slice(max(0, sl[0].start - 1), sl[0].stop + 1)
        xs = slice(max(0, sl[1].start - 1), sl[1].stop + 1)
        m = lab[ys, xs] == i
        size = int(m.sum())
        ring = nd.binary_dilation(m, structure=np.ones((3, 3))) & ~m
        if not ring.any():
            continue
        r_dark = (dark[ys, xs] & ring).sum() / ring.sum()
        r_clear = (clear[ys, xs] & ring).sum() / ring.sum()
        core = nd.binary_erosion(m).sum() / size  # thick patches have a core
        if r_clear > 0 and size <= 400:  # fringe on the outline
            out[ys, xs] |= m
        elif not edge_only and size <= 80 and core <= 0.15 and r_dark + r_clear >= 0.7:  # a streak in a gap
            out[ys, xs] |= m
    return out


def residue(a, rounds=2):
    """The grey anti-aliasing paper leaves on the outline: neutral, mid-to-light pixels on the edge of the
    transparency, next to the black outline. The outline itself is near black, so it stays."""
    a = a.copy()
    kill = np.zeros(a.shape[:2], bool)
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    k8 = np.ones((3, 3), bool)
    for _ in range(rounds):
        op = (a[..., 3] > 0) & ~kill
        edge = op & nd.binary_dilation(~op, k8)
        near_black = nd.binary_dilation(op & (lum < 60), k8)
        # thin: fringe has few light neighbours; a grey area showing through a gap in the outline has many
        light = nd.convolve((op & (lum >= 60)).astype(int), k8.astype(int), mode="constant") - 1
        r = edge & near_black & (sat < 22) & (lum > 80) & (light <= 3)
        if not r.any():
            break
        kill |= r
    return kill


def face_cells(path, named=False):
    """The [x, y, w, h] boxes of the faces in a faces.webp (named: by face), from the manifest next to it."""
    folder = os.path.dirname(path)
    mf = os.path.join(folder, "manifest.js")
    if os.path.exists(mf):
        sprites = json.loads(re.search(r"=\s*(\{.*\})", open(mf).read(), re.S).group(1))["sprites"]
    else:  # an outfit: its entry in the outfits' shared manifest
        mf = os.path.join(os.path.dirname(folder), "manifest.js")
        sprites = json.loads(re.search(r"=\s*(\{.*\})", open(mf).read(), re.S).group(1))[os.path.basename(folder)]
    cells = {k: tuple(v) for k, v in sprites.items() if k.startswith("face_") and len(v) == 4}
    return cells if named else list(cells.values())


def soft_paper(a, enemy=False):
    """Paper blended into a soft edge: half-transparent, light and nearly colourless, on the transparency.
    Not the bottom rows (some figures stand on a pale ground strip). For enemies, also pure white flecks
    within 2 pixels of the edge (their small sprites have no white details there)."""
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    k8 = np.ones((3, 3), bool)
    out = op & (a[..., 3] < 220) & (lum > 150) & (sat < 45) & nd.binary_dilation(~op, k8)
    if enemy:
        pure = op & (lum > 240) & (sat < 8)
        lab, n = nd.label(pure, k8)
        sizes = nd.sum(pure, lab, range(n + 1))
        hit = np.unique(lab[pure & nd.binary_dilation(~op, k8, iterations=2)])
        out |= np.isin(lab, hit[hit > 0]) & (sizes[lab] <= 30)
    out[-3:] = False
    return out


def trapped(a, seeds):
    """The flat white around each seed, and the pale blend where it meets the art."""
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    lab, _ = nd.label(op & (rgb.min(2) >= 236), structure=np.ones((3, 3)))
    out = np.isin(lab, [lab[y, x] for x, y in seeds if lab[y, x]])
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    for _ in range(2):
        out |= op & nd.binary_dilation(out, np.ones((3, 3), bool)) & (lum > 200) & (sat < 60)
    return out


def paper(a, seeds):
    """The pale patch at each seed (the nearest pale pixel within 3 px), and its soft edge."""
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    lab, _ = nd.label(op & (lum > 150) & (sat < 40), structure=np.ones((3, 3)))
    out = np.zeros(lum.shape, bool)
    for x, y in seeds:
        y0, x0 = max(0, y - 3), max(0, x - 3)
        win = lab[y0:y + 4, x0:x + 4]
        ids = [i for i in np.unique(win) if i and (lab == i).sum() <= 80]
        out |= np.isin(lab, ids)
    out |= op & nd.binary_dilation(out, np.ones((3, 3), bool)) & (lum > 110) & (sat < 30)
    return out


def ground(a, rows=16):
    """The sheet's drawn floor: flat grey slabs in the bottom rows, apart from the figure (the game draws its own shadow)."""
    H = a.shape[0]
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    grey = op & (sat < 30) & (lum > 70)
    grey[:H - rows] = False
    lab, n = nd.label(grey, structure=np.ones((3, 3)))
    out = np.zeros_like(grey)
    k8 = np.ones((3, 3), bool)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        m = lab == i
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if m.sum() < 100 or h < 3 or w < 8 or sl[0].stop < H - 4 or w < 2.5 * h:
            continue
        ring = nd.binary_dilation(m, k8) & ~m
        if (ring & ~op).sum() / ring.sum() >= 0.35 and (ring & op & (lum < 60)).sum() / ring.sum() < 0.45:
            out |= m
    # and the soft grey blend at its ends
    for _ in range(2):
        out |= op & nd.binary_dilation(out, k8) & (sat < 30) & (lum > 50) & (np.arange(H)[:, None] >= H - rows)
    return out


def ghost_specks(a):
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    white = op & (rgb.mean(2) > 232) & (rgb.max(2) - rgb.min(2) < 10)
    lab, n = nd.label(white, structure=np.ones((3, 3)))
    sizes = nd.sum(white, lab, range(n + 1))
    edge = nd.binary_dilation(~op, np.ones((3, 3), bool))
    touching = np.unique(lab[white & edge])
    small = np.isin(lab, touching[touching > 0]) & (sizes[lab] <= 40)
    return white & small


def pockets(a, near=4, seeds=()):
    """Paper caught inside the black outline of a close-up (a face, a portrait): a near-white, colourless
    speck of 1-2 pixels with its grey blend, near the edge, all but surrounded by outline (or transparency).
    Bigger whites there are glints, earrings and buttons, so they stay, unless named in `seeds` ((x, y)).
    Returns the speck pixels and, for each, the outline's colour to paint it with."""
    op = a[..., 3] > 0
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    k8 = np.ones((3, 3), bool)
    seed, blend = op & (lum > 200) & (sat < 20), op & (lum > 80) & (sat < 15)
    nearclear = nd.binary_dilation(~op, k8, iterations=near)
    lab, _ = nd.label(seed, k8)
    named = {lab[y, x] for x, y in seeds if lab[y, x]}
    out, fill = np.zeros_like(seed), np.zeros(a.shape[:2] + (3,), np.uint8)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        ys = slice(max(0, sl[0].start - 5), sl[0].stop + 5)
        xs = slice(max(0, sl[1].start - 5), sl[1].stop + 5)
        m = lab[ys, xs] == i
        if i not in named and (m.sum() > 2 or not (nearclear[ys, xs] & m).any()):
            continue
        for _ in range(3):
            m = m | (nd.binary_dilation(m, k8) & blend[ys, xs])
        yy, xx = np.where(m)
        if np.ptp(yy) > 5 or np.ptp(xx) > 5:
            continue
        ring = nd.binary_dilation(m, k8) & ~m
        rop, rl = op[ys, xs][ring], lum[ys, xs][ring]
        dark, clear = ((rl < 60) & rop).sum() / ring.sum(), (~rop).sum() / ring.sum()
        if dark + clear >= 0.75 and dark >= 0.5:
            out[ys, xs] |= m
            sub = fill[ys, xs]
            sub[m] = np.median(rgb[ys, xs][ring & op[ys, xs] & (lum[ys, xs] < 60)], 0).astype(np.uint8)
    return out, fill


def paint_pockets(a, key):
    """Faces and portraits: specks in the outline painted over in the outline's colour. Not in the bottom
    quarter (clothes: buttons, zips, glints) nor at the edges of the box (hair cut off there)."""
    cells = face_cells(key) if key.endswith("faces.webp") else [(0, 0, a.shape[1], a.shape[0])]
    n = 0
    for x, y, w, h in cells:
        cell = a[y:y + h, x:x + w]
        m, fill = pockets(cell, seeds=SPECKS.get("/".join(key.split("/")[-2:]), {}).get((x, y), ()))
        m[int(h * 0.75):] = False
        m[:2] = m[:, :2] = m[:, -2:] = False
        cell[m, :3] = fill[m]
        n += int(m.sum())
    return n


K8 = np.ones((3, 3), bool)


def fleck(a, seeds):
    """The paper at each FLECKS seed: painted over in the outline's colour, or, where it's big enough to be a real gap
    or lies on the transparency, cleared, with its grey rim painted dark."""
    for x, y in seeds:
        op = a[..., 3] > 0
        rgb = a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        lab, _ = nd.label(op & (lum > 128) & (sat < 48), K8)
        if not lab[y, x]:  # already gone
            continue
        m = lab == lab[y, x]
        if m.sum() > 160:  # it runs into pale art: only what is the paper's own colour
            lab, _ = nd.label(op & (np.abs(rgb - rgb[y, x]).max(2) <= 14))
            m = nd.binary_closing(np.pad(lab == lab[y, x], 2), K8)[2:-2, 2:-2] & op
        rim = nd.binary_dilation(m, K8) & ~m & op & (lum > 58) & (sat < 40)
        rim |= nd.binary_dilation(rim, K8) & ~m & op & (lum > 72) & (sat < 26)
        ring = nd.binary_dilation(m | rim, K8, iterations=2) & op & (lum < 60)
        ink = np.median(rgb[ring], 0).astype(np.uint8) if ring.any() else np.array([14, 11, 14], np.uint8)
        if m.sum() >= 14 or (nd.binary_dilation(m, K8) & ~op).any():
            a[m] = 0
        else:
            a[m, :3] = ink
        a[rim, :3] = ink


def fill_holes(a, holes):
    """Paint back the art at each HOLES seed: the clear patch there, in the colour it had (kept under the
    transparency by some of the build tools) or the one given."""
    lab, _ = nd.label(a[..., 3] < 200)
    for x, y, *colour in holes:
        if not lab[y, x] or (lab == lab[y, x]).sum() > 420:
            continue
        m = lab == lab[y, x]
        base = np.array(colour[0] if colour else (240, 236, 230), float)
        kept = m & (a[..., :3].min(2) > 90)
        a[m & ~kept, :3] = base
        a[kept, :3] = (a[kept, :3] * 0.35 + base * 0.65).astype(np.uint8)  # pure paper white is too bright for this art
        a[m, 3] = 255


def ink_halo(a):
    """A one-pixel pale line all round the black outline (the big revenant's sheet has one): it's painted into the
    outline. Pale locks of hair with no outline of their own keep their edge: they have more hair behind it."""
    lab, _ = nd.label(np.pad(a[..., 3] == 0, 1, constant_values=True))
    outside = (lab == lab[0, 0])[1:-1, 1:-1]
    rgb = a[..., :3].astype(int)
    op, lum = a[..., 3] > 0, rgb.mean(2)
    ink = nd.binary_dilation(op & (lum < 75), K8)
    light = nd.convolve((op & (lum > 100)).astype(int), np.ones((3, 3), int), mode="constant") - 1
    edge = op & nd.binary_dilation(outside, K8)
    m = edge & (lum > 70) & ink & (light <= 5)
    if m.sum() < 0.25 * edge.sum():  # done already
        return
    a[m, :3] = (a[m, :3] * 0.18).astype(np.uint8)


def ink_edge(a):
    """The last of the paper's blend: dark grey dots on the outside of the black outline, too dark for the rules above
    but plain to see on the night stages, where the outline itself melts into the background. They're inked in."""
    for _ in range(2):
        op, rgb = a[..., 3] > 0, a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        ink = op & (lum < 34)
        near = nd.convolve(ink.astype(int), np.ones((3, 3), int), mode="constant")
        light = nd.convolve((op & (lum >= 48)).astype(int), np.ones((3, 3), int), mode="constant") - 1
        m = op & nd.binary_dilation(~op, K8) & (lum >= 34) & (lum < 125) & (sat < 48) & (near >= 2) & (light <= 3)
        if not m.any():
            break
        n = np.maximum(near, 1)[..., None]
        mean = np.stack([nd.convolve(rgb[..., c] * ink, np.ones((3, 3), int), mode="constant") for c in range(3)], 2) / n
        a[m, :3] = mean[m].astype(np.uint8)


def dots(a, size=5):
    """Pale dots along the edge of a ghost, whose own art is pale: a speck in the black outline is inked in, a speck
    floating free is cleared. Eyes and teeth stay: they are away from the edge."""
    for _ in range(2):
        op, lum = a[..., 3] > 0, a[..., :3].mean(2)
        dark, near = op & (lum < 78), nd.binary_dilation(~op, K8, iterations=2)
        for comp, free in ((op & (lum > 118), False), (op, True)):
            lab, n = nd.label(comp, K8)
            for i, sl in enumerate(nd.find_objects(lab), 1):
                ys, xs = (slice(max(0, q.start - 2), q.stop + 2) for q in sl)
                m = lab[ys, xs] == i
                if m.sum() > size or not (near[ys, xs] & m).any():
                    continue
                ring = nd.binary_dilation(m, K8) & ~m
                d, c = (dark[ys, xs] & ring).sum() / ring.sum(), (~op[ys, xs] & ring).sum() / ring.sum()
                if free or c > 0.7:
                    a[ys, xs][m] = 0
                elif d + c > 0.72:
                    a[ys, xs][m, :3] = (22, 18, 26)


def edge_dots(a, size=6, shoes=0.12):
    """The paper's last pale dots on a figure's outline, whatever tint they took from the art beside them (pink next to pink
    hair, cream next to skin): a few light pixels touching the transparency with only outline or nothing round them.
    In the outline they're inked in; off it, cleared. Not in the bottom rows: laces and pale soles end there."""
    H = a.shape[0]
    for _ in range(3):
        op, rgb = a[..., 3] > 0, a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        dark, clear, n = op & (lum < 80), ~op, 0
        lab, _ = nd.label(op & (lum > 112) & (sat < 96), K8)
        for i, sl in enumerate(nd.find_objects(lab), 1):
            if sl[0].start > H * (1 - shoes):
                continue
            ys, xs = (slice(max(0, q.start - 1), q.stop + 1) for q in sl)
            m = lab[ys, xs] == i
            if m.sum() > size:
                continue
            ring = nd.binary_dilation(m, K8) & ~m
            c, d = (clear[ys, xs] & ring).sum() / ring.sum(), (dark[ys, xs] & ring).sum() / ring.sum()
            if c < 0.12 or c + d < 0.66:
                continue
            if c > 0.6:
                a[ys, xs][m] = 0
            else:
                ink = a[ys, xs][ring & dark[ys, xs]]
                a[ys, xs][m, :3] = np.median(ink[:, :3], 0).astype(np.uint8) if len(ink) else (14, 11, 14)
            n += 1
        if not n:
            break


def loose(a, share=0.006):
    """Crumbs lying off the figure: pieces that touch nothing, tiny beside it."""
    lab, n = nd.label(a[..., 3] > 0, K8)
    if n > 1:
        sizes = nd.sum(a[..., 3] > 0, lab, range(n + 1))
        a[np.isin(lab, [i for i in range(1, n + 1) if sizes[i] < share * sizes.max()])] = 0


def portrait_frame(a, rows=10):
    """A portrait's lower edge: the pale line where it was cut from its frame, along the bottom and up the cut corners."""
    H, W = a.shape[:2]
    cutl, cutr = a[-1, 0, 3] == 0, a[-1, -1, 3] == 0  # which corners were cut
    for _ in range(3):
        op, rgb = a[..., 3] > 0, a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        out = np.pad(~op, ((0, 1), (0, 0)), constant_values=True)
        edge = op & nd.binary_dilation(out, K8)[:H]
        inner = np.roll(lum, 3, 0)
        m = edge & (lum > 120) & (sat < 100) & (lum > inner + 34)
        yy, xx = np.indices((H, W))
        corner = (cutl & (xx < 14)) | (cutr & (xx >= W - 14))
        m |= edge & (lum > 120) & (sat < 60) & corner
        m[:H - rows] = False
        if not m.any():
            break
        a[m & corner] = 0
        a[m & ~corner] = np.roll(a, 4, 0)[m & ~corner]  # along the bottom, the art just above it carries on down


def rim(a):
    """The bloated mass is red and orange to the skin: anything pale and washed out on its outline is paper."""
    for _ in range(2):
        rgb = a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        m = (a[..., 3] > 0) & nd.binary_dilation(a[..., 3] == 0, K8) & (lum > 105) & (sat < 105)
        a[m, :3] = (46, 18, 24)


def face_rim(a, near=4, size=14):
    """The last of the paper round a face, whatever tint it took: pale dots in the black outline or just off it, grey slivers
    along the sides of the box (the drawing next door), and the dotted line round the yellow marks of surprise.
    In the outline they're inked in; off it, cleared. Nothing more than `near` pixels in: eyes, teeth and earrings stay."""
    H, W = a.shape[:2]
    rgb = a[..., :3].astype(int)
    gold = (a[..., 3] > 0) & (rgb[..., 0] > 200) & (rgb[..., 2] < 90) & (rgb[..., 1] > 110) & (rgb[..., 0] - rgb[..., 2] > 130)
    lab, _ = nd.label(gold, K8)
    marks = 0
    for i, sl in sorted(enumerate(nd.find_objects(lab), 1), key=lambda p: p[1][0].start):
        m = lab == i
        if sl[1].start < W * 0.7 or sl[0].start > H * 0.4 or m.sum() < 20:
            continue
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        halo = nd.binary_dilation(m, K8, iterations=5) & ~nd.binary_dilation(m, K8) & (a[..., 3] > 0) & (lum > 95) & (sat < 90)
        a[halo] = 0
        marks += 1
        if marks == 1 and sl[1].stop >= W - 1 and sl[1].stop - sl[1].start < 14:  # a single mark, cut in half by the box: only the start of it is here
            a[nd.binary_dilation(m, K8, iterations=4) & (np.arange(W)[None] > sl[1].start - 5) & ((lum < 60) | (sat > 60)) & (a[..., 3] > 0)] = 0
    for _ in range(4):
        op, rgb = a[..., 3] > 0, a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        out = np.pad(~op, ((1, 0), (1, 1)), constant_values=True)  # the sides and the top of the box count as outside; the bottom is where the picture ends
        zone = nd.binary_dilation(out, K8, iterations=near)[1:, 1:-1]
        clear, dark, n = ~op, op & (lum < 80), 0
        for comp, big in ((op & (lum > 100) & (sat < 76), size), (op & (lum > 50) & (sat < 34), 60), (op & (lum > 80), 2)):
            lab, _ = nd.label(comp, K8)
            for i, sl in enumerate(nd.find_objects(lab), 1):
                ys, xs = (slice(max(0, q.start - 1), q.stop + 1) for q in sl)
                m = lab[ys, xs] == i
                side = sl[1].stop <= 3 or sl[1].start >= W - 3 or sl[0].stop <= 3  # lying along the edge of the box
                if m.sum() > big or not (zone[ys, xs] & m).any() or (big == 60 and not side) or (sl[0].stop >= H - 1 and not side):
                    continue
                ring = nd.binary_dilation(m, K8) & ~m
                if not ring.any():
                    a[ys, xs][m] = 0
                    continue
                c, d = (clear[ys, xs] & ring).sum() / ring.sum(), (dark[ys, xs] & ring).sum() / ring.sum()
                if c + d < 0.7:
                    continue
                if c > 0.5 or (side and c > 0.2):
                    a[ys, xs][m] = 0
                else:
                    ink = a[ys, xs][ring & dark[ys, xs]]
                    a[ys, xs][m, :3] = np.median(ink[:, :3], 0).astype(np.uint8) if len(ink) else (14, 11, 14)
                n += 1
        if not n:
            break
    lab, n = nd.label(a[..., 3] > 0, K8)  # crumbs off the face
    sizes = nd.sum(a[..., 3] > 0, lab, range(n + 1))
    a[np.isin(lab, [i for i in range(1, n + 1) if sizes[i] < 14])] = 0


def face_named(a, name):
    """What only one person's faces have. Mr. Grenkov: paper white shining through pale hair, where the rules see only hair:
    inked in along the edge, toned down to the hair's own colour inside. Winnie: a pale line down either side of the box."""
    H, W = a.shape[:2]
    who = name.split("/")[0]
    rgb = a[..., :3].astype(int)
    op, lum, sat = a[..., 3] > 0, rgb.mean(2), rgb.max(2) - rgb.min(2)
    out = np.pad(~op, ((1, 0), (1, 1)), constant_values=True)
    edge = nd.binary_dilation(out, K8)[1:, 1:-1] & op
    yy, xx = np.indices((H, W))
    if who in ("grenkov", "grenkov_full"):
        for go in range(2):
            rgb = a[..., :3].astype(int)
            lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
            white = op & (lum > (168 if go == 0 else 185)) & (sat < 46) & (yy < 60) & ((xx > W * 0.72) | (yy < 14))
            bare = edge & (lum > 150) & (sat < 90) & (xx > W * 0.8) & (yy > 16) & (yy < 48) & (go == 0)  # a lock with no outline left
            a[(white & edge) | bare, :3] = (22, 17, 18)
            a[white & edge & (yy < 2)] = 0
            a[white & ~edge, :3] = (rgb[white & ~edge].mean(1)[:, None] * np.array([0.9, 0.79, 0.65])).astype(np.uint8)
    if who == "winnie":
        pale = op & (rgb[..., 1] > 88) & (lum > 105) & ((xx < 5) | (xx > W - 5)) & (yy < 112)
        a[pale & (xx > 0) & (xx < W - 1), :3] = (24, 8, 12)
        a[pale & ((xx == 0) | (xx == W - 1))] = 0


def ink_back(a, gap=3):
    """Somebody drawn on black: cutting the paper took the black lines and shadows inside them too. Those gaps are inked back in."""
    op = np.pad(a[..., 3] > 200, ((9, 0), (9, 9)))
    op = np.pad(op, ((0, 9), (0, 0)), constant_values=True)  # the picture carries on below
    disc = np.hypot(*np.mgrid[-gap:gap + 1, -gap:gap + 1]) <= gap + 0.3
    full = nd.binary_fill_holes(nd.binary_closing(op, disc))
    full = nd.binary_erosion(full, K8, iterations=2)[9:-9, 9:-9]  # what lies inside, not a new line round the outside
    a[full & (a[..., 3] <= 200)] = (10, 7, 9, 255)


def bright_bits(a, size=26):
    """For the ones cut by their own tools: bits of pure paper white (their own whites are warmer) floating by the smoke,
    which are cleared, or caught in the black outline, which are inked in."""
    for _ in range(3):
        op, rgb = a[..., 3] > 40, a[..., :3].astype(int)
        lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
        near, n = nd.binary_dilation(~op, K8, iterations=4), 0
        lab, _ = nd.label(op & (lum > 215) & (sat < 16), K8)
        for i, sl in enumerate(nd.find_objects(lab), 1):
            ys, xs = (slice(max(0, q.start - 1), q.stop + 1) for q in sl)
            m = lab[ys, xs] == i
            if m.sum() > size or not (near[ys, xs] & m).any():
                continue
            ring = nd.binary_dilation(m, K8) & ~m
            c, d = (~op[ys, xs] & ring).sum() / max(1, ring.sum()), (op[ys, xs] & (lum[ys, xs] < 95) & ring).sum() / max(1, ring.sum())
            if c >= 0.55:
                a[ys, xs][m] = 0
            elif c + d >= 0.74:
                ink = a[ys, xs][ring & op[ys, xs] & (lum[ys, xs] < 60)]
                a[ys, xs][m, :3] = np.median(ink[:, :3], 0).astype(np.uint8) if len(ink) else (14, 11, 14)
            else:
                continue
            n += 1
        if not n:
            break


def floor_strip(a, rows=22):
    """A strip of drawn floor beside and between the feet, in soft greys: everything the outside can reach in the bottom
    rows without crossing the black outline."""
    rgb = a[..., :3].astype(int)
    lum, sat = rgb.mean(2), rgb.max(2) - rgb.min(2)
    clear = a[..., 3] == 0
    soft = (a[..., 3] > 0) & (lum > 66) & (sat < 42)
    soft[:-rows] = False
    out = clear.copy()
    for _ in range(90):
        more = soft & ~out & nd.binary_dilation(out)
        if not more.any():
            break
        out |= more
    a[out] = 0
    rim = nd.binary_dilation(out & ~clear, K8) & ~out & (lum > 40) & (sat < 42)
    a[rim, :3] = (14, 11, 14)


def cut_edges(a, sides="b", depth=3):
    """Faces cropped a pixel or two into the sheet's panel: a pale row left along the crop. Those rows go."""
    for s in sides:
        v = {"b": a[::-1], "l": a.transpose(1, 0, 2), "r": a.transpose(1, 0, 2)[::-1]}[s]
        for i in range(depth):
            row, inner = v[i], v[depth + 1]
            lum, sat = row[:, :3].astype(int).mean(1), np.ptp(row[:, :3].astype(int), axis=1)
            m = (row[:, 3] > 0) & (lum > 120) & (sat < 40) & (lum > inner[:, :3].astype(int).mean(1) + 45)
            if m.any():
                row[m] = np.where((inner[m, 3] > 0)[:, None], inner[m], 0)


def by_hand(a, name):
    """The named spots of one sprite ("folder/sprite")."""
    if "infant_revenant" in name:
        ink_halo(a)
    if "infant_revenant" in name or GHOSTS.search(name):
        dots(a)
    if BY_HAND.search(name + ".") and "infant_revenant" not in name:
        bright_bits(a)
    if "witch_fang" in name:
        floor_strip(a)
    if "bloated_mass" in name:  # the see-through edge of the sheet's floor
        a[-2:] = 0
    if name.split("/")[0] in ("gnosis", "harmonia", "genesis") and "/face_" in name:
        cut_edges(a, "b")
    if name.startswith("purrsec/face_"):
        cut_edges(a, "blr")
    if name.startswith("oldman/face_"):
        ink_back(a)
    if name.startswith("aoife/face_"):
        cut_edges(a, "l", 2)
    fleck(a, FLECKS.get(name, ()))
    fill_holes(a, HOLES.get(name, ()))


def one_pass(a, path):
    if GHOSTS.search(os.path.basename(path)):
        return ghost_specks(a)
    if path.endswith("faces.webp"):
        kill = np.zeros(a.shape[:2], bool)
        for x, y, w, h in face_cells(path):
            cell = a[y:y + h, x:x + w]
            s = strays(cell, edge_only=True)
            s |= residue(np.where(s[..., None], 0, cell))
            s[-3:] = False  # the cut-off bottom of the portrait
            s[:2] = s[:, :2] = s[:, -2:] = False  # and hair cut off by the box
            kill[y:y + h, x:x + w] |= s
        return kill
    kill = strays(a) | soft_paper(a, "/enemies/" in path)
    key = "/".join(path.replace(os.sep, "/").split("/")[-2:])
    if key in TRAPPED:
        kill |= trapped(a, TRAPPED[key])
    if key in PAPER:
        kill |= paper(a, PAPER[key])
    if "/weapons/" not in path and "portrait" not in path:
        kill |= ground(a)
    res = residue(np.where(kill[..., None], 0, a))
    res[-2:] = False  # the grey ground strip some figures stand on
    return kill | res


def pale_edge(f):
    """The last line of a portrait, on any side: where the sheet it was cut from had a pale frame, some of it
    is mixed into that line, and it shows as a white thread under the shoulders. The line inside it takes its place."""
    if min(f.shape[:2]) < 20:
        return
    for g in (f, f[::-1], f.transpose(1, 0, 2), f.transpose(1, 0, 2)[::-1]):
        m = (g[0, :, 3] > 120) & (g[2, :, 3] > 120)
        if m.sum() < 12:
            continue
        line = g[:4, m, :3].astype(float).mean(2)
        step = [np.abs(line[i] - line[i + 1]).mean() for i in range(3)]
        if (line[0] - line[1]).mean() > 14 and step[0] > 1.4 * max(step[1], step[2]):
            g[0] = g[1]


def clean(a, key):
    """Clean one sprite (an RGBA array, changed in place). key: its path, which picks the rules. Returns how many pixels changed."""
    before = a.copy()
    if key.endswith("faces.webp") or key.endswith("portrait.png"):
        paint_pockets(a, key)
    keep = np.zeros(a.shape[:2], bool)  # the art around a painted-back hole: the rules took it for paper once already
    for x, y, *_ in HOLES.get("/".join(key.replace(os.sep, "/")[:-4].split("/")[-2:]), ()):
        r = 16 if "portrait" in key else 9
        keep[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1] = True
    for _ in range(0 if BY_HAND.search(key) else 20):  # passes until nothing more comes off (each one can expose a speck the last one hid)
        kill = one_pass(a, key) & ~keep
        if not kill.any():
            break
        a[kill] = 0
    if not BY_HAND.search(key) and not GHOSTS.search(key):
        ink_edge(a)
        if not key.endswith("faces.webp") and "special" not in key:
            portrait = "portrait" in key
            edge_dots(a, 45 if portrait else 6, 0.25 if portrait else 0.12)
            if "bloated_mass" in key:
                rim(a)
            loose(a)
            if portrait:
                portrait_frame(a)
    if key.endswith("faces.webp"):
        for face, (x, y, w, h) in face_cells(key, True).items():
            by_hand(a[y:y + h, x:x + w], os.path.basename(os.path.dirname(key)) + "/" + face)
            pale_edge(a[y:y + h, x:x + w])
            face_rim(a[y:y + h, x:x + w])
            face_named(a[y:y + h, x:x + w], os.path.basename(os.path.dirname(key)) + "/" + face)
    else:
        by_hand(a, "/".join(key.replace(os.sep, "/")[:-4].split("/")[-2:]))
    return int(((a != before).any(2) & ((a[..., 3] > 0) | (before[..., 3] > 0))).sum())


def store(a, path):
    """Save a sprite, or a sheet of them (those are lossless WebP, tools/pack_sheets.py)."""
    Image.fromarray(a).save(path, **({"lossless": True, "quality": 100, "method": 6} if path.endswith(".webp") else {"optimize": True}))


def clean_file(path, dry=False):
    a = np.array(Image.open(path).convert("RGBA"))
    n = clean(a, path)
    if n and not dry:
        store(a, path)
    return n


def clean_sheet(job):
    """One packed sheet: each sprite in it cut out, cleaned and put back. job: (sheet, [(sprite, box)], dry)."""
    sheet, parts, dry = job
    path, found = os.path.join(ROOT, "..", sheet), []
    arr = np.array(Image.open(path).convert("RGBA"))
    for key, (x, y, w, h) in parts:
        part = arr[y:y + h, x:x + w].copy()
        n = clean(part, os.path.join(ROOT, "..", key))
        if n:
            arr[y:y + h, x:x + w] = part
            found.append((n, key))
    if found and not dry:
        store(arr, path)
    return found, len(parts)


def clean_one(job):
    f, dry = job
    n = clean_file(f, dry)
    return ([(n, os.path.relpath(f))] if n else []), 1


def packed(dry=False):
    """The jobs for the sprites already packed in sheets (tools/pack_sheets.py)."""
    sprites = os.path.join(ROOT, "sprites.js")
    if not os.path.exists(sprites):
        return []
    atlas = json.loads(re.search(r"window\.DX_ATLAS = (\{.*?\});\n", open(sprites).read(), re.S).group(1))
    sheets = {}
    for key, (sheet, *box) in sorted(atlas.items()):
        if not SKIP.search(key):
            sheets.setdefault(sheet, []).append((key, box))
    return [(sheet, parts, dry) for sheet, parts in sheets.items()]


def targets():
    for d in FOLDERS:
        for f in sorted(glob.glob(os.path.join(ROOT, d, "*.png")) + glob.glob(os.path.join(ROOT, d, "faces.webp"))):
            if not SKIP.search(os.path.basename(f)) and not re.search(r"(^|_)sheet\d*\.(png|webp)$", os.path.basename(f)):
                yield f


if __name__ == "__main__":
    args = sys.argv[1:]
    dry = "--dry" in args
    files = [f for f in args if f != "--dry"]
    total = count = 0
    with Pool() as pool:  # sheets and files are independent of each other
        for found, done in [*([] if files else pool.map(clean_sheet, packed(dry), 1)),
                            *pool.map(clean_one, [(f, dry) for f in files or list(targets())], 1)]:
            for n, name in found:
                print(f"{n:6d}  {name}")
                total += n
            count += done
    print(f"{total} stray pixels {'found' if dry else 'cleaned'} in {count} sprites and sheets")
