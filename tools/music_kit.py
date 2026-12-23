"""The studio behind the soundtrack (tools/build_music.py has the scores).

A Song is a list of parts; a part is one instrument of a General MIDI soundfont, with its place in the mix.
Each part is played by FluidSynth on its own, then equalised, panned, sent to a room (hall, church...), and
mixed. A loop is written once, plus the first seconds of its second time round, so the player can jump
from `end` to `start` where both sound exactly the same.

Needs: apt install fluidsynth musescore-general-soundfont-lossless lame; pip install pyfluidsynth numpy scipy pyloudnorm
The soundfont (MuseScore General) is MIT, with parts in the public domain or CC0: what's played with it is free to use.
"""
import re, subprocess, numpy as np, fluidsynth, pyloudnorm
from scipy import signal

SR = 44100
SF = '/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
KINDS = {'': (0, 4, 7), 'm': (0, 3, 7), '5': (0, 7), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'mM7': (0, 3, 7, 11),
         'dim': (0, 3, 6), 'dim7': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), 'aug': (0, 4, 8), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7), '7sus4': (0, 5, 7, 10), 'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14),
         '9': (0, 4, 7, 10, 14), 'm9': (0, 3, 7, 10, 14), 'maj9': (0, 4, 7, 11, 14), '13': (0, 4, 7, 10, 14, 21), '7b9': (0, 4, 7, 10, 13), '7#9': (0, 4, 7, 10, 15), '7b13': (0, 4, 7, 10, 20), 'm11': (0, 3, 7, 10, 14, 17), '6/9': (0, 4, 7, 9, 14), 'maj7#11': (0, 4, 7, 11, 18)}


def pitch(s):  # 'A4', 'F#3', 'Bb5' -> MIDI
    m = re.fullmatch(r'([A-G])([#b]*)(-?\d)', s)
    if not m: raise ValueError('not a note: ' + s)
    return PC[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)


class Chord:
    def __init__(self, name):
        self.name = name
        body, bass = (name.rsplit('/', 1) + [None])[:2] if '/' in name and name.rsplit('/', 1)[1][:1] in PC else (name, None)
        m = re.fullmatch(r'([A-G])([#b]?)(.*)', body)
        acc = lambda x: x.count('#') - x.count('b')
        self.root = (PC[m[1]] + acc(m[2])) % 12
        if m[3] not in KINDS: raise ValueError('not a chord: ' + name)
        self.iv = KINDS[m[3]]
        self.pcs = [(self.root + i) % 12 for i in self.iv]
        self.bass = (PC[bass[0]] + acc(bass[1:])) % 12 if bass else self.root

    def low(self, lo, deg='R'):  # the bass note (or its fifth, third, octave) at or above lo
        if deg == 'R': pc = self.bass
        elif deg == '8': return self.low(lo) + 12
        elif deg == '5': pc = self.pcs[2] if len(self.iv) > 2 else self.pcs[1]
        elif deg == '3': pc = self.pcs[1]
        elif deg == '7': pc = self.pcs[3] if len(self.iv) > 3 else (self.root + 10) % 12
        base = lo + (self.bass - lo) % 12
        if deg == 'R': return base
        return base + (pc - base) % 12

    def tones(self, lo, hi):
        return [m for m in range(lo, hi + 1) if m % 12 in self.pcs]


def prog(s):  # 'Am F | C G' : bars split by |, chords in a bar share it -> [(chord, beats fraction), ...] per bar
    out = []
    for bar in s.split('|'):
        cs = bar.split()
        if cs: out.append([(Chord(c), 1 / len(cs)) for c in cs])
    return out


