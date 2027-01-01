import { Fragment, useEffect, useRef, useState } from 'react'
import { Arm, Artwork, Avatar, Icon, Label, Pick } from './art'
import { type Action, BUY_COST, type Game, MAX_PICKS, challengers } from './game'
import { holdPage } from './holdPage'
import type { Text } from './i18n'
import { openSheet } from './sheet'
import { song } from './songs'
import { jingle, useAudio } from './useAudio'

type Props = { game: Game; send: (a: Action) => void; t: Text; onLeave: () => void }

export function Table({ game, send, t, onLeave }: Props) {
  const { players, turn, phase, slot, rivals, current, winner } = game
  const me = players[turn]
  const audio = useAudio(current)
  const [rival, setRival] = useState<number | null>(null)
  const table = useRef<HTMLElement>(null)
  const leave = useRef<HTMLDialogElement>(null)
  const album = useRef<HTMLDialogElement>(null)
  const [seen, setSeen] = useState<number | null>(null)
  const shelf = useRef<HTMLOListElement>(null)
  const scores = useRef<HTMLUListElement>(null)
  const { drag, hover, handlers } = useSleeveDrag(shelf, phase === 'listen', `${current}/${phase}/${slot}`, (s) => send({ type: 'place', slot: s }))
  // The sleeve shows that it can be dragged until each player has touched it or placed it once.
  const [learned, setLearned] = useState<number[]>([])
  const learn = () => setLearned((l) => (l.includes(turn) ? l : [...l, turn]))
  useEffect(() => { if (slot !== null) learn() }, [slot])
  // Who can win the pick first is explained only on each player's first turn: every turn was too repetitive.
  const [told, setTold] = useState<number[]>([])
  useEffect(() => { if (phase !== 'listen') setTold((l) => (l.includes(turn) ? l : [...l, turn])) }, [phase, turn])
  const available = challengers(game)
  const track = song(current)

  // Safari on iPhone does this with overscroll-behavior, in style.css.
  useEffect(() => {
    if (/iPhone/.test(navigator.userAgent) && !document.documentElement.classList.contains('iphone-safari')) return holdPage(table.current!)
  }, [])
  // Loaded ahead, out of sight, so the cover is there when the sleeve turns.
  useEffect(() => { new Image().src = track.cover }, [track])
  useEffect(() => { if (phase === 'reveal') jingle(winner !== null) }, [phase, winner])
  useEffect(() => setRival(null), [phase, current])
  // En pantalles petites, porta a la vista el forat triat o el disc nou.
  useEffect(() => {
    shelf.current?.querySelector('[data-focus]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [slot, phase])

  useEffect(() => {
    scores.current?.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [turn])

  const choose = (s: number) => {
    if (phase === 'listen') send({ type: 'place', slot: s })
    else if (phase === 'contest' && rival !== null) { send({ type: 'contest', player: rival, slot: s }); setRival(null) }
  }
  const taken = (s: number) => s === slot || rivals.some((r) => r.slot === s)
  const picking = phase === 'listen' || (phase === 'contest' && rival !== null)
  const next = players[(turn + 1) % players.length]
  const ending = players.some((p) => p.line.length >= game.target) || !game.deck.length

  return (
    <main className={`table phase-${phase}`} ref={table}>
      <header className="bar">
        <ul className="scores" ref={scores}>
          {players.map((p, i) => (
            <li key={i} aria-current={i === turn || undefined}>
              <Avatar name={p.name} look={p.look} size={48} />
              <span className="who">{p.name}</span>
              <span className="count" aria-label={t.records(p.line.length)}>{p.line.length}<small>/{game.target}</small></span>
              <span className="picks" role="img" aria-label={t.picks(p.picks)}>{Array.from({ length: MAX_PICKS }, (_, n) => <Pick key={n} off={n >= p.picks} />)}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="key leave" aria-label={t.leave} onClick={() => openSheet(leave.current)}><Icon name="cross" /></button>
      </header>

      <section className="stage">
        <Deck {...audio} t={t} />

        {phase === 'reveal' ? (
          <div className="reveal" key={current}>
            <div className="flip">
              <div className="sleeve blank" aria-hidden="true"><span>B</span></div>
              <div className="sleeve front"><Artwork id={current} /><strong className="year">{track.year}</strong></div>
            </div>
            <div className="told" role="status">
              <h2>{track.title}</h2>
              <p className="artist">{track.artist}</p>
              <p className={winner === null ? 'verdict bad' : 'verdict'}>{winner === null ? t.lost : winner === turn ? t.won(me.name) : t.stolen(players[winner].name)}</p>
              <div className="namers" role="group" aria-label={t.named}>
                <p>{t.named} (+1 <Pick />)</p>
                {/* Whose turn it is comes first: the others only win the pick if they didn't know the song. */}
                <div>
                  {players.map((_, i) => (turn + i) % players.length).map((i) => (
                    <button type="button" key={i} aria-label={players[i].name} aria-pressed={game.named === i} disabled={game.named !== i && players[i].picks >= MAX_PICKS} onClick={() => send({ type: 'named', player: i })}>
                      <Avatar name={players[i].name} look={players[i].look} size={44} />
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" className="key key-main" onClick={() => send({ type: 'next' })}>{ending ? t.finish : t.next(next.name)}</button>
              <p className="credit">{t.courtesy}. <a href={track.url} target="_blank" rel="noreferrer">{t.apple}</a></p>
            </div>
          </div>
        ) : phase === 'contest' ? (
          <div className="panel" key="contest">
            <h1>{t.contestTitle}</h1>
            <p>{rival === null ? <><span>{t.contestHelp} </span><span>{t.contestName(me.name)}</span></> : t.contestPick(players[rival].name)}</p>
            <div className="callers">
              {players.map((p, i) => i !== turn && (
                <button type="button" key={i} aria-pressed={rival === i || rivals.some((r) => r.player === i)} disabled={!available.includes(i) && !rivals.some((r) => r.player === i)}
                  onClick={() => (available.includes(i) ? setRival(rival === i ? null : i) : send({ type: 'withdraw', player: i }))}>
                  <Avatar name={p.name} look={p.look} size={72} /><span>{p.name}</span>
                </button>
              ))}
            </div>
            <button type="button" className="key key-main" onClick={() => send({ type: 'reveal' })}>{t.flip}</button>
          </div>
        ) : (
          <div className="panel" key={current}>
            <h1>{t.turn(me.name)}</h1>
            <p>{audio.failed ? t.audioError : <><span>{slot === null ? t.listen : t.placed} </span>{players.length > 1 && !told.includes(turn) && <span>{t.nameFirst(me.name)}</span>}</>}</p>
            <div className="hand">
              <div className={`sleeve blank loose${drag ? ' lifted' : ''}${slot !== null ? ' gone' : learned.includes(turn) ? '' : ' hint'}`} role="img" aria-label={t.sleeve} {...handlers} onPointerDownCapture={learn}><span>B</span></div>
              <div className="moves">
                {audio.failed && <button type="button" className="key key-main" onClick={() => send({ type: 'swap' })}>{t.swap}</button>}
                {slot !== null && <button type="button" className="key key-main" onClick={() => send({ type: 'confirm' })}>{t.confirm}</button>}
                <button type="button" className="key" disabled={me.picks < 1 || !game.deck.length} onClick={() => send({ type: 'skip' })}>{t.skip}<span className="cost">1<Pick /></span></button>
                <button type="button" className="key" disabled={me.picks < BUY_COST || !game.deck.length} onClick={() => send({ type: 'buy' })}>{t.buy}<span className="cost">{BUY_COST}<Pick /></span></button>
              </div>
            </div>
          </div>
        )}
      </section>

      <ol className="shelf" ref={shelf} aria-label={t.line(me.name)} style={{ '--n': me.line.length } as React.CSSProperties}>
        {[...me.line, null].map((id, i) => (
          <Fragment key={id ?? 'end'}>
            {phase !== 'reveal' && (
              <li className="gap" data-slot={i} data-focus={slot === i || undefined}>
                {taken(i) ? (
                  <Claim blank={slot === i} by={slot === i ? me : players[rivals.find((r) => r.slot === i)!.player]} lifted={drag !== null} handlers={slot === i && phase === 'listen' ? handlers : undefined} />
                ) : (
                  <button type="button" className={hover === i ? 'slot hot' : 'slot'} disabled={!picking} aria-label={t.slot(i + 1)} onClick={() => choose(i)}><Icon name="plus" /></button>
                )}
              </li>
            )}
            {id !== null && (
              <li className={phase === 'reveal' && id === current ? 'disc fresh' : 'disc'} data-focus={(phase === 'reveal' && id === current) || undefined}>
                <button type="button" aria-haspopup="dialog" onClick={() => { setSeen(id); openSheet(album.current) }}>
                  <Artwork id={id} /><strong className="year">{song(id).year}</strong><span className="name">{song(id).title}</span><span className="by">{song(id).artist}</span>
                </button>
              </li>
            )}
          </Fragment>
        ))}
      </ol>

      {drag && <div className="sleeve blank ghost" aria-hidden="true" style={{ translate: `${drag.x}px ${drag.y}px` }}><span>B</span></div>}

      <dialog ref={leave} className="sheet" tabIndex={-1} aria-label={t.leaveTitle}>
        <h2>{t.leaveTitle}</h2>
        <p>{t.leaveBody}</p>
        <div className="row">
          <button type="button" className="key key-main" onClick={() => leave.current?.close()}>{t.stay}</button>
          <button type="button" className="key" onClick={onLeave}>{t.leave}</button>
        </div>
      </dialog>

      {/* On phones the shelf has no room for long titles and artists. A tap anywhere closes it. */}
      <dialog ref={album} className="sheet album" tabIndex={-1} aria-label={seen === null ? undefined : song(seen).title} onClick={() => album.current?.close()}>
        {seen !== null && <>
          <div className="sleeve front"><Artwork key={seen} id={seen} /><strong className="year">{song(seen).year}</strong></div>
          <div>
            <h2>{song(seen).title}</h2>
            <p className="artist">{song(seen).artist}</p>
            <button type="button" className="key key-main">{t.hide}</button>
          </div>
        </>}
      </dialog>
    </main>
  )
}

type Handlers = ReturnType<typeof useSleeveDrag>['handlers']

/** The sleeve of whose turn it is, or a rival's bet. With `handlers`, the sleeve can still be dragged to another gap. */
function Claim({ by, blank, lifted, handlers }: { by: { name: string; look: number }; blank: boolean; lifted: boolean; handlers?: Handlers }) {
  return <div className={`${blank ? 'claim sleeve blank' : 'claim bet'}${handlers ? ' movable' : ''}${handlers && lifted ? ' lifted' : ''}`} {...handlers}>{blank ? <span>B</span> : <Pick />}<Avatar name={by.name} look={by.look} size={40} /></div>
}

/** Plat, disc i braç. El braç avança cap al centre a mesura que passa la cançó. */
function Deck({ playing, progress, toggle, failed, t }: ReturnType<typeof useAudio> & { t: Text }) {
  const vinyl = useRef<HTMLDivElement>(null)
  useMotor(vinyl, playing)
  return (
    <div className="deck">
      <button type="button" className="platter" onClick={toggle} disabled={failed} aria-label={playing ? t.pause : t.play}>
        <div className="vinyl" ref={vinyl}><div className="grooves" /><Label /></div>
        <span className="sheen" /><span className="spindle" />
      </button>
      <Arm down={playing || progress > 0} progress={progress} />
      <span className={playing ? 'lamp lit' : 'lamp'} />
      <button type="button" className={playing ? 'key key-play latched' : 'key key-play'} onClick={toggle} disabled={failed} aria-label={playing ? t.pause : t.play}><Icon name={playing ? 'pause' : 'play'} /></button>
    </div>
  )
}

/** Platter motor: speeds up and slows down gradually, like a real one. */
function useMotor(ref: React.RefObject<HTMLElement | null>, on: boolean) {
  const motor = useRef<Animation>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const spin = ref.current!.animate({ rotate: ['0turn', '1turn'] }, { duration: 1800, iterations: Infinity })
    spin.playbackRate = 0
    motor.current = spin
    return () => { spin.cancel(); motor.current = null }
  }, [ref])
  useEffect(() => {
    const spin = motor.current
    if (!spin) return
    const from = spin.playbackRate
    const to = on ? 1 : 0
    if (from === to) return
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, Math.max(0, now - start) / 900)
      spin.playbackRate = from + (to - from) * (1 - (1 - k) ** 2)
      if (k < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [on])
}

/** Arrossegar la funda: troba el forat més proper i desplaça el prestatge en tocar les vores.
 * A change of `turn` (song, phase or chosen slot) ends the drag: the sleeve being held may no longer be there. */
function useSleeveDrag(shelf: React.RefObject<HTMLOListElement | null>, enabled: boolean, turn: string, onDrop: (slot: number) => void) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const point = useRef<{ x: number; y: number } | null>(null)
  /** False until the finger moves: a tap on a sleeve near the edge must not scroll the shelf or place it. */
  const moved = useRef(false)
  const live = useRef<AbortController>(null)

  const nearest = () => {
    const box = shelf.current?.getBoundingClientRect()
    const p = point.current
    if (!box || !p || p.y < box.top - 70) return null
    let best: { slot: number; d: number } | null = null
    for (const el of shelf.current!.querySelectorAll<HTMLElement>('[data-slot]')) {
      const r = el.getBoundingClientRect()
      const d = Math.abs(p.x - (r.left + r.width / 2))
      if (!best || d < best.d) best = { slot: Number(el.dataset.slot), d }
    }
    return best?.slot ?? null
  }

  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    let frame = requestAnimationFrame(function tick() {
      const el = shelf.current
      if (el && point.current && moved.current) {
        const { x } = point.current
        if (nearest() !== null) el.scrollLeft += x < 60 ? -9 : x > innerWidth - 60 ? 9 : 0
        setHover(nearest())
      }
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [dragging])

  const stop = () => { live.current?.abort(); point.current = null; setDrag(null); setHover(null) }
  useEffect(() => stop, [turn])

  const handlers = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (!enabled || !e.isPrimary) return
      stop()
      e.currentTarget.setPointerCapture(e.pointerId)
      const id = e.pointerId
      const from = { x: e.clientX, y: e.clientY }
      moved.current = false
      const move = (at: { clientX: number; clientY: number }) => {
        point.current = { x: at.clientX, y: at.clientY }
        moved.current ||= Math.hypot(at.clientX - from.x, at.clientY - from.y) > 6
        setDrag(point.current)
      }
      move(e)
      // On window, not on the sleeve: the sleeve can be hidden or removed mid-drag and would miss the release.
      const { signal } = (live.current = new AbortController())
      const on = (type: 'pointermove' | 'pointerup' | 'pointercancel' | 'lostpointercapture', run: (e: PointerEvent) => void) =>
        window.addEventListener(type, (ev) => { if (ev.pointerId === id) run(ev) }, { signal })
      on('pointermove', move)
      on('pointerup', () => {
        const s = moved.current ? nearest() : null
        stop()
        if (s !== null) onDrop(s)
      })
      on('pointercancel', stop)
      on('lostpointercapture', stop)
      // A new first touch means the previous one ended, even if the browser never said so.
      window.addEventListener('pointerdown', (ev) => { if (ev.isPrimary) stop() }, { signal, capture: true })
    },
  }
  return { drag, hover, handlers }
}
