import { useEffect, useState } from 'react'
import { type Action, type Game, freshFirst, newGame, play, shuffle } from './game'
import { type Lang, TEXT } from './i18n'
import { Over } from './Over'
import { type Settings, Setup } from './Setup'
import { SONGS, song, songsIn, yearOf } from './songs'
import { Table } from './Table'

const read = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* mode privat: es juga sense desar */ }
}

/** Una partida desada només serveix si totes les cançons encara són a la llista. */
function savedGame() {
  const g = read<Game>('carab.game')
  // Games saved before rivals could win the pick only say whether whose turn it was named the song.
  if (g && typeof g.named === 'boolean') g.named = g.named ? g.turn : null
  const known = new Set(SONGS.map((s) => s.id))
  return g && g.phase !== 'over' && [g.current, ...g.deck, ...g.players.flatMap((p) => p.line)].every((id) => known.has(id)) ? g : null
}

/** Songs of each past game, oldest first; the last list is the game on the table. */
const HEARD = 'carab.heard'
const HEARD_GAMES = 50
const heardGames = () => read<number[][]>(HEARD) ?? []

const DEFAULTS: Settings = { players: [{ name: '', look: 0 }, { name: '', look: 0 }], themes: ['temazos', 'catala'], target: 7 }

export function App() {
  const [lang, setLang] = useState<Lang>(() => read('carab.idioma') ?? 'es')
  const [settings, setSettings] = useState<Settings>(() => read('carab.settings') ?? DEFAULTS)
  const [game, setGame] = useState<Game | null>(savedGame)
  // Reloading during a game goes back to the table; a new visit starts on the home screen.
  const [open, setOpen] = useState(() => { try { return !!game && sessionStorage.getItem('carab.open') === 'true' } catch { return false } })
  const t = TEXT[lang]

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => write('carab.settings', settings), [settings])
  useEffect(() => write('carab.game', game), [game])
  // Every song that reaches the table counts as heard, even if it is skipped or the game is left halfway.
  useEffect(() => {
    if (!game) return
    const past = heardGames()
    const now = past.pop() ?? []
    write(HEARD, [...past, [...new Set([...now, ...game.players.flatMap((p) => p.line), game.current])]])
  }, [game])
  useEffect(() => { try { sessionStorage.setItem('carab.open', String(open)) } catch { /* private mode: reloading goes to the home screen */ } }, [open])

  // Que la tauleta no s'adormi a mitja partida.
  useEffect(() => {
    if (!open || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((l) => { lock = l }, () => {}) }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { document.removeEventListener('visibilitychange', ask); lock?.release() }
  }, [open])

  const start = (s: Settings) => {
    const players = s.players.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() }))
    const heard = heardGames()
    write(HEARD, [...heard.slice(1 - HEARD_GAMES), []])
    setGame(newGame(shuffle(players), freshFirst(songsIn(s.themes).map((x) => x.id), heard, (id) => song(id).theme), s.target))
    setOpen(true)
  }
  const send = (a: Action) => setGame((g) => g && play(g, a, yearOf))

  if (game && open && game.phase === 'over') return <Over game={game} t={t} onAgain={() => { setOpen(false); setGame(null) }} />
  if (game && open) return <Table game={game} send={send} t={t} onLeave={() => setOpen(false)} />
  return (
    <Setup settings={settings} onChange={setSettings} onStart={start} t={t} lang={lang} onLang={(l) => { setLang(l); write('carab.idioma', l) }}
      onResume={game && game.phase !== 'over' ? () => setOpen(true) : undefined} />
  )
}
