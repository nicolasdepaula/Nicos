"""Downtown Exorcist: the score. All of it original, written here, and played by music_kit.py.

  python3 tools/build_music.py                 every piece -> assets/music/*.mp3, and js/tracks.js (where each one loops)
  python3 tools/build_music.py boss title      just those
  python3 tools/build_music.py --check         no audio: does every bar add up, and does a tune rub against its chords?

The main theme is a leap up a fifth and three steps down (A E D C): alone at the title, in major for the bonds and
the ending, blue at night, fast on a violin against the spirits, and in full when the two of them stop holding back.
Will Parris has it upside down.
"""
import sys, os, json, re, time
from multiprocessing import Pool
import music_kit as K
from music_kit import Song

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SONGS = {}
def song(f): SONGS[f.__name__] = f; return f

THEME = 'A4:1.5 E5:.5 D5:1 C5:1 | A4:3 C5:1 | G4:1.5 E5:.5 D5:1 C5:1 | D5:2 B4:2 | A4:1.5 E5:.5 D5:1 C5:1 | F5:2 E5:1 C5:1 | D5:1.5 C5:.5 D5:1 F5:1 | E5:4'
THEME_END = 'A4:1.5 E5:.5 D5:1 C5:1 | A4:3 C5:1 | G4:1.5 E5:.5 D5:1 C5:1 | D5:2 B4:2 | A4:1.5 E5:.5 D5:1 C5:1 | F5:2 E5:1 C5:1 | D5:1.5 C5:.5 B4:1 G#4:1 | A4:4'
THEME_B = 'A5:2 G5:1 F5:1 | G5:2 F5:1 D5:1 | E5:1.5 G5:.5 B4:2 | C5:1 B4:1 A4:2 | A4:1 C5:1 F5:2 | E5:1 D5:1 G4:2 | C5:1.5 D5:.5 E5:2 | E5:1 D5:1 B4:1 G#4:1'
CH_A, CH_AE, CH_B = 'Am | F | C | G/B | Am | F | Dm | E', 'Am | F | C | G/B | Am | F | Dm E | Am', 'F | G | Em | Am | F | G | C | E7'


# ------------------------------------------------------------------ places and moments
@song
def title():  # rain, a piano, and somebody who's on his own
    s = Song('title', 70, 32, lufs=-20)
    pn = s.part('piano', 0, gain=-3, rev=.35, human=(.01, 5))
    lead = s.part('piano lead', 0, gain=0, rev=.35, human=(.01, 5))
    vc = s.part('cello', 42, bank=17, gain=-1, pan=.15, rev=.4, lay=-.03, eq=[(-6000, -1)])
    vn = s.part('violins', 49, bank=20, gain=-1, pan=-.2, rev=.45, lay=-.06, eq=[(-7000, -1)])
    st = s.part('strings', 49, gain=-9, rev=.45, lay=-.08, eq=[(-6000, -2)])
    hn = s.part('horn', 60, bank=17, gain=-8, pan=.3, rev=.5, lay=-.03)
    hp = s.part('harp', 46, gain=-10, pan=-.35, rev=.5)
    cb = s.part('basses', 49, bank=50, gain=-9, rev=.25, lay=-.05)
    for b, c in ((0, CH_A), (8, CH_A), (16, CH_B), (24, CH_AE)): s.chords(b, c)
    for b, c, v in ((0, CH_A, 52), (8, CH_A, 58), (16, CH_B, 64), (24, CH_AE, 56)): pn.arp(b, c, [0, 2, 3, 4, 5, 4, 3, 2], .5, 45, v, leg=2.2)
    lead.mel(0, THEME, 74)
    vc.mel(8, THEME, 82, oct=-1); lead.mel(24, THEME_END, 70)
    vn.mel(16, THEME_B, 84)
    hn.mel(16, 'C4:4 | D4:2 B3:2 | B3:2 G3:2 | C4:4 | C4:2 A3:2 | B3:2 D4:2 | E4:2 G4:2 | E4:2 D4:2', 66)
    vn.mel(24, 'C5:4 | C5:4 | E5:4 | D5:4 | C5:2 E5:2 | A5:4 | F5:2 E5:2 | E5:4', 58)
    st.pad(8, CH_A, 50, 69, 4, 56); st.pad(16, CH_B, 52, 72, 4, 66); st.pad(24, CH_AE, 50, 69, 4, 52)
    cb.bass(8, CH_A, [(0, 4, 'R')], 28, 62); cb.bass(16, CH_B, [(0, 4, 'R')], 28, 70); cb.bass(24, CH_AE, [(0, 4, 'R')], 28, 58)
    hp.arp(16, CH_B, [0, 1, 2, 3, 4, 5, 6, 7, None, None, None, None, None, None, None, None], .25, 52, 62, leg=6)
    st.env((32, -14), (40, 0), (96, 0), (124, -6), (128, -10)); vn.env((96, 0), (120, 0), (128, -8))
    return s


@song
def calm():  # daylight, tea, 9 Lantern Row: nothing's trying to kill you
    s = Song('calm', 84, 24, lufs=-20.5)
    A, B = 'Cmaj7 | Am7 | Fmaj7 | G6 | Cmaj7 | Am7 | Dm7 | G7', 'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 A7 | Dm7 | G7sus4 G7'.replace('G7sus4', 'G7sus4')
    for b, c in ((0, A), (8, B), (16, A)): s.chords(b, c)
    gt = s.part('guitar', 24, gain=-3, pan=-.25, rev=.22, room='room', human=(.009, 6))
    ep = s.part('rhodes', 4, gain=-11, pan=.3, rev=.3, room='plate')
    ba = s.part('bass', 32, gain=-5, rev=.08, room='room', hp=40)
    cl = s.part('clarinet', 71, bank=17, gain=-1, pan=.12, rev=.32, lay=-.02)
    fl = s.part('flute', 73, bank=17, gain=-2, pan=-.1, rev=.36, lay=-.02)
    dr = s.part('brushes', 40, drums=True, gain=-10, rev=.15, room='room')
    st = s.part('strings', 49, gain=-14, rev=.4, lay=-.06, eq=[(-4000, -4)])
    for b, c in ((0, A), (8, B), (16, A)):
        gt.arp(b, c, [0, 2, 3, 4, 3, 2, 4, 3], .5, 45, 66, leg=1.8)
        ba.bass(b, c, [(0, 2.3, 'R'), (2.5, .5, '5'), (3, 1, '8')], 28, 74)
        ep.pad(b, c, 55, 74, 4, 48, hits=[(0, 1.8, 0), (2.5, 1.2, -8)])
    cl.mel(0, 'r:1 E4:1 G4:1 B4:1 | A4:2 r:.5 E4:.5 G4:1 | A4:1.5 G4:.5 E4:1 C4:1 | D4:3 r:1 | r:1 E4:1 G4:1 C5:1 | B4:1 A4:1 G4:1 E4:1 | F4:1.5 E4:.5 D4:1 A4:1 | G4:3 r:1', 76)
    fl.mel(8, 'A4:1.5 C5:.5 E5:2 | D5:1.5 B4:.5 G4:2 | F4:1 A4:1 C5:1 D5:1 | E5:3 r:1 | A5:1.5 G5:.5 E5:1 C5:1 | D5:1 B4:1 C#5:1 E5:1 | D5:1.5 C5:.5 A4:1 F4:1 | G4:3 r:1', 78)
    cl.mel(16, 'r:1 E4:1 G4:1 B4:1 | A4:2 r:.5 E4:.5 G4:1 | A4:1.5 G4:.5 E4:1 C4:1 | D4:3 r:1 | r:1 E4:1 G4:1 C5:1 | B4:1 A4:1 G4:1 E4:1 | F4:1 A4:1 D5:1 C5:1 | B4:2 G4:1 r:1', 74)
    fl.mel(16, 'r:4 | r:1 C5:1 E5:2 | r:2 C5:1 A4:1 | B4:3 r:1 | r:4 | r:1 G5:1 E5:2 | D5:2 A4:2 | D5:3 r:1', 58)
    st.pad(8, B, 55, 76, 4, 54); st.pad(16, A, 55, 76, 4, 44)
    dr.beat(0, {'kick': 'o.......o.......', 'snare': '....o.......o...', 'hat': '-.o.-.o.-.o.-.o.'}, 24)
    return s


@song
def cityday():  # what's on in the café: brushes, a lazy bass, somebody at the vibraphone
    s = Song('cityday', 86, 24, swing=.1, lufs=-20.5)
    A, B = 'Dm9 | G13 | Cmaj9 | A7b13 | Dm9 | G13 | Em7 | A7b9', 'Fmaj7 | Fm6 | Em7 | A7b13 | Dm9 | G7sus4 G7 | C6/9 | A7b9'
    K.KINDS['6/9'] = (0, 4, 7, 9, 14)
    B = B.replace('C6/9', 'C6')
    for b, c in ((0, A), (8, B), (16, A)): s.chords(b, c)
    ep = s.part('rhodes', 4, gain=-6, pan=-.2, rev=.25, room='plate', eq=[(-5000, -3)])
    ba = s.part('bass', 32, gain=-2, rev=.06, room='room', hp=38)
    vb = s.part('vibes', 11, gain=-1, pan=.22, rev=.35, room='club')
    gt = s.part('jazz guitar', 26, gain=-3, pan=.35, rev=.25, room='club')
    dr = s.part('brushes', 40, drums=True, gain=-4, rev=.12, room='room')
    pc = s.part('snaps', 0, drums=True, gain=-13, pan=-.4, rev=.25, room='club')
    for b, c in ((0, A), (8, B), (16, A)):
        ep.pad(b, c, 52, 73, 4, 58, hits=[(0, 1.3, 0), (1.5, .4, -10), (2.5, 1.2, -4)], split=.012)
        ba.bass(b, c, [(0, 1.4, 'R'), (1.5, .5, '5'), (2, 1, '8'), (3, .5, '5'), (3.5, .5, 'a')], 28, 82)
    vb.mel(0, 'r:1 A4:.5 C5:.5 E5:1 D5:1 | B4:2 r:.5 E5:.5 D5:.5 B4:.5 | G4:1.5 B4:.5 D5:1 B4:1 | C#5:1 A4:1 r:2 | r:1 F4:.5 A4:.5 C5:1 E5:1 | D5:1.5 B4:.5 A4:1 G4:1 | E4:.5 G4:.5 B4:1 D5:1 B4:1 | C#5:2 r:2', 80, leg=1.6)
    gt.mel(8, 'A4:1.5 C5:.5 E5:1 C5:1 | D5:1.5 C5:.5 Ab4:2 | G4:.5 B4:.5 D5:1 B4:1 G4:1 | F4:1 A4:1 C#5:2 | r:.5 D5:.5 F5:.5 E5:.5 C5:1 A4:1 | G4:1 C5:1 B4:1 D5:1 | E5:1.5 D5:.5 C5:1 A4:1 | Bb4:1 G4:1 C#4:2', 80)
    vb.mel(16, 'r:1 A4:.5 C5:.5 E5:1 D5:1 | B4:2 r:.5 E5:.5 D5:.5 B4:.5 | G4:1.5 B4:.5 D5:1 E5:1 | F5:1 C#5:1 r:2 | r:1 F5:.5 E5:.5 C5:1 A4:1 | B4:1.5 D5:.5 E5:2 | D5:.5 B4:.5 G4:1 E4:1 G4:1 | A4:2 r:2', 80, leg=1.6)
    gt.mel(16, 'r:4 | r:4 | r:4 | r:2 A4:.5 G4:.5 F4:.5 C#4:.5 | r:4 | r:4 | r:4 | r:2 E4:.5 G4:.5 Bb4:.5 C#5:.5', 66)
    dr.beat(0, {'kick': 'x.....o...x.....', 'snare': '....x.......x..-', 'hat': 'o.o.o.o.o.o.o.o.'}, 24)
    pc.beat(0, {'snap': '....x.......x...'}, 24)
    return s


