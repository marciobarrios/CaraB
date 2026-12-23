// A film about the interactions, for X. The top is the real game, up close; the bottom plots a value read live from it.
// Each shot has its own copy of the game and its own clock, so it can run slower or faster than the film.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/shrikhand'
import '../src/style.css'
import './x.css'
import { clamp, mix, out, seg, spring } from './kit'

const es = new URLSearchParams(location.search).get('lang') === 'es'
const say = (en: string, esp: string) => (es ? esp : en)
const num = (v: number, digits = 0) => { const s = (Object.is(Math.round(v * 10 ** digits), -0) ? 0 : v).toFixed(digits).replace('-', '−'); return es ? s.replace('.', ',') : s }

type Doc = Document
type Touch = { at: number; sel: string; aim?: [number, number]; hold?: number; path?: (k: number, doc: Doc) => { x: number; y: number } }
type Cam = { at: number; len?: number; sel: string; scale: number; dx?: number; dy?: number }
type Shot = {
  at: number; src: string; w: number; h: number; title: string; note: string
  touches: Touch[]; cams: Cam[]
  /** Seconds of game for each second of film. */
  time?: (s: number) => number; speed?: (s: number) => string | null
  /** One or more live values; the first that is highlighted goes in big. */
  probe: (doc: Doc) => number[]; range: [number, number]; show: (v: number[]) => string
  before?: (doc: Doc) => void
}
const $ = (doc: Doc, sel: string) => doc.querySelector(sel) as HTMLElement
const mid = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
const style = (doc: Doc, sel: string) => { const el = $(doc, sel); return el ? doc.defaultView!.getComputedStyle(el) : null }
const deg = (v?: string) => parseFloat(v ?? '') || 0
const game = './game.html?'
const slow = (from: number, k: number) => (s: number) => (s < from ? s : from + (s - from) * k)
const sleeveTo = (sel: string, lift = 70) => (k: number, doc: Doc) => { const a = mid($(doc, '.loose')), b = mid($(doc, sel)); return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, seg(k, 0, 0.45)) - Math.sin(k * Math.PI) * lift } }
const flipAngle = (doc: Doc) => {
  const m = style(doc, '.flip .front')?.transform.match(/matrix3d\((.*)\)/)?.[1].split(',').map(Number)
  return [m ? 180 - Math.abs((Math.atan2(-m[2], m[0]) * 180) / Math.PI) : $(doc, '.flip') ? 180 : 0]
}
const motor = (doc: Doc) => [doc.getAnimations().find((a) => (a.effect as KeyframeEffect).target === $(doc, '.vinyl'))?.playbackRate ?? 0]

