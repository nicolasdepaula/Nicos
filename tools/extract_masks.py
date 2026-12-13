"""Cut the masks & face coverings sheet into native-resolution pixel sprites.

The sheet is pixel art drawn at 4x, so it is sampled back to its 1x grid.
Usage: python3 -I tools/extract_masks.py art/src/masks_sheet.png art/raw/masks
Writes <mask>_<view>.png (whole figure) for views icon/default/front/side/back/combat.
"""
import os, sys
from collections import deque, Counter
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
big = Image.open(src).convert("RGB")
G = 4
W, H = big.width // G, big.height // G
nat = Image.new("RGB", (W, H)); np_ = nat.load(); bp = big.load()
for y in range(H):
    for x in range(W):
        # majority colour of the 4x4 block's centre 2x2 (robust to blur at block edges)
        c = Counter(bp[x * G + dx, y * G + dy] for dx in (1, 2) for dy in (1, 2))
        np_[x, y] = c.most_common(1)[0][0]

MASKS = ["hockey", "bandana", "ski", "respirator", "plague", "wrap"]
ROWS = [(150, 292), (292, 432), (432, 572), (572, 702), (702, 836), (836, 992)]
COLS = {"icon": (20, 180), "default": (395, 615), "front": (618, 828), "side": (830, 1038), "back": (1040, 1246), "combat": (1250, 1512)}

def cut(box):
    x0, y0, x1, y1 = [v // G for v in box]
    cell = nat.crop((x0, y0, x1, y1)); w, h = cell.size; px = cell.load()
    paper = lambda p: min(p) > 175 and max(p) - min(p) < 60
    bg = [[False] * h for _ in range(w)]
    q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while q:
        x, y = q.popleft()
        if 0 <= x < w and 0 <= y < h and not bg[x][y] and paper(px[x, y]):
            bg[x][y] = True; q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # keep the biggest blob (the figure)
    lab = {}; blobs = []
    for sx in range(w):
        for sy in range(h):
            if bg[sx][sy] or (sx, sy) in lab: continue
            st = [(sx, sy)]; pts = []
            while st:
                x, y = st.pop()
                if 0 <= x < w and 0 <= y < h and not bg[x][y] and (x, y) not in lab:
                    lab[(x, y)] = 1; pts.append((x, y)); st.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            blobs.append(pts)
    main = max(blobs, key=len)
    res = Image.new("RGBA", (w, h)); rp = res.load()
    for x, y in main: rp[x, y] = px[x, y] + (255,)
    # enclosed paper pockets (between arms/legs)
    for x, y in main: pass
    return res.crop(res.getbbox())

for i, m in enumerate(MASKS):
    for v, (cx0, cx1) in COLS.items():
        y0, y1 = ROWS[i]
        cut((cx0, y0 + 4, cx1, y1 - 2)).save(os.path.join(out, f"{m}_{v}.png"))
print("ok", W, H)
