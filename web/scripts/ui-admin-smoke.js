const fs = require('fs')
const path = require('path')
let playwright
try { playwright = require('playwright') } catch (error) {
  playwright = require('C:/Users/1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
}

const BASE = 'http://localhost:3000'
const OUT = path.resolve(__dirname, '..', '..', 'work')
fs.mkdirSync(OUT, { recursive: true })

async function main() {
  const browser = await playwright.chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox']
  })
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 })
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' })
  await page.fill('#admin-key', 'bloom-admin-2026')
  await page.click('[data-action="login"]')
  await page.waitForSelector('#admin-stats')
  await page.screenshot({ path: path.join(OUT, 'web-admin.png'), fullPage: true })
  await page.fill('#batch-count', '12')
  await page.fill('#batch-base-url', BASE)
  await page.click('[data-action="create-batch"]')
  await page.waitForFunction(() => document.getElementById('codes-title') && document.getElementById('codes-title').textContent.includes('12'))
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(OUT, 'web-admin-batch.png'), fullPage: true })
  console.log(JSON.stringify({ ok: true, title: await page.locator('#codes-title').innerText() }))
  await browser.close()
}

main().catch((error) => { console.error(error); process.exit(1) })
