"""Pack the sprites into a few sheets, so the game is a few dozen files instead of hundreds.

Every PNG sprite in the folders below goes into a sheet (an atlas): one per folder, or, for the angels, one per
angel (they are loaded one at a time). Sheets are lossless WebP: the same pixels as a PNG in two thirds of the
bytes. A sheet is at most MAX pixels each way; a folder that needs more gets sheet2.webp and so on, and all of one
enemy's (or weapon's) pictures stay together in one. Small sheets on purpose: a phone that drops one download loses
little, fetches it again quickly, and never has to unpack a huge picture. assets/sprites.js maps each sprite's
old path to its place:

    window.DX_ATLAS = {"assets/aoife/standard.png": ["assets/aoife/sheet.webp", x, y, w, h], ...}

and js/art.js (A.get) cuts it out of its sheet when asked for that path. The single files are deleted.
sprites.js also carries every folder's manifest.js and assets/enemies/hd.js, so the game loads one script for
them all: run this again after a build tool rewrites one.

Run it last, after the build tools, pack_faces.py and clean_strays.py. A build tool that writes single files
again is fine: they are merged with what is already in the sheets (the new file wins) and packed afresh.
usage: python3 tools/pack_sheets.py
"""
import glob
import json
import math
import os
import re
from multiprocessing import Pool

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
A = os.path.join(ROOT, "assets")
ATLAS = os.path.join(A, "sprites.js")
# the build tools' manifests, bundled into sprites.js in this order (the game loads that one file, not these)
MANIFESTS = ["protagonist", "aoife", "grenkov", "isabella", "blanche", "oldman", "kaz", "winnie", "john", "grenkov_full", "blanche_full", "purrsec", "daemon", "npcs", "past",
             "wren", "billy", "outfits"]
MAX = 1024  # the most a sheet is wide or tall (one with a single tall enemy's poses may be up to BIG)
BIG = 2048  # every phone draws images this big
PAD = 1
FOLDERS = ["protagonist", "aoife", "grenkov", "isabella", "blanche", "kaz", "winnie", "john", "grenkov_full", "blanche_full", "purrsec", "oldman", "daemon", "wren",
           "billy", "outfits/*", "weapons", "enemies", "angels", "fx"]
SHEET = re.compile(r"(^|_)sheet\d*\.(png|webp)$")
STATE = re.compile(r"_(hit|down|cast|swing|crouch|stagger)$")  # another picture of the same enemy or weapon


def group_of(folder, name):
    """Which sheet a sprite goes in: the folder's, or for the angels, its angel's (aniel, aniel_face → aniel)."""
    if folder == "angels":
        return name.split("_")[0] + "_sheet"
    return "sheet"


def read_atlas():
    if not os.path.exists(ATLAS):
        return {}
    m = re.search(r"window\.DX_ATLAS = (\{.*?\});\n", open(ATLAS).read(), re.S)
    return json.loads(m.group(1)) if m else {}


def shelves(items, width, most):
    """One sheet's worth of [(key, image)], tallest first on shelves: {key: (x, y, w, h)}, or None if they don't fit."""
    places, x, y, shelf = {}, 0, 0, 0
    for key, im in sorted(items, key=lambda kv: (-kv[1].height, -kv[1].width, kv[0])):
        w, h = im.width + PAD, im.height + PAD
        if x + w > width:
            x, y, shelf = 0, y + shelf, 0
        if x + w > width or y + h > most:
            return None
        places[key] = (x, y, im.width, im.height)
        x += w
        shelf = max(shelf, h)
    return places


def fit(items, most=MAX):
    """The narrowest neat sheet that holds them all, or None if none does."""
    area = sum((im.width + PAD) * (im.height + PAD) for _, im in items)
    least = max(max(im.width for _, im in items) + PAD, int(math.sqrt(area * 1.1)) + 1)
    for width in sorted({min(most, least), most}):
        places = shelves(items, width, most)
        if places:
            return places
    return None


