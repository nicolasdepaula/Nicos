#!/usr/bin/env python3
"""Cards that say what picture goes here, for scenes the user has told but not drawn yet (they asked for these).
Drop the real one over assets/scenes/<key>.jpg (1672x941), take its line out of here and out of PLACEHOLDER (js/game/story-ch5.js).
    python3 tools/build_placeholders.py [key ...]      (all of them without a key: that would paint over a real one, so take its line out first)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'scenes'
CARDS = {
    'ch5_flat': 'Kaz, Sayu and Marshall\'s new place',
    'ch5_witches': 'Winnie and John on a witch hunt',
    'ch5_training': 'Mr. Grenkov training Marshall',
    'ch5_blanche': 'Blanche\'s office without Blanche',
    'ch5_isabella': 'Isabella, on her way to St. Cassian\'s',
    # (ten hearts: js/game/bonds10.js, TEN_ART)
    'aff10_grenkov': 'Mr. Grenkov outside the cinema',
    'aff10_isabella': 'Isabella at the gym',
    'aff10_blanche': 'Blanche, tired, at her office',
    'aff10_kaz': 'Kaz at the batting cages',
}
def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'):
        if Path(f).exists(): return ImageFont.truetype(f, size)
    return ImageFont.load_default(size)
def card(key, words):
    im = Image.new('RGB', (1672, 941), (38, 38, 52)); d = ImageDraw.Draw(im)
    for x in range(-941, 1672, 70): d.line([(x, 941), (x + 941, 0)], fill=(44, 44, 60), width=22)
    d.rounded_rectangle((336, 236, 1336, 476), 24, fill=(28, 28, 40), outline=(150, 145, 175), width=4)
    d.text((836, 304), 'PICTURE TO COME', font=font(34), fill=(170, 165, 195), anchor='mm')
    d.text((836, 392), words, font=font(48), fill=(238, 232, 215), anchor='mm')
    im.save(OUT / f'{key}.jpg', quality=88)
for k in sys.argv[1:] or CARDS: card(k, CARDS[k]); print(k)
