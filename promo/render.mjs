// Renders a film, frame by frame: node promo/render.mjs <out dir> [--film x] [--lang es] [--stills 1,2.5,…]
// Needs `pnpm exec vite --port 5199` running and Chromium (CHROME, by default /usr/bin/chromium).
import { mkdirSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'
const { values: opt, positionals: [dir] } = parseArgs({ allowPositionals: true, options: { film: { type: 'string', default: 'promo' }, lang: { type: 'string', default: 'en' }, stills: { type: 'string' } } })
const { page: file, fps, duration, height } = { promo: { page: 'index.html', fps: 30, duration: 44.4, height: 1920 }, x: { page: 'x.html', fps: 60, duration: 33.6, height: 1350 } }[opt.film]
const WORKERS = 8, total = Math.round(duration * fps)
mkdirSync(dir, { recursive: true })
const wanted = opt.stills ? new Set(opt.stills.split(',').map((s) => Math.round(s * fps))) : null
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/chromium' })

async function work(from, to) {
  const page = await browser.newPage({ viewport: { width: 1080, height } })
  page.on('pageerror', (e) => { console.error(e); process.exit(1) })
  page.on('console', (m) => { if (m.text().startsWith('film:')) console.log(m.text()) })
  await page.addInitScript({ path: new URL('./clock.js', import.meta.url).pathname })
  await page.goto(`http://127.0.0.1:5199/promo/${file}?lang=${opt.lang}`)
  for (const frame of page.frames().slice(1)) await frame.locator('main').waitFor({ state: 'attached' })
  await page.evaluate(() => Promise.all([document, ...[...document.querySelectorAll('iframe')].map((f) => f.contentDocument)].map((d) => d.fonts.ready)))
  const stop = wanted ? Math.max(-1, ...[...wanted].filter((n) => n < to)) + 1 : to
  // Shots that don't depend on earlier ones can start on their own.
  const cuts = await page.evaluate(() => window.__cuts ?? [0])
  const first = Math.max(...cuts.map((c) => Math.round(c * fps)).filter((n) => n <= from))
  for (let n = first; n < stop; n++) {
    await page.evaluate((t) => window.__frame(t), n / fps)
    if (n < from || (wanted && !wanted.has(n))) continue
    await page.screenshot({ path: `${dir}/${String(n).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 97 })
  }
  await page.close()
}
await Promise.all(Array.from({ length: WORKERS }, (_, i) => work(Math.round((total * i) / WORKERS), Math.round((total * (i + 1)) / WORKERS))))
await browser.close()