def pack(items):
    """items: [(key, image)], into as few sheets as hold them with every subject's pictures together, the tallest
    subjects first. Returns [(sheet image, {key: (x, y, w, h)})]."""
    subjects = {}
    for key, im in items:
        subjects.setdefault(STATE.sub("", os.path.basename(key)[:-4]), []).append((key, im))
    order = sorted(subjects.items(), key=lambda kv: (-max(im.height for _, im in kv[1]), kv[0]))
    pages = []
    for _, ims in order:
        for page in pages:  # the first sheet with room for all of them
            if fit(page + ims):
                page += ims
                break
        else:
            pages.append(list(ims))
    out, lookup = [], dict(items)
    for page in pages:
        places = fit(page) or fit(page, BIG)
        assert places, f"{page[0][0]}: too big for one sheet"
        W = max(p[0] + p[2] for p in places.values())
        H = max(p[1] + p[3] for p in places.values())
        sheet = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for key, (px, py, _, _) in places.items():
            sheet.paste(lookup[key], (px, py))
        out.append((sheet, places))
    return out


def save_sheet(sheet, path):
    sheet.save(path, "WEBP", lossless=True, quality=80, method=4)  # (for lossless, quality is only how hard it tries)


def main():
    atlas = read_atlas()
    sheets = {}  # an open sheet's path → image
    def from_sheet(entry):
        path = os.path.join(ROOT, entry[0])
        if path not in sheets:
            sheets[path] = Image.open(path).convert("RGBA")
        x, y, w, h = entry[1:]
        return sheets[path].crop((x, y, x + w, y + h))

    groups = {}  # (folder, group) → {sprite path: image}
    for key, entry in atlas.items():  # what is packed already
        folder, name = os.path.dirname(key)[len("assets/"):], os.path.basename(key)[:-4]
        groups.setdefault((folder, group_of(folder.split("/")[0], name)), {})[key] = from_sheet(entry)
    singles = []
    for pattern in FOLDERS:  # and single files, new or rebuilt (they win)
        for d in sorted(glob.glob(os.path.join(A, pattern))):
            folder = os.path.relpath(d, A).replace(os.sep, "/")
            for f in sorted(glob.glob(os.path.join(d, "*.png"))):
                name = os.path.basename(f)
                if SHEET.search(name):
                    continue
                key = f"assets/{folder}/{name}"
                groups.setdefault((folder, group_of(folder.split("/")[0], name[:-4])), {})[key] = Image.open(f).convert("RGBA")
                singles.append(f)

    old_sheets = {os.path.join(ROOT, e[0]) for e in atlas.values()}
    new_atlas, written, jobs = {}, set(), []
    for (folder, group), items in sorted(groups.items()):
        for i, (sheet, places) in enumerate(pack(list(items.items()))):
            rel = f"assets/{folder}/{group}{i + 1 if i else ''}.webp"
            jobs.append((sheet, os.path.join(ROOT, rel)))
            written.add(os.path.join(ROOT, rel))
            for key, place in places.items():
                new_atlas[key] = [rel, *place]
        print(f"{folder}/{group}: {len(items)} sprites")
    with Pool() as pool:
        pool.starmap(save_sheet, jobs)
    for f in singles:
        os.remove(f)
    for f in old_sheets - written:  # a sheet no longer needed (its folder shrank)
        if os.path.exists(f):
            os.remove(f)
    with open(ATLAS, "w") as out:
        out.write("// generated by tools/pack_sheets.py: every sprite manifest in one file, then where each sprite sits\n")
        out.write("// in its folder's sheet, [sheet, x, y, w, h]. Edit the manifests and the tools that write them, not this.\n")
        for name in MANIFESTS:
            out.write(open(os.path.join(A, name, "manifest.js")).read().rstrip() + "\n")
        out.write(open(os.path.join(A, "enemies", "hd.js")).read().rstrip() + "\n")
        out.write("window.DX_ATLAS = " + json.dumps(new_atlas, separators=(",", ":")) + ";\n")
    print(len(new_atlas), "sprites in", len(written), "sheets")


if __name__ == "__main__":
    main()