@song
def citynight():  # the theme again, blue: a muted trumpet, a walking bass, two in the morning
    s = Song('citynight', 66, 24, swing=.15, lufs=-21)
    A, B = 'Cm9 | Abmaj7 | Dm7b5 | G7b9 | Cm9 | Fm9 | Dm7b5 G7b13 | Cm6', 'Fm9 | Bb13 | Ebmaj7 | Abmaj7 | Dm7b5 | G7b9 | Cm6 | G7b13'
    for b, c in ((0, A), (8, B), (16, A)): s.chords(b, c)
    ba = s.part('bass', 32, gain=-2, rev=.08, room='club', hp=36)
    pn = s.part('piano', 0, bank=8, gain=-7, pan=-.25, rev=.3, room='club')
    tp = s.part('muted trumpet', 59, bank=17, gain=-1, pan=.1, rev=.45, lay=-.02, eq=[(-6000, -4)])
    sx = s.part('tenor sax', 66, bank=17, gain=-1, pan=-.08, rev=.4, lay=-.02, eq=[(-6000, -3)])
    dr = s.part('brushes', 40, drums=True, gain=-6, rev=.15, room='club')
    st = s.part('strings', 49, gain=-14, rev=.5, lay=-.08, eq=[(-3500, -5)])
    for b, c in ((0, A), (8, B), (16, A)):
        ba.walk(b, c, 28, 80); pn.pad(b, c, 53, 74, 4, 56, hits=[(.5, 1.2, 0), (2.5, .5, -8)], split=.015); st.pad(b, c, 55, 75, 4, 46)
    tp.mel(0, 'C5:1.5 G5:.5 F5:1 Eb5:1 | C5:2.5 r:.5 Eb5:.5 D5:.5 | F5:1.5 Eb5:.5 D5:1 C5:1 | B4:3 r:1 | C5:1.5 G5:.5 F5:1 Eb5:1 | Ab5:1.5 G5:.5 F5:1 C5:1 | D5:1.5 F5:.5 Eb5:1 B4:1 | C5:3 r:1', 78)
    sx.mel(8, 'r:1 C5:.5 Eb5:.5 G5:1 F5:1 | D5:2 C5:1 Bb4:1 | G4:1.5 Bb4:.5 D5:2 | C5:3 r:1 | r:1 Ab4:.5 C5:.5 F5:1 Eb5:1 | D5:1 B4:1 Ab4:1 G4:1 | Eb5:1.5 D5:.5 C5:2 | B4:2 G4:1 r:1', 82, oct=-1)
    tp.mel(16, 'C5:1.5 G5:.5 F5:1 Eb5:1 | C5:3 r:1 | F5:1.5 Eb5:.5 D5:1 C5:1 | B4:3 r:1 | C5:1.5 G5:.5 F5:1 Eb5:1 | Ab5:1.5 G5:.5 F5:1 C5:1 | D5:1.5 F5:.5 Eb5:1 B4:1 | C5:3 r:1', 72)
    sx.mel(16, 'r:4 | r:2 Eb4:1 G4:1 | Ab4:3 r:1 | r:2 F4:1 D4:1 | Eb4:3 r:1 | r:2 Ab4:1 C5:1 | F4:2 G4:2 | Eb4:3 r:1', 62)
    dr.beat(0, {'ride': 'x...o.o.x...o.o.', 'pedal': '....o.......o...', 'snare': '-...-...-...-..-', 'kick': 'o...............'}, 24)
    return s


@song
def tender():  # time with one of them: the theme in major, a piano and a music box
    s = Song('tender', 74, 24, lufs=-20.5)
    A, B, A2 = 'Dmaj7 | Bm7 | Gmaj7 | A | Dmaj7 | F#m7 | Gmaj7 | A7sus4 A', 'Bm | F#m | G | D/F# | Em7 | A7 | D | A7sus4', 'Dmaj7 | Bm7 | Gmaj7 | A | Dmaj7 | F#m7 | Gmaj7 | A7sus4 A'
    for b, c in ((0, A), (8, B), (16, A2)): s.chords(b, c)
    pn = s.part('piano', 0, bank=8, gain=-5, rev=.32, human=(.012, 5)); ld = s.part('piano lead', 0, gain=0, rev=.35, human=(.01, 5))
    mb = s.part('music box', 10, gain=-10, pan=.3, rev=.45); vc = s.part('cello', 42, bank=17, gain=-1, pan=.1, rev=.42, lay=-.03, eq=[(-6000, -1)])
    st = s.part('strings', 49, gain=-9, rev=.45, lay=-.07, eq=[(-6000, -2)]); cb = s.part('basses', 45, bank=50, gain=-11, rev=.25)
    for b, c, v in ((0, A, 50), (8, B, 56), (16, A2, 56)): pn.arp(b, c, [0, 2, 3, 4, 3, 2, 3, 2], .5, 43, v, leg=2.4)
    M = 'D5:1.5 A5:.5 G5:1 F#5:1 | D5:3 F#5:1 | D5:1.5 B5:.5 A5:1 F#5:1 | E5:3 r:1 | D5:1.5 A5:.5 G5:1 F#5:1 | C#5:2 E5:1 F#5:1 | G5:1.5 F#5:.5 D5:1 B4:1 | D5:2 C#5:2'
    ld.mel(0, M, 74); ld.mel(16, M, 74); mb.mel(16, M, 60, oct=1)
    vc.mel(8, 'F#4:2 B4:1 D5:1 | C#5:3 A4:1 | B4:1.5 A4:.5 G4:1 B4:1 | A4:3 r:1 | G4:1 B4:1 E5:1 D5:1 | C#5:2 B4:1 A4:1 | F#4:3 r:1 | E4:2 D4:2', 80, oct=-1)
    vc.mel(16, 'F#4:4 | D4:4 | B3:2 D4:2 | C#4:4 | F#4:4 | A4:2 E4:2 | D4:4 | D4:2 E4:2', 58, oct=0)
    mb.arp(8, B, [0, 2, 4, 2, 3, 5, 4, 2], .5, 74, 46, leg=3)
    st.pad(8, B, 52, 74, 4, 58); st.pad(16, A2, 54, 74, 4, 60); cb.bass(8, B, [(0, 2, 'R'), (2, 2, '5')], 28, 62); cb.bass(16, A2, [(0, 2, 'R'), (3, 1, 'R')], 28, 62)
    st.env((32, -10), (44, 0), (88, 0), (96, -6))
    return s


@song
def eerie():  # the house, the graves: a music box that's slightly wrong
    s = Song('eerie', 56, 16, lufs=-22)
    A, B = 'Dm | Bbmaj7 | Gm | A | Dm | Ddim | Gm | A7b9', 'Dm | Eb/D | Dm | Ddim | Bbmaj7 | Gm | Em7b5 | A7b9'
    for b, c in ((0, A), (8, B)): s.chords(b, c)
    mb = s.part('music box', 10, gain=-2, pan=.18, rev=.5, room='church', human=(.022, 9), detune=1)
    lo = s.part('low strings', 49, bank=50, gain=-4, rev=.3, lay=-.1); tr = s.part('tremolo', 44, bank=20, gain=-9, pan=-.35, rev=.5, room='church')
    ch = s.part('voices', 53, gain=-7, rev=.6, room='church', lay=-.1, eq=[(-3500, -4)]); gl = s.part('glass', 92, gain=-15, pan=.4, rev=.6, room='church')
    pn = s.part('low piano', 0, bank=8, gain=-7, pan=-.15, rev=.6, room='church'); bd = s.part('drum', 48, drums=True, gain=-9, rev=.6, room='church')
    mb.mel(0, 'D5:1 F5:1 A5:1 F5:1 | D5:1 F5:1 Bb5:2 | G5:1 Bb5:1 A5:1 G5:1 | E5:1 C#5:1 A4:2 | D5:1 F5:1 A5:1 F5:1 | Ab5:1 F5:1 D5:2 | G5:1 Bb5:1 D6:1 Bb5:1 | A5:1 G5:1 C#5:2', 74, leg=2)
    mb.mel(12, 'r:1 F5:1 D5:1 r:1 | r:4 | r:1 Bb5:1 G5:1 E5:1 | C#5:2 r:2', 58, leg=2)
    lo.pad(0, 'D5 | Bb5 | G5 | A5 | D5 | D5 | G5 | A5 | D5 | D5 | D5 | D5 | Bb5 | G5 | E5 | A5', 26, 48, 2, 62)
    ch.pad(4, 'Dm | Ddim | Gm | A7b9 | Dm | Eb/D | Dm | Ddim | Bbmaj7 | Gm | Em7b5 | A7b9', 55, 74, 3, 56)
    tr.mel(8, 'A5:4, | Bb5:4, | A5:4, | Ab5:4, | r:4 | D6:4, | r:4 | C#6:4,', 60); tr.env((32, -20), (34, -4), (36, -14), (38, 0), (40, -16), (42, -2), (44, -14), (47, 0), (48, -20), (52, -16), (55, 0), (56, -20), (60, -18), (63.8, 0), (64, -30))
    gl.mel(0, 'r:4 | r:4 | r:4 | A5:4 | r:4 | Ab5:4 | r:4 | r:4 | D6:4 | r:4 | r:4 | B5:4 | r:4 | r:4 | Bb5:4 | r:4', 60)
    for b, p in ((0, 'D1'), (4, 'D1'), (8, 'D1'), (9, 'Eb1'), (11, 'Ab1'), (12, 'Bb1'), (14, 'E1'), (15, 'A1')): pn.n(s.at(b), 4, K.pitch(p), 62); pn.n(s.at(b), 4, K.pitch(p) + 12, 50)
    for b in (0, 8, 9.5, 11): bd.n(s.at(b), 1, 36, 54)
    return s


@song
def dread():  # hardly music: something very big, breathing, with its heart going
    s = Song('dread', 54, 14, lufs=-22, tail=5.0)
    lo = s.part('basses', 49, bank=50, gain=-1, rev=.35, room='church', lay=-.1); vc = s.part('celli', 44, bank=40, gain=-10, rev=.5, room='church')
    ch = s.part('choir', 52, gain=-7, rev=.7, room='church', lay=-.15, lp=3200); mt = s.part('metal', 93, gain=-12, pan=.3, rev=.5, room='church')
    bd = s.part('heart', 48, drums=True, gain=-4, rev=.3, room='church', human=(.004, 3), lp=900); bl = s.part('bell', 14, bank=8, gain=-10, pan=-.3, rev=.8, room='church', lp=3000)
    rv = s.part('reverse', 119, gain=-15, rev=.6, room='church'); gl = s.part('glass', 92, gain=-15, pan=-.4, rev=.7, room='church')
    for i, (a, b) in enumerate([('C#2', 'G#2'), ('C#2', 'A2'), ('C#2', 'G2'), ('D2', 'A2'), ('C#2', 'G#2'), ('C2', 'G2'), ('C#2', 'G2')]):
        lo.n(s.at(i * 2), 8.2, K.pitch(a), 74); lo.n(s.at(i * 2), 8.2, K.pitch(b), 56); vc.n(s.at(i * 2), 8, K.pitch(b) + 12, 60)
    for b, ps in ((2, 'C#4 D4 G4'), (6, 'D4 Eb4 A4'), (10, 'C4 C#4 G4 F#4')):
        for p in ps.split(): ch.n(s.at(b), 11, K.pitch(p), 60)
    ch.env((0, -30), (8, -30), (15, 0), (19, -30), (24, -30), (31, 0), (35, -30), (40, -30), (47, 1), (52, -30), (56, -30)); vc.env((0, -12), (6, 0), (8, -14), (22, 0), (24, -14), (38, 0), (40, -14), (55, 0), (56, -12))
    for b in range(14):
        for k in ((0, 2) if b % 4 != 3 else (0,)): bd.n(s.at(b) + k, .3, 36, 70); bd.n(s.at(b) + k + .32, .3, 36, 50)
    for b, p in ((3, 'C#3'), (7, 'G3'), (11, 'C#3')): bl.n(s.at(b), 6, K.pitch(p), 58)
    for b in (1, 5, 9): rv.n(s.at(b) + 1.2, 2.8, 60, 60)
    mt.pad(0, 'C#5 | C#5 | C#5 | C#5 | D5 | D5 | D5 | D5 | C#5 | C#5 | C5 | C5 | C#5 | C#5', 48, 66, 2, 50, hits=[(0, 4, 0)]); gl.mel(4, 'G#5:4 | r:4 | r:4 | r:4 | A5:4 | r:4 | r:4 | G5:4', 54)
    return s


@song
def bar():  # the jukebox at the Drowned Rat: a slow shuffle nobody has ever asked it to stop
    s = Song('bar', 96, 24, swing=.165, lufs=-19)
    A = 'E7 | A7 | E7 | E7 | A7 | A7 | E7 | E7 | B7 | A7 | E7 | B7'
    s.chords(0, A); s.chords(12, A)
    dr = s.part('kit', 8, drums=True, gain=-1, rev=.15, room='club'); ba = s.part('bass', 33, gain=-1, rev=.05, room='club')
    og = s.part('organ', 18, gain=-10, pan=.35, rev=.25, room='club'); gt = s.part('clean guitar', 27, gain=-5, pan=-.4, rev=.18, room='club', eq=[(-4500, -3)])
    hm = s.part('harmonica', 22, bank=17, gain=0, pan=.1, rev=.32, room='club'); ld = s.part('lead guitar', 29, gain=-1, pan=.05, rev=.3, room='club', lp=5200); pn = s.part('piano', 3, gain=-11, pan=.45, rev=.2, room='club')
    for b in (0, 12):
        ba.bass(b, A, [(0, .9, 'R'), (1, .9, '3'), (2, .9, '5'), (3, .45, '7'), (3.5, .45, '5')], 28, 90); og.pad(b, A, 52, 70, 4, 58); pn.pad(b, A, 60, 79, 4, 58, hits=[(1, .3, 0), (1.5, .3, -10), (3, .3, 0)])
        for i, c in enumerate(K.prog(A)):
            r = c[0][0].low(40); t = s.at(b + i)
            for k in range(8): gt.n(t + k * .5, .42 if k % 2 == 0 else .3, r, 78 if k % 2 == 0 else 60); gt.n(t + k * .5, .42 if k % 2 == 0 else .3, r + (9 if k in (2, 3, 6) else 7), 76 if k % 2 == 0 else 58)
    hm.mel(0, 'r:1 B4:.5 D5:.5 E5:1 D5:.5 B4:.5 | A4:1.5 G4:.5 E4:2 | r:1 B4:.5 D5:.5 E5:.5 G5:.5 E5:1 | D5:.5 B4:.5 G4:.5 A4:.5 B4:2 | r:1 C#5:.5 D5:.5 E5:1 G5:1 | E5:1 D5:.5 C#5:.5 A4:2 | r:1 B4:.5 D5:.5 E5:1 D5:.5 B4:.5 | G4:.5 E4:1.5 r:2 | F#5:1.5 D#5:.5 B4:2 | E5:1.5 C#5:.5 A4:2 | G4:.5 A4:.5 B4:.5 D5:.5 E5:2 | D#5:1 B4:1 r:2', 86)
    ld.mel(12, 'E5:1 G5:.5 E5:.5 D5:.5 B4:.5 D5:1 | E5:1.5 C#5:.5 A4:2 | B4:.5 D5:.5 E5:.5 G5:.5 A5:1 G5:.5 E5:.5 | E5:3 r:1 | A5:1 G5:.5 E5:.5 C#5:1 E5:1 | G5:.5 E5:.5 D5:.5 C#5:.5 A4:2 | r:.5 B4:.5 D5:.5 E5:.5 G5:1 E5:1 | D5:.5 B4:.5 G4:.5 E4:.5 r:2 | B4:.5 D#5:.5 F#5:1 A5:1 F#5:1 | E5:.5 G5:.5 A5:1 G5:.5 E5:.5 C#5:1 | E5:1 D5:.5 B4:.5 G4:.5 A4:.5 B4:1 | D#5:.5 F#5:.5 B5:2 r:1', 88)
    dr.beat(0, {'kick': 'x.....o.x...x...', 'snare': '....x.......x..-', 'ride': 'x...x.o.x...x.o.', 'pedal': '....o.......o...'}, 23); dr.beat(23, {'kick': 'x.......x.......', 'snare': '....x.......xoxx', 'ride': 'x...x.o.x.......', 'tomF': '..........o.....'})
    return s


