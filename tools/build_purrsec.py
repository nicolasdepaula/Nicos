"""Cut Purrsec's face close-ups out of her sheet (art/purrsec_faces.png): two rows of five framed
panels on white. Each panel's white background is the large light region inside its frame; the
crop is that region's box, and everything light and connected to it becomes transparent. Small
loose bits (the little "!" marks beside two of the faces) are dropped.

    python3 tools/build_purrsec.py      -> assets/purrsec/face_*.png + manifest.js
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art", "purrsec_faces.png")
OUT = os.path.join(ROOT, "assets", "purrsec")
# left to right, top row then bottom row
FACES = ["calm", "smile", "laugh", "oh", "glare", "grin", "think", "sweat", "bored", "yell"]
H = 192  # height of a saved face, like the old man's


def main():
    im = Image.open(SRC).convert("RGB")
    a = np.asarray(im).astype(int)
    hgt, wid = a.shape[:2]
    light = (a.min(2) > 222) & (a.max(2) - a.min(2) < 24)
    os.makedirs(OUT, exist_ok=True)
    man = {}
    boxes = []
    cw, ch = wid / 5, hgt / 2
    for i, name in enumerate(FACES):
        cx0, cy0 = int((i % 5) * cw), int((i // 5) * ch)
        cell = light[cy0:cy0 + int(ch), cx0:cx0 + int(cw)]
        lab, n = nd.label(cell)
        sizes = nd.sum(cell, lab, range(1, n + 1))
        # the panel's background: the biggest light region that doesn't touch the cell's edges
        inner = [k + 1 for k in np.argsort(-sizes) if not (
            (lab[0] == k + 1).any() or (lab[:, 0] == k + 1).any() or (lab[:, -1] == k + 1).any())]
        bg_id = inner[0]
        ys, xs = np.nonzero(lab == bg_id)
        x0, x1, y0, y1 = xs.min() + 3, xs.max() - 2, ys.min() + 3, ys.max() - 2
        if x1 - x0 < cw * 0.8:  # a hand split the background: take the frame of the panel above
            x0, x1 = boxes[i - 5][0], boxes[i - 5][1]
            y0, y1 = boxes[i - 5][2], boxes[i - 5][3]
        boxes.append((x0, x1, y0, y1))
        box = a[cy0 + y0:cy0 + y1, cx0 + x0:cx0 + x1]
        bl = light[cy0 + y0:cy0 + y1, cx0 + x0:cx0 + x1]
        # transparent: light pixels connected to the panel's background (or any big light patch)
        lb, m = nd.label(bl)
        sz = nd.sum(bl, lb, range(1, m + 1))
        # the panel's background, and the white gaps between strands of hair (right-hand side;
        # the teeth are white too, but they sit left of that)
        cm = nd.center_of_mass(bl, lb, range(1, m + 1))
        bw = bl.shape[1]
        bgmask = np.isin(lb, [k + 1 for k, s in enumerate(sz) if s > 400 or (s > 30 and cm[k][1] > bw * 0.6)])
        # soften: also clear pale pixels right next to the background (anti-aliased halo)
        pale = (box.min(2) > 200)
        halo = nd.binary_dilation(bgmask, iterations=1) & pale
        alpha = ~(bgmask | halo)
        # keep only the body (the biggest solid piece) and whatever touches it
        lo, k = nd.label(alpha)
        if k > 1:
            s2 = nd.sum(alpha, lo, range(1, k + 1))
            alpha = lo == (np.argmax(s2) + 1)
            alpha = nd.binary_fill_holes(alpha) & ~bgmask | (lo == (np.argmax(s2) + 1))
        rgba = np.dstack([box, (alpha * 255).astype(np.uint8)]).astype(np.uint8)
        out = Image.fromarray(rgba, "RGBA")
        # trim to what's left, then scale to the face height
        bb = out.getbbox()
        out = out.crop(bb)
        w = round(out.width * H / out.height)
        out = out.resize((w, H), Image.LANCZOS)
        out.save(os.path.join(OUT, f"face_{name}.png"))
        man[f"face_{name}"] = [w, H]
        print(name, (cx0 + x0, cy0 + y0, cx0 + x1, cy0 + y1), out.size)
    with open(os.path.join(OUT, "manifest.js"), "w") as f:
        f.write("// Purrsec, the arms dealer downtown: face close-ups only (cut from art/purrsec_faces.png by tools/build_purrsec.py)\n")
        f.write("window.DX_PURRSEC = " + json.dumps({"sprites": man}) + ";\n")


if __name__ == "__main__":
    main()
