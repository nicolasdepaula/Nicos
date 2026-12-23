"""Cut a hangout friend's face close-ups out of their sheet (art/<who>_faces.png): two rows of five
grey-framed panels on a transparent background (Wren Calloway's and Billy Keane's sheets share the layout). Each face is its panel's inside, trimmed to what's
drawn there (the little marks beside some of them, a sparkle, a puff, stay: they're part of the face).

    python3 tools/build_faces.py wren     -> assets/wren/faces.webp + manifest.js (also: billy; none = all)

The faces go out as one sheet, side by side, with each one's place in the manifest (js/art.js cuts
them apart when the game loads): the published game may hold only so many files.
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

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


def defringe(im):
    """Billy's sheet came with a faint veil over its clear background and a pale glow around the lines, which showed as a
    lighter box behind him. The veil goes, the glow goes up to the black outline, and the outline keeps a soft edge."""
    a = np.array(im)
    rgb, al = a[..., :3].astype(float), a[..., 3]
    lum, k8, grey = rgb.mean(2), np.ones((3, 3), bool), rgb.max(2) - rgb.min(2) < 110
    lab, _ = nd.label(al < 215)
    size = nd.sum(al < 215, lab, range(lab.max() + 1))
    out = (lab > 0) & (size[lab] > 60)
    for _ in range(7):  # the glow: light pixels next to what's already clear, as far as the ink
        out |= nd.binary_dilation(out, k8) & (lum > 78) & (al < 252) & grey
    for _ in range(2):
        out |= nd.binary_dilation(out, k8) & (lum > 78) & (rgb.max(2) - rgb.min(2) < 60)
    a[out, 3] = 0
    rim = ~out & nd.binary_dilation(out, k8)
    a[rim, 3] = np.clip((190 - lum[rim]) / 150 * 255, 90, 255).astype(np.uint8)
    dark = rim & (lum > 40)
    a[dark, :3] = (a[dark, :3] * 0.45).astype(np.uint8)
    return Image.fromarray(a)


def build(who):
    name, FACES = WHO[who]
    OUT = os.path.join(ROOT, "assets", who)
    im = Image.open(os.path.join(ROOT, "art", who + "_faces.png")).convert("RGBA")
    os.makedirs(OUT, exist_ok=True)
    faces = []
    for r, (y0, y1) in enumerate(YS):
        for c, (x0, x1) in enumerate(XS):
            face = im.crop((x0 + IN, y0 + IN, x1 - IN, y1 - IN))
            face = defringe(face) if who == "billy" else face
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
    sheet.save(os.path.join(OUT, "faces.webp"), lossless=True, quality=100, method=6)
    with open(os.path.join(OUT, "manifest.js"), "w") as f:
        f.write(f"// {name}'s face close-ups: where each sits in faces.webp (from art/{who}_faces.png, by tools/build_faces.py)\n")
        f.write(f"window.DX_{who.upper()} = " + json.dumps({"sprites": man}) + ";\n")


if __name__ == "__main__":
    for w in sys.argv[1:] or WHO:
        build(w)
