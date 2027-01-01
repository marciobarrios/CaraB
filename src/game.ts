// Regles del joc, sense interfície: cada acció rep un estat i en retorna un de nou.
export const START_PICKS = 2
export const MAX_PICKS = 5
export const BUY_COST = 3

export type Player = { name: string; look: number; line: number[]; picks: number }
export type Rival = { player: number; slot: number }
export type Phase = 'listen' | 'contest' | 'reveal' | 'over'
export type Game = {
  players: Player[]
  turn: number
  deck: number[]
  current: number
  slot: number | null
  rivals: Rival[]
  phase: Phase
  /** Qui s'ha quedat el disc en girar la funda; null si torna a la caixa. */
  winner: number | null
  /** Who said the title and artist and won the pick; null if nobody did. */
  named: number | null
  target: number
}

export type Action =
  | { type: 'place'; slot: number }
  | { type: 'confirm' }
  | { type: 'contest'; player: number; slot: number }
  | { type: 'withdraw'; player: number }
  | { type: 'reveal' }
  | { type: 'named'; player: number }
  | { type: 'skip' }
  | { type: 'swap' }
  | { type: 'buy' }
  | { type: 'next' }

type YearOf = (id: number) => number

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Shuffles so that songs from recent games come last: never heard first, then by how long ago they were played.
 * Each group keeps the share of the deck a plain shuffle gives it, so a worn-out theme doesn't vanish from the mix.
 * `heard` lists the songs of each past game, oldest first.
 */
export function freshFirst(ids: readonly number[], heard: readonly (readonly number[])[], groupOf: (id: number) => string, random = Math.random): number[] {
  const last = new Map(heard.flatMap((game, i) => game.map((id) => [id, i] as const)))
  const age = (id: number) => last.get(id) ?? -1
  const mixed = shuffle(ids, random)
  const queues = new Map<string, number[]>()
  for (const id of [...mixed].sort((a, b) => age(a) - age(b))) queues.set(groupOf(id), [...(queues.get(groupOf(id)) ?? []), id])
  return mixed.map((id) => queues.get(groupOf(id))!.shift()!)
}

/** Un forat és bo si l'any no trenca l'ordre. Amb anys iguals, valen els dos costats. */
export function fits(line: readonly number[], slot: number, id: number, yearOf: YearOf) {
  const y = yearOf(id)
  return (slot === 0 || yearOf(line[slot - 1]) <= y) && (slot === line.length || y <= yearOf(line[slot]))
}

function insert(line: readonly number[], id: number, yearOf: YearOf) {
  const at = line.findIndex((other) => yearOf(other) > yearOf(id))
  return at < 0 ? [...line, id] : [...line.slice(0, at), id, ...line.slice(at)]
}

const edit = (g: Game, index: number, change: (p: Player) => Partial<Player>): Game => ({
  ...g,
  players: g.players.map((p, i) => (i === index ? { ...p, ...change(p) } : p)),
})

export function newGame(players: { name: string; look: number }[], ids: number[], target: number): Game {
  const deck = [...ids]
  return {
    players: players.map((p) => ({ ...p, line: [deck.shift()!], picks: START_PICKS })),
    turn: 0, current: deck.shift()!, deck, slot: null, rivals: [], phase: 'listen', winner: null, named: null, target,
  }
}

/** Jugadors que encara poden cridar «Cara B!». */
export const challengers = (g: Game) =>
  g.players.map((_, i) => i).filter((i) => i !== g.turn && g.players[i].picks > 0 && !g.rivals.some((r) => r.player === i))

const draw = (g: Game): Game =>
  g.deck.length ? { ...g, current: g.deck[0], deck: g.deck.slice(1), slot: null } : { ...g, phase: 'over' }

export function play(g: Game, a: Action, yearOf: YearOf): Game {
  const me = g.players[g.turn]
  switch (a.type) {
    case 'place':
      return g.phase === 'listen' && a.slot >= 0 && a.slot <= me.line.length ? { ...g, slot: a.slot } : g
    case 'confirm': {
      if (g.phase !== 'listen' || g.slot === null) return g
      const next: Game = { ...g, phase: 'contest' }
      // Rivals without picks can't call «Cara B!», but they can still win one by naming the song.
      return g.players.length > 1 ? next : play(next, { type: 'reveal' }, yearOf)
    }
    case 'contest': {
      const free = a.slot !== g.slot && !g.rivals.some((r) => r.slot === a.slot)
      if (g.phase !== 'contest' || !free || !challengers(g).includes(a.player)) return g
      return edit({ ...g, rivals: [...g.rivals, { player: a.player, slot: a.slot }] }, a.player, (p) => ({ picks: p.picks - 1 }))
    }
    case 'withdraw':
      if (g.phase !== 'contest' || !g.rivals.some((r) => r.player === a.player)) return g
      return edit({ ...g, rivals: g.rivals.filter((r) => r.player !== a.player) }, a.player, (p) => ({ picks: p.picks + 1 }))
    case 'reveal': {
      if (g.phase !== 'contest' || g.slot === null) return g
      const right = (slot: number) => fits(me.line, slot, g.current, yearOf)
      const winner = right(g.slot) ? g.turn : (g.rivals.find((r) => right(r.slot))?.player ?? null)
      const done: Game = { ...g, phase: 'reveal', winner }
      return winner === null ? done : edit(done, winner, (p) => ({ line: insert(p.line, g.current, yearOf) }))
    }
    case 'named': {
      // Es paga sobre la paraula del grup: es pot desmarcar si algú s'ha equivocat.
      // There is a single pick on offer, so choosing someone else moves it.
      const off = g.named === a.player
      if (g.phase !== 'reveal' || !g.players[a.player] || (!off && g.players[a.player].picks >= MAX_PICKS)) return g
      const back = g.named === null ? g : edit({ ...g, named: null }, g.named, (p) => ({ picks: p.picks - 1 }))
      return off ? back : edit({ ...back, named: a.player }, a.player, (p) => ({ picks: p.picks + 1 }))
    }
    case 'skip':
      if (g.phase !== 'listen' || me.picks < 1 || !g.deck.length) return g
      return draw(edit(g, g.turn, (p) => ({ picks: p.picks - 1 })))
    case 'swap':
      return g.phase === 'listen' ? draw(g) : g
    case 'buy': {
      if (g.phase !== 'listen' || me.picks < BUY_COST || !g.deck.length) return g
      const [id, ...deck] = g.deck
      const paid = edit({ ...g, deck, slot: null }, g.turn, (p) => ({ picks: p.picks - BUY_COST, line: insert(p.line, id, yearOf) }))
      return paid.players[g.turn].line.length >= g.target ? { ...paid, phase: 'over' } : paid
    }
    case 'next':
      if (g.phase !== 'reveal') return g
      if (g.players.some((p) => p.line.length >= g.target)) return { ...g, phase: 'over' }
      return draw({ ...g, phase: 'listen', turn: (g.turn + 1) % g.players.length, rivals: [], winner: null, named: null })
  }
}

/** Classificació: més discos primer i, en cas d'empat, més pues. */
export const ranking = (g: Game) =>
  g.players.map((p, index) => ({ ...p, index })).sort((a, b) => b.line.length - a.line.length || b.picks - a.picks)
