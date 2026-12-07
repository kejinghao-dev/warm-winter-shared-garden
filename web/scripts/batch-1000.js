const BASE = 'http://localhost:3000'
const ADMIN_KEY = 'bloom-admin-2026'

async function main() {
  const started = Date.now()
  const response = await fetch(`${BASE}/api/admin/batches`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-admin-key': ADMIN_KEY },
    body: JSON.stringify({ count: 1000, baseUrl: BASE })
  })
  const payload = await response.json()
  if (!payload.ok) throw new Error(JSON.stringify(payload))
  const elapsed = Date.now() - started
  const batch = payload.data.batch
  const print = await fetch(`${BASE}/print/${batch.id}`)
  const printBody = await print.text()
  console.log(JSON.stringify({
    ok: true,
    batch: batch.id,
    count: payload.data.total,
    generationMs: elapsed,
    printStatus: print.status,
    printBytes: Buffer.byteLength(printBody)
  }, null, 2))
}

main().catch((error) => { console.error(error); process.exit(1) })
