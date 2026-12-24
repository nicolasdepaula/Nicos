"""The opening, ten years ago (story-prologue.js, tenYears()): its four pictures and its five faces.

    python3 tools/build_past.py      -> assets/scenes/past_*.jpg, assets/past/faces.webp + manifest.js

The faces come from art/past_faces.png (the man, the boy and the cultist: smiling, angry, afraid) and art/past_voices.png (the two
who call out to them). Each box on the first sheet has a label in its top left corner: the crop starts to the right of it. Then run
tools/pack_sheets.py (it bundles the manifests). Who they are: LORE.md. The game never says.
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENES = ["past_cultist", "past_pair", "past_cellar", "past_ghosts"]
ROWS = {"past_man": (87, 371), "past_boy": (403, 687), "past_red": (719, 1003)}  # top and bottom of each row's boxes
COLS = {"smile": (444, 714), "angry": (850, 1118), "afraid": (1252, 1514)}  # and left to right, clear of the labels and the frames
VOICES = {"past_tired": (190, 40, 760, 630), "past_blonde": (985, 40, 1575, 630)}
SIDE = 420  # the last two are bigger: brought down to this


def main():
    for k in SCENES:
        im = Image.open(os.path.join(ROOT, "art", "scenes", k + ".png")).convert("RGB")
        im.save(os.path.join(ROOT, "assets", "scenes", k + ".jpg"), quality=86, optimize=True, progressive=True)
    faces = []
    sheet = Image.open(os.path.join(ROOT, "art", "past_faces.png")).convert("RGB")
    for who, (y0, y1) in ROWS.items():
        faces += [(who, mood, sheet.crop((x0, y0, x1, y1))) for mood, (x0, x1) in COLS.items()]
    sheet = Image.open(os.path.join(ROOT, "art", "past_voices.png")).convert("RGB")
    for who, box in VOICES.items():
        f = sheet.crop(box)
        faces.append((who, "calm", f.resize((round(f.width * SIDE / f.height), SIDE), Image.LANCZOS)))
    out = Image.new("RGB", (sum(f.width for *_, f in faces), max(f.height for *_, f in faces)))
    man, x = {}, 0
    for who, mood, f in faces:
        out.paste(f, (x, 0))
        man.setdefault(who, {})["face_" + mood] = [x, 0, f.width, f.height]
        x += f.width
    folder = os.path.join(ROOT, "assets", "past")
    os.makedirs(folder, exist_ok=True)
    out.save(os.path.join(folder, "faces.webp"), quality=93, method=6)
    with open(os.path.join(folder, "manifest.js"), "w") as f:
        f.write("// the faces of the opening, ten years ago (tools/build_past.py)\n")
        f.write("window.DX_PAST = " + json.dumps(man) + ";\n")


if __name__ == "__main__":
    main()
