// The image social networks show when someone shares the link (public/share.jpg).
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/shrikhand'
import '../src/style.css'
import './share.css'
import { Arm, Cover, Icon, Label } from '../src/art'
import { TEXT } from '../src/i18n'

// Generated covers only: the real ones belong to the record companies.
const RECORDS = [[1975, 11, 28], [1982, 40, 217], [1998, 30, 623], [2004, 5, 812], [2017, 24, 1000]]

createRoot(document.getElementById('root')!).render(<>
  <h1>Cara B</h1>
  <p className="tagline">{TEXT.es.tagline}</p>
  <div className="deck">
    <div className="platter"><div className="vinyl"><div className="grooves" /><Label /></div><span className="sheen" /><span className="spindle" /></div>
    <Arm down progress={0.4} />
    <span className="lamp lit" />
    <span className="key key-play latched"><Icon name="pause" /></span>
  </div>
  <div className="rack">
    {RECORDS.map(([year, seed, left]) => <div key={year} className="record-card" style={{ left }}><Cover seed={seed} /><b>{year}</b></div>)}
    <div className="space" style={{ left: 406, width: 200 }} />
  </div>
  <div className="sleeve blank" style={{ left: 408, top: 366 }}><span>B</span></div>
</>)