@song
def shop():  # Purrsec's: something sly on tiptoe, and it knows what it's worth
    s = Song('shop', 108, 24, swing=.13, lufs=-20)
    A, B = 'Gm | Gm | Cm | D7 | Gm | Eb7 | Am7b5 D7 | Gm', 'Cm | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | D7'
    for b, c in ((0, A), (8, B), (16, A)): s.chords(b, c)
    ba = s.part('pizz bass', 32, gain=-1, rev=.1, room='club'); cl = s.part('clarinet', 71, gain=0, pan=.15, rev=.25, room='club'); bn = s.part('bassoon', 70, gain=-2, pan=-.25, rev=.25, room='club')
    vb = s.part('vibes', 11, gain=-8, pan=.35, rev=.35, room='club'); pz = s.part('pizzicato', 45, gain=-6, pan=-.35, rev=.25, room='club'); dr = s.part('brushes', 40, drums=True, gain=-7, rev=.12, room='club'); sn = s.part('snaps', 0, drums=True, gain=-9, pan=.3, rev=.3, room='club')
    walk = 'G2:1 F#2:1 F2:1 E2:1 | Eb2:1 E2:1 F2:1 F#2:1 | C3:1 B2:1 Bb2:1 A2:1 | D3:1 C3:1 A2:1 F#2:1 | G2:1 F2:1 E2:1 D2:1 | Eb2:1 G2:1 Bb2:1 Db3:1 | A2:1 Eb3:1 D3:1 F#2:1 | G2:1 D2:1 G2:2'
    ba.mel(0, walk, 88, leg=.6); ba.mel(16, walk, 88, leg=.6); ba.walk(8, B, 28, 82, leg=.7); s.tune = []
    ta = 'r:.5 D4:.5 G4:.5 A4:.5 Bb4:1 A4:.5 G4:.5 | C#4:.5 D4:1.5 r:2 | r:.5 G4:.5 C5:.5 D5:.5 Eb5:1 D5:.5 C5:.5 | F#4:.5 A4:1.5 r:2 | r:.5 D4:.5 G4:.5 A4:.5 Bb4:.5 D5:.5 G5:1 | Db5:.5 Bb4:.5 G4:1 r:2 | C5:.5 A4:.5 Eb4:1 D4:.5 F#4:.5 A4:1 | G4:1 r:3'
    cl.mel(0, ta, 80, leg=.62); cl.mel(16, ta, 82, leg=.62)
    bn.mel(0, 'r:4 | r:2 G3:.5 Bb3:.5 D4:1 | r:4 | r:2 C4:.5 A3:.5 F#3:1 | r:4 | r:2 Eb3:.5 G3:.5 Bb3:1 | r:4 | r:1 D3:.5 F#3:.5 G3:1 r:1', 80, leg=.62)
    vb.mel(8, 'Eb5:1.5 D5:.5 C5:1 G4:1 | A4:1 C5:1 Eb5:2 | D5:1.5 C5:.5 Bb4:1 F4:1 | G4:1 Bb4:1 D5:2 | C5:1.5 Bb4:.5 A4:1 Eb4:1 | F#4:1 A4:1 C5:2 | Bb4:1.5 A4:.5 G4:1 E4:1 | F#4:2 D4:2', 84, leg=1.4)
    bn.mel(16, 'r:4 | r:2 G3:.5 Bb3:.5 D4:1 | r:4 | r:2 C4:.5 A3:.5 F#3:1 | r:4 | r:2 Eb3:.5 G3:.5 Bb3:1 | r:4 | r:1 D3:.5 F#3:.5 G3:1 r:1', 80, leg=.62)
    for b, c in ((0, A), (8, B), (16, A)): pz.pad(b, c, 55, 74, 3, 62, hits=[(1, .3, 0), (3, .3, -6)])
    vb.pad(16, A, 67, 84, 3, 48, hits=[(0, 2, 0)])
    dr.beat(0, {'hat': 'o...x.o.o...x.o.', 'kick': 'o.......o.......', 'snare': '......-.......-.'}, 24); sn.beat(0, {'snap': '....x.......x...'}, 24)
    return s


@song
def angel():  # the oath, and whoever's listening
    s = Song('angel', 62, 16, lufs=-18.5, tail=5.5)
    A, B = 'D | A/C# | Bm | F#m | G | D/F# | Em7 | Asus4 A', 'D | E/D | G | D | Bm | G | Asus4 A | D'
    for b, c in ((0, A), (8, B)): s.chords(b, c)
    ch = s.part('choir', 52, bank=17, gain=0, rev=.7, room='church', lay=-.08); lo = s.part('low choir', 52, gain=-6, rev=.7, room='church', lay=-.08)
    og = s.part('organ', 19, bank=8, gain=-9, rev=.6, room='church'); hp = s.part('harp', 46, gain=-5, pan=-.3, rev=.55, room='church'); st = s.part('strings', 49, gain=-6, rev=.55, room='church', lay=-.08)
    bl = s.part('bells', 14, gain=-11, pan=.35, rev=.7, room='church'); cb = s.part('basses', 49, bank=50, gain=-7, rev=.3, lay=-.05); cy = s.part('cymbal', 48, drums=True, gain=-14, rev=.5, room='church'); tm = s.part('timpani', 47, gain=-10, rev=.5, room='church')
    ch.mel(0, 'A4:3 D5:1 | C#5:3 E5:1 | D5:2 F#5:2 | C#5:3 A4:1 | B4:2 D5:2 | A4:3 F#4:1 | G4:2 B4:2 | D5:2 C#5:2 | D5:2 F#5:2 | E5:3 G#5:1 | G5:2 D5:2 | F#5:3 A5:1 | F#5:2 D5:2 | B4:2 D5:2 | D5:2 C#5:2 | D5:4', 84)
    lo.pad(0, A, 45, 62, 4, 66); lo.pad(8, B, 45, 62, 4, 76); og.pad(0, A, 50, 74, 4, 56); og.pad(8, B, 50, 76, 5, 66); st.pad(0, A, 57, 79, 4, 58); st.pad(8, B, 57, 81, 5, 74)
    hp.arp(0, A, [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1], .25, 50, 62, leg=5); hp.arp(8, B, [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1], .25, 50, 68, leg=5)
    cb.bass(0, A, [(0, 4, 'R')], 26, 66); cb.bass(8, B, [(0, 4, 'R')], 26, 78)
    for b, p in ((0, 'D4'), (4, 'G4'), (8, 'D5'), (10, 'G4'), (12, 'B4'), (15, 'D5')): bl.n(s.at(b), 6, K.pitch(p), 76)
    cy.n(s.at(8), 4, 49, 78); cy.n(s.at(12), 4, 57, 64)
    for k in range(16): tm.n(s.at(7) + 2 + k * .125, .2, 45, 34 + 4 * k)
    tm.n(s.at(8), 3, 38, 96); st.env((0, -8), (28, 0), (62, 0), (64, -5))
    return s


@song
def sorrow():  # for the ones nobody saved in time
    s = Song('sorrow', 58, 16, lufs=-21)
    A, B = 'Em | C | G | D/F# | Em | C | Am6 | B7sus4 B7', 'Em | C | G/B | D | C | G/B | Am7 | B7sus4 B'
    for b, c in ((0, A), (8, B)): s.chords(b, c)
    pn = s.part('piano', 0, bank=8, gain=-4, rev=.42, human=(.014, 5)); ld = s.part('piano lead', 0, gain=0, rev=.45, human=(.012, 5)); vc = s.part('cello', 42, bank=17, gain=1, pan=.12, rev=.5, lay=-.03, eq=[(-6000, -1)]); st = s.part('strings', 49, gain=-9, rev=.5, lay=-.1, eq=[(-6000, -2)])
    pn.arp(0, A, [0, 2, 3, 4, None, 3, 2, None], .5, 40, 50, leg=3); pn.arp(8, B, [0, 2, 3, 4, 5, 4, 3, 2], .5, 40, 54, leg=2.6)
    ld.mel(0, 'G4:1.5 F#4:.5 E4:2 | E4:1 G4:1 C5:2 | B4:3 A4:1 | A4:1.5 B4:.5 F#4:2 | G4:1.5 F#4:.5 E4:2 | G4:1 C5:1 E5:2 | E5:1 D5:1 C5:1 A4:1 | E5:2 D#5:2', 72)
    vc.mel(8, 'E4:1 B4:3 | C5:2 G4:2 | D5:3 B4:1 | A4:2 F#4:2 | E4:1 C5:3 | B4:2 D5:2 | C5:1.5 B4:.5 A4:1 G4:1 | F#4:2 B3:2', 84)
    ld.mel(8, 'r:4 | r:1 E5:1 G5:2 | r:4 | r:1 A4:1 D5:2 | r:4 | r:2 G5:1 F#5:1 | E5:4 | r:2 D#5:2', 52); st.pad(4, 'Em | C | Am6 | B7sus4 B7', 50, 70, 4, 46); st.pad(8, B, 50, 71, 4, 58); st.env((16, -14), (30, 0), (58, 0), (64, -8))
    return s


@song
def detective():  # notes on a wall, a library after hours, a clock
    s = Song('detective', 104, 24, lufs=-20.5)
    A, B = 'Am7 | D9 | Am7 | D9 | Fmaj7 | E7b9 | Am7 | E7b9', 'Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7b9 | Am6 | E7b9'
    for b, c in ((0, A), (8, B), (16, A)): s.chords(b, c)
    pz = s.part('pizzicato', 45, gain=-3, pan=-.3, rev=.25, room='club'); ba = s.part('bass', 32, gain=-2, rev=.08, room='club'); vb = s.part('vibes', 11, gain=-2, pan=.3, rev=.35, room='club'); cl = s.part('clarinet', 71, bank=17, gain=-1, pan=.08, rev=.32, room='club', lay=-.02)
    ck = s.part('clock', 0, drums=True, gain=-14, pan=.45, rev=.3, room='club', human=(.002, 3)); pn = s.part('muted piano', 0, bank=8, gain=-10, pan=-.1, rev=.2, lp=1400); st = s.part('strings', 49, gain=-13, rev=.45, lay=-.07, eq=[(-4000, -4)]); dr = s.part('brushes', 40, drums=True, gain=-11, rev=.15, room='club')
    for b, c in ((0, A), (8, B), (16, A)): pz.arp(b, c, [0, None, 2, 3, None, 4, 3, 2], .5, 50, 66, leg=.6); ba.bass(b, c, [(0, 1.3, 'R'), (1.5, .4, 'R'), (2.5, .9, '5'), (3.5, .4, 'a')], 28, 78); pn.pad(b, c, 45, 62, 3, 60, hits=[(0, .4, 0), (1.5, .4, -8), (3, .4, -4)])
    vb.mel(0, 'r:4 | r:2 E5:.5 F#5:.5 A5:1 | r:4 | r:2 C6:.5 A5:.5 F#5:1 | r:1 A4:.5 C5:.5 E5:2 | D5:1 B4:1 G#4:2 | r:4 | r:2 F5:.5 D5:.5 B4:1', 74, leg=1.6)
    cl.mel(8, 'F4:1.5 A4:.5 D5:2 | B4:1.5 G4:.5 F4:2 | E4:1 G4:1 B4:2 | A4:1.5 C5:.5 A4:2 | D5:1.5 C5:.5 B4:1 A4:1 | G#4:2 F4:2 | E4:1 F#4:1 A4:2 | G#4:3 r:1', 78)
    cl.mel(16, 'E4:1.5 G4:.5 A4:2 | F#4:3 r:1 | E4:1 G4:1 C5:1 A4:1 | F#4:3 r:1 | A4:1.5 G4:.5 E4:2 | F4:1 E4:1 D4:1 B3:1 | C4:3 r:1 | r:4', 72); vb.mel(16, 'r:4 | r:2 E5:.5 F#5:.5 A5:1 | r:4 | r:2 C6:.5 A5:.5 F#5:1 | r:4 | r:2 G#5:.5 F5:.5 D5:1 | r:1 E5:.5 G5:.5 A5:2 | r:2 F5:.5 D5:.5 B4:1', 70, leg=1.6)
    st.pad(8, B, 57, 76, 4, 52); ck.beat(0, {'wood': 'o.......o.......', 'wood2': '....-.......-...'}, 24); dr.beat(8, {'hat': 'o.-.o.-.o.-.o.-.', 'kick': 'o.....o.........'}, 16)
    return s


