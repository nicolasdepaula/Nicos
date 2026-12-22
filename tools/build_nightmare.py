#!/usr/bin/env python3
"""The thing in his dream (js/game/story-prologue.js): art/nightmare/sheet.png -> assets/enemies/nightmare.png,
its four standing frames side by side, lined up. The sheet has a soft grey backdrop, not a flat one: whatever
the dark outline and the warm colours close in is the body; outside it, only what's brighter than the backdrop (its smoke, the
tail) is kept, see-through."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOXES = [(406, 66, 556, 364), (555, 66, 705, 364), (702, 66, 852, 364), (842, 66, 992, 364)]


def cut(c):
    c = c.astype(float)
    lum = c.mean(2)
    # the outline has gaps: the dark lines and everything warm (cloak, skin, hair: the backdrop and the smoke are
    # bluish or grey) make a scatter of pieces, closed up into one shape and filled
    warm = nd.gaussian_filter(c[..., 0] - c[..., 2], 0.8) > 6
    bits = (lum < 56) | warm
    r = 5
    disk = np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r
    bits = nd.binary_fill_holes(nd.binary_closing(np.pad(bits, 12), disk))[12:-12, 12:-12]
    bits = nd.binary_opening(bits, iterations=1)
    lab, n = nd.label(bits)
    body = lab == int(np.argmax(nd.sum(bits, lab, range(1, n + 1)))) + 1
    ys, xs = np.where(body)
    # the backdrop's brightness near each pixel: a low percentile of what's outside, smoothed
    L = np.where(body, np.nan, lum)
    low = nd.generic_filter(L[::4, ::4], lambda v: np.nanpercentile(v, 35) if np.isfinite(v).any() else np.nan, size=9)
    ok = np.isfinite(low)
    w = nd.gaussian_filter(ok.astype(float), 3) + 1e-6
    low = nd.zoom(nd.gaussian_filter(np.where(ok, low, 0), 3) / w, (lum.shape[0] / low.shape[0], lum.shape[1] / low.shape[1]), order=1)
    a = np.clip((lum - low - 9) / 45, 0, 0.85)
    lab, n = nd.label(a > 0.08)
    sz = nd.sum(a > 0.08, lab, range(1, n + 1))
    a *= np.isin(lab, [i + 1 for i in range(n) if sz[i] > 60])
    m = 10
    fade = np.minimum(np.minimum(np.arange(a.shape[1]), np.arange(a.shape[1])[::-1]) / m, 1)
    a *= fade[None, :]  # nothing ends in a straight edge
    a[body] = 1
    rgba = np.dstack([c, a * 255]).astype(np.uint8)
    return rgba, (xs.min() + xs.max()) // 2, ys.min()


def main():
    im = np.array(Image.open(os.path.join(ROOT, "art", "nightmare", "sheet.png")).convert("RGB"))
    W, H = 150, 298
    strip = Image.new("RGBA", (W * 4, H))
    x0 = y0 = None
    for i, (a, b, c, d) in enumerate(BOXES):
        f, cx, top = cut(im[b:d, a:c])
        if x0 is None:
            x0, y0 = cx, top
        cell = Image.new("RGBA", (W, H))
        cell.paste(Image.fromarray(f), (x0 - cx, y0 - top))
        strip.paste(cell, (i * W, 0))
        print(i, cx, top)
    strip.save(os.path.join(ROOT, "assets", "enemies", "nightmare.png"), optimize=True)


if __name__ == "__main__":
    main()