class Part:
    def __init__(self, song, name, program, bank=0, gain=0, pan=0, rev=0.2, room='hall', hp=0, lp=0, eq=(), human=(0.006, 5), drums=False, width=1, drive=0, delay=None, lay=0, swing=None, detune=0):
        self.__dict__.update(locals()); del self.self
        self.notes, self.auto = [], []

    def n(self, t, d, p, v=90):
        if v > 0 and d > 0: self.notes.append((t, d, int(p), v))

    def env(self, *pts):  # volume, in dB, at beats
        self.auto += pts; return self

    # a tune: 'A4:1.5 E5:.5 D5 C5 | r:2 F4+A4:2' (length in beats carries over; ! louder, , softer; ~ slides into the next). Every bar has to add up
    def mel(self, bar, text, v=90, oct=0, leg=0.97, beats=None):
        s, t0, d = self.song, self.song.at(bar), 1.0
        bt = beats or s.beats
        for i, b in enumerate(x for x in text.split('|') if x.strip()):
            t = 0.0
            for tok in b.split():
                w = v
                while tok[-1] in '!,~':
                    w += {'!': 14, ',': -16, '~': 0}[tok[-1]]; tok = tok[:-1]
                nm, _, dd = tok.partition(':')
                if dd: d = float(eval(dd, {})) if '/' in dd else float(dd)
                if nm != 'r':
                    for p in nm.split('+'): self.n(t0 + i * bt + t, d * leg, pitch(p) + 12 * oct, w)
                    s.tune.append((self.name, t0 + i * bt + t, d, [pitch(p) + 12 * oct for p in nm.split('+')]))
                t += d
            if abs(t - bt) > 1e-6: raise ValueError(f'{s.name}/{self.name}: bar {bar + i} has {t} beats: {b.strip()}')
        return self

    # chords held, voiced so that each voice moves as little as it can
    def pad(self, bar, chords, lo=50, hi=74, k=4, v=70, leg=1.0, hits=None, split=0.0):
        s, last = self.song, None
        for i, b in enumerate(prog(chords)):
            t = s.at(bar + i)
            for c, fr in b:
                vo = s.voice(c, lo, hi, k, last); last = vo; ln = fr * s.beats
                for h, d, w in (hits or [(0, ln, 0)]):
                    if h < ln - 1e-6:
                        for j, p in enumerate(vo): self.n(t + h + j * split, min(d, ln - h) * leg, p, v + w)
                t += ln
        return self

    # broken chords: which chord tone (counting up from lo) at each step; None rests
    def arp(self, bar, chords, pat, step=0.5, lo=57, v=70, leg=1.1, acc=8, hold=False):
        s = self.song
        for i, b in enumerate(prog(chords)):
            t0, t = s.at(bar + i), 0.0
            for c, fr in b:
                ln = fr * s.beats; tn = c.tones(lo, lo + 40)
                for k in range(int(round(ln / step))):
                    g = int(round((t if fr < 1 else 0) / step)) + k; x = pat[g % len(pat)]
                    if x is not None: self.n(t0 + t + k * step, (ln - k * step) * 0.98 if hold else step * leg, tn[x], v + (acc if (k * step) % 1 == 0 else 0) + (acc if k == 0 else 0))
                t += ln
        return self

    # a bass line: (beat, length, 'R' root '5' '3' '7' '8' octave, 'a' a step under the next root), per chord
    def bass(self, bar, chords, pat, lo=28, v=92, leg=0.95):
        s, flat = self.song, []
        for i, b in enumerate(prog(chords)):
            t = s.at(bar + i)
            for c, fr in b: flat.append((t, c, fr * s.beats)); t += fr * s.beats
        for i, (t, c, ln) in enumerate(flat):
            nx = flat[(i + 1) % len(flat)][1]
            for h, d, g in pat:
                if h >= ln - 1e-6: continue
                p = c.low(lo, g) if g != 'a' else nx.low(lo) - 1
                self.n(t + h, min(d, ln - h) * leg, p, v + (8 if h == 0 else 0))
        return self

    # a walking bass: a note a beat, the root on the change, a step into the next one
    def walk(self, bar, chords, lo=28, v=84, leg=0.9):
        s, flat, rng = self.song, [], np.random.default_rng(self.song.seed + 5)
        for i, b in enumerate(prog(chords)):
            t = s.at(bar + i)
            for c, fr in b: flat.append((t, c, fr * s.beats)); t += fr * s.beats
        cur = flat[0][1].low(lo + 3)
        for i, (t, c, ln) in enumerate(flat):
            nx = flat[(i + 1) % len(flat)][1]; r = min((c.low(lo), c.low(lo) + 12), key=lambda p: (abs(p - cur), p)); k = int(ln); line = [r]
            tgt = min((nx.low(lo), nx.low(lo) + 12), key=lambda p: (abs(p - r), p)); up = tgt >= r
            mids = [p for p in range(lo, lo + 22) if p % 12 in c.pcs and p != r]
            for j in range(1, k - 1):
                want = line[-1] + (4 if (up or j % 2) else -4); line.append(min(mids, key=lambda p: abs(p - want) + (9 if p == line[-1] else 0)))
            if k > 1: line.append(tgt + (-1 if rng.random() < 0.6 else 1 if rng.random() < 0.5 else 2))
            for j, p in enumerate(line[:k]): self.n(t + j, leg, p, v + (6 if j in (0, 2) else 0))
            cur = tgt
        return self

    # drums: {'kick': 'x...x...', ...} : one character a step (x hit, X hard, o softer, - a ghost of one)
    def beat(self, bar, pats, times=1, step=None, v=0):
        s = self.song
        for name, pat in pats.items():
            pat = pat.replace(' ', ''); st = step or 0.25
            ln = len(pat) * st
            for r in range(times):
                for i, ch in enumerate(pat):
                    if ch != '.': self.n(s.at(bar) + r * ln + i * st, 0.2, DR[name] if name in DR else int(name), {'x': 98, 'X': 118, 'o': 74, '-': 46}[ch] + v)
        return self

    # guitar chugs: x a palm-muted root, X a power chord let ring, . nothing (sixteenths)
    def chug(self, bar, chords, pat, lo=38, v=96, ring=None, step=0.25, only=None):
        s = self.song; pat = pat.replace(' ', '')
        for i, b in enumerate(prog(chords)):
            t = s.at(bar + i); g = 0
            for c, fr in b:
                m = int(round(fr * s.beats / step))
                for k in range(m):
                    ch = pat[(g + k) % len(pat)]
                    if ch == '.' or (only and ch != only): continue
                    r = c.low(lo); q = next((j for j in range(k + 1, m) if pat[(g + j) % len(pat)] != '.'), m) - k
                    if ch == 'x': self.n(t + k * step, step * 0.9, r, v - 6 + (6 if k % 4 == 0 else 0))
                    else:
                        for p in (r, r + 7, r + 12): self.n(t + k * step, (ring or q * step) * 0.96, p, v + 6)
                g += m; t += fr * s.beats
        return self