const SHOTS: Shot[] = [
  { at: 0, src: game, w: 720, h: 900, title: say('A motor, not a toggle', 'Un motor, no un interruptor'), note: say('0.9 s to reach full speed, 0.9 s to coast to a stop', '0,9 s para coger velocidad y 0,9 s para pararse'),
    touches: [{ at: 0.6, sel: '.key-play' }, { at: 3, sel: '.key-play' }], cams: [{ at: 0, sel: '.deck', scale: 3.12, dy: -3 }, { at: 0.7, len: 3.8, sel: '.deck', scale: 2.98, dy: -3 }],
    probe: motor, range: [0, 1], show: ([v]) => `${num(v, 2)}×` },
  { at: 4.8, src: game, w: 720, h: 900, title: say('The arm is the progress bar', 'El brazo marca el progreso'), note: say('15° of travel across a 30-second clip', '15° de recorrido en un fragmento de 30 segundos'),
    before: (doc) => $(doc, '.key-play').click(), touches: [], time: (s) => s * 12, speed: () => '12×', cams: [{ at: 0, sel: '.arm', scale: 3.3, dx: -34, dy: 24 }, { at: 0, len: 2.4, sel: '.arm', scale: 3.7, dx: -44, dy: 34 }],
    probe: (doc) => [deg(style(doc, '.track')?.rotate)], range: [0, 15], show: ([v]) => `${num(v, 1)}°` },
  { at: 7.2, src: game, w: 720, h: 900, title: say('No need to aim', 'No hace falta apuntar'), note: say('The gap nearest to your finger opens up', 'Se abre el hueco más cercano al dedo'),
    touches: [{ at: 1.2, sel: '.loose', hold: 2.7, path: sleeveTo('[data-slot="3"]') }], cams: [{ at: 0, sel: '.shelf', scale: 1.5 }],
    probe: (doc) => [...doc.querySelectorAll('.gap')].map((g) => g.getBoundingClientRect().width), range: [30, 125], show: (v) => `${num(Math.max(...v))} px` },
  { at: 12, src: `${game}long`, w: 720, h: 900, title: say('The shelf comes to you', 'El estante viene a ti'), note: say('Hold near the edge and it scrolls by itself', 'Acércate al borde y se desplaza solo'),
    touches: [{ at: 0.4, sel: '.loose', hold: 2.65, path: (k, doc) => { const a = mid($(doc, '.loose')), b = mid($(doc, '.shelf')), go = seg(k, 0, 0.32), back = seg(k, 0.8, 0.18); return { x: mix(mix(a.x, 688, go), 560, back), y: mix(a.y, b.y, go) } } }], cams: [{ at: 0, sel: '.shelf', scale: 1.5 }],
    probe: (doc) => [$(doc, '.shelf').scrollLeft], range: [0, 900], show: ([v]) => `${num(v)} px` },
  { at: 15.6, src: `${game}slot=3&contest`, w: 720, h: 900, title: say('Flip for the answer', 'Dale la vuelta'), note: say('0.6 s, then the record drops into place', '0,6 s, y el disco cae en su sitio'),
    touches: [{ at: 0.6, sel: '.panel > .key-main' }], cams: [{ at: 0, sel: '.shelf', scale: 1.5 }],
    probe: flipAngle, range: [0, 180], show: ([v]) => `${num(v)}°` },
  { at: 17.4, src: `${game}slot=3&contest`, w: 720, h: 900, title: say('Same flip, slower', 'La misma vuelta, más despacio'), note: say('Two faces, one turn, eased at both ends', 'Dos caras, un giro, suave al salir y al llegar'),
    before: (doc) => $(doc, '.panel > .key-main').click(), touches: [], time: (s) => s * 0.2, speed: () => `${num(0.2, 1)}×`, cams: [{ at: 0, sel: '.flip', scale: 3.1, dx: 26 }, { at: 2.1, len: 1, sel: '.shelf', scale: 1.5 }],
    probe: flipAngle, range: [0, 180], show: ([v]) => `${num(v)}°` },
  { at: 21.6, src: `${game}slot=3`, w: 720, h: 900, title: say('Keys with weight', 'Teclas con peso'), note: say('5 px of travel, with a little bounce both ways', '5 px de recorrido, con un pequeño rebote'),
    touches: [{ at: 0.6, sel: '.moves .key-main', hold: 0.14 }, { at: 1.2, sel: '.moves .key-main', hold: 0.14 }, { at: 1.95, sel: '.moves .key-main', hold: 0.8 }], time: slow(1.8, 0.2), speed: (s) => (s > 1.8 ? `${num(0.2, 1)}×` : null),
    cams: [{ at: 0, sel: '.moves .key-main', scale: 4, dy: 24 }],
    probe: (doc) => [deg(style(doc, '.moves .key-main')?.translate.split(' ')[1])], range: [-1.5, 6.5], show: ([v]) => `${num(v, 1)} px` },
  { at: 25.2, src: `${game}view=home`, w: 720, h: 1500, title: say('Tap your face to change it', 'Toca tu cara para cambiarla'), note: say('It squashes under your finger and springs back', 'Se encoge bajo el dedo y vuelve de un salto'),
    touches: Array.from({ length: 6 }, (_, i) => ({ at: 0.4 + i * 0.3, sel: '.roster li:nth-child(2) .face', hold: 0.1, aim: [26, 26] as [number, number] })), cams: [{ at: 0, sel: '.roster li:nth-child(2) .face', scale: 4.2, dx: 62, dy: 24 }],
    probe: (doc) => [parseFloat(style(doc, '.roster li:nth-child(2) .face')!.scale) || 1], range: [0.88, 1.04], show: ([v]) => num(v, 2) },
  { at: 27.6, src: `${game}view=home`, w: 720, h: 1500, title: say('Chosen covers tilt', 'Lo elegido se tuerce'), note: say('Like a record someone pulled out of the crate', 'Como un disco que alguien ha sacado de la caja'),
    touches: [3, 5, 2, 6].map((n, i) => ({ at: 0.45 + i * 0.45, sel: `.theme:nth-child(${n})`, hold: 0.1, aim: [40, 0] as [number, number] })), cams: [{ at: 0, sel: '.theme:nth-child(5)', scale: 2.05, dy: -75 }, { at: 0, len: 2.4, sel: '.theme:nth-child(5)', scale: 1.9, dy: -75 }],
    probe: (doc) => [3, 5, 2, 6].map((n) => deg(style(doc, `.theme:nth-child(${n}) .print`)?.rotate)), range: [-2.3, 0.3], show: (v) => `${num(Math.min(...v), 1)}°` },
]
const END = 30
const STAGE = { w: 1080, h: 1000 }
const PLOT = { w: 702, h: 112 }
const PREROLL = 1

