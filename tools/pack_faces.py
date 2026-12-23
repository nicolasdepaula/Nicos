"""Pack each character's face close-ups into one sheet per folder, so the published game holds fewer files.

The build tools (build_protagonist.py, build_purrsec.py, build_daemon.py, build_npcs.py) write one file per
face, assets/<folder>/face_<mood>.png, and list its size, [w, h], in the folder's manifest.js. This puts them
side by side in assets/<folder>/faces.webp (lossless), deletes the single files, and changes each face's manifest entry to
its place in the sheet, [x, y, w, h]; js/art.js cuts them apart when they load. The townsfolk's faces
(assets/npcs/<id>/face_<mood>.jpg) all go in one sheet, assets/npcs/faces.jpg.

    python3 tools/pack_faces.py      (run it again after any of those build tools; packed folders are skipped)
"""
import json
import os
import re

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "assets")
FOLDERS = ["protagonist", "aoife", "grenkov", "isabella", "blanche", "kaz", "winnie", "john", "grenkov_full", "blanche_full", "purrsec", "oldman", "daemon"]
NPC_ROW = 10  # townsfolk faces per row of their sheet


def read_manifest(path):
    """The manifest's text, and its object (the JSON between the first '= ' and the last ';')."""
    text = open(path).read()
    m = re.search(r"=\s*(\{.*\});\s*$", text, re.S)
    return text, m, json.loads(m.group(1))


def write_manifest(path, text, m, obj):
    open(path, "w").write(text[: m.start(1)] + json.dumps(obj) + text[m.end(1):])


def pack(folder, faces):
    """faces: the manifest's {key: size} for one character. Packs the unpacked ones, returns the new entries."""
    todo = [k for k, v in faces.items() if k.startswith("face_") and len(v) == 2]
    if not todo:
        return {}
    ims = [(k, Image.open(os.path.join(folder, k + ".png")).convert("RGBA")) for k in todo]
    sheet = Image.new("RGBA", (sum(im.width for _, im in ims), max(im.height for _, im in ims)))
    out, x = {}, 0
    for k, im in ims:
        sheet.paste(im, (x, 0))
        out[k] = [x, 0, im.width, im.height]
        x += im.width
    sheet.save(os.path.join(folder, "faces.webp"), lossless=True, quality=100, method=6)
    for k, _ in ims:
        os.remove(os.path.join(folder, k + ".png"))
    return out


def characters():
    for name in FOLDERS:
        path = os.path.join(A, name, "manifest.js")
        text, m, obj = read_manifest(path)
        new = pack(os.path.join(A, name), obj["sprites"])
        if new:
            obj["sprites"].update(new)
            write_manifest(path, text, m, obj)
            print(name, len(new), "faces")
    # the hero's oath outfits: one manifest, a folder each
    path = os.path.join(A, "outfits", "manifest.js")
    text, m, obj = read_manifest(path)
    changed = False
    for o, sprites in obj.items():
        new = pack(os.path.join(A, "outfits", o), sprites)
        if new:
            sprites.update(new)
            changed = True
            print("outfits/" + o, len(new), "faces")
    if changed:
        write_manifest(path, text, m, obj)


def townsfolk():
    path = os.path.join(A, "npcs", "manifest.js")
    text, m, obj = read_manifest(path)
    todo = [(who, k) for who, faces in obj.items() for k, v in faces.items() if len(v) == 2]
    if not todo:
        return
    old = {}
    if os.path.exists(os.path.join(A, "npcs", "faces.jpg")):  # some already packed: start from that sheet
        sheet = Image.open(os.path.join(A, "npcs", "faces.jpg")).convert("RGB")
        old = {(who, k): v for who, faces in obj.items() for k, v in faces.items() if len(v) == 4}
        old = {wk: sheet.crop((x, y, x + w, y + h)) for wk, (x, y, w, h) in old.items()}
    ims = list(old.items()) + [((who, k), Image.open(os.path.join(A, "npcs", who, k + ".jpg")).convert("RGB")) for who, k in todo]
    rows = [ims[i: i + NPC_ROW] for i in range(0, len(ims), NPC_ROW)]
    rh = [max(im.height for _, im in r) for r in rows]
    sheet = Image.new("RGB", (max(sum(im.width for _, im in r) for r in rows), sum(rh)), (0, 0, 0))
    y = 0
    for r, h in zip(rows, rh):
        x = 0
        for (who, k), im in r:
            sheet.paste(im, (x, y))
            obj[who][k] = [x, y, im.width, im.height]
            x += im.width
        y += h
    sheet.save(os.path.join(A, "npcs", "faces.jpg"), quality=90, optimize=True)
    for who, k in todo:
        os.remove(os.path.join(A, "npcs", who, k + ".jpg"))
        if not os.listdir(os.path.join(A, "npcs", who)):
            os.rmdir(os.path.join(A, "npcs", who))
    write_manifest(path, text, m, obj)
    print("npcs", len(todo), "faces")


if __name__ == "__main__":
    characters()
    townsfolk()
