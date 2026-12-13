"""Clean-up pass that turns the soft, rough crops into tidy pixel sprites.

- strips the white 'sticker' halo left from the paper
- snaps to a coarser pixel grid (optional) with hard alpha
- reduces each sprite to a small shared palette (no dithering)
- removes JPEG-style speckles, spurs and notches
- redraws a crisp, uniform 1px dark outline

Usage as a module: polish(img, scale=1.0, colors=24) -> RGBA image
CLI: python3 -I tools/polish.py in.png out.png [scale] [colors]
"""
import sys
from collections import Counter
from PIL import Image

OUT = (28, 20, 28, 255)

def lum(p):
    return p[0] * 0.3 + p[1] * 0.5 + p[2] * 0.2

def strip_halo(im, passes=2):
    im = im.copy(); px = im.load(); w, h = im.size
    for _ in range(passes):
        kill = []
        for y in range(h):
            for x in range(w):
                p = px[x, y]
                if not p[3]: continue
                edge = any(not (0 <= x + dx < w and 0 <= y + dy < h) or px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if edge and lum(p) > 165 and max(p[:3]) - min(p[:3]) < 70:
                    kill.append((x, y))
        for x, y in kill: px[x, y] = (0, 0, 0, 0)
    return im

def resample(im, scale):
    if scale == 1: return im
    w, h = im.size
    W, H = max(1, round(w * scale)), max(1, round(h * scale))
    # premultiply so transparent pixels don't bleed dark/white
    rgb = Image.new("RGB", im.size, (0, 0, 0)); rgb.paste(im, mask=im.getchannel("A"))
    a = im.getchannel("A")
    rs = rgb.resize((W, H), Image.BOX); ra = a.resize((W, H), Image.BOX)
    out = Image.new("RGBA", (W, H)); op = out.load(); rp = rs.load(); ap = ra.load()
    for y in range(H):
        for x in range(W):
            al = ap[x, y]
            if al >= 120:
                r, g, b = rp[x, y]; f = 255 / max(al, 1)
                op[x, y] = (min(255, int(r * f)), min(255, int(g * f)), min(255, int(b * f)), 255)
    return out

def quantize(im, colors):
    w, h = im.size; px = im.load()
    opaque = [px[x, y][:3] for y in range(h) for x in range(w) if px[x, y][3]]
    if not opaque: return im
    strip = Image.new("RGB", (len(opaque), 1)); strip.putdata(opaque)
    q = strip.quantize(colors=min(colors, len(set(opaque))), method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    pal = q.getpalette(); idx = list(q.getdata())
    out = Image.new("RGBA", (w, h)); op = out.load(); i = 0
    for y in range(h):
        for x in range(w):
            if px[x, y][3]:
                k = idx[i] * 3; op[x, y] = (pal[k], pal[k + 1], pal[k + 2], 255); i += 1
    return out

N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
N8 = N4 + ((1, 1), (-1, -1), (1, -1), (-1, 1))

def cleanup(im):
    w, h = im.size; px = im.load()
    op = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 0
    for _ in range(2):
        # spurs and notches in the silhouette
        ch = []
        for y in range(h):
            for x in range(w):
                n = sum(op(x + dx, y + dy) for dx, dy in N4)
                if op(x, y) and n <= 1: ch.append((x, y, (0, 0, 0, 0)))
                elif not op(x, y) and n >= 3:
                    cols = Counter(px[x + dx, y + dy] for dx, dy in N4 if op(x + dx, y + dy))
                    ch.append((x, y, cols.most_common(1)[0][0]))
        for x, y, c in ch: px[x, y] = c
    # speckles: a lone colour surrounded by others
    ch = []
    for y in range(h):
        for x in range(w):
            if not op(x, y): continue
            nb = [px[x + dx, y + dy] for dx, dy in N8 if op(x + dx, y + dy)]
            if len(nb) < 7: continue
            c = px[x, y]
            if c not in nb:
                best, n = Counter(nb).most_common(1)[0]
                if n >= 3: ch.append((x, y, best))
    for x, y, c in ch: px[x, y] = c
    return im

def outline(im, col=OUT):
    w, h = im.size; px = im.load()
    op = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 0
    ring = [(x, y) for y in range(h) for x in range(w) if op(x, y) and any(not op(x + dx, y + dy) for dx, dy in N4)]
    for x, y in ring: px[x, y] = col
    # normalise near-black inner line colours to the outline ink
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] and lum(p) < 38: px[x, y] = col
    return im

def polish(im, scale=1.0, colors=24, halo=True, line=True):
    im = im.convert("RGBA")
    if halo: im = strip_halo(im)
    im = resample(im, scale)
    im = quantize(im, colors)
    im = cleanup(im)
    if line: im = outline(im)
    bb = im.getbbox()
    return im.crop(bb) if bb else im

if __name__ == "__main__":
    a = sys.argv
    polish(Image.open(a[1]), float(a[3]) if len(a) > 3 else 1.0, int(a[4]) if len(a) > 4 else 24).save(a[2])