@song
def ilmondo():  # the card table: an old waltz, and everyone's cheating a little
    s = Song('ilmondo', 152, 48, beats=3, lufs=-20)
    A, B, C = 'Dm | Dm | Gm | Gm | A7 | A7 | Dm | A7 | Dm | Dm | Gm | Gm | A7 | A7 | Dm | Dm', 'F | F | C7 | C7 | C7 | C7 | F | F | Bb | Bb | F | F | Gm | A7 | Dm | A7', 'Dm | Dm | Gm | Gm | A7 | A7 | Dm | A7 | Dm | Dm | Gm | Gm | A7 | A7 | Dm | Dm'
    for b, c in ((0, A), (16, B), (32, C)): s.chords(b, c)
    ac = s.part('accordion', 21, bank=8, gain=0, pan=.1, rev=.25, room='club'); md = s.part('mandolin', 25, bank=16, gain=-2, pan=-.3, rev=.25, room='club'); gt = s.part('guitar', 24, gain=-6, pan=.35, rev=.18, room='club'); ba = s.part('bass', 32, gain=-4, rev=.1, room='club'); vn = s.part('fiddle', 40, bank=17, gain=-4, pan=-.1, rev=.3, room='club', lay=-.02)
    for b, c in ((0, A), (16, B), (32, C)): ba.bass(b, c, [(0, 1, 'R')], 28, 82); gt.pad(b, c, 50, 67, 3, 66, hits=[(1, .6, 0), (2, .6, -6)], split=.015)
    ta = 'A4:1 D5:1 F5:1 | E5:1.5 D5:.5 A4:1 | Bb4:1 D5:1 G5:1 | F5:1.5 E5:.5 D5:1 | C#5:1 E5:1 G5:1 | F5:1 E5:1 C#5:1 | D5:2 A4:1 | E5:1 C#5:1 A4:1 | A4:1 D5:1 F5:1 | A5:1.5 G5:.5 F5:1 | G5:1 F5:1 D5:1 | Bb4:2 D5:1 | C#5:1 D5:1 E5:1 | G5:1 E5:1 C#5:1 | D5:3 | D5:1 r:2'
    ac.mel(0, ta, 80); md.mel(32, ta, 82); ac.mel(32, 'F4:3 | F4:3 | G4:3 | G4:3 | G4:3 | E4:3 | F4:3 | E4:3 | F4:3 | F4:3 | Bb4:3 | G4:3 | G4:3 | A4:3 | F4:3 | F4:1 r:2', 62)
    vn.mel(16, 'A4:1.5 Bb4:.5 A4:1 | C5:2 F5:1 | E5:1.5 F5:.5 E5:1 | C5:2 G4:1 | Bb4:1.5 C5:.5 Bb4:1 | E5:2 C5:1 | A4:1 C5:1 F5:1 | A5:3 | Bb5:1.5 A5:.5 G5:1 | F5:2 D5:1 | C5:1 F5:1 A5:1 | C6:2 A5:1 | Bb5:1 A5:1 G5:1 | E5:1 G5:1 A5:1 | F5:2 D5:1 | C#5:3', 82); ac.pad(16, B, 60, 76, 3, 50)
    md.mel(16, 'r:3 | r:1 A5:.5 G5:.5 F5:1 | r:3 | r:1 G5:.5 F5:.5 E5:1 | r:3 | r:1 G5:.5 F5:.5 E5:1 | r:3 | r:1 C5:.5 D5:.5 E5:1 | r:3 | r:1 D5:.5 Eb5:.5 F5:1 | r:3 | r:1 F5:.5 E5:.5 D5:1 | r:3 | r:3 | r:1 A5:.5 G5:.5 F5:1 | E5:1 C#5:1 A4:1', 66)
    return s


@song
def dawn():  # it's over, for now, and it has stopped raining
    s = Song('dawn', 78, 24, lufs=-19)
    A, B, C = 'C | G/B | Am | F | C | G/B | F | Gsus4 G', 'F | G | Em | Am | Dm7 | G | Am | F G', 'C | G/B | Am | F | C | G/B | F G | C'
    for b, c in ((0, A), (8, B), (16, C)): s.chords(b, c)
    pn = s.part('piano', 0, gain=-3, rev=.32, human=(.01, 5)); ld = s.part('piano lead', 0, gain=0, rev=.32, human=(.01, 5)); vn = s.part('violins', 49, bank=20, gain=2, pan=-.2, rev=.42, lay=-.06, eq=[(-6000, -3)]); st = s.part('strings', 49, gain=-6, rev=.42, lay=-.08, eq=[(-5000, -3)])
    hn = s.part('horns', 60, bank=17, gain=-5, pan=.3, rev=.45, lay=-.03); hp = s.part('harp', 46, gain=-9, pan=-.35, rev=.45); cb = s.part('basses', 49, bank=50, gain=-7, rev=.25, lay=-.05); ob = s.part('oboe', 68, bank=17, gain=-3, pan=.1, rev=.4, lay=-.02); cy = s.part('cymbal', 48, drums=True, gain=-16, rev=.4)
    M = 'C5:1.5 G5:.5 F5:1 E5:1 | D5:3 B4:1 | C5:1.5 A5:.5 G5:1 E5:1 | F5:2 C5:2 | C5:1.5 G5:.5 F5:1 E5:1 | D5:2 G5:2 | A5:1.5 G5:.5 F5:1 A5:1 | G5:4'
    M2 = 'C5:1.5 G5:.5 F5:1 E5:1 | D5:3 B4:1 | C5:1.5 A5:.5 G5:1 E5:1 | F5:2 C5:2 | C5:1.5 G5:.5 F5:1 E5:1 | D5:2 G5:2 | A5:1.5 F5:.5 D5:1 B4:1 | C5:4'
    ld.mel(0, M, 74); vn.mel(16, M2, 88, oct=0); ld.mel(16, M2, 66, oct=1)
    ob.mel(8, 'A4:2 C5:1 A4:1 | B4:2 G4:2 | G5:1.5 E5:.5 B4:2 | C5:1 B4:1 A4:2 | F5:1.5 E5:.5 D5:1 F5:1 | G5:1 D5:1 B4:2 | C5:2 E5:2 | F5:2 G5:2', 78)
    hn.mel(16, 'E4:4 | D4:4 | E4:2 C4:2 | A3:2 C4:2 | E4:4 | G4:4 | F4:2 D4:2 | E4:4', 76)
    for b, c, v in ((0, A, 54), (8, B, 58), (16, C, 66)): pn.arp(b, c, [0, 2, 3, 4, 5, 4, 3, 2], .5, 43, v, leg=2)
    st.pad(4, 'C | G/B | F | Gsus4 G', 52, 72, 4, 48); st.pad(8, B, 52, 74, 4, 62); st.pad(16, C, 52, 76, 5, 76); cb.bass(8, B, [(0, 4, 'R')], 28, 66); cb.bass(16, C, [(0, 4, 'R')], 28, 76); hp.arp(16, C, [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1], .25, 48, 62, leg=5)
    cy.n(s.at(16), 4, 49, 72); st.env((16, -12), (32, -2), (64, 0), (90, 0), (96, -8))
    return s


# ------------------------------------------------------------------ fights
def band(s, gtr=-4, drums=0, bass=-2, room='plate', prog=30, dkit=16):  # two guitars (left and right), a picked bass, drums
    L = s.part('guitar left', prog, gain=gtr, pan=-.75, rev=.08, room=room, hp=90, lp=6500, human=(.007, 5), width=.4, eq=[(300, -2)])
    R = s.part('guitar right', prog, gain=gtr, pan=.75, rev=.08, room=room, hp=90, lp=6000, human=(.009, 6), width=.4, lay=.004, eq=[(300, -2), (1800, 1.5)])
    M = [s.part('mutes left', 28, gain=gtr - 1, pan=-.75, rev=.06, room=room, hp=80, lp=6000, human=(.006, 6), width=.4, drive=1.6), s.part('mutes right', 28, gain=gtr - 1, pan=.75, rev=.06, room=room, hp=80, lp=5600, human=(.008, 6), width=.4, lay=.004, drive=1.6)]
    B = s.part('bass', 34, gain=bass, rev=.02, room=room, hp=36, lp=4500, human=(.005, 5)); D = s.part('drums', dkit, drums=True, gain=drums, rev=.14, room=room, human=(.004, 6), eq=[(60, 1.5), (350, -2)])
    def rhythm(bar, chords, pat, lo=38, ring=None):
        for g, m in ((L, M[0]), (R, M[1])): g.chug(bar, chords, pat, lo, 96, ring, only='X'); m.chug(bar, chords, pat, lo, 96, only='x')
    return rhythm, B, D


EIGHTHS = [(k * .5, .45, 'R') for k in range(8)]
GALLOP = [(k + d, l, 'R') for k in range(4) for d, l in ((0, .45), (.5, .22), (.75, .22))]


@song
def battle():  # people, in an alley, who should have gone home
    s = Song('battle', 146, 32, intro=2, lufs=-16.5)
    A, B, C = 'Em | Em | C | D | Em | Em | C | B', 'Am | C | G | D | Am | C | B7 | B7', 'Em | Em | G | A | Em | Em | C | B'
    s.chords(0, A); s.chords(8, A); s.chords(16, B); s.chords(24, C)
    R, ba, dr = band(s); st = s.part('strings', 48, gain=-2, pan=-.15, rev=.3, lay=-.02); ld = s.part('lead guitar', 29, gain=0, pan=.08, rev=.28, delay=(.75, .22, .4), lp=6000); br = s.part('brass', 61, gain=-3, pan=.2, rev=.3); og = s.part('organ', 18, gain=-11, pan=-.3, rev=.25)
    pat = 'X..x..X.x.xxX.x.'
    R(-2, 'Em | Em', 'xxxxxxxxxxxxxxxx'); ba.bass(-2, 'Em | Em', EIGHTHS, 28, 92); dr.beat(-2, {'crash': 'X...............', 'kick': 'X...x...x...x...', 'hat': 'x.x.x.x.x.x.x.x.'}); dr.beat(-1, {'kick': 'x...x...x.x.x.x.', 'snare': '........x.x.xxxx', 'tomF': '..............xx'})
    for b, c in ((0, A), (8, A), (24, C)): R(b, c, pat); ba.bass(b, c, EIGHTHS, 28, 94)
    R(16, B, 'X.......X.....X.'); ba.bass(16, B, [(0, 1.4, 'R'), (1.5, .45, 'R'), (2, 1.4, 'R'), (3.5, .45, 'a')], 28, 94)
    ld.mel(8, 'E5:1.5 D5:.5 B4:1 G4:1 | A4:1 B4:1 E4:2 | G4:1 C5:1 E5:1.5 D5:.5 | D5:1 F#5:1 A5:2 | B5:1.5 A5:.5 G5:1 E5:1 | D5:1 B4:1 E5:2 | C5:1 E5:1 G5:1.5 F#5:.5 | F#5:2 D#5:2', 96)
    st.arp(0, A, [2, 2, 3, 2, 4, 2, 3, 2], .5, 52, 78, leg=.7); st.arp(8, A, [2, 2, 3, 2, 4, 2, 3, 2], .5, 52, 70, leg=.7)
    br.mel(0, 'r:4 | r:2 E4+B4:.5 r:.5 E4+B4:1 | r:4 | r:2 D4+A4:.5 r:.5 F#4+A4:1 | r:4 | r:2 E4+B4:.5 r:.5 G4+B4:1 | C4+G4:2 E4+G4:2 | B3+F#4:3 D#4+B4:1', 96)
    st.mel(16, 'C5:2 E5:1 A5:1 | G5:1.5 E5:.5 C5:2 | D5:1 B4:1 G4:1 D5:1 | F#5:2 A5:2 | C6:1.5 B5:.5 A5:1 E5:1 | G5:2 E5:2 | D#5:1 F#5:1 B5:2 | A5:1 F#5:1 D#5:2', 100); og.pad(16, B, 55, 76, 4, 70); br.mel(16, 'A3+E4:4 | C4+G4:4 | B3+G4:4 | D4+A4:4 | C4+E4:4 | E4+G4:4 | D#4+F#4:4 | B3+A4:4', 78)
    ld.mel(24, 'E5:.5 G5:.5 B5:1 A5:.5 G5:.5 E5:1 | D5:.5 E5:.5 B4:1 E5:2 | G5:.5 A5:.5 B5:1 D6:.5 B5:.5 G5:1 | A5:1 C#6:.5 A5:.5 E5:2 | E5:.5 G5:.5 B5:1 E6:1 D6:.5 B5:.5 | A5:.5 G5:.5 E5:1 B4:2 | C5:.5 E5:.5 G5:1 E5:.5 G5:.5 C6:1 | B5:2 D#5:1 F#5:1', 96); st.pad(24, C, 57, 78, 4, 78)
    main = {'kick': 'x..x..x...x.x...', 'snare': '....x.......x...', 'hat': 'x.x.x.x.x.x.x.x.'}; ride = {'kick': 'x..x..x...x.x...', 'snare': '....x.......x..-', 'ride': 'x.x.x.x.x.x.x.x.'}
    for b, g in ((0, main), (8, ride), (24, ride)): dr.beat(b, {'crash': 'x...............'}); dr.beat(b, g, 7); dr.beat(b + 4, {'crash2': 'o...............'}); dr.beat(b + 7, {'kick': 'x..x..x.x.......', 'snare': '....x...x.xxxxxx', 'tomM': '............x...', 'tomF': '..............xx'})
    dr.beat(16, {'crash': 'x...............'}); dr.beat(16, {'kick': 'x.....x.x.......', 'snare': '........x.......', 'open': 'x...x...x...x...'}, 6); dr.beat(22, {'kick': 'x...x...x...x...', 'snare': 'o.o.o.o.x.x.x.x.'}); dr.beat(23, {'kick': 'x.x.x.x.x.x.x.x.', 'snare': 'x.x.x.x.xxxxxxxx', 'tomF': '............x.x.'})
    return s


