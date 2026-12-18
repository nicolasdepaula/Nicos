"""Cut the six angels' reference sheets (art/angels/<name>.png: a profile on the left, a
full figure on the right, black line art on white) into game art, washed out by the light
of their principle: so bright it's hard to make them out.

  assets/angels/<name>_face.png   square profile picture, the light baked in behind
  assets/angels/<name>.png        the full figure, transparent around a baked glow

Run: python3 tools/build_angels.py
"""
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ANGELS = {'menadel': '#e0403a', 'aniel': '#f08a24', 'haamiah': '#9b5ad6', 'rehael': '#f2c230', 'ieiazel': '#4caf3a', 'hahahel': '#2f7fd8'}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def split(g):
    """the emptiest column near the middle: between the two panels"""
    w = g.shape[1]
    ink = (g < 140).sum(0)
    lo, hi = int(w * 0.38), int(w * 0.55)
    return lo + int(np.argmin(ink[lo:hi]))


def bbox(mask, pad=0):
    ys, xs = np.where(mask)
    return max(0, ys.min() - pad), ys.max() + 1 + pad, max(0, xs.min() - pad), xs.max() + 1 + pad


def shine(dark, col, wash):
    """line darkness 0..1 -> washed-out colour: mostly white light, lines in a faint tint"""
    line = col * 0.55
    white = np.array([255, 252, 240.0]) * 0.75 + col * 0.25
    k = (dark * wash)[..., None]
    return white * (1 - k) + line * k


for name, hexc in ANGELS.items():
    col = rgb(hexc)
    im = Image.open(f'art/angels/{name}.png').convert('L')
    g = np.asarray(im, float)
    cut = split(g)
    # ---- the profile: the left panel, cropped square from the top
    L = g[:, :cut]
    y0, y1, x0, x1 = bbox(L < 140)
    L = L[y0:y1, x0:x1]
    side = min(L.shape)
    L = L[:side, (L.shape[1] - side) // 2:(L.shape[1] - side) // 2 + side]
    dark = np.clip((255 - L) / 255, 0, 1)
    out = shine(dark, col, 0.6)
    # light from behind: brighter in the middle, the principle's colour at the edges
    yy, xx = np.mgrid[0:side, 0:side] / side
    r = np.sqrt((xx - 0.5) ** 2 + (yy - 0.42) ** 2)
    edge = np.clip((r - 0.25) / 0.5, 0, 1)[..., None]
    out = out * (1 - edge * 0.55) + col * edge * 0.55
    img = Image.fromarray(np.clip(out, 0, 255).astype('uint8')).resize((256, 256), Image.LANCZOS)
    bloom = img.filter(ImageFilter.GaussianBlur(6))
    a = np.asarray(img, float); b = np.asarray(bloom, float)
    face = 255 - (255 - a) * (255 - b * 0.6) / 255  # screen: blown out
    Image.fromarray(np.clip(face, 0, 255).astype('uint8')).save(f'assets/angels/{name}_face.png', optimize=True)
    # ---- the figure: the right panel, its silhouette filled with light, a glow around it
    R = g[:, cut:]
    y0, y1, x0, x1 = bbox(R < 140, 4)
    R = R[y0:y1, x0:x1]
    lines = R < 150
    closed = ndimage.binary_dilation(lines, iterations=4)
    outside = ~closed
    lab, _ = ndimage.label(outside)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sil = ~np.isin(lab, list(border))
    sil = ndimage.binary_erosion(ndimage.binary_fill_holes(sil), iterations=2) | lines
    dark = np.clip((255 - R) / 255, 0, 1)
    body = shine(dark, col, 0.5)
    H = 640
    s = H / R.shape[0]
    W = int(R.shape[1] * s)
    pad = 70
    body_i = Image.fromarray(np.clip(body, 0, 255).astype('uint8')).resize((W, H), Image.LANCZOS)
    sil_i = Image.fromarray((sil * 255).astype('uint8')).resize((W, H), Image.LANCZOS)
    canvas = Image.new('RGBA', (W + pad * 2, H + pad * 2), (0, 0, 0, 0))
    glow_a = Image.new('L', canvas.size, 0); glow_a.paste(sil_i, (pad, pad))
    glow_a = glow_a.filter(ImageFilter.GaussianBlur(28))
    ga = np.asarray(glow_a, float) * 0.9
    glow = np.zeros((canvas.size[1], canvas.size[0], 4))
    glow[..., :3] = col * 0.5 + 255 * 0.5
    glow[..., 3] = ga
    canvas = Image.fromarray(glow.astype('uint8'), 'RGBA')
    fig = Image.new('RGBA', (W, H)); fig.paste(body_i, (0, 0)); fig.putalpha(sil_i)
    canvas.alpha_composite(fig, (pad, pad))
    canvas.save(f'assets/angels/{name}.png', optimize=True)
    print(name, 'cut at', cut, 'figure', canvas.size)
