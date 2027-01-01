// Renders public/share.jpg: node promo/share.mjs
// Needs `pnpm exec vite --port 5199 --host 127.0.0.1` running and Chromium (CHROME, by default /usr/bin/chromium).
import { chromium } from 'playwright-core'
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/chromium' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
await page.goto('http://127.0.0.1:5199/promo/share.html')
await page.locator('.deck').waitFor()
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(1000) // the arm's transition
await page.screenshot({ path: new URL('../public/share.jpg', import.meta.url).pathname, type: 'jpeg', quality: 88 })
await browser.close()
