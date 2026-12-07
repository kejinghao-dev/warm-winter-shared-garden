const fs = require('fs')
const path = require('path')
let playwright
try {
  playwright = require('playwright')
} catch (error) {
  playwright = require('C:/Users/1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
}

const BASE = 'http://localhost:3000'
const ADMIN_KEY = 'bloom-admin-2026'
const OUT = path.resolve(__dirname, '..', '..', 'work')
fs.mkdirSync(OUT, { recursive: true })

async function main() {
  const batchResponse = await fetch(`${BASE}/api/admin/batches`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-admin-key': ADMIN_KEY },
    body: JSON.stringify({ count: 1, baseUrl: BASE })
  })
  const batchPayload = await batchResponse.json()
  if (!batchPayload.ok) throw new Error(JSON.stringify(batchPayload))
  const code = batchPayload.data.codes[0]

  const browser = await playwright.chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox']
  })
  const errors = []
  const contextA = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const pageA = await contextA.newPage()
  pageA.on('pageerror', (error) => errors.push(`A pageerror: ${error.message}`))
  pageA.on('console', (message) => { if (message.type() === 'error') errors.push(`A console: ${message.text()}`) })
  await pageA.goto(`${BASE}/c/${code.token}`, { waitUntil: 'networkidle' })
  await pageA.screenshot({ path: path.join(OUT, 'web-claim-a.png'), fullPage: true })
  await pageA.click('[data-category="flower"]')
  await pageA.fill('#nickname', '阿岚')
  await pageA.click('[data-action="activate"]')
  await pageA.waitForSelector('.waiting-card')
  await pageA.screenshot({ path: path.join(OUT, 'web-waiting-a.png'), fullPage: true })

  const contextB = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const pageB = await contextB.newPage()
  pageB.on('pageerror', (error) => errors.push(`B pageerror: ${error.message}`))
  pageB.on('console', (message) => { if (message.type() === 'error') errors.push(`B console: ${message.text()}`) })
  await pageB.goto(`${BASE}/c/${code.token}`, { waitUntil: 'networkidle' })
  await pageB.fill('#nickname', '小树')
  await pageB.click('[data-action="bind"]')
  await pageB.waitForSelector('.garden-hero')
  await pageB.screenshot({ path: path.join(OUT, 'web-garden-mystery.png'), fullPage: true })
  await pageB.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  await pageB.waitForSelector('.garden-card')
  await pageB.screenshot({ path: path.join(OUT, 'web-home.png'), fullPage: true })
  await pageB.goto(`${BASE}/c/${code.token}`, { waitUntil: 'networkidle' })

  await fetch(`${BASE}/api/admin/gardens/${code.token}/fast-forward`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-admin-key': ADMIN_KEY },
    body: JSON.stringify({ days: 8 })
  })
  await pageB.reload({ waitUntil: 'networkidle' })
  await pageB.waitForSelector('.certificate-card')
  await pageB.screenshot({ path: path.join(OUT, 'web-garden-revealed.png'), fullPage: true })
  await pageB.click('[data-action="certificate"]')
  await pageB.waitForSelector('.certificate-modal img')
  await pageB.screenshot({ path: path.join(OUT, 'web-certificate.png'), fullPage: true })

  await browser.close()
  console.log(JSON.stringify({ ok: errors.length === 0, token: code.token, errors, screenshots: OUT }, null, 2))
  if (errors.length) process.exitCode = 1
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
