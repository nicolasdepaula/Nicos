#!/usr/bin/env python3
"""Build the game's sprites from the Super Random reference atlas PNGs.

The atlas PNGs are 4x nearest-neighbour enlargements of real pixel art. art/src holds them
reduced back to native size (one file per atlas cell, named after the atlas: section_index_name).
This script never repaints the art: it cuts layers apart, lines them up and writes:

  assets/hero/face_*.png       registered 64x64 face kit (base, eyes 1-4, mouths 1-4, M and F)
  assets/hero/hair_*.png       hairstyles fitted to the face kit (portrait / street view)
  assets/hero/maskp_*.png      masks fitted to the face kit
  assets/hero/street_*.png     outfit "hero" figures with the head taken off (a face-kit head goes on)
  assets/hero/combat_*.png     rear combat outfits with the head taken off
  assets/hero/chead_*.png      rear combat hairstyles
  assets/hero/maskc_*.png      rear combat masks
  assets/hero/{body,outfit,maskicon}_*.png   creator thumbnails
  assets/enemies/*.png         enemies (paper left between the legs removed)
  assets/hero/manifest.js      anchors and palettes (window.PV_ART)

Composites are made at runtime in a shared "HD" grid, so layers drawn at different pixel
densities line up (faux pixel): street = figure x3 + face kit x1, combat = outfit x4 + hair x3
+ mask at the scale the manifest gives. Cut-out figures also lose the pale paper fringe outside
their outline.

  python3 tools/build_art.py
"""
import json
import os
import shutil
from collections import Counter, deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art", "src")
OUT = os.path.join(ROOT, "assets")
HERO = os.path.join(OUT, "hero")
INK = np.array([37, 30, 43, 255], np.uint8)  # the face kit's outline colour

HAIRS = ["M1", "M2", "M3", "M4", "M5", "F1", "F2", "F3", "F4", "F5"]
OUTFITS = ["Hoodie", "Leather", "Delinquent", "Bomber", "Tactical", "Layered", "Track", "Workwear", "Vigilante"]
MASKS = {"hockey": "Hockey", "bandana": "Bandana", "ski": "Ski", "respirator": "Respirator", "plague": "Plague", "wrap": "Face_wrap"}
HIDES_HAIR = ["ski", "wrap"]
ENEMIES = ["street_thug", "gang_member", "club_brawler", "debt_collector", "yakuza_enforcer", "corrupt_cop",
           "private_security", "assassin", "hitman", "sniper", "rioter", "fanatic_cultist", "madman",
           "serial_killer", "chemist", "hacker", "informant", "gang_leader", "executive", "masked_boss"]
BODIES = ["M1", "M2", "M3", "F1", "F2", "F3"]
PALETTE = {  # atlas page 18
    "skin": ["#f9dbb6", "#ffc58d", "#d69a70", "#a76b50", "#784c3e"],
    "hair": ["#302733", "#714638", "#a34f38", "#e9b779", "#a69b97"],
    "eye": ["#63413d", "#ae774b", "#82865a", "#697a9b", "#a59ca1"],
}
EYE_W = {"F4": 4}  # side-swept bob: its fringe is drawn over the near eye
CLIP_ROW = 17  # face-kit rows above this (the skull above the brows) show only under hair

MAN = {}


# ------------------------------------------------------------------ helpers
def src(pattern):
    hits = sorted(f for f in os.listdir(SRC) if f.startswith(pattern))
    if not hits:
        raise SystemExit(f"missing source {pattern}*")
    return np.asarray(Image.open(os.path.join(SRC, hits[0])).convert("RGBA")).copy()