@song
def ghost():  # the ones that go through walls: a harpsichord at a run, and the theme on a violin
    s = Song('ghost', 136, 32, intro=2, lufs=-17)
    A, A2, B = 'Dm | Dm | Bb | C | Dm | Dm | Gm | A', 'Dm | Dm | Bb | C | Dm | F | Gm | A', 'Bb | F | Gm | Dm | Bb | F | Em7b5 | A7'
    for b, c in ((0, A), (8, A2), (16, B), (24, A2)): s.chords(b, c)
    hc = s.part('harpsichord', 6, gain=-3, pan=-.3, rev=.28); st = s.part('spiccato', 48, gain=-3, pan=.15, rev=.3); lo = s.part('low strings', 48, bank=40, gain=-3, pan=.25, rev=.25); cb = s.part('basses', 48, bank=50, gain=-4, rev=.2); vn = s.part('violin', 40, bank=17, gain=2, pan=-.05, rev=.4, lay=-.02, eq=[(-6000, -3)]); v2 = s.part('violins', 48, bank=20, gain=-3, pan=-.25, rev=.35, lay=-.02)
    og = s.part('organ', 19, gain=-9, rev=.45, room='church'); ch = s.part('choir', 52, gain=-1, rev=.55, room='church', lay=-.05); dr = s.part('drums', 8, drums=True, gain=-2, rev=.2, human=(.004, 6)); tm = s.part('timpani', 47, gain=-7, rev=.4); bl = s.part('bell', 14, gain=-10, pan=.4, rev=.6, room='church')
    run = [0, 2, 3, 4, 5, 4, 3, 2, 0, 2, 3, 4, 5, 6, 5, 4]
    hc.arp(-2, 'Dm | A', run, .25, 57, 84, leg=.9); lo.bass(-2, 'Dm | A', EIGHTHS, 38, 78); tm.n(s.at(-2), 2, 38, 100); bl.n(s.at(-2), 5, K.pitch('D4'), 90)
    for k in range(8): tm.n(s.at(-1) + 2 + k * .25, .2, 45, 60 + 6 * k)
    for b, c in ((0, A), (8, A2), (24, A2)): hc.arp(b, c, run, .25, 57, 78, leg=.9); lo.bass(b, c, EIGHTHS, 38, 82); cb.bass(b, c, [(0, 1, 'R'), (1.5, .4, 'R'), (2, 1, 'R'), (3, .9, '5')], 26, 86); og.pad(b, c, 50, 70, 4, 62)
    st.pad(0, A, 57, 76, 3, 84, hits=[(0, .3, 0), (.75, .2, -10), (1.5, .3, -4), (2.5, .3, 0), (3, .3, -8)])
    M = 'D5:1.5 A5:.5 G5:1 F5:1 | E5:1 F5:1 D5:2 | D5:1.5 Bb5:.5 A5:1 F5:1 | G5:1 E5:1 C5:2 | D5:1.5 A5:.5 G5:1 F5:1 | A5:1 C6:1 A5:2 | Bb5:1 A5:1 G5:1 D5:1 | C#5:2 E5:2'
    vn.mel(8, M, 94); vn.mel(24, M, 98); v2.mel(24, M, 84, oct=1); st.pad(24, A2, 57, 76, 3, 84, hits=[(0, .3, 0), (.75, .2, -10), (1.5, .3, -4), (2.5, .3, 0), (3, .3, -8)])
    ch.mel(16, 'F5:3 D5:1 | C5:3 A4:1 | Bb4:1 D5:1 G5:1 F5:1 | A5:4 | Bb5:3 F5:1 | A5:2 C6:2 | Bb5:1 G5:1 E5:1 D5:1 | C#5:2 E5:1 A5:1', 92, oct=-1); ch.pad(16, B, 48, 66, 4, 74); ch.pad(24, A2, 50, 69, 4, 74); og.pad(16, B, 50, 74, 5, 72); hc.arp(16, B, [0, 1, 2, 3, 4, 3, 2, 1], .5, 57, 78, leg=1.2); lo.bass(16, B, [(0, 2, 'R'), (2, 2, '5')], 38, 84); cb.bass(16, B, [(0, 4, 'R')], 26, 88); v2.arp(16, B, [4, 5, 6, 7, 6, 5, 4, 5], .5, 62, 66, leg=.8)
    g = {'kick': 'x.....x.x.x.....', 'snare': '....x.......x...', 'hat': 'x.o.x.o.x.o.x.o.', 'tomF': '..............o.'}
    for b in (0, 8, 24): dr.beat(b, {'crash': 'x...............'}); dr.beat(b, g, 7); dr.beat(b + 7, {'kick': 'x.....x.x.x.....', 'snare': '....x...x.x.xxxx', 'tomF': '........x.x.....'})
    dr.beat(16, {'crash': 'x...............', 'ride': '....x...x...x...'}); dr.beat(16, {'kick': 'x.......x.x.....', 'snare': '........x.......', 'ride': '....o...o...o...'}, 7); dr.beat(23, {'kick': 'x...x...x...x...', 'snare': 'o.o.o.o.x.x.xxxx', 'tomF': 'x...x...x.x.....'})
    for b, p in ((0, 'D4'), (8, 'D4'), (16, 'Bb3'), (20, 'Bb3'), (24, 'D4')): bl.n(s.at(b), 5, K.pitch(p), 84); tm.n(s.at(b), 2, K.pitch(p) - 12, 96)
    return s


@song
def witches():  # the coven dances in six-eight, and the fiddler is not altogether well
    s = Song('witches', 172, 56, beats=3, intro=4, lufs=-17)
    A, B, C = 'Am | Am | Dm | E | Am | Am | Dm E | Am', 'F | C | Dm | Am | F | C | E | E', 'Am | Bb | Am | Bb | Dm | Bb | E | E7'
    plan = ((0, A), (8, A), (16, B), (24, A), (32, C), (40, B), (48, A))
    for b, c in plan: s.chords(b, c)
    fd = s.part('fiddle', 110, gain=1, pan=-.08, rev=.3, room='club'); vn = s.part('fiddles', 48, bank=20, gain=-4, pan=.25, rev=.35, lay=-.02); ac = s.part('drone', 23, gain=-9, pan=.3, rev=.25, room='club'); dl = s.part('dulcimer', 15, gain=-6, pan=-.4, rev=.3, room='club')
    vc = s.part('cellos', 48, bank=40, gain=-3, pan=.15, rev=.25); tk = s.part('taiko', 116, gain=-3, rev=.3); tb = s.part('tambourine', 0, drums=True, gain=-9, pan=.35, rev=.25, room='club'); dr = s.part('drums', 8, drums=True, gain=-3, rev=.18, room='club')
    gl = s.part('guitar left', 29, gain=-7, pan=-.7, rev=.1, lp=5500, width=.5); gr = s.part('guitar right', 30, gain=-8, pan=.7, rev=.1, lp=5500, width=.5, lay=.004); ch = s.part('voices', 53, gain=-3, rev=.55, room='church', lay=-.05); ba = s.part('bass', 33, gain=-3, rev=.03)
    ta = 'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F5:.5 | E5:1 C5:.5 A4:1.5 | D5:.5 E5:.5 F5:.5 A5:.5 F5:.5 D5:.5 | E5:1 D5:.5 B4:1 G#4:.5 | A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F5:.5 | E5:1 A5:.5 E5:1 C5:.5 | D5:.5 C5:.5 D5:.5 B4:.5 G#4:.5 B4:.5 | A4:1.5 E4:1.5'
    tb_ = 'C5:1 F5:.5 A5:1 F5:.5 | G5:1 E5:.5 C5:1.5 | F5:.5 E5:.5 D5:.5 A4:1 D5:.5 | E5:1 C5:.5 A4:1.5 | A5:1 F5:.5 C5:1 A5:.5 | G5:.5 F5:.5 E5:.5 G5:1 C5:.5 | B4:.5 C5:.5 B4:.5 G#4:.5 B4:.5 D5:.5 | E5:1.5 E5:1 D5:.5'
    for b in (0, 8, 24, 48): fd.mel(b, ta, 94, leg=.9)
    for b in (16, 40): fd.mel(b, tb_, 96, leg=.9)
    vn.mel(24, ta, 82, oct=1, leg=.85); vn.mel(48, ta, 86, oct=1, leg=.85); vn.mel(40, tb_, 80, oct=1, leg=.9)
    ch.mel(32, 'A4:1.5 E5:1.5 | F5:1.5 D5:1.5 | E5:1.5 C5:1.5 | D5:1.5 Bb4:1.5 | A4:1.5 D5:1.5 | F5:1.5 Bb4:1.5 | G#4:1.5 B4:1.5 | E5:1.5 D5:1.5', 90); ch.pad(32, C, 50, 69, 3, 66); ch.pad(48, A, 57, 74, 3, 66)
    ac.pad(-4, 'Am | Am | E | E', 45, 64, 3, 72); tk.beat(-4, {'45': 'X.....x..x.x'}, 4, step=.25); tb.beat(-2, {'tamb': 'x.o.o.x.o.o.'}, 2); dl.arp(-2, 'E | E', [0, 1, 2, 3, 4, 5], .5, 52, 80)
    for b, c in plan:
        ac.pad(b, c, 45, 64, 3, 60); vc.bass(b, c, [(0, .9, 'R'), (1, .4, 'R'), (1.5, .9, '5'), (2.5, .4, '5')], 38, 84)
        if b: dl.arp(b, c, [0, 2, 3, 4, 3, 2], .5, 57, 70)
        if b >= 16: ba.bass(b, c, [(0, 1.4, 'R'), (1.5, 1.4, 'R')], 28, 92)
        tb.beat(b, {'tamb': 'x.o.o.x.o.o.'}, 8); tk.beat(b, {'45': 'X.....x..x.o'}, 8, step=.25)
    for b, c in ((16, B), (24, A), (40, B), (48, A)):
        for g in (gl, gr): g.chug(b, c, 'X.....X.....', 40, 92)
        dr.beat(b, {'crash': 'x...........'}); dr.beat(b, {'kick': 'x.....x...o.', 'snare': '......x.....', 'hat': 'x.o.o.x.o.o.'}, 7); dr.beat(b + 7, {'kick': 'x...x.x...x.', 'snare': 'x.x.x.xxxxxx'})
    dr.beat(32, {'crash': 'x...........'}); dr.beat(32, {'kick': 'x...........', 'tomF': 'x..x..o..o..', 'tomL': '......x.....'}, 7); dr.beat(39, {'snare': 'o.o.o.x.x.x.', 'tomF': 'x.....x.....'})
    for g in (gl, gr): g.chug(32, C, 'X...........', 40, 92)
    return s


