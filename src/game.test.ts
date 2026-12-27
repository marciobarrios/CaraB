import { describe, expect, it } from 'bun:test'
import { type Action, type Game, MAX_PICKS, fits, freshFirst, newGame, play, ranking, shuffle } from './game'

// En els tests, l'identificador de cada cançó és el seu any.
const yearOf = (id: number) => id
const start = (ids: number[], names = ['Marta', 'Pau'], target = 3) => newGame(names.map((name) => ({ name, look: 0 })), ids, target)
const run = (g: Game, ...actions: Action[]) => actions.reduce((s, a) => play(s, a, yearOf), g)

describe('fits', () => {
  it('accepta només el forat que manté l’ordre', () => {
    expect([0, 1, 2].map((s) => fits([1980, 2000], s, 1990, yearOf))).toEqual([false, true, false])
    expect([0, 1, 2].map((s) => fits([1980, 2000], s, 1970, yearOf))).toEqual([true, false, false])
  })
  it('amb anys iguals valen els dos costats', () => {
    expect([0, 1, 2].map((s) => fits([1980, 2000], s, 1980, yearOf))).toEqual([true, true, false])
  })
})

describe('torn', () => {
  it('reparteix un disc i dues pues a cadascú', () => {
    const g = start([1980, 1990, 2000, 2010])
    expect(g.players.map((p) => p.line)).toEqual([[1980], [1990]])
    expect(g).toMatchObject({ current: 2000, deck: [2010] })
  })
  it('qui encerta es queda el disc', () => {
    const g = run(start([1980, 1990, 2000, 2010]), { type: 'place', slot: 1 }, { type: 'confirm' }, { type: 'reveal' })
    expect(g.winner).toBe(0)
    expect(g.players[0].line).toEqual([1980, 2000])
  })
  it('si falla i ningú protesta, el disc torna a la caixa', () => {
    const g = run(start([1980, 1990, 2000, 2010]), { type: 'place', slot: 0 }, { type: 'confirm' }, { type: 'reveal' }, { type: 'next' })
    expect(g.players.map((p) => p.line.length)).toEqual([1, 1])
    expect(g).toMatchObject({ turn: 1, current: 2010, phase: 'listen', slot: null })
  })
  it('«Cara B!» roba el disc i el posa a la línia de qui protesta', () => {
    const g = run(start([1980, 2005, 2000, 2010]), { type: 'place', slot: 0 }, { type: 'confirm' }, { type: 'contest', player: 1, slot: 1 }, { type: 'reveal' })
    expect(g.winner).toBe(1)
    expect(g.players[1]).toMatchObject({ line: [2000, 2005], picks: 1 })
  })
  it('protestar costa la pua encara que el jugador del torn encerti', () => {
    const g = run(start([1980, 1990, 2000, 2010]), { type: 'place', slot: 1 }, { type: 'confirm' }, { type: 'contest', player: 1, slot: 0 }, { type: 'reveal' })
    expect(g.winner).toBe(0)
    expect(g.players[1].picks).toBe(1)
  })
  it('no deixa protestar al mateix forat, ni dues vegades, ni en el propi torn', () => {
    const g = run(start([1980, 1990, 2000, 2010]), { type: 'place', slot: 1 }, { type: 'confirm' })
    expect(run(g, { type: 'contest', player: 1, slot: 1 })).toBe(g)
    expect(run(g, { type: 'contest', player: 0, slot: 0 })).toBe(g)
    const once = run(g, { type: 'contest', player: 1, slot: 0 })
    expect(run(once, { type: 'contest', player: 1, slot: 0 })).toBe(once)
    expect(run(once, { type: 'withdraw', player: 1 }).players[1].picks).toBe(2)
  })
  it('jugant sol passa directament a girar la funda', () => {
    expect(run(start([1980, 2000, 2010], ['Marta']), { type: 'place', slot: 1 }, { type: 'confirm' }).phase).toBe('reveal')
  })
})

describe('pues', () => {
  it('saltar en gasta una i canvia la cançó sense passar torn', () => {
    const g = run(start([1980, 1990, 2000, 2010]), { type: 'skip' })
    expect(g).toMatchObject({ current: 2010, turn: 0 })
    expect(g.players[0].picks).toBe(1)
    expect(run(g, { type: 'skip' })).toBe(g)
  })
  it('tres pues compren un disc ja col·locat', () => {
    const g = start([1980, 1990, 2000, 1970])
    g.players[0].picks = 3
    const bought = run(g, { type: 'buy' })
    expect(bought.players[0]).toMatchObject({ line: [1970, 1980], picks: 0 })
    expect(bought.current).toBe(2000)
  })
  it('dir títol i artista en dona una, es pot desfer i respecta el màxim', () => {
    const g = run(start([1980, 1990, 2000, 2010]), { type: 'place', slot: 1 }, { type: 'confirm' }, { type: 'reveal' }, { type: 'named' })
    expect(g.players[0].picks).toBe(3)
    expect(run(g, { type: 'named' }).players[0].picks).toBe(2)
    const full = { ...g, named: false, players: g.players.map((p) => ({ ...p, picks: MAX_PICKS })) }
    expect(run(full, { type: 'named' })).toBe(full)
  })
})

describe('final', () => {
  it('s’acaba quan algú arriba a l’objectiu', () => {
    const g = run(start([1980, 1990, 2000, 2010], undefined, 2), { type: 'place', slot: 1 }, { type: 'confirm' }, { type: 'reveal' }, { type: 'next' })
    expect(g.phase).toBe('over')
    expect(ranking(g)[0].name).toBe('Marta')
  })
  it('s’acaba quan no queden cançons i desempata per pues', () => {
    const g = run(start([1980, 1990, 2000]), { type: 'place', slot: 0 }, { type: 'confirm' }, { type: 'contest', player: 1, slot: 1 }, { type: 'withdraw', player: 1 }, { type: 'reveal' }, { type: 'named' }, { type: 'next' })
    expect(g.phase).toBe('over')
    expect(ranking(g).map((p) => p.name)).toEqual(['Marta', 'Pau'])
  })
  it('barreja sense perdre cap cançó', () => {
    expect(shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5])
  })
})

describe('freshFirst', () => {
  const ids = Array.from({ length: 60 }, (_, i) => i)
  const one = () => 'rock'
  it('does not repeat songs until the rest have been played', () => {
    const first = freshFirst(ids, [], one).slice(0, 25)
    const second = freshFirst(ids, [first], one).slice(0, 25)
    expect(second.filter((id) => first.includes(id))).toEqual([])
    // Only 10 are left unheard, so the third game goes on with the oldest ones.
    const third = freshFirst(ids, [first, second], one)
    expect(third.slice(0, 35).filter((id) => second.includes(id))).toEqual([])
    expect([...third].sort((a, b) => a - b)).toEqual(ids)
  })
  it('a song heard again counts from its latest game', () => {
    expect(freshFirst([1, 2, 3], [[1], [2], [1]], one)).toEqual([3, 2, 1])
  })
  it('keeps the theme mix of a plain shuffle even if one theme is all heard', () => {
    const themeOf = (id: number) => (id < 30 ? 'rock' : 'cine')
    const random = () => 0.5
    expect(freshFirst(ids, [ids.slice(0, 30)], themeOf, random).map(themeOf)).toEqual(shuffle(ids, random).map(themeOf))
  })
})
