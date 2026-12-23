// Genera src/songs.json a partir de data/songs.txt i dels resultats d'iTunes desats a data/cache.
// Ús: pnpm songs (abans, `node scripts/research.mjs itunes` per a les cançons noves).
import fs from 'node:fs'
const at = (p) => new URL(`../${p}`, import.meta.url)
const itunes = JSON.parse(fs.readFileSync(at('data/cache/itunes.json')))
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’`´]/g, '').replace(/&|\band\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()
const core = (s) => plain(s.replace(/[([].*$/, '').replace(/ - .*/, '')) || plain(s)
const OTHER = /\b(live|vivo|concierto|concert|mezcla|remixes|hippy|without rap|ice pop|alt radio|live|directe|directo|en vivo|remix|mix|karaoke|cover|tribute|version|versio|instrumental|demo|acoustic|acustic|acustica|unplugged|sped|slowed|edit|medley|rehearsal|orchestra|a cappella|symphonic|sinfonico|re recorded|rerecorded|homenaje|homenatge)\b/
const FINE = /\b(single version|album version|original version|7 version|7 mix|radio edit|single edit|remaster(ed)?( version)?)\b/g

const songs = [], missing = []
for (const line of fs.readFileSync(at('data/songs.txt'), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [theme, artist, title, year, forced] = line.split('|')
  const want = core(title), who = plain(artist)
  const hit = (itunes[`${artist}|${title}`] ?? [])
    .filter((r) => r.preview && (forced ? r.id === Number(forced) : plain(r.artist).includes(who) && (core(r.title) === want || plain(r.title).startsWith(plain(title)))))
    .map((r, i) => {
      const extra = plain(`${r.title.slice(title.length)} ${r.album ?? ''}`).replace(FINE, '')
      const bad = !forced && OTHER.test(extra) && !OTHER.test(plain(title))
      return { r, score: (bad ? 100 : 0) + (plain(r.title) === plain(title) ? 0 : 0.5) + Math.abs(Number(r.date.slice(0, 4)) - Number(year)) + i / 100 }
    })
    .sort((a, b) => a.score - b.score)[0]
  if (!hit || hit.score >= 100) { missing.push(`${theme}: ${artist} / ${title}${hit ? ` (només ${hit.r.title}, ${hit.r.album})` : ''}`); continue }
  songs.push({ id: hit.r.id, theme, artist, title, year: Number(year), preview: hit.r.preview, url: hit.r.url, cover: hit.r.cover })
}
fs.writeFileSync(at('src/songs.json'), `[\n${songs.map((s) => `  ${JSON.stringify(s)}`).join(',\n')}\n]\n`)
console.log(`${songs.length} cançons`)
if (missing.length) console.log(`Sense fragment (${missing.length}):\n  ${missing.join('\n  ')}`)
