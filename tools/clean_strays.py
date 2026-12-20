"""Remove leftover sheet paper (stray white pixels) from the finished sprites in assets/.

The figures were cut from drawings on paper, and some of the paper stayed: a pale fringe on the outline, and
specks or streaks wedged in the gaps of hair and limbs. Those show as white flecks on the dark stages.

A stray is a small patch of pale, colourless pixels (lum > LUM, sat < SAT) that either touches the transparency
(a fringe), or is a thin streak almost entirely surrounded by black outline or transparency (a gap). The art's
own whites are warm (laces, socks, a shirt) or compact (an eye's shine), so they stay.

The grey floor slab some sheets drew between the feet goes too: the game draws its own shadow.

Face sheets (faces.png) only lose fringe: the whites inside a face are eyes and teeth. Each face's bottom rows
are kept too: the portraits are cut off there on purpose.

usage: python3 tools/clean_strays.py [--dry] [files...]   (no files: every sprite in FOLDERS)
Run it after the build_* and pack_faces tools. Running it twice changes nothing more.
"""
import glob
import json
import os
import re
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

LUM, SAT = 150, 18
ROOT = os.path.join(os.path.dirname(__file__), "..", "assets")
FOLDERS = ["protagonist", "aoife", "grenkov", "isabella", "blanche", "kaz", "purrsec", "oldman", "daemon",
           "wren", "billy", "outfits/*", "weapons", "enemies"]
# Pale on purpose: spirits drawn in white and grey, whose whole body would read as paper.
# Swings: the white swoosh of the trail is meant to be there.
SKIP = re.compile(r"_swing")
# Ghosts are drawn in white and grey: only pure white specks on their edge (paper) go; wisps and eyes stay.
# Paper trapped inside a special move's ring: too big for the rules above, so named here (x, y seeds).
TRAPPED = {"blanche/c_special.png": [(126, 57), (56, 57), (117, 126)]}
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


def face_cells(path):
    """The [x, y, w, h] boxes of the faces in a faces.png, from the manifest next to it."""
    folder = os.path.dirname(path)
    mf = os.path.join(folder, "manifest.js")
    if os.path.exists(mf):
        sprites = json.loads(re.search(r"=\s*(\{.*\})", open(mf).read(), re.S).group(1))["sprites"]
    else:  # an outfit: its entry in the outfits' shared manifest
        mf = os.path.join(os.path.dirname(folder), "manifest.js")
        sprites = json.loads(re.search(r"=\s*(\{.*\})", open(mf).read(), re.S).group(1))[os.path.basename(folder)]
    return [tuple(v) for k, v in sprites.items() if k.startswith("face_") and len(v) == 4]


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


def one_pass(a, path):
    if GHOSTS.search(os.path.basename(path)):
        return ghost_specks(a)
    if path.endswith("faces.png"):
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
    if "/weapons/" not in path and "portrait" not in path:
        kill |= ground(a)
    res = residue(np.where(kill[..., None], 0, a))
    res[-2:] = False  # the grey ground strip some figures stand on
    return kill | res


def clean_file(path, dry=False):
    """Passes until nothing more comes off (each one can expose a speck the last one hid), at most 20."""
    a = np.array(Image.open(path).convert("RGBA"))
    n = 0
    for _ in range(20):
        kill = one_pass(a, path)
        if not kill.any():
            break
        n += int(kill.sum())
        a[kill] = 0
    if n and not dry:
        Image.fromarray(a).save(path, optimize=True)
    return n


def targets():
    for d in FOLDERS:
        for f in sorted(glob.glob(os.path.join(ROOT, d, "*.png"))):
            if not SKIP.search(os.path.basename(f)) and not re.search(r"(^|_)sheet\d*\.png$", os.path.basename(f)):
                yield f


if __name__ == "__main__":
    args = sys.argv[1:]
    dry = "--dry" in args
    files = [f for f in args if f != "--dry"] or list(targets())
    total = 0
    for f in files:
        n = clean_file(f, dry)
        if n:
            print(f"{n:6d}  {os.path.relpath(f)}")
        total += n
    print(f"{total} stray pixels {'found' if dry else 'removed'} in {len(files)} files")
