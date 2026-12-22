"""Sayu's golden wing, cut out of her own splash art (art/fx_sayu_wings.png, transparent): the left one, without the
ribbon of light under it, fading out at the root (her back hides it). The fights draw it behind her (js/game/skillfx.js).

    python3 tools/build_wing.py   -> assets/fx/wing.png
"""
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(os.path.join(ROOT, "art", "fx_sayu_wings.png")).convert("RGBA").crop((0, 0, 600, 480))
a = np.array(im).astype(int)
r, g, b, al = (a[..., i] for i in range(4))
gold = ((al > 30) & (r > 170) & (g > 105) & (r - b > 25)) | ((al > 30) & (r > 225) & (g > 215))
cut = Image.new("L", im.size, 0)
ImageDraw.Draw(cut).polygon([(0, 388), (250, 404), (236, 428), (158, 466), (158, 480), (0, 480)], fill=255)  # the ribbon
gold &= np.array(cut) == 0
lab, n = nd.label(gold)
m = nd.binary_dilation(lab == int(np.argmax(nd.sum(gold, lab, range(1, n + 1)))) + 1, iterations=2) & (np.array(cut) == 0) & (r > 120)
x = np.arange(600)[None]
fade = np.clip((478 - x) / 50, 0, 1)
a[..., 3] = np.where(m, al * fade, 0)
out = Image.fromarray(a.astype(np.uint8)).crop((8, 4, 480, 476))
out.resize((354, 354), Image.LANCZOS).save(os.path.join(ROOT, "assets", "fx", "wing.png"), optimize=True)
