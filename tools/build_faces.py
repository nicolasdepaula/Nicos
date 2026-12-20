"""Cut a hangout friend's face close-ups out of their sheet (art/<who>_faces.png): two rows of five
grey-framed panels on a transparent background (Wren Calloway's and Billy Keane's sheets share the layout). Each face is its panel's inside, trimmed to what's
drawn there (the little marks beside some of them, a sparkle, a puff, stay: they're part of the face).

    python3 tools/build_faces.py wren     -> assets/wren/faces.png + manifest.js (also: billy; none = all)

The faces go out as one sheet, side by side, with each one's place in the manifest (js/art.js cuts
them apart when the game loads): the published game may hold only so many files.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# each sheet's faces, left to right, top row then bottom row; and their full name
WHO = {
    "wren": ("Wren Calloway", ["calm", "smile", "laugh", "oh", "wink", "giggle", "think", "sheepish", "huff", "shock"]),
    "billy": ("Billy Keane", ["calm", "grin", "laugh", "oh", "stern", "wink", "think", "sweat", "chill", "shout"]),
}
# the panels' insides, between the frame lines (measured on the sheet)
XS = [(12, 418), (447, 854), (883, 1291), (1317, 1724), (1752, 2157)]
YS = [(12, 349), (373, 713)]
IN = 8  # pixels kept clear of each frame line


def build(who):
    name, FACES = WHO[who]
    OUT = os.path.join(ROOT, "assets", who)
    im = Image.open(os.path.join(ROOT, "art", who + "_faces.png")).convert("RGBA")
    os.makedirs(OUT, exist_ok=True)
    faces = []
    for r, (y0, y1) in enumerate(YS):
        for c, (x0, x1) in enumerate(XS):
            face = im.crop((x0 + IN, y0 + IN, x1 - IN, y1 - IN))
            a = np.asarray(face)[:, :, 3]
            ys, xs = np.nonzero(a > 40)
            face = face.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
            faces.append((FACES[r * 5 + c], face))
    sheet = Image.new("RGBA", (sum(f.width for _, f in faces), max(f.height for _, f in faces)))
    man, x = {}, 0
    for name, face in faces:
        sheet.paste(face, (x, 0))
        man["face_" + name] = [x, 0, face.width, face.height]
        x += face.width
    sheet.save(os.path.join(OUT, "faces.png"), optimize=True)
    with open(os.path.join(OUT, "manifest.js"), "w") as f:
        f.write(f"// {name}'s face close-ups: where each sits in faces.png (from art/{who}_faces.png, by tools/build_faces.py)\n")
        f.write(f"window.PV_{who.upper()} = " + json.dumps({"sprites": man}) + ";\n")


if __name__ == "__main__":
    for w in sys.argv[1:] or WHO:
        build(w)
