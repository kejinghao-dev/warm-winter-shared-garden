const BASE = 'http://localhost:3000'
const ADMIN_KEY = 'bloom-admin-2026'

async function json(path, options = {}, token = '') {
  const headers = Object.assign({ 'content-type': 'application/json' }, options.headers || {})
  if (token) headers['x-bloom-token'] = token
  const response = await fetch(`${BASE}${path}`, Object.assign({}, options, { headers }))
  const payload = await response.json()
  if (!payload.ok) throw new Error(JSON.stringify(payload))
  return payload.data
}

async function main() {
  const a = await json('/api/session', { method: 'POST', body: '{}' })
  const tokens = []
  for (let i = 0; i < 2; i += 1) {
    const batch = await json('/api/admin/batches', {
      method: 'POST',
      headers: { 'x-admin-key': ADMIN_KEY },
      body: JSON.stringify({ count: 1, baseUrl: BASE })
    })
    const token = batch.codes[0].token
    await json(`/api/claims/${token}/activate`, {
      method: 'POST',
      body: JSON.stringify({ category: 'grass', nickname: '阿岚' })
    }, a.token)
    tokens.push(token)
  }
  const mine = await json('/api/me', {}, a.token)
  if (mine.gardens.length < 2) throw new Error('Expected multiple gardens')
  const recovered = await json('/api/recover', {
    method: 'POST',
    body: JSON.stringify({ recoveryCode: a.user.recoveryCode })
  })
  if (recovered.token !== a.token) throw new Error('Recovery token mismatch')
  console.log(JSON.stringify({ ok: true, gardens: mine.gardens.length, recoveryCode: a.user.recoveryCode }))
}

main().catch((error) => { console.error(error); process.exit(1) })
