// Llista les cançons on alguna font dona un any diferent del nostre, per revisar-les a mà.
import fs from 'node:fs'
const at = (p) => new URL(`../${p}`, import.meta.url)
const load = (m) => (fs.existsSync(at(`data/cache/${m}.json`)) ? JSON.parse(fs.readFileSync(at(`data/cache/${m}.json`))) : {})
const [mb, wd, it] = ['mb', 'wd', 'itunes'].map(load)
const plain = (s = '') => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
const core = (s) => plain(s.replace(/[([].*$/, '')) || plain(s)
let ok = 0
for (const line of fs.readFileSync(at('data/songs.txt'), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [theme, artist, title, year] = line.split('|'), key = `${artist}|${title}`
  const min = (list) => list.map(Number).filter((y) => y > 1900).sort((a, b) => a - b)[0]
  const m = min((mb[key] ?? []).filter((r) => core(r.title) === core(title)).map((r) => r.date.slice(0, 4)))
  const w = min((wd[key] ?? []).filter((r) => core(r.title ?? '') === core(title)).flatMap((r) => r.dates.map((d) => d?.slice(0, 4))))
  const i = min((it[key] ?? []).filter((r) => plain(r.artist).includes(plain(artist)) && core(r.title) === core(title)).map((r) => r.date.slice(0, 4)))
  const first = Math.min(...[m, w, i].filter(Boolean))
  if (first === Number(year)) ok++
  else console.log(`${year}  mb ${m ?? '-'}  wd ${w ?? '-'}  it ${i ?? '-'}  ${theme}: ${artist} / ${title}`)
}
console.log(`${ok} coincideixen amb la data més antiga de les fonts`)
