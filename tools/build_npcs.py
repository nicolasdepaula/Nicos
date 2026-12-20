"""Cut the townsfolk's faces out of their sheet (art/npc_faces.png): four rows of ten framed
panels, each person twice side by side (laughing, then sad). The painted backdrop is kept: the
game shows these faces in a rounded frame.

    python3 tools/build_npcs.py      -> assets/npcs/<id>/face_happy.jpg, face_sad.jpg + assets/npcs/manifest.js
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art", "npc_faces.png")
OUT = os.path.join(ROOT, "assets", "npcs")
# the panels' insides, between the dark frame lines (measured on the sheet)
XS = [(10, 155), (165, 304), (320, 463), (473, 611), (626, 766), (775, 912), (927, 1070), (1080, 1218), (1234, 1378), (1387, 1529)]
YS = [(41, 255), (283, 500), (528, 745), (774, 992)]
# who's who, left to right, top row first (ids used in js/game/townsfolk.js)
WHO = [
    ["dani", "rosa", "tobi", "marco", "jess"],
    ["carmen", "walt", "theo", "wren", "kit"],
    ["edith", "rook", "mia", "sal", "lena"],
    ["ollie", "vex", "abe", "pip", "dez"],
]
IN = 3  # pixels trimmed inside each frame line
SKIP = {"wren"}  # her panel: Wren Calloway has her own faces now (tools/build_wren.py)


def main():
    im = Image.open(SRC).convert("RGB")
    man = {}
    for r, row in enumerate(WHO):
        y0, y1 = YS[r]
        for i, who in enumerate(row):
            if who in SKIP:
                continue
            os.makedirs(os.path.join(OUT, who), exist_ok=True)
            man[who] = {}
            for k, mood in enumerate(["happy", "sad"]):
                x0, x1 = XS[i * 2 + k]
                face = im.crop((x0 + IN, y0 + IN, x1 - IN, y1 - IN))
                face.save(os.path.join(OUT, who, f"face_{mood}.jpg"), quality=88, optimize=True)
                man[who]["face_" + mood] = list(face.size)
    with open(os.path.join(OUT, "manifest.js"), "w") as f:
        f.write("// the townsfolk's faces, laughing and sad (cut from art/npc_faces.png by tools/build_npcs.py)\n")
        f.write("window.PV_NPCS = " + json.dumps(man) + ";\n")


if __name__ == "__main__":
    main()