@song
def boss():  # something with a name, and a lot of health
    s = Song('boss', 156, 48, intro=4, lufs=-15.5)
    A, B, C = 'Cm | Cm | Ab | Bb | Cm | Cm | Fm | G', 'Ab | Bb | Cm | Eb | Ab | Bb | Fm | G', 'Cm | Db | Cm | Db | Fm | Db | G | G'
    plan = ((0, A), (8, A), (16, B), (24, C), (32, A), (40, B))
    for b, c in plan: s.chords(b, c)
    R, ba, dr = band(s, gtr=-6, drums=-1); st = s.part('strings', 48, gain=-3, pan=-.1, rev=.3); vn = s.part('violins', 48, bank=20, gain=3, pan=-.25, rev=.35, lay=-.02); hn = s.part('horns', 60, gain=1, pan=.2, rev=.35, lay=-.02); tp = s.part('trumpets', 56, gain=-2, pan=.3, rev=.35)
    tb = s.part('trombones', 57, gain=-4, pan=-.3, rev=.3); ch = s.part('choir', 52, gain=-1, rev=.5, room='church', lay=-.05); tm = s.part('timpani', 47, gain=-5, rev=.35); og = s.part('organ', 19, gain=-11, rev=.4, room='church')
    ost = [0, 0, 2, 0, 3, 0, 2, 0, 4, 0, 3, 0, 2, 0, 3, 2]
    ht = 'C5:1 G4:.5 C5:.5 Eb5:1 D5:1 | C5:1 Bb4:1 G4:2 | Ab4:1 C5:1 Eb5:1.5 C5:.5 | D5:1 F5:1 Bb4:2 | C5:1 G4:.5 C5:.5 Eb5:1 F5:1 | G5:3 Eb5:1 | F5:1 Eb5:1 C5:1 Ab4:1 | B4:2 D5:2'
    vt = 'Eb5:2 C5:2 | D5:2 F5:2 | G5:3 Eb5:1 | Bb5:2 G5:2 | Ab5:2 Eb5:2 | F5:2 D5:2 | C5:1 F5:1 Ab5:2 | G5:2 B5:2'
    st.arp(-4, 'Cm | Cm | Cm | G', ost, .25, 48, 80, leg=.7); tm.n(s.at(-4), 2, 36, 112); tm.n(s.at(-3), 2, 36, 100); tm.n(s.at(-2), 2, 36, 112); tb.mel(-2, 'C3+G3:3 Eb3+Bb3:1 | D3+G3:4', 100); ch.mel(-2, 'C4+G4+C5:4 | B3+G4+D5:4', 92); dr.beat(-4, {'crash': 'X...............'}); dr.beat(-2, {'crash': 'x...............', 'tomF': 'x.x.x.x.x.x.x.x.'}); dr.beat(-1, {'snare': 'o.o.o.o.x.x.xxxx', 'kick': 'x...x...x.x.x.x.'})
    for k in range(16): tm.n(s.at(-1) + k * .25, .2, 43, 50 + 4 * k)
    pat = 'X.xxx.xxX.xxx.X.'
    for b, c in ((0, A), (8, A), (32, A)): R(b, c, pat, 36); ba.bass(b, c, GALLOP, 24 + 7, 96); st.arp(b, c, ost, .25, 48, 84, leg=.7)
    for b, c in ((16, B), (40, B)): R(b, c, 'X.......X.....x.', 36); ba.bass(b, c, EIGHTHS, 31, 96); st.arp(b, c, ost, .25, 48, 76, leg=.7); vn.mel(b, vt, 100, oct=0); ch.pad(b, c, 51, 70, 4, 84); og.pad(b, c, 48, 72, 4, 70); hn.mel(b, 'C4:2 Eb4:2 | D4:2 F4:2 | Eb4:3 G4:1 | G4:2 Bb4:2 | C5:2 Ab4:2 | Bb4:2 F4:2 | Ab4:2 C5:2 | B4:2 G4:2', 88)
    tp.mel(40, vt, 92)
    tb.pad(0, A, 41, 58, 3, 88, hits=[(0, .4, 0), (1.5, .4, -6), (3, .4, 0)]); hn.mel(8, ht, 100); tb.pad(8, A, 41, 58, 3, 80); tp.mel(32, ht, 96); hn.mel(32, ht, 98, oct=-1); vn.arp(32, A, [4, 5, 6, 5], .25, 60, 74, leg=.7); ch.pad(32, A, 51, 69, 4, 80)
    R(24, C, 'X...............', 36); ba.bass(24, C, [(0, 4, 'R')], 31, 100); ch.mel(24, 'C5:3 Eb5:1 | Db5:4 | C5:2 G4:2 | Ab4:4 | C5:2 F5:2 | F5:2 Db5:2 | D5:4 | B4:2 D5:2', 104); ch.pad(24, C, 48, 66, 4, 84); og.pad(24, C, 48, 72, 5, 84); st.pad(24, C, 55, 76, 4, 84); tb.mel(24, 'C3:4 | Db3:4 | C3:4 | Db3:4 | F3:4 | Db3:4 | G3:4 | G3:4', 100)
    g1 = {'kick': 'x.xxx.xxx.xxx.x.', 'snare': '....x.......x...', 'ride': 'x...x...x...x...'}; g2 = {'kick': 'x.x.x.x.x.x.x.x.', 'snare': '....x.......x...', 'open': 'x...x...x...x...'}
    fill = {'kick': 'x.xxx.xxx.x.x.x.', 'snare': '....x...x.xxxxxx', 'tomH': '........x.......', 'tomF': '............x.x.'}
    for b, g in ((0, g1), (8, g1), (16, g2), (32, g1), (40, g2)): dr.beat(b, {'crash': 'x...............'}); dr.beat(b, g, 7); dr.beat(b + 4, {'china': 'x...............'}); dr.beat(b + 7, fill)
    dr.beat(24, {'crash': 'X...............', 'kick': 'X...............'}); dr.beat(24, {'tomF': 'x..x..x...x.x...', 'kick': 'x.......x.......', 'tomL': '......x.......x.'}, 6); dr.beat(30, {'snare': 'o...o...o.o.o.o.', 'kick': 'x...x...x...x...'}); dr.beat(31, {'snare': 'x.x.x.x.xxxxxxxx', 'kick': 'x.x.x.x.x.x.x.x.'})
    for b in (0, 8, 16, 24, 26, 28, 32, 40): tm.n(s.at(b), 2, K.pitch('C2') if b != 16 and b != 40 else K.pitch('Ab2'), 108)
    return s


@song
def daemon():  # it was never a person, it's older than the city, and it can see you
    s = Song('daemon', 98, 32, intro=2, lufs=-15.5, tail=5)
    A, B, C = 'Dm | Dm | Eb | Dm | Dm | Dm | Ab | A', 'Bb | C | Dm | Dm | Bb | C | Eb | A', 'Dm | Eb | Dm | Ab | Gm | Eb | A | A'
    plan = ((0, A), (8, B), (16, C), (24, A))
    for b, c in plan: s.chords(b, c)
    R, ba, dr = band(s, gtr=-3, drums=0, bass=-1); ch = s.part('choir', 52, gain=3, rev=.55, room='church', lay=-.04); lc = s.part('low choir', 52, gain=-2, pan=-.1, rev=.55, room='church', lay=-.04); og = s.part('organ', 19, gain=-6, rev=.5, room='church'); tk = s.part('taiko', 116, gain=-3, rev=.35)
    bl = s.part('bell', 14, bank=8, gain=-7, pan=.35, rev=.7, room='church'); tr = s.part('tremolo', 44, bank=20, gain=-7, pan=-.3, rev=.4); br = s.part('trombones', 57, gain=-3, pan=.25, rev=.35); tu = s.part('tuba', 58, gain=-6, rev=.3); vc = s.part('cellos', 48, bank=40, gain=-4, pan=.2, rev=.25)
    ca = 'D4:.5 D4:.5 D4:1 D4:.5 D4:.5 F4:1 | Eb4:1 D4:1 A3:2 | Eb4:.5 Eb4:.5 Eb4:1 G4:1 Eb4:1 | D4:3 r:1 | D4:.5 D4:.5 D4:1 F4:1 A4:1 | G4:1 F4:1 D4:2 | Eb4:.5 Eb4:.5 Eb4:1 C4:1 Ab4:1 | A4:2 C#4:2'
    cb_ = 'D5:2 Bb4:1 D5:1 | E5:2 C5:2 | F5:3 D5:1 | A4:4 | D5:2 F5:2 | G5:2 E5:2 | G5:2 Eb5:2 | E5:2 C#5:2'
    R(-2, 'Dm | Dm', 'X...............', 33); bl.n(s.at(-2), 7, K.pitch('D3'), 104); dr.beat(-2, {'crash': 'X...............', 'kick': 'X...............'}); lc.mel(-2, 'D3+A3+D4:4 | D3+A3+Eb4:4', 92); tk.beat(-1, {'38': 'x.......x...x.xx'}); dr.beat(-1, {'tomF': '........x...x.x.', 'snare': '..............xx'})
    riff = 'X..xx.X...xxX.x.'
    for b, c in ((0, A), (24, A)): R(b, c, riff, 33); ba.chug(b, c, 'x..xx.x...xxx.x.', 26, 104); ch.mel(b, ca, 100); lc.mel(b, ca, 88, oct=-1); vc.arp(b, c, [0, 0, 2, 0, 3, 0, 2, 0], .25, 38, 82, leg=.7)
    ch.mel(24, ca, 88, oct=1); og.pad(24, A, 45, 74, 5, 80); og.pad(0, A, 45, 66, 4, 62)
    R(8, B, 'X.......X.......', 33); ba.bass(8, B, [(0, 1.9, 'R'), (2, 1.4, 'R'), (3.5, .45, 'a')], 26, 104); ch.mel(8, cb_, 102); lc.pad(8, B, 45, 64, 4, 84); br.mel(8, 'Bb3:4 | C4:4 | D4:2 A3:2 | D4:4 | Bb3:2 D4:2 | C4:2 E4:2 | Eb4:4 | E4:2 A3:2', 96); og.pad(8, B, 50, 74, 5, 74); tr.pad(8, B, 67, 86, 3, 74)
    R(16, C, 'X...............', 33); ba.bass(16, C, [(0, 4, 'R')], 26, 104); lc.pad(16, C, 45, 62, 4, 86); br.mel(16, 'D3+A3:3 F3+A3:1 | Eb3+Bb3:4 | D3+A3:3 F3+A3:1 | Eb3+Ab3:4 | G3+D4:3 Bb3+D4:1 | G3+Eb4:4 | A3+E4:2 G3+E4:2 | A3+C#4:4', 100); tr.pad(16, C, 65, 84, 3, 78); tu.bass(16, C, [(0, 4, 'R')], 26, 96); og.pad(16, C, 45, 66, 4, 60); tr.env((60, -10), (64, 0), (88, 2), (96, 4))
    for b in (0, 24): dr.beat(b, {'crash': 'x...............'}); dr.beat(b, {'kick': 'x..xx.x...xxx.x.', 'snare': '........X.......', 'china': 'x...x...x...x...'}, 7); dr.beat(b + 7, {'kick': 'x.x.x.x.xxxxxxxx', 'snare': '....x...x.x.xxxx', 'tomF': 'x.x.....x.x.....'}); tk.beat(b, {'38': 'X.....x.x.....x.'}, 8)
    dr.beat(8, {'crash': 'x...............'}); dr.beat(8, {'kick': 'xxxxxxxxxxxxxxxx', 'snare': '....x.......x...', 'open': 'x...x...x...x...'}, 7, v=-4); dr.beat(12, {'crash2': 'x...............'}); dr.beat(15, {'kick': 'x...x...x...x...', 'snare': 'x.x.xxx.x.x.xxxx'})
    dr.beat(16, {'crash': 'X...............'}); tk.beat(16, {'38': 'X..x..x.X..x..x.', '31': '........x.......'}, 7); dr.beat(16, {'kick': 'x.......x.......', 'tomF': '...x..x....x..x.'}, 7); dr.beat(23, {'snare': 'o.o.o.o.x.x.xxxx', 'kick': 'x...x...x...x...'}); tk.beat(23, {'38': 'x.x.x.x.xxxxxxxx'})
    for b, p in ((0, 'D3'), (4, 'D3'), (8, 'Bb3'), (16, 'D3'), (18, 'D3'), (20, 'G3'), (22, 'A3'), (24, 'D3'), (28, 'D3')): bl.n(s.at(b), 6, K.pitch(p), 96)
    return s


@song
def stitched():  # a waltz for somebody made out of several people
    s = Song('stitched', 170, 64, beats=3, intro=8, lufs=-16.5)
    A, B = 'Bm | Bm | F# | F# | F#7 | F#7 | Bm | Bm | Em | Em | Bm | Bm | C | C | F# | F#', 'G | G | D | D | A | A | F# | F# | G | G | D | D | Em | Em | F#7 | F#7'
    for b, c in ((0, A), (16, B), (32, A), (48, A)): s.chords(b, c)
    mb = s.part('music box', 10, gain=-1, pan=.2, rev=.4, human=(.012, 7)); hk = s.part('broken piano', 3, gain=-4, pan=-.3, rev=.25, room='club', human=(.016, 9)); vn = s.part('violins', 48, bank=20, gain=3, pan=-.2, rev=.35, lay=-.02); vc = s.part('cellos', 48, bank=40, gain=-3, pan=.25, rev=.28); tr = s.part('tremolo', 44, gain=-9, rev=.4)
    ch = s.part('choir', 52, gain=-3, rev=.55, room='church', lay=-.05); tu = s.part('tuba', 58, gain=-5, rev=.2, room='club'); ba = s.part('bass', 34, gain=-2, rev=.03); dr = s.part('drums', 16, drums=True, gain=-1, rev=.18, room='plate', human=(.005, 6)); bl = s.part('bell', 14, gain=-9, pan=.4, rev=.6, room='church')
    gl = s.part('guitar left', 30, gain=-6, pan=-.75, rev=.08, lp=6000, hp=90, width=.4); gr = s.part('guitar right', 30, gain=-6, pan=.75, rev=.08, lp=5600, hp=90, width=.4, lay=.004); hn = s.part('horns', 60, gain=-3, pan=.15, rev=.35, lay=-.02)
    M = 'F#5:2 D5:1 | B4:2 D5:1 | C#5:2 A#4:1 | F#4:3 | E5:2 C#5:1 | A#4:2 C#5:1 | D5:2 B4:1 | F#4:3 | G5:2 E5:1 | B4:2 E5:1 | F#5:2 D5:1 | B4:3 | G5:2 E5:1 | C5:2 G5:1 | F#5:1 C#5:1 A#4:1 | F#4:3'
    mb.mel(-8, 'F#5:2 D5:1 | B4:2 D5:1 | C#5:2 A#4:1 | F#4:3 | G5:2 E5:1 | C5:2 G5:1 | F#5:1 C#5:1 A#4:1 | F#4:3', 84, leg=2); tr.pad(-4, 'C | C | F# | F#', 60, 78, 3, 70); tr.env((-24, -20), (-12, -14), (-.5, 2), (0, 0)); dr.beat(-1, {'snare': 'x.x.xxxxxxxx', 'kick': 'x...x...x...'}); bl.n(s.at(-8), 6, K.pitch('B3'), 80)
    for b, c, hv in ((0, A, 1), (16, B, 1), (32, A, 0), (48, A, 2)):
        tu.bass(b, c, [(0, .8, 'R')] if hv else [(0, .6, 'R')], 28, 90); hk.pad(b, c, 58, 77, 3, 74, hits=[(1, .4, 0), (2, .4, -6)])
        if hv:
            for g in (gl, gr): g.chug(b, c, 'X...x...x...' if b != 16 else 'X...........', 35, 96)
            ba.bass(b, c, [(0, .9, 'R'), (1, .45, 'R'), (1.5, .45, 'R'), (2, .9, '5')], 28, 98)
            for q in (0, 8): dr.beat(b + q, {'crash': 'x...........'})
            dr.beat(b, {'kick': 'x.....x.....', 'snare': '....x...x...', 'ride': 'x...x...x...'} if b != 16 else {'kick': 'x...x.x...x.', 'snare': '........x...', 'open': 'x...x...x...'}, 15); dr.beat(b + 15, {'kick': 'x...x...x...', 'snare': 'x.x.xxx.xxxx', 'tomF': '......x.....'}); vc.arp(b, c, [0, 2, 3, 2, 4, 3], .5, 38, 80, leg=.8)
    vn.mel(0, M, 98); mb.mel(0, M, 74, leg=1.5)
    vn.mel(16, 'B5:2 G5:1 | D5:2 G5:1 | A5:2 F#5:1 | D5:3 | C#5:1 E5:1 A5:1 | C#6:2 A5:1 | A#5:2 F#5:1 | C#5:3 | B5:2 G5:1 | D6:2 B5:1 | A5:2 F#5:1 | D5:2 F#5:1 | G5:1 E5:1 B4:1 | E5:2 G5:1 | F#5:3 | E5:1 C#5:1 A#4:1', 100); ch.pad(16, B, 50, 71, 4, 88); hn.pad(16, B, 50, 66, 3, 84)
    mb.mel(32, M, 82, leg=2); ch.mel(40, 'B4:3 | G4:3 | F#4:3 | B4:3 | C5:3 | E5:3 | C#5:3 | A#4:3', 78); tr.pad(40, 'Em | Em | Bm | Bm | C | C | F# | F#', 62, 80, 3, 72); tr.env((96, -16), (120, -12), (143, 3), (144, 0)); dr.beat(47, {'snare': 'o.o.o.x.xxxx', 'kick': 'x...x...x...'}); bl.n(s.at(32), 6, K.pitch('B3'), 78); bl.n(s.at(40), 6, K.pitch('E4'), 78)
    vn.mel(48, M, 100, oct=1); hn.mel(48, M, 96, oct=-1); ch.pad(48, A, 50, 70, 4, 88); mb.mel(48, M, 60, leg=1.5); bl.n(s.at(0), 5, K.pitch('B3'), 90); bl.n(s.at(48), 5, K.pitch('B3'), 90)
    return s


