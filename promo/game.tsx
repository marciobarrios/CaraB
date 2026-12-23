// The real game screens, with a prepared match. The film shows them inside the tablet.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/shrikhand'
import '../src/style.css'
import { type Game, play } from '../src/game'
import { TEXT } from '../src/i18n'
import { type Settings, Setup } from '../src/Setup'
import { Over } from '../src/Over'
import { SONGS, yearOf } from '../src/songs'
import { Table } from '../src/Table'
import { CAST } from './cast'

const find = (title: string) => SONGS.find((s) => s.title === title)!.id
const lines = {
  papa: ['Dancing Queen', 'Billie Jean', 'Barbie Girl', 'Despacito'],
  abuela: ['Bohemian Rhapsody', 'Take On Me', 'Wannabe', 'Aserejé'],
  lola: ['Hijo de la Luna', 'Malamente', 'bad guy'],
  leo: ['La flaca', 'Bailando', 'Quédate'],
}
const match = (target: number): Game => ({
  players: CAST.slice(0, 3).map((c) => ({ name: c.name, look: c.look, line: lines[c.id].map(find), picks: c.picks })),
  turn: 0, current: find('Gasolina'), deck: SONGS.slice(0, 40).map((s) => s.id), slot: null, rivals: [], phase: 'listen', winner: null, named: false, target,
})

const query = new URLSearchParams(location.search)
/** Other starting points, for the close-ups: a longer shelf, or a sleeve already placed. */
function start(): Game {
  const g = match(7), long = ['Bohemian Rhapsody', 'Dancing Queen', 'Billie Jean', 'Take On Me', 'Hijo de la Luna', 'Macarena', 'Wannabe', 'Barbie Girl', 'Aserejé', 'Bailando', 'Despacito', 'bad guy']
  if (query.has('long')) g.players[0].line = long.map(find)
  if (query.has('slot')) g.slot = Number(query.get('slot'))
  if (query.has('contest')) g.phase = 'contest'
  return g
}
function Home() {
  const [s, set] = useState<Settings>({ players: CAST.map((c) => ({ name: c.name, look: 0 })), themes: ['temazos', 'verbena'], target: 7 })
  return <Setup settings={s} onChange={set} onStart={() => {}} t={TEXT.es} lang="es" onLang={() => {}} />
}
// Real touches turn :active on and made-up ones don't, so each :active rule gets a twin with a class.
function twins(list: CSSRuleList, into: CSSStyleSheet | CSSGroupingRule) {
  for (let i = list.length - 1; i >= 0; i--) {
    const rule = list[i]
    if (rule instanceof CSSStyleRule && rule.selectorText.includes(':active')) into.insertRule(rule.cssText.replaceAll(':active', '.is-active'), i + 1)
    else if (rule instanceof CSSMediaRule) twins(rule.cssRules, rule)
  }
}
for (const sheet of document.styleSheets) twins(sheet.cssRules, sheet)

function App() {
  const [game, setGame] = useState(start)
  return <Table game={game} t={TEXT.es} onLeave={() => {}} send={(a) => setGame((g) => play(g, a, yearOf))} />
}
function Final() {
  const g = match(7)
  const extra = [find('Gasolina'), find('Macarena'), find('Take On Me')]
  const sizes = [5, 7, 6, 4]
  return <Over t={TEXT.es} onAgain={() => {}} game={{ ...g, phase: 'over', players: g.players.map((p, i) => ({ ...p, line: [...p.line, ...extra, ...extra].slice(0, sizes[i]) })) }} />
}




const view = query.get('view')
createRoot(document.getElementById('root')!).render(view === 'over' ? <Final /> : view === 'home' ? <Home /> : <App />)