const view = (i: number) => (document.getElementById(`s${i}`) as HTMLIFrameElement).contentWindow as any
const lengths = SHOTS.map((s, i) => (SHOTS[i + 1]?.at ?? END) - s.at)

/* ---- state read from the game, once per frame ---- */
const samples: number[][][] = SHOTS.map(() => [])
const measured = new Map<Cam, { x: number; y: number }>()
const points = new Map<Touch, { x: number; y: number }>()
let hot = ''

function camera(shot: Shot, doc: Doc, s: number) {
  let v = [0, 0, 1]
  shot.cams.forEach((c, i) => {
    if (s < c.at) return
    if (!measured.has(c)) { const el = $(doc, c.sel); if (!el) return; const p = mid(el); measured.set(c, { x: p.x + (c.dx ?? 0), y: p.y + (c.dy ?? 0) }) }
    const p = measured.get(c)!, k = i ? seg(s, c.at, c.len ?? 0.001) : 1
    v = [mix(v[0], p.x, k), mix(v[1], p.y, k), mix(v[2], c.scale, k)]
  })
  // Never past the edges of the game: the picture always fills the stage.
  const [gx, gy, scale] = v
  const x = Math.min(0, Math.max(STAGE.w - shot.w * scale, STAGE.w / 2 - gx * scale))
  const y = Math.min(0, Math.max(STAGE.h - shot.h * scale, STAGE.h / 2 - gy * scale))
  return { x, y, scale }
}
const rest = (q: Touch, el: Element) => { const p = mid(el), [dx, dy] = q.aim ?? [0, 0]; return { x: p.x + dx, y: p.y + dy } }
function finger(shot: Shot, doc: Doc, s: number) {
  const i = shot.touches.findIndex((q) => s < q.at + (q.hold ?? 0.12) + 0.3)
  if (i < 0) return null
  const q = shot.touches[i], end = q.at + (q.hold ?? 0.12), prev = shot.touches[i - 1]
  const el = $(doc, q.sel)
  // Aim at where the element rests, not at where the press moves it.
  if (el && s < q.at) points.set(q, prev?.sel === q.sel ? points.get(prev)!   : rest(q, el))
  const p = points.get(q) ?? rest(q, el)
  let { x, y } = p
  if (q.path && s >= q.at) ({ x, y } = q.path(seg(s, q.at + 0.1, q.hold! - 0.25, (k) => k), doc))
  const near = prev && q.at - prev.at < 0.7
  if (s < q.at) {
    if (near) { const a = points.get(prev)!, k = seg(s, prev.at + (prev.hold ?? 0.12), q.at - prev.at - (prev.hold ?? 0.12) - 0.03); x = mix(a.x, x, k); y = mix(a.y, y, k) }
    else { const k = seg(s, q.at - 0.5, 0.44, out); if (!k) return null; x += (1 - k) * 60; y += (1 - k) * 90 }
  }
  const follow = shot.touches[i + 1] && shot.touches[i + 1].at - q.at < 0.7
  return { x, y, down: s >= q.at - 0.03 && s < end, alpha: (near ? 1 : clamp((s - q.at + 0.5) / 0.15)) * (follow ? 1 : clamp((end + 0.3 - s) / 0.15)), ripple: clamp((s - q.at) / 0.35), at: p, drag: !!q.path && s >= q.at && s < end }
}
function touch(shot: Shot, win: any, s: number, last: number) {
  const doc = win.document as Doc
  const fire = (el: Element, type: string, p: { x: number; y: number }) => el.dispatchEvent(new win.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, clientX: p.x, clientY: p.y, buttons: 1 }))
  for (const q of shot.touches) {
    const due = (at: number) => at > last + 1e-6 && at <= s + 1e-6
    const end = q.at + (q.hold ?? 0.12), el = $(doc, q.sel)
    if (!q.path) {
      if (due(q.at)) el.classList.add('is-active')
      // In the shot about keys only the press matters: a click would move the match on.
      if (due(end)) { el.classList.remove('is-active'); if (!q.sel.startsWith('.moves')) el.click() }
      continue
    }
    if (due(q.at)) fire(el, 'pointerdown', mid(el))
    else if (due(end)) fire(doc.body, 'pointerup', finger(shot, doc, s - 0.02)!)
    else if (s > q.at && s < end) fire(doc.body, 'pointermove', finger(shot, doc, s)!)
  }
}