def defringe(a):
    """Peel the pale fringe the paper left outside the black outline: light pixels that
    touch transparency and sit right next to an outline pixel."""
    a = a.copy()
    op = a[..., 3] > 0
    L = lum(a)
    ink = op & (L < 60)
    def n4(m):
        o = np.zeros_like(m)
        o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
        return o
    pad = np.pad(~op, 1, constant_values=True)[1:-1, 1:-1]
    out = np.zeros_like(op)
    out[1:] |= pad[:-1]; out[:-1] |= pad[1:]; out[:, 1:] |= pad[:, :-1]; out[:, :-1] |= pad[:, 1:]
    out[0, :] = out[-1, :] = True; out[:, 0] = out[:, -1] = True
    fringe = op & ~ink & (L >= 60) & out & n4(ink)
    a[fringe] = 0
    return a


DEFRINGE = ("street_", "outfit_", "combat_", "chead_", "body_", "maskc_")


def save(a, name, folder=HERO):
    a = np.asarray(a, np.uint8)
    if name.startswith(DEFRINGE) or folder != HERO:
        a = defringe(a)
    Image.fromarray(a).save(os.path.join(folder, name + ".png"), optimize=True)


def lum(p):
    p = np.asarray(p, float)
    return p[..., 0] * 0.3 + p[..., 1] * 0.5 + p[..., 2] * 0.2


def opaque(a):
    return a[..., 3] > 0


def bbox(m):
    ys, xs = np.where(m)
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def trim(a, pad=0):
    x0, y0, x1, y1 = bbox(opaque(a))
    a = a[y0:y1 + 1, x0:x1 + 1]
    if pad:
        a = np.pad(a, ((pad, pad), (pad, pad), (0, 0)))
    return a, x0 - pad, y0 - pad


