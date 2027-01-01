// The promo film. Every frame is a pure function of `t`, plus the real game running in two frames on the same clock.
import { type CSSProperties, type ReactNode, useRef } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/shrikhand'
import '../src/style.css'
import './film.css'
import { Avatar, Cover, Label, Pick } from '../src/art'
import { TEXT } from '../src/i18n'
import { SONGS, THEMES } from '../src/songs'
import { CAST, type Id } from './cast'
import C from './cues.json'
import { clamp, inOut, mix, out, seg, spring } from './kit'

/* ---- time ---- */
/** Beat pulse: 1 on the beat, fading before the next one. */
const pulse = (t: number) => Math.exp(-7 * ((t % C.beat) / C.beat))
const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

/* ---- pieces ---- */
const Words = ({ text, t, at, gap = 0.07, className = 'big', style }: { text: string; t: number; at: number; gap?: number; className?: string; style?: CSSProperties }) => (
  <div className={className} style={style}>
    {text.split(' ').map((w, i, all) => {
      const k = spring(t, at + i * gap)
      return <span key={i}><span className="w" style={{ opacity: clamp(k * 3), transform: `translateY(${(1 - k) * 60}px) rotate(${(1 - k) * (i % 2 ? 9 : -9)}deg) scale(${mix(0.6, 1, k)})` }}>{w}</span>{i < all.length - 1 && ' '}</span>
    })}
  </div>
)
const Record = ({ size, x, y, turn, label }: { size: number; x: number; y: number; turn: number; label?: boolean }) => (
  <div className="record" style={{ width: size, height: size, left: x - size / 2, top: y - size / 2 }}>
    <div className="big-record" style={{ position: 'absolute', inset: 0, width: size, height: size }}>
      <div className="grooves" style={{ animation: 'none', rotate: `${turn}turn` }} />{label && <div style={{ position: 'absolute', inset: 0, zIndex: 3, rotate: `${turn}turn` }}><Label /></div>}
    </div>
  </div>
)
const face = (id: Id) => CAST.find((c) => c.id === id)!
const Talk = ({ id, text, t, at, x, y, size = 190, side = 'r', tilt = 0 }: { id: Id; text: string; t: number; at: number; x: number; y: number; size?: number; side?: 'r' | 'l'; tilt?: number }) => {
  const k = spring(t, at), b = spring(t, at + 0.12)
  if (!k) return null
  const pic = <div style={{ flex: 'none', transform: `scale(${k}) rotate(${(1 - k) * 40 + Math.sin(t * 5 + at) * 3}deg)` }}><Avatar name={face(id).name} look={face(id).look} size={size} /></div>
  const bubble = <div className={`bubble ${side}`} style={{ margin: side === 'r' ? '0 0 0 46px' : '0 46px 0 0', transformOrigin: side === 'r' ? '0 50%' : '100% 50%', transform: `scale(${b}) rotate(${tilt}deg)` }}>{text}</div>
  return <div className="talk" style={{ [side === 'r' ? 'left' : 'right']: x, top: y }}>{side === 'r' ? <>{pic}{bubble}</> : <>{bubble}{pic}</>}</div>
}
const Caption = ({ n, text, t, at, until }: { n?: number; text: string; t: number; at: number; until: number }) => {
  if (t < at || t >= until) return null
  const k = spring(t, at)
  return <div className="caption">{n && <div className="badge" style={{ transform: `scale(${k}) rotate(${(1 - k) * -120}deg)` }}>{n}</div>}<Words text={text} t={t} at={at + 0.05} /></div>
}
const COLORS = ['#f2432f', '#ffb81c', '#7a45c4', '#0b6b55', '#fff', '#7cc8f2']
const Confetti = ({ t, at, x, y, n = 90, power = 1 }: { t: number; at: number; x: number; y: number; n?: number; power?: number }) => {
  const s = t - at
  if (s < 0 || s > 3.2) return null
  return <>{Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (rand(i) - 0.5) * 2.6, v = (900 + rand(i + 500) * 1500) * power, drag = (1 - Math.exp(-1.6 * s)) / 1.6
    const px = x + Math.cos(a) * v * drag, py = y + Math.sin(a) * v * drag + 620 * s * s
    return <div key={i} className="at" style={{ transform: `translate(${px}px,${py}px) rotate(${rand(i + 9) * 360 + s * 500 * (rand(i + 3) - 0.5)}deg) scaleX(${Math.cos(s * 7 + i)})` }}>
      {i % 3 ? <div style={{ width: 26, height: 18, background: COLORS[i % 6], borderRadius: 4 }} /> : <div style={{ fontSize: 40, color: COLORS[i % 6] }}><Pick /></div>}
    </div>
  })}</>
}
const Rays = ({ t, color }: { t: number; color: string }) => (
  <div style={{ position: 'absolute', left: -600, top: -180, width: 2280, height: 2280, rotate: `${t * 14}deg`, background: `repeating-conic-gradient(${color} 0 10deg, transparent 10deg 20deg)` }} />
)
/** A scene that opens like a record growing from a point. */
const Wipe = ({ t, at, x = 540, y = 960, bg, children }: { t: number; at: number; x?: number; y?: number; bg: string; children: ReactNode }) => {
  const k = seg(t, at - 0.2, 0.42)
  if (!k) return null
  return <>
    {k < 1 && <div style={{ position: 'absolute', inset: 0, background: 'var(--tinta)', clipPath: `circle(${k * 2350 + 60 * Math.sin(k * 3.14)}px at ${x}px ${y}px)` }} />}
    <div className="scene" style={{ background: bg, clipPath: k < 1 ? `circle(${k * 2250}px at ${x}px ${y}px)` : undefined }}>{children}</div>
  </>
}

