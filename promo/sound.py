# Original soundtrack and effects: uv run --with numpy,scipy promo/sound.py out.wav
# Opens as filtered disco, turns into a dembow while the turn is played, and ends as full disco.
import json, sys, pathlib
from synth import *
C = json.loads((pathlib.Path(__file__).parent / 'cues.json').read_text())
begin(C['duration'])

disco(0, C['title'], tune=False)
for k in bus: # behind a door until the title
    if k == 'fx': continue
    i = int(C['title'] * SR); bus[k][:i] = filt(bus[k][:i], 420, 'low') * 1.1
disco(C['title'], C['listen'])
dembow(C['play'], C['doubt'])
dembow(C['doubt'], C['shout'], tune=False, low=False)
dembow(C['bet'], C['turn'], tune=False)
dembow(C['result'], C['picks'])
last = C['end'] + 6 * B
disco(C['picks'], last)
# final chord
put('drums', last, kick()); put('drums', last, crash(), .7)
t = T(2.3); put('music', last, filt(sum(saw(hz(m), t) for m in (45, 57, 60, 64, 67, 72, 76)), 3000, 'low') * env(t, .005, .7), .22)
for i, m in enumerate((72, 76, 79, 84)): put('music', last + i * .09, marimba(m, .8), .4)

# --- effects
for a, b in ((0, C['title']), (C['listen'], C['play'] + 1)): # needle crackle
    n = int((b - a) * SR); x = np.zeros(n); p = rng.integers(0, n, int((b - a) * 26)); x[p] = rng.uniform(-1, 1, len(p))
    put('fx', a, filt(x, 5000, 'low') * 3.5 + filt(rng.standard_normal(n), 2500, 'high') * .006)
for i, at in enumerate(C['faces']): pop((72, 76, 79, 69)[i], .6, at, (-.3, .3)[i % 2])
for k in ('title', 'shout', 'picks', 'themes', 'win', 'end'): put('fx', C[k] - .3, whoosh(), .7)
for k in ('title', 'result', 'picks', 'win', 'end'): put('drums', C[k], crash(), .55)
t = T(.5); put('fx', C['listen'] - .02, filt(saw(1, 220 * t * np.exp(-3.2 * t), 9), 3000, 'low') * np.exp(-t / .25), .8) # the record stops
put('fx', C['listen'] + .05, whoosh(), .5)
for k in ('play', 'confirm', 'caller', 'gap', 'flip'): click(C[k])
pop(67, .5, C['grab']); pop(60, .8, C['drop']); put('fx', C['grab'] + .5, whoosh(.7), .35)
for at, m in ((10.2, 76), (C['drop'] + .2, 69), (C['sticker'], 72)): pop(m, .55, at)
put('drums', C['shout'], kick(), 1.1); put('drums', C['shout'], crash(), .7)
for at, d in ((0, .13), (.2, .13), (.4, .75)): horn(C['shout'] + .02 + at, d)
put('fx', C['bet'] - .1, whoosh(), .5)
n = int((C['result'] - C['turn']) / .05) # drum roll
for i in range(n): put('drums', C['turn'] + i * .05, snare(), (.12 + .5 * (i / n) ** 1.6) * (1 if i % 2 else .8))
put('drums', C['result'], kick(), 1.2)
for i, m in enumerate((72, 76, 79, 84)): put('fx', C['result'] + i * .09, lead(m, .22), .75) # the game's own jingle
for i in range(4): pop((84, 79, 76, 72)[i], .55, C['picks'] + .6 + i * .6); put('fx', C['picks'] + .5 + i * .6, whoosh(.25), .35)
for i in range(12): pop([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86][i], .4, C['themes'] + .45 + i * .075, (i % 3 - 1) * .4)
for i, m in enumerate((72, 76, 79, 84, 79, 84)): put('fx', C['win'] + .6 + i * .1, lead(m, .2), .5)
for i in range(3): pop(72 + 4 * i, .4, C['end'] + 1.7 + i * .12)
pop(84, .6, C['end'] + 2.4)

mix(sys.argv[1])
