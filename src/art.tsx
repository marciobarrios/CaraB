import { Avatar as DiceBear, Style } from '@dicebear/core/lite'
import jonna from '@dicebear/styles/jonna.json'
import jonnaKids from '@dicebear/styles/jonna-kids.json'
import lineFace from '@dicebear/styles/line-face.json'
import thumbs from '@dicebear/styles/thumbs.json'
import { useMemo, useState } from 'react'
import { song } from './songs'

const STYLES = [jonna, jonnaKids, thumbs, lineFace].map((d) => new Style(d as ConstructorParameters<typeof Style>[0]))

/** `look` recorre els estils i, quan s'acaben, torna a començar amb una altra cara. */
export function Avatar({ name, look, size = 56 }: { name: string; look: number; size?: number }) {
  const src = useMemo(() => {
    const round = Math.floor(look / STYLES.length)
    return new DiceBear(STYLES[look % STYLES.length], { seed: name.trim().toLowerCase() + (round ? `#${round}` : '') }).toDataUri()
  }, [name, look])
  return <img className="avatar" src={src} width={size} height={size} alt="" draggable={false} />
}

/** Pua de guitarra: la moneda del joc. */
export const Pick = ({ off = false }: { off?: boolean }) => (
  <svg className={off ? 'pick pick-off' : 'pick'} viewBox="0 0 24 26" aria-hidden="true">
    <path d="M12 1.5c5.5 0 10 1.6 10 5.2 0 5.6-5.2 17.8-10 17.8S2 12.3 2 6.7C2 3.1 6.5 1.5 12 1.5Z" />
  </svg>
)

export const Icon = ({ name }: { name: 'play' | 'pause' | 'plus' | 'cross' | 'check' }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {name === 'play' && <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.720l-12-7.5A1 1 0 0 0 7 4.5Z" />}
    {name === 'pause' && <path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z" />}
    {name === 'plus' && <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" />}
    {name === 'check' && <path d="m9.5 19.5-7-7L5.5 9.5l4 4 9-9 3 3z" />}
    {name === 'cross' && <path d="m6.5 4 5.5 5.5L17.5 4 20 6.5 14.5 12l5.5 5.5-2.5 2.5-5.5-5.5L6.5 20 4 17.5 9.5 12 4 6.5z" />}
  </svg>
)

/** Record label. The text is decorative and turns with the platter. */
export const Label = () => (
  <svg className="label" viewBox="0 0 100 100" aria-hidden="true">
    <circle className="paper" cx="50" cy="50" r="50" />
    <circle className="rule" cx="50" cy="50" r="46" /><circle className="rule" cx="50" cy="50" r="15" />
    <text className="side" x="49" y="31">B</text>
    <text x="18" y="52.5">45</text><text x="82" y="52.5">RPM</text>
    <path className="rule" d="M30 72h40M34 78h32M40 84h20" />
  </svg>
)

/** Tonearm: the base is fixed; `reach` brings it to the record and `track` moves it along with the song.
 * The box holds the whole swing plus its shadow: Safari clips a filtered SVG to its box, even with overflow visible. */
export const Arm = ({ down, progress }: { down: boolean; progress: number }) => (
  <svg className="arm" viewBox="0 0 160 220" aria-hidden="true">
    <g transform="translate(90 10)">
      <circle className="base" cx="30" cy="28" r="24" /><circle className="base-top" cx="30" cy="28" r="18" />
      <g className="reach" style={{ rotate: `${down ? 17 : 0}deg` }}>
        <g className="track" style={{ rotate: `${down ? progress * 15 : 0}deg` }}>
          <rect className="weight" x="21" y="-4" width="18" height="17" rx="3" /><path className="weight-line" d="M21 2h18M21 7h18" />
          <path className="tube" d="M30 12v134l-9 26" /><path className="tube-light" d="M29 12v134l-9 26" />
          <circle className="pivot" cx="30" cy="28" r="9" /><circle className="pivot-top" cx="30" cy="28" r="3.5" />
          <g transform="translate(21 170) rotate(19)"><path className="lift" d="M6 6h8" /><rect className="shell" x="-7" y="-5" width="14" height="28" rx="2.5" /><rect className="cartridge" x="-4.5" y="8" width="9" height="12" rx="1" /></g>
        </g>
      </g>
    </g>
  </svg>
)

// Portades geomètriques a dues tintes; el número de la cançó decideix tinta i motiu.
const INKS = [
  ['#f2432f', '#ffb81c'], ['#0b6b55', '#ffb3cf'], ['#ffb81c', '#2a1245'], ['#2f6fde', '#ffd9e6'],
  ['#2a1245', '#f2432f'], ['#ff7a45', '#2a1245'], ['#7cc8f2', '#f2432f'], ['#ffd9e6', '#0b6b55'],
]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const MOTIFS: ((ink: string, paper: string) => React.ReactNode)[] = [
  (a, b) => range(5).map((i) => <circle key={i} cx="50" cy="50" r={46 - i * 9} fill={i % 2 ? b : a} />),
  (a) => range(12).map((i) => <path key={i} d="M50 50 41-30h18z" fill={a} transform={`rotate(${i * 30} 50 50)`} />),
  (a) => range(5).map((i) => <path key={i} d={`M${-60 + i * 36} 100 ${40 + i * 36} 0h18L${-42 + i * 36} 100z`} fill={a} />),
  (a, b) => range(4).map((i) => <g key={i} transform={`translate(${(i % 2) * 50} ${i > 1 ? 50 : 0}) rotate(${i * 90} 25 25)`}><path d="M0 0h50A50 50 0 0 1 0 50z" fill={a} stroke={a} strokeWidth=".6" /><path d="M0 0h22A22 22 0 0 1 0 22z" fill={b} /></g>),
  (a) => range(16).map((i) => <circle key={i} cx={14 + (i % 4) * 24} cy={14 + Math.floor(i / 4) * 24} r={4 + ((i * 7) % 5) * 1.7} fill={a} />),
  (a) => range(4).map((i) => <path key={i} d={`M0 ${16 + i * 26}q12.5-20 25 0t25 0 25 0 25 0`} fill="none" stroke={a} strokeWidth="9" />),
  (a, b) => <><path d="M0 62h100v38H0z" fill={a} /><path d="M18 62a32 32 0 0 1 64 0z" fill={a} />{range(3).map((i) => <path key={i} d={`M0 ${70 + i * 10}h100v4H0z`} fill={b} />)}</>,
]

export function Cover({ seed }: { seed: number }) {
  const n = Math.imul(seed, 2654435761) >>> 0
  const [paper, ink] = INKS[n % INKS.length]
  return (
    <svg className="cover" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 0h100v100H0z" fill={paper} />
      {MOTIFS[(n >>> 8) % MOTIFS.length](ink, paper)}
    </svg>
  )
}

/** The record's real cover. The generated one stands in until it loads, or for good if it can't. */
export function Artwork({ id }: { id: number }) {
  const [ready, setReady] = useState(false)
  return (
    <>
      {!ready && <Cover seed={id} />}
      <img className="cover" src={song(id).cover} alt="" hidden={!ready} draggable={false} onLoad={() => setReady(true)} />
    </>
  )
}