DR = {'kick': 36, 'kick2': 35, 'stick': 37, 'snare': 38, 'clap': 39, 'snare2': 40, 'tomL': 41, 'hat': 42, 'tomF': 43, 'pedal': 44, 'tomM': 45, 'open': 46, 'tomH': 48, 'tomT': 50, 'crash': 49, 'ride': 51, 'china': 52, 'bell': 53, 'tamb': 54, 'splash': 55, 'cow': 56, 'crash2': 57, 'ride2': 59, 'shaker': 70, 'wood': 76, 'wood2': 77, 'tri': 81, 'snap': 39}


class Song:
    def __init__(self, name, bpm, bars, beats=4, intro=0, swing=0, seed=7, lufs=-18, tail=4.0, fade=0, once=0):
        self.__dict__.update(locals()); del self.self
        self.parts, self.tune, self.harm = [], [], {}
        # FluidSynth starts notes on a grid of 64 samples: a loop that's a whole number of them sounds the same every time round
        if not once: k = 60 / bpm * beats * bars * SR; self.bpm = bpm * k / (round(k / 64) * 64)

    def at(self, bar): return (bar + self.intro) * self.beats  # bar 0 is where the loop starts; the intro is before it
    def part(self, name, program, **k): p = Part(self, name, program, **k); self.parts.append(p); return p

    def chords(self, bar, text):  # what the harmony is, to check the tune against
        for i, b in enumerate(prog(text)): self.harm[bar + i] = b
        return text

    @staticmethod
    def voice(c, lo, hi, k, last):
        import itertools
        t = c.tones(lo, hi); pcs = list(dict.fromkeys(c.pcs)); need = pcs if len(pcs) <= k else [pcs[1]] + pcs[3:] + pcs[:1]; need = need[:k]
        best = None
        for v in itertools.combinations(t, k):
            if not set(need[:k]) <= {p % 12 for p in v}: continue
            gaps = [b - a for a, b in zip(v, v[1:])]
            sc = sum(8 for g in gaps if g < 3) + sum(g - 9 for g in gaps if g > 9) + (sum(abs(a - b) for a, b in zip(v, last)) if last else abs(sum(v) / k - (lo + hi) / 2) * 2)
            if best is None or sc < best[0]: best = (sc, v)
        if best is None: raise ValueError(f'{c.name}: no voicing between {lo} and {hi} with {k} notes')
        return best[1]

    # notes of the tunes that rub against the chord under them (long ones, or on a strong beat)
    def rubs(self):
        out = []
        for nm, t, d, ps in self.tune:
            bar = int(t // self.beats) - self.intro
            if bar not in self.harm or d < 0.9: continue
            x, c = (t % self.beats) / self.beats, None
            for ch, fr in self.harm[bar]:
                c = ch; x -= fr
                if x < -1e-6: break
            for p in ps:
                iv = {(p - q) % 12 for q in c.pcs}
                if p % 12 not in c.pcs and (1 in iv or (d >= 1.9 and 6 in iv and p % 12 not in [(c.root + 9) % 12, (c.root + 2) % 12])): out.append(f'{nm} bar {bar} beat {t % self.beats:g}: {["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"][p % 12]} over {c.name} ({d:g})')
        return out


# ------------------------------------------------------------------ playing it
def swing_t(t, sw):  # off-beat eighths (or sixteenths, sw < 0) pushed late
    if not sw: return t
    u = 1.0 if sw > 0 else 0.5; b = np.floor(t / u) * u; f = (t - b) / u; r = 0.5 + abs(sw)
    return b + u * (f / 0.5 * r if f < 0.5 else r + (f - 0.5) / 0.5 * (1 - r))


def play(synth, song, part, total):
    spb = 60 / song.bpm; rng = np.random.default_rng(song.seed * 131 + sum(map(ord, part.name)))
    I, L = song.intro * song.beats, song.bars * song.beats; ev = []; sw = song.swing if part.swing is None else part.swing
    for t, d, p, v in part.notes:
        jt, jv = rng.normal(0, part.human[0]), rng.normal(0, part.human[1])
        for rep in ((0,) if song.once or t < I - 1e-6 else (0, 1)):  # once more round, so that the end runs into the beginning
            a = swing_t(t, sw) * spb + rep * L * spb + jt + part.lay; b = a + max(0.03, d * spb)
            if a < total: ev += [(max(0, a), 1, p, int(np.clip(v + jv, 8, 127))), (b, 0, p, 0)]
    ev.sort(key=lambda e: (e[0], e[1])); ch = 9 if part.drums else 0
    synth.system_reset(); synth.program_select(ch, SFID[0], 128 if part.drums else part.bank, part.program)
    synth.cc(ch, 91, 0); synth.cc(ch, 93, 0); synth.cc(ch, 7, 110); synth.cc(ch, 11, 127); synth.cc(ch, 2, 112); synth.cc(ch, 1, 0)
    out, pos = [], 0
    for t, on, p, v in ev:
        k = int(t * SR)
        if k > pos: out.append(np.array(synth.get_samples(k - pos), dtype=np.int16)); pos = k
        (synth.noteon(ch, p, v) if on else synth.noteoff(ch, p))
    n = int(total * SR)
    if n > pos: out.append(np.array(synth.get_samples(n - pos), dtype=np.int16))
    y = np.concatenate(out).astype(np.float64).reshape(-1, 2)[:n].T / 32768
    if y.shape[1] < n: y = np.pad(y, ((0, 0), (0, n - y.shape[1])))
    if part.auto:
        pts = sorted(part.auto); x = np.array([(b + I) * spb for b, _ in pts]); g = np.array([q for _, q in pts], float); t = np.arange(n) / SR
        t = np.where(t >= (I + L) * spb, t - L * spb, t); y *= 10 ** (np.interp(t, x, g) / 20)
    return y


SFID = [0]
def new_synth():
    s = fluidsynth.Synth(gain=0.45, samplerate=float(SR)); s.setting('synth.reverb.active', 0); s.setting('synth.chorus.active', 0); s.setting('synth.polyphony', 400)
    SFID[0] = s.sfload(SF); return s


ROOMS = {'room': (0.7, 0.008, 7000), 'club': (1.1, 0.012, 5000), 'hall': (2.3, 0.024, 6000), 'church': (4.6, 0.045, 5000), 'plate': (1.6, 0.004, 9000)}
_ir = {}
def room(kind):
    if kind in _ir: return _ir[kind]
    t60, pre, top = ROOMS[kind]; rng = np.random.default_rng(3); n = int(SR * t60 * 1.15); t = np.arange(n) / SR; out = []
    for c in range(2):
        w = rng.normal(0, 1, n); y = np.zeros(n)
        for lo, hi, k in ((90, 400, 1.12), (400, 2000, 1.0), (2000, top, 0.55)):
            y += signal.sosfilt(signal.butter(2, [lo, hi], 'band', fs=SR, output='sos'), w) * 10 ** (-3 * t / (t60 * k))
        y *= 1 - np.exp(-t / 0.012); e = np.zeros(n)
        for d in rng.uniform(0.006, 0.075, 9): e[int(d * SR)] += rng.choice([-1, 1]) * np.exp(-d * 18)
        y = y / np.sqrt((y ** 2).sum()) + 0.16 * signal.sosfilt(signal.butter(1, top, 'low', fs=SR, output='sos'), e)
        out.append(np.concatenate([np.zeros(int(pre * SR)), y]))
    _ir[kind] = np.array(out); return _ir[kind]


def shelf(y, f, db, high=False, q=0.7):  # a gentle tone control
    A, w = 10 ** (db / 40), 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w); s = 2 * np.sqrt(A) * al; k = -1 if high else 1
    b = [A * ((A + 1) - k * (A - 1) * c + s), 2 * k * A * ((A - 1) - k * (A + 1) * c), A * ((A + 1) - k * (A - 1) * c - s)]
    a = [(A + 1) + k * (A - 1) * c + s, -2 * k * ((A - 1) + k * (A + 1) * c), (A + 1) + k * (A - 1) * c - s]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], y)


