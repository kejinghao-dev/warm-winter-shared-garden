const BASE = process.env.WEB_BASE || 'http://localhost:3000'
const ADMIN_KEY = process.env.ADMIN_KEY || 'bloom-admin-2026'

async function request(path, options = {}, token = '') {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {})
  if (token) headers['x-bloom-token'] = token
  const response = await fetch(`${BASE}${path}`, Object.assign({}, options, { headers }))
  let payload = null
  try { payload = await response.json() } catch (error) { /* text response */ }
  return { response, payload }
}

async function session() {
  session.sequence = (session.sequence || 0) + 1
  const nickname = `测${Date.now().toString(36).slice(-5)}${session.sequence}`
  const password = '246810'
  const { response, payload } = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nickname, password })
  })
  if (!response.ok) throw new Error(JSON.stringify(payload))
  const cookie = String(response.headers.get('set-cookie') || '').split(';')[0]
  if (!cookie) throw new Error('Session cookie missing')
  return { ...payload.data, cookie, nickname, password }
}

async function login(account) {
  const { response, payload } = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nickname: account.nickname, password: account.password })
  })
  if (!response.ok) throw new Error(JSON.stringify(payload))
  return payload.data
}

async function main() {
  const a = await session()
  const b = await session()
  const c = await session()
  const duplicateNickname = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nickname: a.nickname, password: '135790' })
  })
  if (duplicateNickname.response.status !== 409) throw new Error('Duplicate nickname should be rejected')
  const wrongPassword = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nickname: a.nickname, password: '000000' })
  })
  if (wrongPassword.response.status !== 401) throw new Error('Wrong password should be rejected')
  const adminLogin = await request('/api/admin/login', {
    method: 'POST',
    headers: { 'x-admin-key': ADMIN_KEY },
    body: '{}'
  })
  if (!adminLogin.response.ok) throw new Error(JSON.stringify(adminLogin.payload))
  const batch = await request('/api/admin/batches', {
    method: 'POST',
    headers: { 'x-admin-key': ADMIN_KEY },
    body: JSON.stringify({ count: 3, baseUrl: BASE })
  })
  if (!batch.response.ok) throw new Error(JSON.stringify(batch.payload))
  const code = batch.payload.data.codes[0]
  if (!code) throw new Error('No code generated')
  const claim = await request(`/api/claims/${code.token}`, {}, a.token)
  if (claim.payload.data.state !== 'unactivated') throw new Error('Expected unactivated')
  const activated = await request(`/api/claims/${code.token}/activate`, {
    method: 'POST',
    body: JSON.stringify({ category: 'flower', nickname: '阿岚' })
  }, a.token)
  if (!activated.response.ok) throw new Error(JSON.stringify(activated.payload))
  if (activated.payload.data.state !== 'waiting-owner') throw new Error('Expected waiting-owner')
  const cookieClaim = await request(`/api/claims/${code.token}`, {
    headers: { Cookie: a.cookie }
  })
  if (cookieClaim.payload.data.state !== 'waiting-owner') {
    throw new Error('Cookie should restore the same garden identity')
  }
  const waiting = await request(`/api/claims/${code.token}`, {}, b.token)
  if (waiting.payload.data.state !== 'waiting-choice') {
    throw new Error('Unknown scan should offer the adoption prompt')
  }
  const ownerLogin = await login(a)
  const ownerReturn = await request(`/api/claims/${code.token}`, {}, ownerLogin.token)
  if (ownerReturn.payload.data.state !== 'waiting-owner') {
    throw new Error('Explicit initiator entry should restore the owner view')
  }
  const participantChoice = await request(`/api/claims/${code.token}?participant=1`, {}, b.token)
  if (participantChoice.payload.data.state !== 'waiting-choice') {
    throw new Error('Expected explicit participant choice')
  }
  const bound = await request(`/api/claims/${code.token}/bind`, {
    method: 'POST',
    body: JSON.stringify({ nickname: '小树' })
  }, b.token)
  if (!bound.response.ok) throw new Error(JSON.stringify(bound.payload))
  if (bound.payload.data.state !== 'bound') throw new Error('Expected bound')
  if (bound.payload.data.plant !== null) throw new Error('Plant should be hidden')
  const returningOwner = await request(`/api/claims/${code.token}`, {
    headers: { Cookie: a.cookie }
  })
  if (returningOwner.payload.data.state !== 'bound') {
    throw new Error('Returning owner should enter the same bound garden')
  }
  const entryPage = await fetch(`${BASE}/enter/${encodeURIComponent(a.user.recoveryCode)}`)
  if (!entryPage.ok || !String(entryPage.headers.get('content-type')).includes('text/html')) {
    throw new Error('Personal entry page failed')
  }
  const recovered = await request('/api/recover', {
    method: 'POST',
    body: JSON.stringify({ recoveryCode: a.user.recoveryCode })
  })
  if (!recovered.response.ok || recovered.payload.data.user.id !== a.user.id) {
    throw new Error('Personal entry should recover the same identity')
  }
  const returningCard = await request(`/api/claims/${code.token}`, {}, c.token)
  if (returningCard.payload.data.state !== 'bound-choice') {
    throw new Error('Bound card should offer initiator and recovery choices')
  }
  const ownerAfterBind = await request(`/api/claims/${code.token}`, {}, ownerLogin.token)
  if (ownerAfterBind.payload.data.state !== 'bound') {
    throw new Error('Initiator should recover the bound garden')
  }

  for (const type of ['water', 'fertilizer', 'sun']) {
    const cared = await request(`/api/gardens/${code.token}/care`, {
      method: 'POST',
      body: JSON.stringify({ type })
    }, a.token)
    if (!cared.response.ok) throw new Error(JSON.stringify(cared.payload))
  }
  const partnerCared = await request(`/api/gardens/${code.token}/care`, {
    method: 'POST',
    body: JSON.stringify({ type: 'water' })
  }, b.token)
  if (!partnerCared.response.ok) throw new Error(JSON.stringify(partnerCared.payload))
  if (!partnerCared.payload.data.today.sync) throw new Error('Sync bonus expected')
  if (partnerCared.payload.data.energy !== 20) throw new Error('Expected 20 energy after four care actions')
  const duplicate = await request(`/api/gardens/${code.token}/care`, {
    method: 'POST',
    body: JSON.stringify({ type: 'water' })
  }, a.token)
  if (duplicate.response.status !== 409) throw new Error('Duplicate care should be rejected')

  const fastForward = await request(`/api/admin/gardens/${code.token}/fast-forward`, {
    method: 'POST',
    headers: { 'x-admin-key': ADMIN_KEY },
    body: JSON.stringify({ days: 8 })
  })
  if (!fastForward.response.ok) throw new Error(JSON.stringify(fastForward.payload))
  const revealed = await request(`/api/claims/${code.token}`, {}, a.token)
  const garden = revealed.payload.data
  if (garden.revealed) throw new Error('Plant must stay hidden below 80 energy')
  if (garden.plant) throw new Error('Plant should remain secret below 80 energy')
  if (garden.energyNeeded !== 60) throw new Error('Expected 60 energy still needed')

  const qr = await fetch(`${BASE}${code.qrUrl}`)
  if (!qr.ok || !String(qr.headers.get('content-type')).includes('svg')) throw new Error('QR SVG failed')
  const printPage = await fetch(`${BASE}/print/${batch.payload.data.batch.id}`)
  if (!printPage.ok) throw new Error('Print page failed')
  const home = await fetch(`${BASE}/`)
  if (!home.ok) throw new Error('Home page failed')

  console.log(JSON.stringify({
    ok: true,
    token: code.token,
    plantHidden: garden.plant === null,
    energy: garden.energy,
    energyNeeded: garden.energyNeeded,
    sync: garden.today.sync,
    qr: code.qrUrl,
    ownerReturnState: ownerAfterBind.payload.data.state
  }, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
