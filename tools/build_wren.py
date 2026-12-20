"""Cut Wren Calloway's face close-ups out of her sheet (art/wren_faces.png): two rows of five
grey-framed panels on a transparent background. Each face is its panel's inside, trimmed to what's
drawn there (the little marks beside some of them, a sparkle, a puff, stay: they're part of the face).

    python3 tools/build_wren.py      -> assets/wren/face_*.png + manifest.js
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art", "wren_faces.png")
OUT = os.path.join(ROOT, "assets", "wren")
# left to right, top row then bottom row
FACES = ["calm", "smile", "laugh", "oh", "wink", "giggle", "think", "sheepish", "huff", "shock"]
# the panels' insides, between the frame lines (measured on the sheet)
XS = [(12, 418), (447, 854), (883, 1291), (1317, 1724), (1752, 2157)]
YS = [(12, 349), (373, 713)]
IN = 8  # pixels kept clear of each frame line


def main():
    im = Image.open(SRC).convert("RGBA")
    os.makedirs(OUT, exist_ok=True)
    man = {}
    for r, (y0, y1) in enumerate(YS):
        for c, (x0, x1) in enumerate(XS):
            face = im.crop((x0 + IN, y0 + IN, x1 - IN, y1 - IN))
            a = np.asarray(face)[:, :, 3]
            ys, xs = np.nonzero(a > 40)
            face = face.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
            name = FACES[r * 5 + c]
            face.save(os.path.join(OUT, f"face_{name}.png"), optimize=True)
            man["face_" + name] = list(face.size)
    with open(os.path.join(OUT, "manifest.js"), "w") as f:
        f.write("// Wren Calloway: face close-ups only (cut from art/wren_faces.png by tools/build_wren.py)\n")
        f.write("window.PV_WREN = " + json.dumps({"sprites": man}) + ";\n")


if __name__ == "__main__":
    main()