def bell(y, f, db, q=1.0):
    A, w = 10 ** (db / 40), 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    return signal.lfilter(np.array([1 + al * A, -2 * c, 1 - al * A]) / (1 + al / A), np.array([1, -2 * c / (1 + al / A), (1 - al / A) / (1 + al / A)]), y)


def comp(y, thr=-18, ratio=2.2, att=0.012, rel=0.16, make=0):  # squeezes the loud moments a little, both sides together
    p = np.max(np.abs(y), axis=0); hop = 64; m = len(p) // hop + 1; e = np.pad(p, (0, m * hop - len(p))).reshape(m, hop).max(1); env = np.zeros(m); a, r, x = np.exp(-hop / SR / att), np.exp(-hop / SR / rel), 0.0
    for i in range(m): k = a if e[i] > x else r; x = k * x + (1 - k) * e[i]; env[i] = x
    db = 20 * np.log10(env + 1e-9); g = np.where(db > thr, (thr - db) * (1 - 1 / ratio), 0) + make
    return y * 10 ** (np.interp(np.arange(y.shape[1]), np.arange(m) * hop, g) / 20)


def limit(y, top=0.89, look=0.004):
    n = int(look * SR); p = np.max(np.abs(y), axis=0); from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = np.minimum(1, top / np.maximum(1e-9, maximum_filter1d(p, 2 * n + 1))); return y * uniform_filter1d(g, n + 1)


