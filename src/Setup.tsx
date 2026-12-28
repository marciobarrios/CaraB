import { useRef, useState } from 'react'
import { Avatar, Cover, Icon } from './art'
import type { Lang, Text } from './i18n'
import { THEMES, type Theme, songsIn } from './songs'
import { openSheet } from './sheet'

export type Settings = { players: { name: string; look: number }[]; themes: Theme[]; target: number }
type Props = {
  settings: Settings
  onChange: (s: Settings) => void
  onStart: (s: Settings) => void
  onResume?: () => void
  t: Text
  lang: Lang
  onLang: (l: Lang) => void
}

const MAX_PLAYERS = 8
const TARGETS = [5, 7, 10]
const COVERS: Record<Theme, number> = { temazos: 11, catala: 5, nadal: 27, verbena: 3, cine: 40, guateque: 18, perreo: 36, tropical: 1, poplatino: 30, rock: 24, discoteca: 43, dibujos: 26, popespanol: 8, rumba: 14, indie: 21 }

export function Setup({ settings, onChange, onStart, onResume, t, lang, onLang }: Props) {
  const [error, setError] = useState('')
  const rules = useRef<HTMLDialogElement>(null)
  const { players, themes, target } = settings
  const set = (change: Partial<Settings>) => { setError(''); onChange({ ...settings, ...change }) }
  const edit = (i: number, change: Partial<Settings['players'][number]>) => set({ players: players.map((p, j) => (i === j ? { ...p, ...change } : p)) })

  const start = () => {
    const count = players.filter((p) => p.name.trim()).length
    if (!count) return setError(t.needPlayer)
    if (!themes.length) return setError(t.needTheme)
    if (songsIn(themes).length < count * 6) return setError(t.needSongs)
    onStart(settings)
  }

  return (
    <main className="setup">
      <header className="intro">
        <div className="big-record" aria-hidden="true"><div className="grooves" /></div>
        <h1>Cara B</h1>
        <p>{t.tagline}</p>
        <div className="intro-links">
          <button type="button" className="key key-small" onClick={() => openSheet(rules.current)}>{t.rules}</button>
          <button type="button" className="key key-small" lang={lang === 'ca' ? 'es' : 'ca'} onClick={() => onLang(lang === 'ca' ? 'es' : 'ca')}>{lang === 'ca' ? 'Castellano' : 'Català'}</button>
        </div>
      </header>

      <form className="options" onSubmit={(e) => { e.preventDefault(); start() }}>
        <section>
          <h2>{t.who}</h2>
          <ul className="roster">
            {players.map((p, i) => (
              <li key={i}>
                <button type="button" className="face" aria-label={t.look(p.name)} onClick={() => edit(i, { look: p.look + 1 })}>
                  <Avatar name={p.name || `${i}`} look={p.look} size={64} />
                </button>
                <input value={p.name} maxLength={14} autoComplete="off" enterKeyHint="next" aria-label={t.playerName(i + 1)} placeholder={t.name} onChange={(e) => edit(i, { name: e.target.value })} />
                {players.length > 1 && (
                  <button type="button" className="mini" aria-label={t.remove(p.name || t.playerName(i + 1))} onClick={() => set({ players: players.filter((_, j) => j !== i) })}><Icon name="cross" /></button>
                )}
              </li>
            ))}
            {players.length < MAX_PLAYERS && (
              <li><button type="button" className="add" onClick={() => set({ players: [...players, { name: '', look: 0 }] })}><Icon name="plus" />{t.add}</button></li>
            )}
          </ul>
          <p className="hint">{t.lookHint}</p>
        </section>

        <section>
          <h2>{t.what}</h2>
          <div className="themes">
            {THEMES.map((id) => {
              const on = themes.includes(id)
              return (
                <button type="button" key={id} className="theme" aria-pressed={on} onClick={() => set({ themes: on ? themes.filter((x) => x !== id) : [...themes, id] })}>
                  <span className="print"><Cover seed={COVERS[id]} /><span className="tick"><Icon name="check" /></span></span>
                  <strong>{t.themes[id]}</strong>
                  <span>{t.hints[id]}</span>
                  <span>{t.songs(songsIn([id]).length)}</span>
                </button>
              )
            })}
          </div>
        </section>

        <fieldset className="goal">
          <legend>{t.goal}</legend>
          {TARGETS.map((n) => (
            <label key={n}><input type="radio" name="target" checked={target === n} onChange={() => set({ target: n })} /><span className="key">{t.records(n)}</span></label>
          ))}
        </fieldset>

        <div className="go">
          <button type="submit" className="key key-main">{t.start}</button>
          {onResume && <button type="button" className="key" onClick={onResume}>{t.resume}</button>}
          <p className="error" role="alert">{error}</p>
        </div>
      </form>

      <dialog ref={rules} className="sheet" tabIndex={-1} aria-label={t.rules}>
        <h2>{t.rules}</h2>
        <ol>{t.ruleList.map((r) => <li key={r}>{r}</li>)}</ol>
        <button type="button" className="key key-main" onClick={() => rules.current?.close()}>{t.close}</button>
      </dialog>
    </main>
  )
}