/* ---- picture ---- */
const LINES = ['#ffb81c', '#f2432f', '#7cc8f2', '#ffb3cf', '#fff']
function Scope({ i, s }: { i: number; s: number }) {
  const shot = SHOTS[i], all = samples[i], now = all.at(-1) ?? [0]
  const X = (n: number) => (n / (lengths[i] * 60)) * PLOT.w
  const Y = (v: number) => PLOT.h * (1 - (v - shot.range[0]) / (shot.range[1] - shot.range[0]))
  return <div className="scope">
    <h1 style={{ transform: `translateY(${(1 - spring(s + 0.12, 0, 1.4)) * 24}px)` }}>{shot.title}</h1><p>{shot.note}</p>
    <div className="value">{shot.show(now)}</div>
    <svg width={PLOT.w} height={PLOT.h}>
      <path d={`M0 ${PLOT.h}H${PLOT.w}M0 0H${PLOT.w}`} stroke="#ffffff2e" strokeWidth="2" strokeDasharray="3 9" />
      {now.map((_, line) => line).reverse().map((line) => {
        const y = all.map((v) => Y(v[line] ?? v[0])), color = LINES[line % LINES.length]
        return <g key={line}><path d={'M' + y.map((v, n) => `${X(n).toFixed(1)} ${v.toFixed(1)}`).join('L')} fill="none" stroke={color} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /><circle cx={X(all.length - 1)} cy={y.at(-1)} r="11" fill={color} /></g>
      })}
    </svg>
  </div>
}
function Film({ t }: { t: number }) {
  const i = SHOTS.findLastIndex((x) => t >= x.at - 1e-6)
  const shot = SHOTS[i], s = t - shot.at
  const doc = started.has(i) ? (view(i).document as Doc) : null
  const cam = doc ? camera(shot, doc, s) : { x: 0, y: 0, scale: 1 }
  const f = doc && t < END ? finger(shot, doc, s) : null
  const at = (p: { x: number; y: number }) => ({ x: p.x * cam.scale + cam.x, y: p.y * cam.scale + cam.y })
  const p = f && at(f)
  const label = shot.speed?.(s)
  const gaps = f?.drag && i === 2 && doc ? [...doc.querySelectorAll('.gap')].map((g) => at(mid(g))) : []
  const near = p ? gaps.reduce((b, g, n) => (Math.abs(g.x - p.x) < Math.abs(gaps[b].x - p.x) ? n : b), 0) : 0
  return <>
    <div className="stage-x">
      {SHOTS.map((x, n) => <iframe key={n} id={`s${n}`} src={x.src} title={x.title} width={x.w} height={x.h} style={{ visibility: n === i ? 'visible' : 'hidden', transform: n === i ? `translate(${cam.x}px,${cam.y}px) scale(${cam.scale})` : undefined }} />)}
      {p && gaps.length > 0 && <svg className="lines" width={STAGE.w} height={STAGE.h} style={{ position: 'absolute', inset: 0 }}>
        {gaps.map((g, n) => <g key={n} opacity={n === near ? 1 : 0.55}><path d={`M${p.x} ${p.y}L${g.x} ${g.y}`} stroke={n === near ? '#ffb81c' : '#2a1245'} strokeWidth={n === near ? 9 : 4} strokeDasharray={n === near ? undefined : '4 12'} strokeLinecap="round" /><circle cx={g.x} cy={g.y} r={n === near ? 15 : 9} fill={n === near ? '#ffb81c' : '#2a1245'} /></g>)}
      </svg>}
      {f?.drag && i === 3 && <div style={{ position: 'absolute', right: 0, bottom: 0, width: 60 * cam.scale, height: $(doc!, '.shelf').getBoundingClientRect().height * cam.scale, background: f.x > shot.w - 60 ? 'repeating-linear-gradient(-45deg, #ffb81c 0 18px, #ffb81c99 18px 36px)' : '#ffb81c40' }} />}
      {f && p && <>
        {f.ripple > 0 && f.ripple < 1 && (() => { const c = at(f.at), r = 130 * f.ripple; return <div className="ring" style={{ left: c.x - r, top: c.y - r, width: 2 * r, height: 2 * r, opacity: 1 - f.ripple }} /> })()}
        <div className="finger" style={{ left: p.x, top: p.y, opacity: f.alpha, scale: f.down ? 0.8 : 1 }} />
      </>}
      {label && <div className="speed">{label}</div>}
    </div>
    <Scope i={i} s={s} />
    {t >= END - 1e-6 && <div className="last">
      <div className="big-record" style={{ transform: `scale(${mix(0.85, 1, spring(t, END - 0.08))})` }}><div className="grooves" style={{ rotate: `${t * 0.5}turn` }} /></div>
      <h1 style={{ transform: `rotate(-6deg) scale(${mix(1.7, 1, spring(t, END - 0.06))})` }}>Cara B</h1>
      <p style={{ top: 1010, font: '400 74px/1.08 var(--display)', opacity: seg(t, END + 0.3, 0.25), transform: `translateY(${(1 - spring(t, END + 0.3)) * 30}px)` }}>{say('A record game I’m building to play at home', 'Un juego de discos que hago para jugar en casa')}</p>
      <p style={{ top: 1224, font: "700 40px/1.2 'Bricolage Grotesque Variable', sans-serif", opacity: seg(t, END + 0.7, 0.25) }}>{say('React and CSS, no animation library', 'React y CSS, sin librerías de animación')}</p>
    </div>}
  </>
}

const started = new Set<number>()
const root = createRoot(document.getElementById('root')!)
const draw = (t: number) => flushSync(() => root.render(<Film t={t} />))
draw(0)
let last = -1
;(window as any).__cuts = [...SHOTS.map((s) => s.at), END]
;(window as any).__frame = async (t: number) => {
  const i = SHOTS.findLastIndex((x) => t >= x.at - 1e-6), shot = SHOTS[i], s = t - shot.at
  if (t < END - 1e-6) {
    const win = view(i), clock = shot.time ?? ((x: number) => x)
    if (!started.has(i)) {
      // Let the screen settle before the cut.
      for (let k = 0; k <= 10; k++) await win.__tick(k * PREROLL * 100)
      shot.before?.(win.document)
      started.add(i)
      last = -1
    }
    touch(shot, win, s, last)
    last = s
    await win.__tick((PREROLL + clock(s)) * 1000 + 0.01)
    samples[i].push(shot.probe(win.document))
    const slot = $(win.document, '.slot.hot')?.parentElement?.dataset.slot ?? ''
    if (slot !== hot) { hot = slot; if (slot) console.log(`film: gap ${slot} opens at ${t.toFixed(2)}`) }
  }
  draw(t)
}
