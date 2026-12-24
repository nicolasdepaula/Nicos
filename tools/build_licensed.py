#!/usr/bin/env python3
"""Downtown Exorcist: the music that's by Kevin MacLeod (incompetech.com), chosen by the user, cut into loops for the game.

  python3 tools/build_licensed.py <folder>            all of them: <folder> has the originals, named as on the site ("Rites.mp3"); what's missing is fetched
  python3 tools/build_licensed.py <folder> boss       just those

Each becomes assets/music/<name>.mp3 and a line in js/tracks.js. It finds the two places in the piece that sound the most alike, about two minutes at most apart (a phone holds the whole
loop in memory), and blends one into the other, so it goes round without a seam. The licence is Creative Commons Attribution 4.0: every title here must be in the credits
(MUSIC_BY, js/game/screens.js), with his name, the site, the licence, and that they've been edited.
"""
import sys, os, json, re, subprocess, tempfile, urllib.parse
from multiprocessing import Pool
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SR = 44100
SITE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/'
# name in the game: (title, how loud in LUFS, where to come in (seconds), the latest it may loop (seconds after that))
TRACKS = {
    'city': ('Ethernight Club', -20, 0, 125), 'noir': ('I Knew a Guy', -21, 0, 125), 'bar': ('Night on the Docks - Sax', -19.5, 9.5, 125),
    'detective': ('Dances and Dames', -20.5, 0, 130), 'school': ('Secrets of the Schoolyard', -20, 0, 125), 'eerie': ('Darkest Child', -21, 0, 125), 'under': ('Basement Floor', -19.5, 0, 88),
    'dread': ('Gathering Darkness', -21.5, 0, 125), 'girl': ('Gone Beyond', -20, 0, 125), 'sorrow': ('Wounded', -20.5, 0, 130), 'angel': ('Rites', -18.5, 0, 110),
    'battle': ('Noise Attack', -16.4, 0, 125), 'ghost': ('Nightmare Machine', -16.9, 0, 125), 'boss': ('Rising Game', -15.4, 0, 98), 'daemon': ('Wretched Destroyer', -15.4, 0, 125),
    'carnival': ('Waltz of the Carnies', -16.4, 0, 125), 'will': ('Final Count', -15, 0, 130),
    'reveal': ('Griphop', -15.5, 165.357, 30),  # (two bars of build-up, and then the drop at 5.33 s, which js/game/reveal.js counts on)
}

BARS = {'will': (77, 4)}  # tempo and beats in a bar, for one where the best match alone lands in the middle of a bar
REST = {'bar': (103.6, 0), 'sorrow': (130.4, 0), 'eerie': (116.8, 0), 'angel': (126.9, 0), 'boss': (102.657, 14.8), 'reveal': (26.6667, 5.3333)}  # these never really repeat: they stop at a rest in the music (seconds) and go back to another

def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-map', '0:a', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)

HOP = 1024
def looks(m):  # what it sounds like, moment by moment: the energy in 60 bands
    n = 4096; k = (len(m) - n) // HOP; w = np.hanning(n); edges = np.unique(np.geomspace(3, 1000, 61).astype(int)); out = np.empty((k, len(edges) - 1), np.float32)
    for i in range(k): s = np.abs(np.fft.rfft(m[i * HOP:i * HOP + n] * w)); out[i] = np.log1p(np.add.reduceat(s, edges)[:-1])
    out -= out.mean(0); out /= out.std(0) + 1e-6; return out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-6)