def components(m, conn8=True):
    H, W = m.shape
    seen = np.zeros_like(m)
    steps = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (1, -1), (-1, 1), (-1, -1)] if conn8 else [])
    for y in range(H):
        for x in range(W):
            if m[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = 1; comp = []
                while q:
                    cy, cx = q.popleft(); comp.append((cy, cx))
                    for dy, dx in steps:
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = 1; q.append((ny, nx))
                yield comp


def drop_specks(a, n):
    for comp in list(components(opaque(a))):
        if len(comp) < n:
            for y, x in comp:
                a[y, x] = 0
    return a


def near(m, r=1):
    """Pixels within r (8-neighbourhood) of m."""
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


def rescale(a, sx, sy=None):
    """Reduce soft pixel art: each target pixel takes the outline colour when the outline
    dominates its source footprint, else the footprint pixel closest to the footprint mean."""
    sy = sx if sy is None else sy
    a = a.astype(float)
    H, W = a.shape[:2]
    h, w = int(round(H * sy)), int(round(W * sx))
    out = np.zeros((h, w, 4))
    for y in range(h):
        y0 = int(y / sy); y1 = max(y0 + 1, int((y + 1) / sy))
        for x in range(w):
            x0 = int(x / sx); x1 = max(x0 + 1, int((x + 1) / sx))
            b = a[y0:y1, x0:x1].reshape(-1, 4)
            op = b[b[:, 3] > 0]
            if len(op) * 2 < len(b) or not len(op):
                continue
            L = lum(op)
            if (L < 60).sum() * 3 >= len(op):
                out[y, x] = op[L.argmin()]
                continue
            m = op[:, :3].mean(0)
            out[y, x] = op[np.abs(op[:, :3] - m).sum(1).argmin()]
    return out.astype(np.uint8)


def is_skin(a):
    a = a.astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (r > 170) & (g > 110) & (r - b > 60) & (g - b > 25) & (g < 225)


def is_hairy(a):
    """Warm hair tones, highlights included (not skin, not outline)."""
    a = a.astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (r > b + 12) & (r >= g) & (lum(a) >= 40) & (lum(a) < 215) & ~is_skin(a)


def mannequin_skin(a, strict=False):
    """The flat skin of the atlas mannequins (mask sheets), never mask plastic or cloth."""
    a = a.astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    flat = (r > 200) & (r - b >= 95) & (g < 215) & (g > 140)
    # lit and shaded skin, judged by hue rather than value (mask cloth is never this warm-peach)
    rr = np.maximum(r, 1)
    hue = (r > 150) & (r - b >= 60) & (g / rr > 0.55) & (g / rr < 0.92) & (b / rr > 0.45) & (b / rr < 0.72)
    if strict:  # pale tan masks (the plague beak) sit close to shaded skin
        hue &= (r - b) >= 0.40 * rr
    return flat | hue


# ------------------------------------------------------------------ face kit (portrait)
def build_face():
    base = src("face_M_Blank_base")
    save(base, "face_base")
    for g in "MF":
        for i in range(1, 5):
            save(src(f"face_{g}_Eye_{i}"), f"face_eye{i}_{g}")
            save(src(f"face_{g}_Mouth_{i}"), f"face_mouth{i}_{g}")
    hm = opaque(base)
    x0, y0, x1, y1 = bbox(hm)
    ys, xs = np.where(hm)
    chin_x = int(round(xs[ys == y1].mean()))
    MAN["face"] = {"w": 64, "h": 64, "head": [x0, y0, x1, y1], "chin": [chin_x, y1], "faceCx": 36}
    return base


def build_hair():
    """Atlas hairstyles fitted over the face kit. The hair sheets carry no face, so each style
    is scaled and placed to cover the top of the skull while leaving the eyes, brows and lower
    face clear, at a believable size against the head, reaching the back of the head. Above the
    hair's top edge the game clips the face kit's skull, so the hair makes the top of the head."""
    base = src("face_M_Blank_base")
    head = opaque(base)
    eyel = np.zeros(head.shape, bool)
    for g in "MF":
        for i in range(1, 5):
            eyel |= opaque(src(f"face_{g}_Eye_{i}"))
    rows = np.arange(64)[:, None]; cols = np.arange(64)[None, :]
    top = head & (rows < CLIP_ROW)
    eyes = eyel & (rows >= 25); brows = eyel & (rows < 25)
    low = head & (rows >= 37) & (cols >= 18) & (cols <= 52)
    hx0 = bbox(head)[0]
    hw0 = bbox(head)[2] - hx0 + 1
    MAN["hair"] = {}
    for hid in HAIRS:
        sec = "07" if hid[0] == "M" else "08"
        raw = src(f"{sec}_0{hid[1]}_{hid}")
        best = None
        for s in np.arange(0.50, 0.72, 0.02):
            h = trim(drop_specks(rescale(raw, s), 4))[0]
            m = opaque(h); hh, hw = m.shape
            for y in range(-30, 6):
                for x in range(-30, 12):
                    C = np.zeros(head.shape, bool)
                    y0, x0, y1, x1 = max(0, y), max(0, x), min(64, y + hh), min(64, x + hw)
                    if y1 <= y0 or x1 <= x0 or x > hx0 - 4:  # the hair must wrap the back of the head
                        continue
                    C[y0:y1, x0:x1] = m[y0 - y:y1 - y, x0 - x:x1 - x]
                    sc = (10 * (C & top).sum() / top.sum() - EYE_W.get(hid, 20) * (C & eyes).sum() / eyes.sum()
                          - 4 * (C & brows).sum() / brows.sum() - 10 * (C & low).sum() / low.sum()
                          - 5 * abs(hw / hw0 - 1.25))
                    if best is None or sc > best[0]:
                        best = (sc, h, x, y)
        _, h, x, y = best
        # ears showing through the hair: skin-toned blobs in the lower half (alpha 254 flag)
        for c in components(is_skin(h) & opaque(h), conn8=False):
            if len(c) >= 8 and np.mean([p[0] for p in c]) > 0.45 * h.shape[0]:
                for py, px in c:
                    h[py, px, 3] = 254
        save(h, f"hair_{hid}")
        MAN["hair"][hid] = [int(x), int(y)]
    MAN["face"]["clipRow"] = CLIP_ROW


def mask_layer(a, keep_all_ink=False, solid=False, strict=False):
    """Mask pixels from an atlas mask cell: everything that is not mannequin skin, plus the
    outline where it borders the mask. solid: drop thin (1-2 px) strokes first, which are the
    soft edge of the mannequin's own outline rather than mask."""
    op = opaque(a)
    sk = mannequin_skin(a, strict) & op
    ink = op & (lum(a) < 60)
    body = op & ~sk & ~ink
    if solid:
        core = ~near(~body, 1)
        body = body & near(core, 2)
    keep = body | (ink & (near(body, 2 if solid else 1) if not keep_all_ink else op))
    if solid:  # soft edge pixels between the mask and its outline
        keep |= op & ~sk & near(body, 1) & near(ink, 1)
    if solid:  # the dark outline round the mask's outer edge, wherever the cell has one
        keep |= op & (lum(a) < 100) & near(body, 1) & near(~op, 1)
    out = a.copy()
    out[~keep] = 0
    if solid:  # loose bits of the mannequin
        comps = list(components(opaque(out)))
        big = max(len(c) for c in comps)
        for c in comps:
            if len(c) < big * 0.08:
                for y, x in c:
                    out[y, x] = 0
        return out
    return drop_specks(out, 6)


def build_mask_portraits():
    """Front views (head-on) fitted over the 3/4 face kit: scaled to the head, narrowed a touch
    and centred on the face side. Full-head masks (ski, hood) cover the whole head."""
    hx0, hy0, hx1, hy1 = MAN["face"]["head"]
    MAN["maskp"] = {}
    for mid, name in MASKS.items():
        a = src(f"16_{list(MASKS).index(mid) * 5 + 2:02d}_{name}_Front")
        # the head of the mannequin: rows above the neck (narrowest row in the lower half)
        op = opaque(a)
        H = a.shape[0]
        widths = [op[y].sum() for y in range(H)]
        x0, y0, x1, y1 = bbox(op)
        neck = min(range(int(H * 0.55), H - 2), key=lambda y: widths[y] if widths[y] else 999)
        headw = np.where(op[y0:neck].any(0))[0]
        hw = headw.max() - headw.min() + 1
        hh = neck - y0
        full = mid in HIDES_HAIR
        s = (hy1 - hy0 + 1) / hh
        sx = s * (1.0 if full else 0.86)
        lay = mask_layer(a, keep_all_ink=full)
        lay = rescale(lay, sx, s)
        lay = drop_specks(lay, 4)
        cx_src = (headw.min() + headw.max() + 1) / 2 * sx
        cx_dst = (hx0 + hx1 + 1) / 2 if full else MAN["face"]["faceCx"] + 1
        if full:
            # cover the whole head silhouette: a touch wider than the kit head
            grow = (hx1 - hx0 + 3) / (hw * sx)
            if grow > 1:
                lay = rescale(np.asarray(Image.fromarray(lay).resize((int(lay.shape[1] * grow + 0.5), int(lay.shape[0] * grow + 0.5)), Image.NEAREST)), 1.0)
                cx_src *= grow
                s *= grow
        x = int(round(cx_dst - cx_src))
        y = int(round(hy0 - y0 * s)) - (2 if full else 0)
        lay, ox, oy = trim(lay)
        save(lay, f"maskp_{mid}")
        MAN["maskp"][mid] = [x + ox, y + oy]
        icon, _, _ = trim(a)
        save(icon, f"maskicon_{mid}")


# ------------------------------------------------------------------ street (front) figures
# hero figures whose face is covered (the Vigilante's wrap): chin row and face centre, native px
CHIN = {"MVigilante": (15, 35), "FVigilante": (16, 27)}


def face_box(a, key=""):
    """Face of an outfit hero figure: x0, top, x1, chin."""
    if key in CHIN:
        chin, cx = CHIN[key]
        return cx - 5, chin - 9, cx + 5, chin
    sk = is_skin(a) & opaque(a)
    sk[40:] = False
    # the face is the highest sizeable skin blob (tan clothing lower down can be bigger)
    blobs = [c for c in components(sk, conn8=False) if len(c) >= 40]
    best = min(blobs, key=lambda c: min(p[0] for p in c))
    top = min(p[0] for p in best)
    # a bare neck and shoulders join the face blob: a head is never more than 11 rows of skin
    chin = min(max(p[0] for p in best), top + 11)
    xs = [p[1] for p in best if p[0] <= chin]
    return min(xs), top, max(xs), chin


def strip_street(a, key=""):
    """Take the head off an outfit hero figure. Hair hanging below the chin goes too, and the
    shoulder it hid is filled from the clothing beside it and outlined."""
    a = a.copy()
    H, W = a.shape[:2]
    fx0, fy0, fx1, chin = face_box(a, key)
    gone = np.zeros((H, W), bool)
    gone[: chin + 1] = opaque(a)[: chin + 1]
    hairy = is_hairy(a) & opaque(a)
    q = deque([(y, x) for y in (chin - 1, chin) for x in range(W) if gone[y, x]])
    while q:
        cy, cx = q.popleft()
        for dy, dx in ((1, 0), (0, 1), (0, -1), (1, 1), (1, -1)):
            ny, nx = cy + dy, cx + dx
            if chin < ny < chin + 12 and 0 <= nx < fx0 and not gone[ny, nx] and hairy[ny, nx]:
                gone[ny, nx] = 1
                q.append((ny, nx))
    # loose ends of the ponytail further down: exact colours of this figure's own hair
    hair_cols = {tuple(c) for c in a[: chin + 1][(hairy & gone)[: chin + 1]][:, :3].tolist()}
    for y in range(chin + 1, min(H, chin + 22)):
        for x in range(0, fx1):
            if a[y, x, 3] and tuple(a[y, x, :3].tolist()) in hair_cols:
                gone[y, x] = 1
    # paper showing between ponytail and shoulder
    paper = opaque(a) & (a[..., :3].min(2) > 185)
    paper[: chin + 1] = False; paper[chin + 22:] = False; paper[:, fx0:] = False
    gone |= paper
    low = gone.copy(); low[: chin + 1] = False
    a[gone] = 0
    filled = np.zeros((H, W), bool)
    for y in range(chin + 1, min(H, chin + 12)):
        for x in sorted(np.where(low[y])[0], reverse=True):
            right = [xx for xx in range(x + 1, W) if a[y, xx, 3]]
            below = a[y + 1:y + 14, x, 3].any()
            if not right or not below:
                continue
            pool = [tuple(a[yy, xx]) for yy in range(max(0, y - 2), min(H, y + 3)) for xx in right[:8]
                    if a[yy, xx, 3] and 50 < lum(a[yy, xx]) < 190 and not filled[yy, xx]
                    and not is_skin(a[yy:yy + 1, xx:xx + 1])[0, 0]]
            if pool:
                a[y, x] = Counter(pool).most_common(1)[0][0]
                filled[y, x] = 1
    for y, x in zip(*np.where(filled)):
        if x == 0 or y == 0 or not a[y, x - 1, 3] or not a[y - 1, x, 3]:
            a[y, x] = INK
    # the ground shadow some cells carry under the feet
    sh = opaque(a) & (a[..., :3].max(2) - a[..., :3].min(2) < 20) & (lum(a) > 120)
    sh[: H - 3] = False
    a[sh] = 0
    # strands thinner than 3 px left of the face, by the shoulder: the ponytail's outline
    op = opaque(a)
    core = op & ~near(~op, 1)
    thin = op & ~near(core, 1)
    thin[: chin + 1] = False; thin[chin + 22:] = False; thin[:, max(0, fx0 - 3):] = False
    a[thin] = 0
    # only the figure itself stays: loose ends of a cut ponytail go
    comps = sorted(components(opaque(a)), key=len)
    for comp in comps[:-1]:
        for y, x in comp:
            a[y, x] = 0
    return a, ((fx0 + fx1) // 2, chin)


# leftover hair strands the automatic strip cannot tell from clothing: (x0, y0, x1, y1) in trimmed street px
ERASE = {"F4": [(0, 0, 14, 6)]}


def build_street():
    MAN["street"] = {}
    for gi, g in enumerate("MF"):
        for oi, o in enumerate(OUTFITS):
            sec = 2 + oi // 3
            idx = (oi % 3) * 10 + gi * 5 + 1
            raw = src(f"0{sec}_{idx:02d}_{o}_{g}_Hero")
            save(raw, f"outfit_{g}{oi + 1}")
            body, (cx, chin) = strip_street(raw, g + o)
            body, ox, oy = trim(body)
            for x0, y0, x1, y1 in ERASE.get(f"{g}{oi + 1}", []):  # hand-picked leftovers (trimmed coords)
                body[y0:y1, x0:x1] = 0
            save(body, f"street_{g}{oi + 1}")
            MAN["street"][f"{g}{oi + 1}"] = [int(cx - ox), int(chin - oy)]


# ------------------------------------------------------------------ combat (rear view)
# head-removal limits per combat outfit: (lowest head row, leftmost head column), native px
CUT = {"Hoodie": (18, 35), "Leather": (19, 36), "Delinquent": (19, 32), "Bomber": (17, 34), "Tactical": (18, 17),
       "Layered": (19, 25), "Track": (17, 27), "Workwear": (17, 30), "Vigilante": (16, 49)}


# rear braid F5 floods into the warm waist sash below row 57: (from row, x0, x1, last row)
TAIL_CLAMP = {"F5": (57, 23, 32, 71)}


def head_pixels(a, max_y, min_x=0, warm=True):
    """The head of a rear combat figure: warm hair/skin pixels flooded from the top rows (no
    lower than max_y), plus the outline around them."""
    op = opaque(a)
    H, W = op.shape
    col = op & (lum(a) >= 40) & ((a[..., 0].astype(int) > a[..., 2].astype(int) + 3) if warm else True)
    col[max_y + 1:] = False
    col[:, :min_x] = False
    seeds = [(y, x) for y in range(0, 4) for x in range(W) if col[y, x]]
    m = np.zeros_like(op)
    q = deque(seeds)
    for y, x in seeds:
        m[y, x] = 1
    while q:
        cy, cx = q.popleft()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < H and 0 <= nx < W and col[ny, nx] and not m[ny, nx]:
                    m[ny, nx] = 1; q.append((ny, nx))
    ink = op & (lum(a) < 40)
    m |= ink & near(m, 1)
    m[max_y + 3:] = False
    return m


def match(a_mask, b_mask, rng):
    """Translation of b over a (same scale) that best overlaps the two masks."""
    best = None
    Ha, Wa = a_mask.shape
    Hb, Wb = b_mask.shape
    for dy in range(-rng, rng + 1):
        for dx in range(-rng, rng + 1):
            ay0, ax0 = max(0, dy), max(0, dx)
            by0, bx0 = max(0, -dy), max(0, -dx)
            h = min(Ha - ay0, Hb - by0); w = min(Wa - ax0, Wb - bx0)
            if h <= 0 or w <= 0:
                continue
            A = a_mask[ay0:ay0 + h, ax0:ax0 + w]; B = b_mask[by0:by0 + h, bx0:bx0 + w]
            s = (A & B).sum() / max(1, (A | B).sum())
            if best is None or s > best[0]:
                best = (s, dx, dy)
    return best


def up(a, k):
    return a.repeat(k, 0).repeat(k, 1)


def build_combat():
    MAN["combat"] = {}
    ref = src("10_01_Hoodie")
    ref_head = head_pixels(ref, *CUT["Hoodie"])
    # every outfit: take the head off, and find where the reference (hoodie) head sits on it
    for oi, o in enumerate(OUTFITS):
        a = src(f"10_{oi + 1:02d}_{o}")
        hm = head_pixels(a, *CUT[o])
        s, dx, dy = match(hm, ref_head, 24)
        body = a.copy(); body[hm] = 0
        # the head's anti-aliased rim and ear outline survive the flood: clear everything above
        # the first row where the shoulders start (a run of 8+ opaque pixels)
        bo = opaque(body)
        for top in range(body.shape[0]):
            run = best_run = 0
            for v in bo[top]:
                run = run + 1 if v else 0; best_run = max(best_run, run)
            if best_run >= 8:
                break
        body[:top] = 0
        body = drop_specks(body, 10)
        body, ox, oy = trim(body)
        save(body, f"combat_{oi + 1}")
        # anchor: top-left of the reference head grid, in this body's native pixels
        MAN["combat"][str(oi + 1)] = [int(dx - ox), int(dy - oy)]
    # hairstyles: lift the head off each hair reference and place it against the reference
    # hoodie at 3/4 scale (hair art is drawn 4/3 larger), found by lining up the hoodies
    R4 = up(opaque(ref) & ~ref_head, 4)
    MAN["chead"] = {}
    for i, hid in enumerate(HAIRS):
        a = src(f"11_{i + 1:02d}_{hid}")
        hm = head_pixels(a, a.shape[0] - 1)
        if hid in TAIL_CLAMP:  # long hair lying over the clothing: keep only its own column band
            y0, x0, x1, y1 = TAIL_CLAMP[hid]
            hm[y0:, :x0] = False; hm[y0:, x1 + 1:] = False; hm[y1:] = False
        hood = up(opaque(a) & ~near(hm, 1), 3)
        # coarse search on a reduced grid, then refine
        Rs, Hs = R4[::4, ::4], hood[::4, ::4]
        _, cx, cy = match(Rs, Hs, 30)
        best = None
        for dy in range(cy * 4 - 6, cy * 4 + 7):
            for dx in range(cx * 4 - 6, cx * 4 + 7):
                ay0, ax0 = max(0, dy), max(0, dx); by0, bx0 = max(0, -dy), max(0, -dx)
                h = min(R4.shape[0] - ay0, hood.shape[0] - by0); w = min(R4.shape[1] - ax0, hood.shape[1] - bx0)
                A = R4[ay0:ay0 + h, ax0:ax0 + w]; B = hood[by0:by0 + h, bx0:bx0 + w]
                sc = (A & B).sum() / max(1, (A | B).sum())
                if best is None or sc > best[0]:
                    best = (sc, dx, dy)
        head = a.copy(); head[~hm] = 0
        head, ox, oy = trim(head)
        # skin (ears, nape) is flagged with alpha 254 for the game's recolouring: hair
        # highlights in these refs share skin colours, so only skin-toned blobs low on the
        # face side of the head count
        H, W = head.shape[:2]
        for c in components(is_skin(head) & opaque(head), conn8=False):
            ys = [p[0] for p in c]; xs = [p[1] for p in c]
            if len(c) >= 6 and np.mean(ys) > 0.4 * min(H, 40) and np.mean(xs) > 0.55 * W:
                for y, x in c:
                    head[y, x, 3] = 254
        save(head, f"chead_{hid}")
        # position of the head in reference-hoodie HD units (x4 grid)
        MAN["chead"][hid] = [int(best[1] + ox * 3), int(best[2] + oy * 3), round(float(best[0]), 3)]
    # masks, battle view: the mannequin in each cell strikes the same pose as the combat
    # figures, so its silhouette is fitted (scale and offset) over the reference hoodie figure
    MAN["maskc"] = {}
    refm = opaque(ref)
    m5 = bbox(head_pixels(src("11_05_M5"), src("11_05_M5").shape[0] - 1))
    skull5_w = m5[2] - m5[0] + 1
    for mi, (mid, name) in enumerate(MASKS.items()):
        a = src(f"16_{mi * 5 + 5:02d}_{name}_Battle")
        man = opaque(a)
        best = None
        for k in np.arange(0.30, 0.86, 0.02):  # mannequin px -> native combat px
            h, w = max(1, round(man.shape[0] * k)), max(1, round(man.shape[1] * k))
            m = np.array(Image.fromarray(man.astype(np.uint8) * 255).resize((w, h), Image.NEAREST)) > 127
            for dy in range(-30, refm.shape[0] - h // 2):
                for dx in range(-w // 2, refm.shape[1] - w // 2):
                    ay0, ax0 = max(0, dy), max(0, dx); by0, bx0 = max(0, -dy), max(0, -dx)
                    hh = min(refm.shape[0] - ay0, h - by0); ww = min(refm.shape[1] - ax0, w - bx0)
                    if hh <= h // 2 or ww <= w // 2:
                        continue
                    A = refm[ay0:ay0 + hh, ax0:ax0 + ww]; B = m[by0:by0 + hh, bx0:bx0 + ww]
                    # the cell is cut at the waist: compare only the rows it covers
                    sc = (A & B).sum() / max(1, (A | B).sum() + (B.sum() - B[:hh, :ww].sum()))
                    if best is None or sc > best[0]:
                        best = (sc, float(k), dx, dy)
        sc, k, dx, dy = best
        # masks on the bare skull go over the buzz-cut head (M5), which is the bare skull as
        # drawn in the combat frame: same width, tops level
        row = np.where(man[15])[0]
        if mid not in HIDES_HAIR:
            bx, by = MAN["chead"]["M5"][:2]
            bw = skull5_w * 3  # HD
            skw = man[:40].sum(1).max() if mid == "hockey" else hock_w
            hock_w = skw
            k = bw / 4 / skw
            dx = (bx + bw / 2) / 4 - k * (row[0] + row[-1]) / 2
            dy = by / 4
        elif mid == "wrap":  # the hood swallows the whole skull with room to spare
            bx, by = MAN["chead"]["M5"][:2]
            bw = skull5_w * 3
            hw = man[:30].sum(1).max()
            row = np.where(man[25])[0]
            k = 1.25 * bw / 4 / hw
            dx = (bx + bw / 2) / 4 - k * (row[0] + row[-1]) / 2
            dy = by / 4 - 4
        lay = mask_layer(a, solid=True, strict=mid == "plague")
        lay, ox, oy = trim(lay)
        save(lay, f"maskc_{mid}")
        # [x, y] in HD (x4) units from the reference figure's origin, then the HD scale
        MAN["maskc"][mid] = [round((dx + ox * k) * 4, 1), round((dy + oy * k) * 4, 1), round(k * 4, 3), round(sc, 3)]


# ------------------------------------------------------------------ thumbnails, enemies
def build_misc():
    for i, b in enumerate(BODIES):
        im, _, _ = trim(src(f"01_{i * 4 + 1:02d}_{b}_Default"))
        save(im, f"body_{b}")
    os.makedirs(os.path.join(OUT, "enemies"), exist_ok=True)
    for i, e in enumerate(ENEMIES):
        im, _, _ = trim(src(f"17_{i + 1:02d}_"))
        # paper showing between the legs (cream, enclosed, low down) goes; white coats stay
        H = im.shape[0]
        paper = (np.abs(im[..., :3].astype(int) - (246, 229, 208)).max(2) < 16) & opaque(im)
        for c in components(paper, conn8=False):
            if len(c) >= 20 and np.mean([p[0] for p in c]) > 0.55 * H:
                for py, px in c:
                    im[py, px] = 0
        save(im, e, os.path.join(OUT, "enemies"))


def main():
    if os.path.isdir(HERO):
        shutil.rmtree(HERO)
    os.makedirs(HERO)
    build_face()
    build_hair()
    build_mask_portraits()
    build_street()
    build_combat()
    build_misc()
    MAN["palette"] = PALETTE
    MAN["hidesHair"] = HIDES_HAIR
    MAN["ref"] = {"skin": "#ffc58d", "hair": "#a5644a", "eye": "#68443c"}
    with open(os.path.join(HERO, "manifest.js"), "w") as f:
        f.write("// generated by tools/build_art.py\nwindow.PV_ART = " + json.dumps(MAN, separators=(",", ":")) + ";\n")
    print("ok", len(os.listdir(HERO)), "hero files")


if __name__ == "__main__":
    main()