@song
def carnival():  # roll up, roll up. Nobody has ever asked for their money back
    s = Song('carnival', 158, 40, intro=4, lufs=-16.5)
    A, B, C = 'Gm | Gm | D7 | D7 | D7 | D7 | Gm | D7', 'Gm | G7 | Cm | Cm | Gm | D7 | Gm | Gm', 'Eb | Eb | Bb | Bb | Cm | Gm | A7 | D7'
    plan = ((0, A), (8, B), (16, C), (24, A), (32, B))
    for b, c in plan: s.chords(b, c)
    cl = s.part('calliope', 82, gain=1, pan=.12, rev=.3, room='club', lp=6500); pc = s.part('piccolo', 72, gain=-5, pan=-.2, rev=.35, room='club'); ac = s.part('accordion', 21, bank=8, gain=-5, pan=-.35, rev=.2, room='club'); tu = s.part('tuba', 58, gain=-2, rev=.18, room='club'); tb = s.part('trombones', 57, gain=0, pan=.3, rev=.25)
    xy = s.part('xylophone', 13, gain=-8, pan=.4, rev=.25, room='club'); dr = s.part('drums', 16, drums=True, gain=-1, rev=.15, room='plate', human=(.004, 6)); ba = s.part('bass', 34, gain=-4, rev=.03); st = s.part('strings', 48, gain=-5, pan=-.1, rev=.3); ch = s.part('choir', 52, gain=-6, rev=.5, room='church', lay=-.05)
    gl = s.part('guitar left', 30, gain=-7, pan=-.75, rev=.08, lp=6000, hp=90, width=.4); gr = s.part('guitar right', 30, gain=-7, pan=.75, rev=.08, lp=5600, hp=90, width=.4, lay=.004)
    ta = 'G5:.5 F#5:.5 G5:.5 Bb5:.5 D6:1 Bb5:1 | A5:.5 G#5:.5 A5:.5 Bb5:.5 G5:1 D5:1 | F#5:.5 F5:.5 F#5:.5 A5:.5 C6:1 A5:1 | G5:.5 F#5:.5 G5:.5 A5:.5 F#5:1 D5:1 | A5:.5 G#5:.5 A5:.5 C6:.5 Eb6:1 C6:1 | D6:.5 C6:.5 Bb5:.5 A5:.5 F#5:1 A5:1 | G5:.5 D5:.5 Bb5:.5 A5:.5 G5:1 D5:1 | F#5:1 A5:1 D6:2'
    tb_ = 'G5:.5 F#5:.5 G5:.5 Bb5:.5 D6:1 Bb5:1 | B5:.5 A#5:.5 B5:.5 D6:.5 F6:1 D6:1 | Eb6:1 D6:.5 C6:.5 G5:1 C6:1 | Eb6:1 C6:1 G5:2 | D6:1 Bb5:1 G5:1 D5:1 | C6:1 A5:1 F#5:1 D5:1 | G5:1 D5:1 Bb5:1 A5:1 | G5:2 r:2'
    tu.bass(-4, 'Gm | Gm | D7 | D7', [(0, .6, 'R'), (1, .6, '5'), (2, .6, 'R'), (3, .6, '5')], 31, 100); ac.pad(-4, 'Gm | Gm | D7 | D7', 55, 74, 3, 80, hits=[(.5, .3, 0), (1.5, .3, 0), (2.5, .3, 0), (3.5, .3, 0)]); dr.beat(-4, {'snare': 'x..xx.x.x..xx.x.'}, 3, v=-14); dr.beat(-1, {'snare': 'x.x.x.x.xxxxxxxx', 'crash': '..............x.'}); cl.mel(-2, 'D5:.5 Eb5:.5 E5:.5 F5:.5 F#5:.5 G5:.5 G#5:.5 A5:.5 | Bb5:.5 B5:.5 C6:.5 C#6:.5 D6:2', 88)
    for b, c in plan:
        tu.bass(b, c, [(0, .6, 'R'), (1, .6, '5'), (2, .6, 'R'), (3, .6, '5')] if b != 16 else [(0, 1.8, 'R'), (2, 1.8, '5')], 31, 100); ba.bass(b, c, EIGHTHS, 31, 92)
        if b != 16: ac.pad(b, c, 55, 74, 3, 76, hits=[(.5, .3, 0), (1.5, .3, 0), (2.5, .3, 0), (3.5, .3, 0)])
        for g in (gl, gr): g.chug(b, c, '..X...X...X...X.' if b != 16 else 'X.......X.......', 38, 92, ring=.4 if b != 16 else None)
        dr.beat(b, {'crash': 'x...............'}); dr.beat(b, {'kick': 'x...x...x...x...', 'snare': '..x...x...x...xx', 'hat': 'o...o...o...o...'} if b != 16 else {'kick': 'x.....x.x.......', 'snare': '....x.......x...', 'open': 'x...x...x...x...'}, 7); dr.beat(b + 7, {'kick': 'x...x...x.x.x.x.', 'snare': '..x...x.xxxxxxxx', 'splash': '..............x.'})
    cl.mel(0, ta, 92, leg=.8); cl.mel(8, tb_, 92, leg=.8); cl.mel(24, ta, 92, leg=.8); cl.mel(32, tb_, 92, leg=.8); pc.mel(24, ta, 84, leg=.8); pc.mel(32, tb_, 84, leg=.8); xy.mel(24, ta, 80); xy.mel(8, tb_, 76)
    tb.mel(16, 'Eb4:1.5 D4:.5 Eb4:1 G4:1 | Bb4:3 G4:1 | F4:1.5 E4:.5 F4:1 Bb4:1 | D4:4 | C4:1 Eb4:1 G4:1 C5:1 | Bb4:2 G4:2 | A4:1.5 G4:.5 E4:1 C#4:1 | D4:2 F#4:2', 104); st.pad(16, C, 57, 78, 4, 84); ch.pad(16, C, 50, 70, 4, 80); st.arp(24, A, [3, 4, 5, 4], .25, 57, 66, leg=.7); st.arp(32, B, [3, 4, 5, 4], .25, 57, 66, leg=.7)
    return s


@song
def will():  # his own organ, his own choir, and the theme turned upside down
    s = Song('will', 146, 48, intro=4, lufs=-15, tail=5)
    A, B, C = 'Fm | Db | Bbm | C | Fm | Db | Bbm | C', 'Ab | Eb | Fm | Db | Ab | Eb | Bbm | C', 'Fm | Gb | Fm | Gb | Db | Bbm | C | C'
    plan = ((0, A), (8, A), (16, B), (24, C), (32, A), (40, B))
    for b, c in plan: s.chords(b, c)
    R, ba, dr = band(s, gtr=-6, drums=-1); og = s.part('organ', 19, gain=-1, rev=.45, room='church'); o2 = s.part('great organ', 19, bank=8, gain=-5, rev=.5, room='church'); pd = s.part('pedals', 19, gain=-5, rev=.3, room='church', lp=900); ch = s.part('choir', 52, gain=2, rev=.55, room='church', lay=-.05); lc = s.part('low choir', 52, gain=-4, rev=.55, room='church', lay=-.05)
    st = s.part('strings', 48, gain=-4, pan=-.1, rev=.32); vn = s.part('violins', 48, bank=20, gain=2, pan=-.25, rev=.35, lay=-.02); hn = s.part('horns', 60, gain=-2, pan=.2, rev=.35, lay=-.02); tp = s.part('trumpets', 56, gain=0, pan=.3, rev=.35); tm = s.part('timpani', 47, gain=-5, rev=.35); bl = s.part('bells', 14, gain=-7, pan=.35, rev=.6, room='church')
    M = 'F5:1.5 Bb4:.5 C5:1 Db5:1 | F5:3 Ab5:1 | Db5:1 F5:1 Bb5:1 Ab5:1 | G5:2 E5:2 | F5:1.5 Bb4:.5 C5:1 Db5:1 | Ab5:3 F5:1 | Bb5:1 Ab5:1 F5:1 Db5:1 | E5:2 G5:2'
    N = 'C5:2 Eb5:1 Ab5:1 | G5:3 Eb5:1 | Ab5:1.5 G5:.5 F5:1 C5:1 | F5:2 Db5:2 | C5:1 Eb5:1 Ab5:2 | Bb5:2 G5:2 | F5:1 Db5:1 Bb4:1 F5:1 | E5:2 C5:2'
    tocc = [7, 6, 5, 6, 4, 5, 3, 4, 7, 6, 5, 6, 4, 5, 3, 2]
    og.mel(-4, 'F5+C5+Ab4:3 E5:.5 F5:.5 | Db5+Ab4+F4:3 C5:.5 Db5:.5 | Bb4+F4+Db4:2 Db5+Bb4+F4:2 | C5+G4+E4:4', 104); pd.mel(-4, 'F2:4 | Db2:4 | Bb1:4 | C2:4', 104); bl.n(s.at(-4), 6, K.pitch('F3'), 96); dr.beat(-1, {'snare': 'o.o.o.o.x.x.xxxx', 'kick': 'x...x...x.x.x.x.'})
    for k in range(16): tm.n(s.at(-1) + k * .25, .2, 36, 44 + 4 * k)
    for b, c in ((0, A), (8, A), (32, A)): og.arp(b, c, tocc, .25, 53, 84, leg=.95); pd.bass(b, c, [(0, 2, 'R'), (2, 2, 'R')], 29, 96); R(b, c, 'X.xxx.xxX.xxx.X.', 36); ba.bass(b, c, GALLOP, 28, 92); lc.pad(b, c, 46, 65, 4, 80)
    ch.mel(8, M, 104); hn.mel(8, M, 88, oct=-1); ch.mel(32, M, 104); tp.mel(32, M, 96); hn.mel(32, M, 90, oct=-1); vn.arp(32, A, [4, 5, 6, 5], .25, 60, 76, leg=.7); st.pad(0, A, 56, 76, 4, 84, hits=[(0, .4, 0), (1.5, .4, -6), (3, .4, 0)])
    for b, c in ((16, B), (40, B)): o2.pad(b, c, 51, 77, 6, 86); pd.bass(b, c, [(0, 4, 'R')], 29, 96); R(b, c, 'X.......X.....x.', 36); ba.bass(b, c, EIGHTHS, 28, 94); vn.mel(b, N, 100); tp.mel(b, N, 92); lc.pad(b, c, 46, 66, 4, 86); st.arp(b, c, [2, 3, 4, 3], .25, 53, 74, leg=.7); hn.mel(b, 'Ab4:4 | Bb4:2 G4:2 | Ab4:2 C5:2 | Ab4:4 | C5:2 Ab4:2 | G4:2 Bb4:2 | Bb4:2 Db5:2 | C5:2 G4:2', 88)
    ch.mel(40, N, 92); og.arp(24, C, [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 2, 1], .25, 53, 88, leg=1.1); pd.bass(24, C, [(0, 4, 'R')], 29, 100); ch.mel(24, 'C5:3 Ab4:1 | Bb4:4 | C5:2 F5:2 | Gb5:4 | F5:2 Ab5:2 | F5:2 Db5:2 | E5:4 | G5:2 E5:2', 92); lc.pad(24, C, 46, 65, 4, 78); st.pad(28, 'Db | Bbm | C | C', 56, 80, 5, 88)
    for b, p in ((0, 'F3'), (8, 'F3'), (16, 'Ab3'), (24, 'F3'), (25, 'Gb3'), (26, 'F3'), (27, 'Gb3'), (28, 'Db4'), (30, 'C4'), (32, 'F3'), (40, 'Ab3')): bl.n(s.at(b), 5, K.pitch(p), 92); tm.n(s.at(b), 2, 41 if p[0] in 'FD' else 36 if p[0] == 'C' else 44, 104)
    g1 = {'kick': 'x.xxx.xxx.xxx.x.', 'snare': '....x.......x...', 'ride': 'x...x...x...x...'}; g2 = {'kick': 'x.x.x.x.x.x.x.x.', 'snare': '....x.......x...', 'open': 'x...x...x...x...'}; fill = {'kick': 'x.xxx.xxx.x.x.x.', 'snare': '....x...x.xxxxxx', 'tomH': '........x.......', 'tomF': '............x.x.'}
    for b, g in ((0, g1), (8, g1), (16, g2), (32, g1), (40, g2)): dr.beat(b, {'crash': 'x...............'}); dr.beat(b, g, 7); dr.beat(b + 4, {'crash2': 'x...............'}); dr.beat(b + 7, fill)
    dr.beat(24, {'crash': 'X...............', 'kick': 'X...............'}); dr.beat(28, {'tomF': 'x...x...x...x...', 'kick': 'x...............'}, 2); dr.beat(30, {'snare': 'o...o...o.o.o.o.', 'kick': 'x...x...x...x...'}); dr.beat(31, {'snare': 'x.x.x.x.xxxxxxxx', 'kick': 'x.x.x.x.x.x.x.x.'})
    return s


