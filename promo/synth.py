# The instruments, grooves, effects and final mix shared by both soundtracks. 100 BPM.
import wave
import numpy as np
from scipy.signal import butter, sosfilt
SR, B, N = 44100, .6, 0
rng = np.random.default_rng(7)
bus = {}
def begin(duration):
    global N
    N = int(duration * SR)
    bus.update({k: np.zeros((N, 2)) for k in ('music', 'drums', 'fx')})
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output='sos'), x, axis=0)
def put(b, t, x, vol=1, pan=0):
    i = int(round(t * SR))
    if i >= N: return
    x = x[: N - i] * vol
    bus[b][i:i + len(x), 0] += x * min(1, 1 - pan); bus[b][i:i + len(x), 1] += x * min(1, 1 + pan)
def saw(f, t, n=14): return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, n) if f * k < 15000) * .6
def env(t, a, d): return np.minimum(1, t / a) * np.exp(-t / d) * np.minimum(1, (t[-1] - t) / .006 + 1e-9)

# --- instruments
def kick():
    t = T(.32); return np.tanh(1.8 * np.sin(2 * np.pi * (48 * t + 26 * (1 - np.exp(-t * 32)) / 6)) * np.exp(-t / .1))
def clap():
    t = T(.25); n = filt(rng.standard_normal(len(t)), [900, 5200], 'band')
    return n * (np.exp(-t / .07) + sum(np.exp(-((t - k) / .004) ** 2) for k in (.0, .011, .022))) * .7
def snare():
    t = T(.18); return filt(rng.standard_normal(len(t)), 1500, 'high') * np.exp(-t / .045) * .5 + np.sin(2 * np.pi * 210 * t) * np.exp(-t / .04) * .7
def hat(o=False):
    t = T(.2 if o else .06); return filt(rng.standard_normal(len(t)), 7500, 'high') * np.exp(-t / (.07 if o else .018)) * .4
def crash():
    t = T(1.8); return filt(rng.standard_normal(len(t)), 4000, 'high') * np.exp(-t / .5) * .5
def bass(m, d):
    t = T(d); return np.tanh(filt(saw(hz(m), t, 9), 650, 'low') * 1.7) * env(t, .005, d * .9) * .8
def stab(ms, d=.2):
    t = T(d); x = sum(saw(hz(m), t) + saw(hz(m) * 1.006, t) for m in ms); return filt(x, 2600, 'low') * env(t, .004, .1) * .2
def pad(ms, d):
    t = T(d); x = sum(saw(hz(m) * k, t, 8) for m in ms for k in (.997, 1.003)); return filt(x, 1300, 'low') * np.minimum(1, t / .08) * np.minimum(1, (d - t) / .08) * .07
def lead(m, d):
    t = T(d + .1); v = 1 + .004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .2)
    return (saw(hz(m), t * v, 7) + .5 * np.sin(2 * np.pi * hz(m + 12) * t)) * env(t, .008, d * .9) * .42
def marimba(m, d=.5):
    t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .03)) * env(t, .002, .14)

# --- music: Fmaj7 G Em7 Am7, two beats each
CH = [([65, 69, 72, 76], 41), ([67, 71, 74, 77], 43), ([64, 67, 71, 74], 40), ([69, 72, 76, 79], 45)]
HOOK = [(0, 76, .75), (.75, 76, .25), (1, 79, .5), (1.5, 76, .5), (2, 74, .75), (2.75, 74, .25), (3, 71, .5), (3.5, 74, .5),
        (4, 71, .75), (4.75, 71, .25), (5, 74, .5), (5.5, 76, .5), (6, 72, 1), (7, 69, .5), (7.5, 72, .5)]
