"""Isabella's splash art (art/scenes/isabella_raw.png) is drawn on a pale checkerboard. Cut her
out and set her on a dark backdrop with a warm glow behind her, like the hero's splash.

    python3 tools/build_splash.py      -> art/scenes/isabella.png, assets/scenes/isabella.jpg
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    a = np.array(Image.open(os.path.join(ROOT, "art", "scenes", "isabella_raw.png")).convert("RGB")).astype(int)
    lum = a.mean(2)
    sat = a.max(2) - a.min(2)
    paper = (lum > 232) & (sat < 10)
    lab, _ = nd.label(paper)
    seeds = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    bg = np.isin(lab, list(seeds))
    # flat checkerboard showing through gaps (inside the sabre's guard rings); not the blade's shine
    for i, sl in enumerate(nd.find_objects(lab), 1):
        if i in seeds or sl is None or sl[1].start >= 840:
            continue
        m = lab[sl] == i
        if m.sum() >= 80 and lum[sl][m].std() < 4.5:
            bg[sl] |= m
    for _ in range(2):
        bg |= nd.binary_dilation(bg) & ~bg & (lum > 200) & (sat < 14)
    fg = ~bg
    lab, n = nd.label(fg)
    sizes = nd.sum(fg, lab, range(1, n + 1))
    fg = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 300])
    alpha = nd.gaussian_filter(fg.astype(float), 0.7)
    H, W = fg.shape
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W * 0.42) / (W * 0.55)) ** 2 + ((yy - H * 0.5) / (H * 0.6)) ** 2)
    g = np.clip(1 - r, 0, 1) ** 1.6
    back = np.stack([g * 70, g * 36, g * 20], 2) + np.array([6, 4, 6])
    rim = nd.gaussian_filter(fg.astype(float), 28)
    back += np.stack([rim * 150, rim * 90, rim * 55], 2)
    out = Image.fromarray(np.clip(back * (1 - alpha[..., None]) + a * alpha[..., None], 0, 255).astype(np.uint8))
    out.save(os.path.join(ROOT, "art", "scenes", "isabella.png"))
    out.resize((1200, 800), Image.LANCZOS).save(os.path.join(ROOT, "assets", "scenes", "isabella.jpg"), quality=86, optimize=True, progressive=True)
    print("ok")


if __name__ == "__main__":
    main()
