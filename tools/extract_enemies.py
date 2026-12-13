"""Slice the 20 enemy sprites out of page 9 of the character reference.

Usage: python3 -I tools/extract_enemies.py <page9.png> <outdir>
(page9.png = `pdfimages -png <pdf> p` -> p-008.png)
Removes the cream background + white sticker halo by flood fill from the
cell edges, crops tight, then snaps to a crisp pixel grid with a reduced palette.
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
COLS = [10, 89, 169, 249, 329, 409]
ROWS = [(48, 117), (140, 205), (228, 290), (316, 375)]
IDS = ["street_thug", "gang_member", "club_brawler", "debt_collector", "yakuza_enforcer",
       "corrupt_cop", "private_security", "assassin", "hitman", "sniper",
       "rioter", "fanatic_cultist", "madman", "serial_killer", "chemist",
       "hacker", "informant", "gang_leader", "executive", "masked_boss"]

def is_bg(p):
    r, g, b = p
    # cream paper, white halo and faint grid lines: bright & low saturation
    return min(r, g, b) > 170 and (max(r, g, b) - min(r, g, b)) < 60

def is_bg_loose(p):
    r, g, b = p
    return min(r, g, b) > 150 and (max(r, g, b) - min(r, g, b)) < 70

SCALE = 0.8
for i, name in enumerate(IDS):
    r, c = divmod(i, 5)
    box = (COLS[c] + 2, ROWS[r][0], COLS[c + 1] - 2, ROWS[r][1])
    cell = im.crop(box)
    w, h = cell.size
    px = cell.load()
    bg = [[False] * h for _ in range(w)]
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or bg[x][y]:
            continue
        if not is_bg_loose(px[x, y]):
            continue
        bg[x][y] = True
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # enclosed pockets of paper (e.g. between legs): very bright, unsaturated blobs
    seen = [[False] * h for _ in range(w)]
    hole = lambda p: min(p) > 228 and max(p) - min(p) < 50
    for sx in range(w):
        for sy in range(h):
            if bg[sx][sy] or seen[sx][sy] or not hole(px[sx, sy]):
                continue
            comp, st = [], [(sx, sy)]
            while st:
                x, y = st.pop()
                if not (0 <= x < w and 0 <= y < h) or seen[x][y] or bg[x][y] or not hole(px[x, y]):
                    continue
                seen[x][y] = True; comp.append((x, y))
                st.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            if len(comp) >= 4:
                for x, y in comp:
                    bg[x][y] = True
    rgba = Image.new("RGBA", (w, h))
    rp = rgba.load()
    for x in range(w):
        for y in range(h):
            rp[x, y] = (0, 0, 0, 0) if bg[x][y] else px[x, y] + (255,)
    bbox = rgba.getbbox()
    rgba = rgba.crop(bbox)
    # snap to a crisp grid: downscale, quantize, hard alpha
    nw, nh = max(1, round(rgba.width * SCALE)), max(1, round(rgba.height * SCALE))
    small = rgba.resize((nw, nh), Image.LANCZOS)
    alpha = small.getchannel("A").point(lambda a: 255 if a > 140 else 0)
    rgb = small.convert("RGB").filter(ImageFilter.UnsharpMask(1, 60, 2))
    rgb = rgb.quantize(colors=24, method=Image.MEDIANCUT).convert("RGB")
    res = rgb.convert("RGBA"); res.putalpha(alpha)
    # 1px dark outline around the silhouette, like the reference style
    a = res.load(); W, H = res.size
    outl = Image.new("RGBA", (W + 2, H + 2), (0, 0, 0, 0)); o = outl.load()
    for x in range(W):
        for y in range(H):
            if a[x, y][3]:
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        o[x + 1 + dx, y + 1 + dy] = (26, 20, 28, 255)
    outl.alpha_composite(res, (1, 1))
    outl.save(f"{out}/{name}.png")
    print(name, outl.size)