@song
def full():  # they stop holding back: the theme, at last, with everybody in it
    s = Song('full', 150, 40, intro=4, lufs=-15, tail=4.5)
    up = lambda t, n: re.sub(r'([A-G])([#b]?)(\d?)', lambda m: (lambda p: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'][p % 12] + (str(p // 12 - 1) if m[3] else ''))(K.pitch(m[1] + m[2] + (m[3] or '4')) + n), t)
    A, B, D = CH_A, CH_B, 'Bm | G | D | A/C# | Bm | G | Em F# | E'
    plan = ((0, A), (8, A), (16, B), (24, D), (32, B))
    for b, c in plan: s.chords(b, c)
    R, ba, dr = band(s, gtr=-6, drums=-1); st = s.part('strings', 48, gain=-4, pan=-.1, rev=.32); vn = s.part('violins', 48, bank=20, gain=3, pan=-.25, rev=.36, lay=-.02); hn = s.part('horns', 60, gain=3, pan=.18, rev=.38, lay=-.02); tp = s.part('trumpets', 56, gain=1, pan=.3, rev=.36); tb = s.part('trombones', 57, gain=-5, pan=-.3, rev=.3)
    ch = s.part('choir', 52, gain=1, rev=.55, room='church', lay=-.05); tm = s.part('timpani', 47, gain=-5, rev=.35); bl = s.part('bells', 14, gain=-8, pan=.35, rev=.6, room='church'); gk = s.part('glockenspiel', 9, gain=-12, pan=-.35, rev=.4); tk = s.part('taiko', 116, gain=-6, rev=.35)
    T1 = THEME; T2 = up(' | '.join(THEME.split(' | ')[:6]), 2) + ' | E5:1.5 D5:.5 E5:1 C#5:1 | B4:2 E5:2'
    hn.mel(-4, 'A3+E4:1.5 A3+E4:.5 G4+D4:1 F4+C4:1 | E4+C4:4 | A3+E4:1.5 A3+E4:.5 G4+D4:1 A4+E4:1 | B4+G#4+E4:4', 104); tm.n(s.at(-4), 2, 45, 112); tm.n(s.at(-2), 2, 45, 112); tk.beat(-4, {'40': 'X.....x.x...x.x.'}, 4); dr.beat(-4, {'crash': 'x...............'}); dr.beat(-1, {'snare': 'o.o.o.o.x.x.xxxx', 'kick': 'x...x...x.x.x.x.'}); st.pad(-4, 'Am | F | Am | E', 57, 76, 4, 84); vn.mel(-1, 'B4:.25 C5:.25 D5:.25 E5:.25 F5:.25 G#5:.25 A5:.25 B5:.25 C6:.25 B5:.25 A5:.25 G#5:.25 F5:.25 E5:.25 D5:.25 B4:.25', 92)
    for k in range(16): tm.n(s.at(-1) + k * .25, .2, 40, 44 + 4 * k)
    for b, c in ((0, A), (8, A), (24, D)): R(b, c, 'X..xx.xxX..xX.x.', 38); ba.bass(b, c, GALLOP, 28, 94); st.arp(b, c, [2, 3, 4, 3, 5, 3, 4, 3], .25, 52, 76, leg=.7); tk.beat(b, {'40': 'X.....x.x...x.x.'}, 8)
    for b, c in ((16, B), (32, B)): R(b, c, 'X.......X.....x.', 38); ba.bass(b, c, EIGHTHS, 28, 96); ch.pad(b, c, 52, 71, 4, 90); st.arp(b, c, [2, 3, 4, 3, 5, 3, 4, 3], .25, 52, 72, leg=.7); tb.pad(b, c, 45, 62, 3, 88); gk.arp(b, c, [4, 5, 6, 5], .5, 72, 64)
    hn.mel(0, T1, 106, oct=-1); tb.pad(0, A, 45, 62, 3, 78); hn.mel(8, T1, 104, oct=-1); tp.mel(8, T1, 100); vn.mel(8, T1, 96); ch.pad(8, A, 52, 70, 4, 82)
    vn.mel(16, THEME_B, 104); tp.mel(16, THEME_B, 92); ch.mel(32, THEME_B, 98); vn.mel(32, THEME_B, 104); hn.mel(32, 'C4:4 | D4:2 B3:2 | B3:2 G3:2 | C4:4 | C4:2 A3:2 | B3:2 D4:2 | E4:2 G4:2 | E4:2 D4:2', 98); tp.mel(32, THEME_B, 90)
    vn.mel(24, T2, 106, oct=0); tp.mel(24, T2, 100); hn.mel(24, T2, 104, oct=-1); ch.mel(24, T2, 100); lc = ch; lc.pad(24, D, 50, 68, 4, 80); gk.mel(24, T2, 66)
    for b, p in ((0, 'A3'), (8, 'A3'), (16, 'F3'), (20, 'F3'), (24, 'B3'), (28, 'B3'), (32, 'F3'), (36, 'F3')): bl.n(s.at(b), 5, K.pitch(p) + 12, 90); tm.n(s.at(b), 2, {'A': 45, 'F': 41, 'B': 47}[p[0]], 108)
    g1 = {'kick': 'x..xx.xxx..xx.x.', 'snare': '....x.......x...', 'ride': 'x...x...x...x...'}; g2 = {'kick': 'x.x.x.x.x.x.x.x.', 'snare': '....x.......x...', 'open': 'x...x...x...x...'}; fill = {'kick': 'x.xxx.xxx.x.x.x.', 'snare': '....x...x.xxxxxx', 'tomH': '........x.......', 'tomF': '............x.x.'}
    for b, g in ((0, g1), (8, g1), (16, g2), (24, g1), (32, g2)): dr.beat(b, {'crash': 'X...............'}); dr.beat(b, g, 7); dr.beat(b + 4, {'crash2': 'x...............'}); dr.beat(b + 7, fill)
    return s


# ------------------------------------------------------------------ once, when it's over
@song
def won():  # still standing
    s = Song('won', 112, 2, once=2.6, lufs=-18)
    s.chords(0, 'F G | C'); st = s.part('strings', 48, gain=-3, rev=.4); tp = s.part('horns', 60, gain=0, pan=.15, rev=.4); gk = s.part('glockenspiel', 9, gain=-8, pan=-.3, rev=.45); hp = s.part('harp', 46, gain=-5, pan=-.25, rev=.45); cb = s.part('basses', 49, bank=50, gain=-6, rev=.25)
    tp.mel(0, 'C5:.5 F5:.5 A5:.5 F5:.5 B4:.5 D5:.5 G5:1 | E5:4', 92, oct=-1); gk.mel(0, 'C5:.5 F5:.5 A5:.5 F5:.5 B4:.5 D5:.5 G5:1 | C6:4', 70, oct=1); st.pad(0, 'F G | C', 53, 76, 5, 84); hp.arp(1, 'C', [0, 1, 2, 3, 4, 5, 6, 7, 8, None, None, None, None, None, None, None], .125, 48, 74, leg=12); cb.bass(0, 'F G | C', [(0, 4, 'R')], 28, 80)
    return s


@song
def wonboss():  # and it isn't
    s = Song('wonboss', 92, 3, once=3.2, lufs=-16, tail=4)
    s.chords(0, 'Ab | Bb | C'); br = s.part('trumpets', 56, gain=0, pan=.2, rev=.42); hn = s.part('horns', 60, gain=-1, pan=-.15, rev=.42); tb = s.part('trombones', 57, gain=-4, pan=-.25, rev=.35); ch = s.part('choir', 52, gain=-2, rev=.6, room='church', lay=-.05); st = s.part('strings', 48, gain=-3, rev=.4); tm = s.part('timpani', 47, gain=-3, rev=.4); cy = s.part('cymbals', 48, drums=True, gain=-9, rev=.4); bl = s.part('bells', 14, gain=-7, pan=.3, rev=.6, room='church')
    T = 'C5:1.5 Eb5:.5 Ab5:2 | F5:1.5 D5:.5 Bb5:2 | G5:1 C6:3'
    br.mel(0, T, 100); hn.mel(0, 'Ab4:2 C5:2 | Bb4:2 D5:2 | E5:4', 98, oct=-1); tb.pad(0, 'Ab | Bb | C', 43, 62, 4, 92); ch.pad(0, 'Ab | Bb | C', 52, 74, 5, 92); st.pad(0, 'Ab | Bb | C', 55, 82, 6, 90); bl.n(s.at(2), 5, K.pitch('C4'), 96); cy.n(s.at(0), 4, 49, 92); cy.n(s.at(2), 5, 57, 110); tm.n(s.at(0), 1, 44, 108); tm.n(s.at(2), 3, 36, 116)
    for k in range(16): tm.n(s.at(1) + k * .25, .2, 41 if k < 8 else 43, 46 + 4 * k)
    return s


@song
def lost():  # not standing
    s = Song('lost', 66, 2, once=3.4, lufs=-19)
    s.chords(0, 'Dm Bb | Dm'); vc = s.part('cello', 42, bank=17, gain=0, rev=.5, lay=-.03, eq=[(-4500, -3)]); pn = s.part('piano', 0, bank=8, gain=-3, rev=.5); lo = s.part('low strings', 49, bank=50, gain=-4, rev=.35, lay=-.06); st = s.part('strings', 49, gain=-8, rev=.5, lay=-.08)
    vc.mel(0, 'A4:1.5 E4:.5 F4:1 D4:1 | A3:4', 84); pn.mel(0, 'D3+A3+F4:2 Bb2+F3+D4:2 | D2+A2+D3:4', 66); lo.pad(0, 'D5 Bb5 | D5', 26, 46, 2, 66); st.pad(0, 'Dm Bb | Dm', 50, 69, 4, 60)
    return s


# ------------------------------------------------------------------ making it
OUT = os.path.join(ROOT, 'assets', 'music')
def make(name):
    t = time.time(); s = SONGS[name](); y, m = K.mix(s, K.new_synth()); os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name + '.mp3')
    K.save(y, path, 5 if s.lufs > -18 else 6)
    if os.environ.get('WAV'): from scipy.io import wavfile; wavfile.write(os.path.join(os.environ['WAV'], name + '.wav'), K.SR, (y.T * 32767).astype('int16'))
    return name, dict(start=0, end=round(y.shape[1] / K.SR, 4), once=True) if s.once else dict(start=round(m['start'], 4), end=round(m['end'], 4), once=False), m['levels'], os.path.getsize(path), time.time() - t


if __name__ == '__main__':
    args = sys.argv[1:]; names = [a for a in args if a[0] != '-'] or list(SONGS)
    if '--check' in args:
        for n in names: s = SONGS[n](); print(f'{n:10} {s.bars * s.beats * 60 / s.bpm:5.1f} s, {len(s.parts)} parts', '; '.join(s.rubs()))
        sys.exit()
    tp = os.path.join(ROOT, 'js', 'tracks.js'); table = json.loads(re.search(r'= (\{.*\});', open(tp).read(), re.S)[1]) if os.path.exists(tp) else {}
    with Pool(int(os.environ.get('JOBS', 3))) as pool:
        for n, m, lev, size, took in pool.imap_unordered(make, sorted(names, key=lambda n: -SONGS[n]().bars), chunksize=1): table[n] = m; print(f'{n:10} {m["end"]:6.1f} s {size // 1024:5} KB, made in {took:.0f} s', ' '.join(f'{k} {v:+g}' for k, v in lev.items()), flush=True)
    table = {n: table[n] for n in SONGS if n in table}
    open(tp, 'w').write('// Made by tools/build_music.py: where each piece of music loops, in seconds (from `end` it goes back to `start`; `once` ones just play through).\nwindow.DX = window.DX || {};\nDX.tracks = {\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in table.items()) + '\n};\n')
