// Contrasta data/songs.txt amb iTunes (previews), MusicBrainz i Wikidata (anys).
// Les fonts limiten el ritme (iTunes ≈20/min, MusicBrainz 1/s), per això va a poc a poc i desa el progrés.
// Ús: node scripts/research.mjs itunes | mb | wd
import fs from 'node:fs'
const mode = process.argv[2]
const out = new URL(`../data/cache/${mode}.json`, import.meta.url)
fs.mkdirSync(new URL('../data/cache/', import.meta.url), { recursive: true })
const cache = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {}
const songs = fs.readFileSync(new URL('../data/songs.txt', import.meta.url), 'utf8')
  .split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [, artist, title, , forced] = l.split('|'); return { artist, title, forced: Number(forced), key: `${artist}|${title}` } })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const get = async (url) => {
  for (let i = 0; i < 25; i++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'GenericMusicQuiz/0.1' }, signal: AbortSignal.timeout(15000) }); const body = r.ok && await r.json(); if (body && !body.error) return body; console.log(body ? body.error.code : r.status, 'retry') } catch (e) { console.log(e.message) }
    await sleep(2500)
  }
  throw new Error('no response ' + url)
}
const base = (t) => t.replace(/[¿?!¡]/g, '')
const itunesRows = ({ results }) => results.map((r) => ({ id: r.trackId, artist: r.artistName, title: r.trackName, album: r.collectionName, date: r.releaseDate, preview: r.previewUrl, url: r.trackViewUrl, cover: r.artworkUrl100?.replace('100x100bb', '600x600bb') ?? null }))
const sources = {
  itunes: { wait: 3100, run: async (s) => itunesRows(await get('https://itunes.apple.com/search?' + new URLSearchParams({ term: `${s.artist} ${base(s.title)}`, country: 'es', media: 'music', entity: 'song', limit: 25 }))) },
  mb: { wait: 1100, run: async (s) => { const q = (x) => '"' + x.replace(/["\\]/g, '') + '"'
    return (await get('https://musicbrainz.org/ws/2/recording?' + new URLSearchParams({ query: `recording:${q(s.title)} AND artist:${q(s.artist)} AND firstreleasedate:[1900 TO 2027]`, fmt: 'json', limit: 100 }))).recordings
      .map((r) => ({ title: r.title, date: r['first-release-date'], credit: r['artist-credit']?.map((a) => a.name).join(' & '), note: r.disambiguation })) } },
  wd: { wait: 2000, run: async (s) => {
    const api = 'https://www.wikidata.org/w/api.php?format=json&'
    const found = (await get(api + new URLSearchParams({ action: 'query', list: 'search', srlimit: 4, srsearch: `${base(s.title)} ${s.artist} haswbstatement:P175` }))).query.search
    if (!found.length) return []
    const { entities } = await get(api + new URLSearchParams({ action: 'wbgetentities', props: 'claims|labels|descriptions', languages: 'en|ca|es', ids: found.map((f) => f.title).join('|') }))
    return Object.values(entities).map((e) => ({ id: e.id, title: Object.values(e.labels)[0]?.value, about: e.descriptions.en?.value ?? Object.values(e.descriptions)[0]?.value, dates: (e.claims.P577 ?? []).map((c) => c.mainsnak.datavalue?.value.time.slice(1, 11)) }))
  } },
}
const { wait, run } = sources[mode]
for (const s of songs) {
  // Entries saved before covers existed are looked up again.
  const old = mode === 'itunes' && cache[s.key]?.some((r) => !('cover' in r))
  const found = old ? undefined : cache[s.key]
  const lacks = mode === 'itunes' && s.forced && !found?.some((r) => r.id === s.forced)
  if (found && !lacks) continue
  cache[s.key] = [...(lacks ? itunesRows(await get(`https://itunes.apple.com/lookup?id=${s.forced}&country=es`)) : []), ...(found ?? (await run(s)))]
  fs.writeFileSync(out, JSON.stringify(cache))
  await sleep(wait)
}
console.log('done', Object.keys(cache).length)