/* ---- the tablet and its finger ---- */
type Touch = { at: number; sel: string; hold?: number }
const TOUCHES: Touch[] = [
  { at: C.play, sel: '.key-play' },
  { at: C.grab, sel: '.loose', hold: C.drop - C.grab },
  { at: C.confirm, sel: '.moves .key-main' },
  { at: C.caller, sel: '.callers button:nth-of-type(1)' },
  { at: C.gap, sel: '.gap[data-slot="3"] button' },
  { at: C.flip, sel: '.panel > .key-main' },
]
const DROP = '.gap[data-slot="4"]'
const found: Record<string, { x: number; y: number }> = {}
const frame = (id: string) => document.getElementById(id) as HTMLIFrameElement
function where(i: number, sel = TOUCHES[i].sel) {
  const r = frame('game')?.contentDocument?.querySelector(sel)?.getBoundingClientRect()
  if (r?.width) found[i + sel] = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  return found[i + sel] ?? { x: 310, y: 900 }
}
function finger(t: number) {
  const i = TOUCHES.findIndex((q) => t < q.at + (q.hold ?? 0) + 0.35)
  if (i < 0) return null
  const q = TOUCHES[i], come = 0.55
  if (t < q.at - come) return null
  const held = q.hold && t > q.at
  const p = t <= q.at || q.hold ? where(i) : found[i + q.sel]
  let x = p.x, y = p.y
  if (held) {
    const to = where(i, DROP), k = seg(t, q.at + 0.15, q.hold! - 0.3)
    x = mix(p.x, to.x, k); y = mix(p.y, to.y - 10, k) - Math.sin(k * Math.PI) * 90
  } else {
    const k = seg(t, q.at - come, come - 0.06, out)
    x += (1 - k) * 90; y += (1 - k) * 170
  }
  const end = q.at + (q.hold ?? 0)
  const down = t >= q.at - 0.04 && t < end + 0.08
  return { x, y, down, alpha: clamp((t - q.at + come) / 0.15) * clamp((end + 0.35 - t) / 0.15), ripple: t >= q.at ? clamp((t - q.at) / 0.35) : 0 }
}
/** Sends the finger to the real game as pointer events. */
let last = -1
function touch(t: number) {
  const win = frame('game').contentWindow!, doc = win.document
  const fire = (el: Element, type: string, x: number, y: number) => el.dispatchEvent(new (win as any).PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, clientX: x, clientY: y, buttons: 1 }))
  TOUCHES.forEach((q, i) => {
    const due = (at: number) => at > last + 1e-6 && at <= t + 1e-6
    const el = doc.querySelector(q.sel) as HTMLElement
    if (!q.hold) { if (due(q.at)) { if (!el) throw new Error(`Nothing to touch: ${q.sel}`); el.click() } return }
    const f = finger(t)
    if (due(q.at)) { const p = where(i); fire(el, 'pointerdown', p.x, p.y) }
    else if (due(q.at + q.hold)) fire(doc.body, 'pointerup', f!.x, f!.y)
    else if (t > q.at && t < q.at + q.hold) fire(doc.body, 'pointermove', f!.x, f!.y)
  })
  last = t
}