def disco(a, b, tune=True, full=True):
    n = int(round((b - a) / B))
    for i in range(n):
        t, (notes, root) = a + i * B, CH[(i // 2) % 4]
        put('drums', t, kick(), .95)
        if i % 2: put('drums', t, clap(), .6)
        put('drums', t + B / 2, hat(True), .7, .2)
        for q in (0, .25, .75): put('drums', t + q * B, hat(), .5, -.2)
        for q, up in ((0, 0), (.5, 12), (.75, 0)): put('music', t + q * B, bass(root + up, B * .3 if q else B * .42), .62)
        for q in ((.5,) if i % 2 else (.5, .75)): put('music', t + q * B, stab(notes), .8, .3)
        if full and i % 2 == 0: put('music', t, pad(notes, 2 * B), .8, -.2)
    if tune:
        for k in range(0, n, 8):
            for q, m, d in HOOK:
                if k + q < n - .01: put('music', a + (k + q) * B, lead(m, d * B), .5, -.1)
DEM = [(0, 69), (.75, 72), (1.5, 76), (2, 74), (2.75, 72), (3.5, 69), (4, 69), (4.75, 72), (5.5, 77), (6, 74), (6.5, 71), (7, 67)]
def dembow(a, b, tune=True, low=True):
    n = int(round((b - a) / B))
    for i in range(n):
        t, root = a + i * B, [45, 45, 41, 43][(i // 2) % 4]
        put('drums', t, kick(), 1)
        for q in ((.75,) if i % 2 == 0 else (.5,)): put('drums', t + q * B, snare(), .8)
        for q in (0, .25, .5, .75): put('drums', t + q * B, hat(), .35 + .2 * (q == .5), .25)
        if low:
            for q in ((0, .75) if i % 2 == 0 else (.5,)): put('music', t + q * B, bass(root, B * .5), .8)
            put('music', t + B / 2, stab([root + 24, root + 27 if root == 45 else root + 28, root + 31]), .6, -.3)
    if tune:
        for k in range(0, n, 8):
            for q, m in DEM:
                if k + q < n - .01: put('music', a + (k + q) * B, marimba(m), .42, .15); put('music', a + (k + q) * B, marimba(m + 12, .3), .13, -.3)

# --- effects
def noise(d, lo, hi, shape):
    t = T(d); return filt(rng.standard_normal(len(t)), [lo, hi], 'band') * shape(t / d)
whoosh = lambda d=.45: noise(d, 500, 4500, lambda u: np.sin(np.pi * u) ** 3) * .9
def pop(m, vol=.5, at=0, pan=0):
    t = T(.13); put('fx', at, np.sin(2 * np.pi * hz(m) * (t + .012 * (1 - np.exp(-t * 60)))) * env(t, .002, .035), vol, pan)
def click(at): put('fx', at, noise(.03, 1500, 7000, lambda u: np.exp(-6 * u)), .9); pop(60, .4, at)
def horn(at, d):
    t = T(d); bend = 1 - .05 * np.exp(-t * 40)
    x = sum(saw(f, t * bend, 16) for f in (466, 470, 588, 698)); put('fx', at, np.tanh(x * .8) * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .04), .3)

# --- mix: the music ducks under every kick
def mix(path):
    duck = np.ones(N); d = np.exp(-T(.25) / .07) * .45
    on = np.flatnonzero(np.diff((np.abs(filt(bus['drums'].mean(1), 90, 'low')) > .22).astype(int)) > 0); prev = -SR
    for i in on:
        if i - prev > .2 * SR: prev = i; e = min(N, i + len(d)); duck[i:e] = np.minimum(duck[i:e], 1 - d[:e - i])
    music = bus['music'] * duck[:, None]
    wet = np.zeros_like(music)
    for ms, g in ((31, .22), (53, .17), (89, .12), (141, .08)): # small room
        k = int(ms * SR / 1000); wet[k:] += (music + bus['fx'] * .6)[:-k, ::-1] * g
    x = np.tanh((music * .8 + bus['drums'] * .62 + bus['fx'] * .75 + filt(wet, 300, 'high')) * .9)
    x[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]
    x *= .89 / np.abs(x).max()
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
