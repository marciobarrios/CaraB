# Soundtrack for the film about interactions: uv run --with numpy,scipy promo/sound_x.py out.wav
# The music is the record: it speeds up and stops with the platter, and slows down in the slow-motion shots.
import sys
from synth import *
import synth
DUR = 33.6
begin(DUR + 12)
disco(0, DUR + 9.6, tune=False)
groove = {k: synth.bus[k].copy() for k in ('music', 'drums')}
begin(DUR)
n = int(DUR * SR); t = np.arange(n) / SR
rate = np.ones(n)
ease = lambda x: 1 - (1 - np.clip(x, 0, 1)) ** 2 # the same curve as useMotor in Table.tsx
on, off = .72, 3.12 # when the finger lets go of the key
a = t < 4.8
rate[a] = np.where(t < off, ease((t - on) / .9), 1 - ease((t - off) / .9))[a]
rate[(t >= 4.8) & (t < 7.2)] = 2
for lo, hi in ((17.4, 21.6), (23.4, 25.2)): rate[(t >= lo) & (t < hi)] = .5
where = np.zeros(n)
cuts = [0, 4.8, 7.2, 21.6, 25.2, DUR] # each stretch starts on a downbeat
for lo, hi in zip(cuts, cuts[1:]):
    i, j = int(lo * SR), int(hi * SR); where[i:j] = np.cumsum(rate[i:j]) / SR
where = np.maximum(0, where)
last = 32.4
level = np.where(t < last, .8, 0) * np.clip(rate * 4, 0, 1)
for k, g in groove.items():
    for c in (0, 1): synth.bus[k][:, c] = np.interp(where * SR, np.arange(len(g)), g[:, c]) * level * (.75 if k == 'drums' else .85)
x = T(1.2); put('music', last, filt(sum(saw(hz(m), x) for m in (45, 57, 64, 67, 72, 76)), 2600, 'low') * env(x, .005, .4), .2)
put('drums', last, kick(), .9)

# fingers on things
def tap(at, up=.12, m=60): click(at); pop(m + 7, .3, at + up)
tap(.6); tap(3)
for at, m in ((8.4, 67), (12.4, 67), (11.1, 60), (15.05, 60)): pop(m, .8, at)
for at, slot in ((8.98, 1), (9.6, 2), (10.47, 3)): pop(69 + slot * 3, .5, at, slot * .15 - .3)
for i, at in enumerate((12.77, 12.82, 12.88, 12.92, 13, 13.17, 13.38, 13.62, 13.85, 14.08, 14.3, 14.53, 14.63)): pop((69, 72, 74, 76, 79)[i % 5], .28, at, .3)
tap(16.2); put('fx', 16.35, whoosh(.5), .8); pop(72, .7, 17.1)
low = whoosh(2.4); put('fx', 17.6, filt(low, 1500, 'low'), 1); pop(60, .8, 20.6)
tap(22.2, .14); tap(22.8, .14); click(23.55); pop(55, .8, 23.6); pop(62, .6, 24.4)
for i in range(6): tap(25.6 + i * .3, .1, 62 + i * 2)
for i in range(4): tap(28.05 + i * .45, .1, 60 + i * 4)
put('fx', 29.75, whoosh(), .6); put('drums', 30, crash(), .5)
mix(sys.argv[1])