const W = 688, S = 1.36
/** Camera on the tablet: scale and the tablet point (in game pixels) that sits at a screen point. */
type Shot = [at: number, len: number, scale: number, gx: number, gy: number, sx: number, sy: number]
const WIDE = [S, 320, 470, 540, 1200] as const
const SHOTS: Shot[] = [
  [0, 0.1, ...WIDE],
  [C.play + 0.15, 0.8, 2.1, 340, 250, 540, 955],
  [C.place - 0.35, 0.6, ...WIDE],
  [C.doubt, 0.5, ...WIDE],
  [C.turn + 0.1, 0.8, 1.55, 320, 560, 540, 1225],
  [C.result + 0.35, 0.7, 1.55, 320, 530, 540, 1225],
]
function camera(t: number) {
  let v = SHOTS[0].slice(2) as number[]
  for (const [at, len, ...to] of SHOTS.slice(1)) { const k = seg(t, at, len); v = v.map((a, i) => mix(a, to[i], k)) }
  return v
}
const Tablet = ({ id, src, scale, x, y, rot = 0, children }: { id: string; src: string; scale: number; x: number; y: number; rot?: number; children?: ReactNode }) => (
  <div className="tablet" style={{ transform: `translate(${x}px,${y}px) scale(${scale}) rotate(${rot}deg)` }}>
    <iframe id={id} src={src} title={id} /><div style={{ position: 'absolute', left: 24, top: 24 }}>{children}</div>
  </div>
)
const Note = ({ t, i }: { t: number; i: number }) => {
  const s = t - C.play - 0.3 - i * 0.3
  if (s < 0 || s > 1.7 || t > C.place) return null
  const x = 540 + (i % 2 ? 1 : -1) * (180 + rand(i) * 230) + Math.sin(s * 5 + i) * 30
  return <svg className="at" viewBox="0 0 40 60" width="110" style={{ transform: `translate(${x - 55}px,${950 - s * 380}px) rotate(${Math.sin(s * 4 + i) * 16}deg) scale(${spring(s, 0)})`, opacity: clamp((1.7 - s) * 3), fill: ['#fff', '#ffb81c', '#2a1245'][i % 3] }}><path d="M14 4 37 0v43a9 8 0 1 1-5-7V14l-13 2v33a9 8 0 1 1-5-7z" /></svg>
}