def seam(x, last, bars=None):  # (start, end, how alike) in samples
    m = x.mean(1)[:int((last + 5) * SR)]; bar = bars and bars[1] * 60 / bars[0]; f = looks(m); fps = SR / HOP; W = int(4 * fps); T = len(f)
    lo, hi = int(4.2 * fps), min(int(38 * fps), T // 2); best = (-9, 0, 0)
    for lag in range(int(min(55, last * 0.6) * fps), min(int(last * fps), T) - lo - W):
        if bar and abs(lag / fps / bar - round(lag / fps / bar)) * bar > 0.03: continue
        d = np.einsum('ij,ij->i', f[:T - lag], f[lag:]); c = np.concatenate([[0], np.cumsum(d)]); a = np.arange(lo, min(hi, T - lag - W, int(last * fps) - lag))
        if not len(a): continue
        s = (c[a + W] - c[a - W]) / (2 * W) + 0.05 * lag / (last * fps); i = int(s.argmax())  # (between two as good, the longer loop)
        if s[i] > best[0]: best = (float(s[i]), a[i], a[i] + lag)
    alike, a, b = best; a, b = a * HOP + 2048, b * HOP + 2048; n = int(1.5 * SR); q = 2200  # and then to the sample
    ref = m[a - n:a + n]; far = m[b - n - q:b + n + q]; N = 1 << int(np.ceil(np.log2(len(far) + len(ref)))); c = np.fft.irfft(np.fft.rfft(far, N) * np.conj(np.fft.rfft(ref, N)), N)[:2 * q + 1]
    e = np.concatenate([[0], np.cumsum(far ** 2)]); c = c / np.sqrt((e[2 * n:2 * n + 2 * q + 1] - e[:2 * q + 1]) * (ref ** 2).sum() + 1e-9); j = int(c.argmax())
    return a, b + j - q, alike, float(c[j])

def make(job):
    name, folder = job; title, lufs, at, last = TRACKS[name]; src = os.path.join(folder, title + '.mp3')
    if not os.path.exists(src): subprocess.run(['curl', '-sSLf', '-o', src, SITE + urllib.parse.quote(title + '.mp3')], check=True)
    x = read(src)[int(at * SR):]; loud = np.nonzero(np.abs(x).max(1) > 0.004)[0]; x = x[max(0, loud[0] - 200):loud[-1]]
    if name in REST:
        to, back = REST[name]; b = min(int(to * SR), len(x)); L = int((0.06 if name == 'reveal' else 0.5 if back else 2.2) * SR); a = int(back * SR) or L; alike = same = 0  # what's left of the last note dies away over the first one
        if not back: b += L; x = np.vstack([x, np.zeros((max(0, b + SR - len(x)), 2))])
    else: a, b, alike, same = seam(x, last, BARS.get(name)); L = int(0.25 * SR if same > 0.9 else 1.6 * SR)
    w = np.linspace(0, 1, L)[:, None]; r = max(0.0, same)
    y = x[:b + int(0.5 * SR)].copy(); y[b - L:b] = (x[b - L:b] * (1 - w) + x[a - L:a] * w) / np.sqrt((1 - w) ** 2 + w ** 2 + 2 * w * (1 - w) * r); y[b:] = x[a:a + len(y) - b]
    if at and name != 'reveal': k = int(1.2 * SR); y[:k] *= np.linspace(0, 1, k)[:, None]
    import pyloudnorm; y *= 10 ** ((lufs - pyloudnorm.Meter(SR).integrated_loudness(y)) / 20); peak = np.abs(y).max()
    if peak > 0.92: y = np.where(np.abs(y) > 0.7, np.sign(y) * (0.7 + 0.25 * np.tanh((np.abs(y) - 0.7) / 0.25)), y)  # only the tops of the loudest hits, softly
    out = os.path.join(ROOT, 'assets', 'music', name + '.mp3')
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(); subprocess.run(['lame', '--silent', '-r', '-s', '44.1', '--bitwidth', '16', '-m', 'j', '-V', '5', '--lowpass', '16000', '-', out], input=pcm, check=True, stderr=subprocess.DEVNULL)
    return name, dict(start=round(a / SR, 6), end=round(b / SR, 6), once=False), f'{title:28} loops {a / SR:5.1f} to {b / SR:5.1f} s, alike {alike:.2f}, the same to the sample {same:.2f}, peak {peak:.2f}, {os.path.getsize(out) // 1024} KB'

def write(table):  # js/tracks.js (build_music.py uses this as well)
    open(os.path.join(ROOT, 'js', 'tracks.js'), 'w').write('// Made by tools/build_music.py and tools/build_licensed.py: where each piece of music loops, in seconds (from `end` it goes back to `start`; `once` ones just play through).\nwindow.DX = window.DX || {};\nDX.tracks = {\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in table.items()) + '\n};\n')
def table(): return json.loads(re.search(r'= (\{.*\});', open(os.path.join(ROOT, 'js', 'tracks.js')).read(), re.S)[1])

if __name__ == '__main__':
    folder, names = sys.argv[1], sys.argv[2:] or list(TRACKS); t = table()
    with Pool(int(os.environ.get('JOBS', 3))) as pool:
        for n, m, say in pool.imap_unordered(make, [(n, folder) for n in names]): t[n] = m; print(f'{n:10} {say}', flush=True)
    write(t)
