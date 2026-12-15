"""Cut the enemies out of art/enemy_sheet.png (20 panels: standing, hit, defeated).

Each panel's figures are found as the three large shapes left once the white background is
flooded away from the panel edges; the small "hit" burst marks are dropped. Sprites are
mirrored so they face left, toward the heroes, and kept at sheet resolution (the game draws
them smoothly, like the heroes).

    python3 tools/build_enemies.py      -> assets/enemies/{id}.png, {id}_hit.png, {id}_down.png
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from sprite_clean import clean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "art", "enemy_sheet.png")
OUT = os.path.join(ROOT, "assets", "enemies")

# sheet panel number -> game enemy id (js/data.js)
PANELS = {
    1: "street_thug", 2: "gang_member", 3: "gang_leader", 4: "assassin", 5: "madman",
    6: "debt_collector", 7: "informant", 8: "corrupt_cop", 9: "club_brawler", 10: "hacker",
    11: "yakuza_enforcer", 12: "hitman", 13: "fanatic_cultist", 14: "rioter", 15: "private_security",
    16: "executive", 17: "chemist", 18: "serial_killer", 19: "sniper", 20: "masked_boss",
}
COLS = [(7, 312), (320, 612), (621, 913), (921, 1218), (1226, 1531)]
ROWS = [(106, 312), (351, 552), (594, 792), (830, 1022)]
STATES = ["", "_hit", "_down"]


def cut_panel(a, x0, y0, x1, y1):
    c = a[y0:y1, x0:x1].astype(int)
    lum = c.mean(2)
    sat = c.max(2) - c.min(2)
    paper = (lum > 165) & (sat < 35)
    lab, n = nd.label(paper)
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    bg = np.isin(lab, list(edge))
    # enclosed pockets of background (between the legs, an arm and the body): flat grey-white
    # paper, mostly pure white; shirts are shaded and tinted
    for i in range(1, n + 1):
        if i in edge:
            continue
        m = lab == i
        if m.sum() >= 6 and sat[m].mean() < 4 and (lum[m] > 245).mean() > 0.5:
            bg |= m
    for _ in range(3):  # pale halo between the paper and the outline
        halo = nd.binary_dilation(bg) & ~bg & (lum > 95) & (sat < 30)
        if not halo.any():
            break
        bg |= halo
    fg = ~bg
    lab, n = nd.label(fg)
    sizes = nd.sum(fg, lab, range(1, n + 1))
    figs = [i + 1 for i, s in enumerate(sizes) if s >= 1000]
    objs = nd.find_objects(lab)
    figs.sort(key=lambda i: objs[i - 1][1].start)
    assert len(figs) == 3, len(figs)
    out = []
    for i in figs:
        sl = objs[i - 1]
        m = lab[sl] == i
        rgba = np.dstack([c[sl], np.where(m, 255, 0)]).astype(np.uint8)
        out.append(clean(np.ascontiguousarray(rgba[:, ::-1])))  # face left
    return out


def main():
    a = np.array(Image.open(SHEET).convert("RGB"))
    os.makedirs(OUT, exist_ok=True)
    for num, eid in PANELS.items():
        (y0, y1), (x0, x1) = ROWS[(num - 1) // 5], COLS[(num - 1) % 5]
        for img, st in zip(cut_panel(a, x0, y0, x1, y1), STATES):
            Image.fromarray(img).save(os.path.join(OUT, eid + st + ".png"))
    print("ok", len(PANELS), "enemies")


if __name__ == "__main__":
    main()