/* ---- the film ---- */
function Film({ t }: { t: number }) {
  const [scale, gx, gy, sx, sy] = camera(t)
  const enter = 1 - spring(t, C.listen + 0.1, 0.75)
  const f = finger(t)
  const count = useRef(SONGS.length).current
  const kick = t > C.title && t < C.listen ? pulse(t) : 0
  const shake = (at: number) => { const s = t - at; return s > 0 && s < 0.5 ? Math.sin(s * 90) * 22 * (1 - s * 2) : 0 }
  return <>
    {/* 3–6. A turn, on the real game. It stays mounted, so it's always the same match. */}
    <div className="scene" style={{ background: 'var(--rosa)' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'var(--mostassa)', clipPath: `circle(${seg(t, C.result, 0.5) * 2200}px at 540px 1000px)` }} />
      <div style={{ position: 'absolute', inset: 0, maskImage: 'linear-gradient(transparent 440px, #000 510px)' }}>
      <Tablet id="game" src="./game.html" scale={scale} x={sx - (gx + 24) * scale + shake(C.result)} y={sy - (gy + 24) * scale + enter * 1700}>
        {f && <>
          {f.ripple > 0 && f.ripple < 1 && <div className="ring" style={{ left: f.x - 80 * f.ripple, top: f.y - 80 * f.ripple, width: 160 * f.ripple, height: 160 * f.ripple, opacity: 1 - f.ripple }} />}
          <div className="finger" style={{ left: f.x, top: f.y, opacity: f.alpha, scale: f.down ? 0.8 : 1 }} />
        </>}
      </Tablet>
      </div>
      {Array.from({ length: 9 }, (_, i) => <Note key={i} t={t} i={i} />)}
      <Caption n={1} text="Escucha la canción" t={t} at={C.listen + 0.1} until={C.place} />
      {t < C.place && <Talk id="lola" text={'¡Sin Shazam,\nPapá!'} t={t} at={10.2} x={90} y={1590} size={210} tilt={-3} />}
      <Caption n={2} text="Ponla en su año" t={t} at={C.place} until={C.doubt} />
      {t < C.doubt && <Talk id="papa" text={'Esto es de\nanteayer, fijo.'} t={t} at={C.drop + 0.2} x={90} y={720} size={210} tilt={2} />}
      <Caption n={3} text="¿Crees que se equivoca?" t={t} at={C.doubt} until={C.shout + 0.2} />
      <Caption n={3} text="Apuesta una púa por otro hueco" t={t} at={C.bet} until={C.turn} />
      <Caption n={4} text="Y gira la funda…" t={t} at={C.turn} until={C.result} />
      <Caption text="¡Abuela le roba el disco!" t={t} at={C.result + 0.35} until={C.picks + 1} />
      <Talk id="abuela" text={'Esta la perreé yo.'} t={t} at={C.sticker} x={70} y={1560} size={250} tilt={-3} />
      <Confetti t={t} at={C.result + 0.1} x={540} y={1150} />
    </div>

    {/* 1. The question */}
    {t < C.title + 0.3 && <div className="scene" style={{ background: 'var(--rosa)' }}>
      <Record size={1500 + pulse(t) * 14} x={540} y={1930 - seg(t, 0, 0.9, out) * 90} turn={t * 0.32} label />
      <Words text="¿De qué año es esta canción?" t={t + 0.6} at={0} gap={0.05} style={{ position: 'absolute', left: 60, right: 60, top: 130, fontSize: 148, textAlign: 'center' }} />
      <Talk id="papa" text="¡Del 85!" t={t} at={C.faces[0]} x={90} y={690} tilt={-3} />
      <Talk id="lola" text="¡Del año pasado!" t={t} at={C.faces[1]} x={80} y={950} side="l" tilt={2} />
      <Talk id="leo" text="¿Qué es un disco?" t={t} at={C.faces[2]} x={110} y={1210} tilt={-2} />
      <Talk id="abuela" text="Yo la bailé." t={t} at={C.faces[3]} x={90} y={1480} size={260} side="l" tilt={3} />
    </div>}

    {/* 2. Title */}
    {t < C.listen + 0.7 && <div className="scene" style={{ background: 'transparent', transform: `translateY(${-seg(t, C.listen, 0.5) * 2100}px)` }}>
      <Wipe t={t} at={C.title} y={1500} bg="var(--tomaquet)">
        <Rays t={t} color="#ffffff14" />
        <Record size={960 * (spring(t, C.title - 0.05) + kick * 0.03)} x={540} y={820} turn={t * 0.4} />
        <div className="big" style={{ position: 'absolute', left: 0, right: 0, top: 660, textAlign: 'center', color: '#fff', fontSize: 300, whiteSpace: 'nowrap', textShadow: '0 14px 0 var(--tinta)', transform: `rotate(-6deg) scale(${mix(2.6, 1, spring(t, C.title + 0.1)) + kick * 0.03})`, opacity: clamp((t - C.title - 0.08) * 12) }}>Cara B</div>
        <Words text="El juego de música para picarse en familia" t={t} at={C.title + 0.6} style={{ position: 'absolute', left: 90, right: 90, top: 1400, textAlign: 'center', color: '#fff', fontSize: 96 }} />
      </Wipe>
    </div>}

    {/* The shout */}
    {t > C.shout - 0.3 && t < C.bet + 0.5 && <div className="scene" style={{ background: 'transparent', transform: `translateY(${seg(t, C.bet - 0.1, 0.45) * 2100}px)` }}>
      <Wipe t={t} at={C.shout} x={330} y={1010} bg="var(--uva)">
        <Rays t={t * 3} color="#ffffff1c" />
        <div style={{ position: 'absolute', left: 240 + shake(C.shout + 0.1), top: 860, scale: `${spring(t, C.shout) + pulse(t) * 0.05}` }}><Avatar name={face('abuela').name} look={face('abuela').look} size={600} /></div>
        <div className="big" style={{ position: 'absolute', left: -60, right: -60, top: 400, textAlign: 'center', color: 'var(--mostassa)', fontSize: 246, whiteSpace: 'nowrap', textShadow: '0 16px 0 var(--tinta)', transform: `translateX(${shake(C.shout + 0.15)}px) rotate(-7deg) scale(${mix(0.2, 0.9, spring(t, C.shout + 0.05)) + pulse(t) * 0.05})` }}>¡Cara B!</div>
      </Wipe>
    </div>}

    {/* 7. Picks */}
    {t < C.themes + 0.4 && <Wipe t={t} at={C.picks} bg="var(--mostassa)">
      <Words text="Las púas son la moneda" t={t} at={C.picks + 0.05} style={{ position: 'absolute', left: 40, right: 40, top: 200, textAlign: 'center', fontSize: 132 }} />
      {([['+1', 'si dices el título y el artista'], ['−1', 'y saltas la canción'], ['−1', 'y gritas «¡Cara B!»'], ['−3', 'y compras un disco']] as const).map(([n, text], i) => {
        const k = spring(t, C.picks + 0.6 + i * 0.6)
        return <div key={text} className="rule-row" style={{ top: 590 + i * 292, transform: `translateX(${(1 - k) * (i % 2 ? 1100 : -1100)}px) rotate(${(i % 2 ? 1 : -1) * 1.2}deg)` }}>
          <div className="n" style={{ color: i ? 'var(--tinta)' : 'var(--ampolla)' }}>{n}<span style={{ rotate: `${Math.sin(t * 6 + i) * 12}deg` }}><Pick /></span></div><div className="sub">{text}</div>
        </div>
      })}
    </Wipe>}

    {/* 8. Themes */}
    {t < C.win + 0.4 && <Wipe t={t} at={C.themes} bg="var(--ampolla)">
      <div className="big" style={{ position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', color: 'var(--mostassa)', fontSize: 138, whiteSpace: 'nowrap' }}>{Math.round(count * seg(t, C.themes, 1, out))} canciones</div>
      <Words text="para todas las edades" t={t} at={C.themes + 0.35} style={{ position: 'absolute', left: 0, right: 0, top: 345, textAlign: 'center', color: '#fff', fontSize: 84 }} />
      {THEMES.map((id, i) => {
        const k = spring(t, C.themes + 0.45 + i * 0.075)
        return <div key={id} className="tile" style={{ left: 66 + (i % 3) * 328, top: 520 + Math.floor(i / 3) * 270, transform: `scale(${k}) rotate(${(1 - k) * 60 + (i % 2 ? 2 : -2) * (1 + pulse(t))}deg)` }}><Cover seed={[11, 5, 27, 3, 40, 18, 36, 1, 30, 24, 43, 26, 8, 14, 21][i]} />{TEXT.es.themes[id]}</div>
      })}
    </Wipe>}

    {/* 9. The winner, on the real final screen */}
    <div style={{ visibility: t > C.win - 0.2 && t < C.end + 0.4 ? 'visible' : 'hidden' }}>
      <div className="scene" style={{ background: 'var(--uva)', clipPath: `circle(${seg(t, C.win - 0.2, 0.42) * 2250}px at 540px 960px)` }}>
        <Rays t={t} color="#ffffff12" />
        <Tablet id="over" src="./game.html?view=over" scale={S} x={540 - (W / 2) * S} y={mix(2000, 510, spring(t, C.win, 0.8))} />
        <div style={{ color: '#fff' }}><Words text="Gana quien llegue a 7 discos" t={t} at={C.win + 0.05} style={{ position: 'absolute', left: 50, right: 50, top: 170, textAlign: 'center', fontSize: 108 }} /></div>
        <Confetti t={t} at={C.win + 0.6} x={200} y={1100} n={70} power={1.1} /><Confetti t={t} at={C.win + 0.9} x={880} y={1100} n={70} power={1.1} /><Confetti t={t} at={C.win + 1.8} x={540} y={1000} n={80} power={1.2} />
      </div>
    </div>

    {/* 10. Goodbye */}
    <Wipe t={t} at={C.end} bg="var(--rosa)">
      <Record size={900 * (spring(t, C.end) + (t < C.duration - 2.4 ? pulse(t) * 0.02 : 0))} x={540} y={620} turn={t * 0.4} />
      <div className="big" style={{ position: 'absolute', left: 0, right: 0, top: 465, textAlign: 'center', color: '#fff', fontSize: 290, whiteSpace: 'nowrap', textShadow: '0 14px 0 var(--tomaquet)', transform: `rotate(-6deg) scale(${mix(2.2, 1, spring(t, C.end + 0.1))})`, opacity: clamp((t - C.end) * 10) }}>Cara B</div>
      <Words text="Solo hace falta una tablet o un móvil" t={t} at={C.end + 0.6} style={{ position: 'absolute', left: 80, right: 80, top: 1120, textAlign: 'center', fontSize: 92 }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1370, display: 'flex', justifyContent: 'center', transform: `scale(${spring(t, C.end + 1.2)})` }}><div className="url">carab.marciobarrios.com</div></div>
      {(['papa', 'lola', 'leo'] as const).map((id, i) => { const k = spring(t, C.end + 1.7 + i * 0.12); return <div key={id} style={{ position: 'absolute', left: 50 + i * 105, top: 1620 + (1 - k) * 500 - Math.abs(Math.sin((t * Math.PI) / C.beat / 2 + i)) * 26, zIndex: 3 - i }}><Avatar name={face(id).name} look={face(id).look} size={150} /></div> })}
      <Talk id="abuela" text="¿Jugamos?" t={t} at={C.end + 2.4} x={45} y={1590} size={200} side="l" tilt={3} />
    </Wipe>
  </>
}

const root = createRoot(document.getElementById('root')!)
const draw = (t: number) => flushSync(() => root.render(<Film t={t} />))
draw(0)
/** Called once per frame, in order: the match depends on everything that was touched before. */
;(window as any).__frame = async (t: number) => {
  const tick = (id: string, ms: number) => (frame(id).contentWindow as any).__tick(ms)
  touch(t)
  await tick('game', t * 1000)
  if (t >= C.win) await tick('over', (t - C.win) * 1000)
  draw(t)
}
