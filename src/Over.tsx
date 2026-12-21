import { Avatar, Pick } from './art'
import { type Game, ranking } from './game'
import type { Text } from './i18n'

export function Over({ game, t, onAgain }: { game: Game; t: Text; onAgain: () => void }) {
  const [first, ...rest] = ranking(game)
  return (
    <main className="over">
      <div className="podium">
        <div className="big-record spin" aria-hidden="true"><div className="grooves" /></div>
        <Avatar name={first.name} look={first.look} size={200} />
      </div>
      <h1>{t.winner(first.name)}</h1>
      <p>{t.records(first.line.length)}</p>
      {rest.length > 0 && (
        <ol className="rest" start={2}>
          {rest.map((p) => (
            <li key={p.index}><Avatar name={p.name} look={p.look} size={48} /><strong>{p.name}</strong><span>{t.records(p.line.length)}</span><span className="purse">{p.picks}<Pick /></span></li>
          ))}
        </ol>
      )}
      <button type="button" className="key key-main" onClick={onAgain}>{t.again}</button>
    </main>
  )
}
