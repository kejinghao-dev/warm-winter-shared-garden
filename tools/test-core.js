const assert = require('assert')
const {
  DAY_MS,
  TASKS,
  dayKey,
  dayState,
  newGarden,
  choosePlant,
  applyCare,
  publicGarden,
  normalizeNickname,
  validateCode,
  isMember
} = require('../cloudfunctions/garden/core')

function member(openid, role) {
  return { openid, role, joinedAtMs: 1 }
}

function pairedGarden(now) {
  const garden = newGarden('ABCD2345', 'B1', now, 'sunflower', 'flower')
  garden.members = [member('user-a', 'creator'), member('user-b', 'partner')]
  garden.status = 'paired'
  garden.activatedAtMs = now
  garden.pairedAtMs = now
  garden.boundAtMs = now
  garden.revealAtMs = now + DAY_MS * 3
  return garden
}

assert.strictEqual(dayKey(Date.parse('2026-10-17T15:59:00Z')), '2026-10-17')
assert.strictEqual(dayKey(Date.parse('2026-10-17T16:00:00Z')), '2026-10-18')

const flower = choosePlant('flower')
assert.strictEqual(flower.category, 'flower')
const grass = choosePlant('grass')
assert.strictEqual(grass.category, 'grass')

let now = Date.parse('2026-10-17T02:00:00Z')
let garden = pairedGarden(now)
assert.strictEqual(dayState(garden, now).day, 1)
assert.strictEqual(dayState(garden, now + DAY_MS * 2).revealed, false)
assert.strictEqual(dayState(garden, now + DAY_MS * 3).revealed, true)
assert.strictEqual(isMember(garden, 'user-a'), true)

let applied = applyCare(garden, 'user-a', 'water', now)
garden = applied.garden
assert.strictEqual(garden.energy, TASKS.water.energy)
assert.strictEqual(garden.streak, 1)
assert.strictEqual(garden.daily.synced, false)

applied = applyCare(garden, 'user-a', 'fertilizer', now + 1000)
garden = applied.garden
assert.strictEqual(garden.energy, TASKS.water.energy + TASKS.fertilizer.energy)
assert.strictEqual(garden.daily.participants.length, 1)
assert.strictEqual(garden.daily.synced, false)

applied = applyCare(garden, 'user-b', 'sun', now + 2000)
garden = applied.garden
assert.strictEqual(garden.energy, 10 + 15 + 10 + 15)
assert.strictEqual(applied.result.syncBonus, 15)
assert.strictEqual(garden.daily.synced, true)
assert.strictEqual(garden.harmony, 1)

assert.throws(
  () => applyCare(garden, 'user-a', 'water', now + 3000),
  (error) => error.code === 'ALREADY_DONE'
)

applied = applyCare(garden, 'user-a', 'sun', now + 86400000)
garden = applied.garden
assert.strictEqual(garden.daily.date, '2026-10-18')
assert.strictEqual(garden.streak, 2)

const publicView = publicGarden(
  pairedGarden(now),
  'user-a',
  {
    'user-a': { nickname: '阿岚', avatarId: 'a1' },
    'user-b': { nickname: '小树', avatarId: 'a2' }
  },
  [],
  now
)
assert.strictEqual(publicView.plant, null)
assert.strictEqual(publicView.category, 'flower')
assert.strictEqual(publicView.partner.nickname, '小树')
assert.strictEqual(JSON.stringify(publicView).includes('user-a'), false)
assert.strictEqual(JSON.stringify(publicView).includes('user-b'), false)

const revealed = publicGarden(
  pairedGarden(now),
  'user-a',
  {
    'user-a': { nickname: '阿岚', avatarId: 'a1' },
    'user-b': { nickname: '小树', avatarId: 'a2' }
  },
  [],
  now + DAY_MS * 3
)
assert.strictEqual(revealed.revealed, true)
assert.ok(revealed.plant)
assert.ok(revealed.plant.name)
assert.ok(revealed.plant.image.includes('/assets/plants/full/'))

assert.strictEqual(normalizeNickname('<阿  岚>\n'), '阿 岚')
assert.strictEqual(validateCode('abcd2345'), 'ABCD2345')
assert.throws(() => validateCode('bad'), (error) => error.code === 'BAD_CODE')

let full = pairedGarden(now)
for (const type of ['water', 'fertilizer', 'sun']) {
  full = applyCare(full, 'user-a', type, now).garden
  full = applyCare(full, 'user-b', type, now + 500).garden
}
assert.strictEqual(full.energy, 2 * (10 + 10 + 15) + 15)

console.log('core tests passed: 3-day activity, category choice, hidden reveal, daily tasks and sync bonus')
