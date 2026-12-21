"""Cut the Mindless Violence Daemon out of her two sheets (transparent backgrounds).

Each sheet, left to right: two face close-ups (calm, angry), then standing, hit and defeated.
    art/daemon_sheet.png       her human form  -> enemy mv_daemon, faces calm / angry
    art/daemon_true_sheet.png  her true form   -> enemy mv_true,   faces grin / fury

    python3 tools/build_daemon.py
      -> assets/enemies/{mv_daemon,mv_true}{,_hit,_down}.png
         assets/daemon/face_*.png and assets/daemon/manifest.js
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENEMIES = os.path.join(ROOT, "assets", "enemies")
FACES = os.path.join(ROOT, "assets", "daemon")
SHEETS = [("daemon_sheet.png", "mv_daemon", ("calm", "angry"), 160), ("daemon_true_sheet.png", "mv_true", ("grin", "fury"), 168)]
FACE_H = 150


def figures(a):
    """Big shapes, left to right, each cut out on its own (no neighbours, no 'hit' burst marks)."""
    m = a[..., 3] > 20
    lab, _ = nd.label(nd.binary_dilation(m, iterations=3))
    out = []
    for i, o in enumerate(nd.find_objects(lab)):
        if ((lab[o] == i + 1) & m[o]).sum() < 6000:
            continue  # the bursts, and specks
        b = a.copy()
        b[lab != i + 1] = 0
        out.append((o, b))
    return sorted(out, key=lambda f: f[0][1].start)


def split_faces(f):
    """Two busts touching each other: cut at the emptiest column near the middle."""
    o, b = f
    x0, x1 = o[1].start, o[1].stop
    cols = (b[o[0], x0:x1, 3] > 20).sum(0)
    mid = (x1 - x0) // 2
    cut = x0 + mid - 60 + int(np.argmin(cols[mid - 60: mid + 60]))
    l, r = b.copy(), b.copy()
    l[:, cut:] = 0
    r[:, :cut] = 0
    return [((o[0], slice(x0, cut)), l), ((o[0], slice(cut, x1)), r)]


def trim(im):
    return im.crop(im.getbbox())


def main():
    os.makedirs(FACES, exist_ok=True)
    manifest = {}
    for sheet, eid, moods, height in SHEETS:
        a = np.array(Image.open(os.path.join(ROOT, "art", sheet)).convert("RGBA"))
        figs = figures(a)
        if len(figs) == 4:  # the faces came out as one shape
            figs = split_faces(figs[0]) + figs[1:]
        assert len(figs) == 5, (sheet, len(figs))
        cut = lambda f: trim(Image.fromarray(f[1]))
        faces, poses = figs[:2], figs[2:]
        # one scale for the three poses, so they keep their sizes against each other
        k = height / cut(poses[0]).height
        for f, st in zip(poses, ["", "_hit", "_down"]):
            p = cut(f)
            p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS).save(os.path.join(ENEMIES, eid + st + ".png"))
        for g, mood in zip(faces, moods):
            f = cut(g)
            f = f.crop((0, 0, f.width, min(f.height, round(f.width * 1.05))))  # head and shoulders
            w = round(f.width * FACE_H / f.height)
            f.resize((w, FACE_H), Image.LANCZOS).save(os.path.join(FACES, "face_" + mood + ".png"))
            manifest["face_" + mood] = [w, FACE_H]
    with open(os.path.join(FACES, "manifest.js"), "w") as fh:
        fh.write("// The Mindless Violence Daemon: face close-ups (cut by tools/build_daemon.py)\n")
        fh.write("window.DX_DAEMON = " + json.dumps({"sprites": manifest}) + ";\n")
    print("ok", manifest)


if __name__ == "__main__":
    main()