def power(y):  # half-second by half-second, in the range where a tune is heard
    z = signal.sosfilt(signal.butter(2, [400, 5000], 'band', fs=SR, output='sos'), y.mean(0)); h = SR // 2; k = len(z) // h; return (z[:k * h].reshape(k, h) ** 2).mean(1)


def mix(song, synth):
    spb = 60 / song.bpm; I, L = song.intro * song.beats * spb, song.bars * song.beats * spb
    total = (I + L + song.once) if song.once else I + L + song.tail + 0.25; n = int(total * SR)
    dry, sends, lev, tunes = np.zeros((2, n)), {}, [], {}; sung = {t[0] for t in song.tune}
    for p in song.parts:
        if not p.notes: continue
        y = play(synth, song, p, total); lev.append((p.name, 20 * np.log10(np.sqrt((y[:, y.any(0)] ** 2).mean()) + 1e-9)))
        if p.hp: y = signal.sosfilt(signal.butter(2, p.hp, 'high', fs=SR, output='sos'), y)
        if p.lp: y = signal.sosfilt(signal.butter(2, p.lp, 'low', fs=SR, output='sos'), y)
        if p.drive: y = np.tanh(y * p.drive * 4) / np.tanh(p.drive * 4) * 0.5
        for f, db in p.eq: y = shelf(y, -f, db, True) if f < 0 else bell(y, f, db)
        if p.width != 1: m, s = y.mean(0), (y[0] - y[1]) / 2 * p.width; y = np.array([m + s, m - s])
        k = pyloudnorm.Meter(SR).integrated_loudness(y.T); y = y * 10 ** ((-20 - k) / 20) if np.isfinite(k) else y # every part starts out just as loud; `gain` is its place in the mix
        a = (p.pan + 1) * np.pi / 4; y = y * 10 ** (p.gain / 20) * np.array([[np.cos(a)], [np.sin(a)]]) * 1.414
        if p.delay: # an echo: (beats, how much, how much of it comes back)
            d, g, fb = p.delay; k = int(d * spb * SR); w = np.zeros_like(y); src = y; amp = g
            for i in range(1, 6):
                if i * k >= n or amp < 0.02: break
                w[:, i * k:] += (src[::-1] if i % 2 else src)[:, :n - i * k] * amp; amp *= fb
            y = y + w
        dry += y; tunes[p.name] = power(y)
        if p.rev: sends.setdefault(p.room, np.zeros((2, n))); sends[p.room] += y * p.rev
    for k, y in sends.items():
        h = room(k); w = np.array([signal.fftconvolve(y[c], h[c])[:n] for c in range(2)]); dry += signal.sosfilt(signal.butter(1, 140, 'high', fs=SR, output='sos'), w)
    y = signal.sosfilt(signal.butter(2, 28, 'high', fs=SR, output='sos'), dry)
    for f, db in song.__dict__.get('tone', ((-4200, 3.5),)): y = shelf(y, -f, db, True) if f < 0 else shelf(y, f, db)
    pre = pyloudnorm.Meter(SR).integrated_loudness(y.T); y = y * 10 ** ((-16 - pre) / 20); y = comp(y, *song.__dict__.get('glue', (-14, 1.8)))
    got = pyloudnorm.Meter(SR).integrated_loudness(y.T); y = limit(y * 10 ** ((song.lufs - got) / 20))
    if song.once: k = int(min(1.2, song.once * 0.6) * SR); y[:, -k:] *= np.linspace(1, 0, k) ** 1.5
    else: # the seam: just before `end` it becomes, sample for sample, what comes just before `start`
        a, e, k = int(round((I + song.tail) * SR)), int(round((I + L + song.tail) * SR)), int(.05 * SR); w = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; m = y.shape[1] - e
        y[:, e - k - 2000:e - 2000] = y[:, e - k - 2000:e - 2000] * (1 - w) + y[:, a - k - 2000:a - 2000] * w; y[:, e - 2000:] = y[:, a - 2000:a + m]
    # how far each tune stands above everything else while it plays (dB, 400 Hz to 5 kHz)
    rest = sum(tunes.values()); out = {}
    for nm in sung:
        t = tunes[nm]; on = t > t.max() * .02
        if on.any(): out[nm] = round(10 * np.log10(t[on].mean() / (rest - t)[on].mean() + 1e-9), 1)
    lev = out
    return y, dict(start=I + song.tail, end=I + L + song.tail, len=total, levels=lev)


def save(y, path, q=5):  # MP3: the one format every browser plays (and the artifact takes)
    pcm = (np.clip(y.T, -1, 1) * 32767 + np.random.default_rng(1).uniform(-0.5, 0.5, y.T.shape)).astype('<i2').tobytes()
    subprocess.run(['lame', '--silent', '-r', '-s', str(SR / 1000), '--bitwidth', '16', '-m', 'j', '-V', str(q), '--lowpass', '16000', '-', path], input=pcm, check=True)
