const fs = require('fs')
const path = require('path')
const http = require('http')
const crypto = require('crypto')
const { URL } = require('url')
const { DatabaseSync } = require('node:sqlite')
const config = require('./config')
const { PLANTS, PLANT_MAP, FLOWERS, GRASSES } = require('./plants-source')
const QRCode = require('./vendor/qrcode-terminal/vendor/QRCode')
const QRErrorCorrectLevel = require('./vendor/qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel')

const ROOT = __dirname
const PUBLIC_DIR = path.join(ROOT, 'public')
const DATA_DIR = path.dirname(config.dbPath)
const DAY_MS = config.dayMs
const TASK_TYPES = Object.keys(config.tasks)
const TASK_LABELS = Object.fromEntries(Object.entries(config.tasks).map(([key, value]) => [key, value.label]))
const CATEGORY_LABELS = { flower: '花', grass: '草' }
const RECOVERY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const SESSION_COOKIE = 'bloom_session'
const LOGIN_WINDOW_MS = 10 * 60 * 1000
const LOGIN_MAX_FAILURES = 8
const loginFailures = new Map()

fs.mkdirSync(DATA_DIR, { recursive: true })
const db = new DatabaseSync(config.dbPath)
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    token TEXT NOT NULL UNIQUE,
    recovery_code TEXT NOT NULL UNIQUE,
    nickname TEXT NOT NULL,
    nickname_key TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS accounts (
    user_id TEXT PRIMARY KEY,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS batches (
    id TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    base_url TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS codes (
    token TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL,
    category TEXT,
    plant_id TEXT,
    status TEXT NOT NULL DEFAULT 'unactivated',
    owner_id TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS gardens (
    token TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL,
    category TEXT NOT NULL,
    plant_id TEXT NOT NULL,
    owner_id TEXT NOT NULL,
    partner_id TEXT,
    status TEXT NOT NULL,
    activated_at INTEGER NOT NULL,
    bound_at INTEGER,
    energy INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS care_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    garden_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    date_key TEXT NOT NULL,
    energy INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE(garden_id, user_id, date_key, type)
  );
  CREATE TABLE IF NOT EXISTS sync_days (
    garden_id TEXT NOT NULL,
    date_key TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY(garden_id, date_key)
  );
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_codes_batch ON codes(batch_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_gardens_members ON gardens(owner_id, partner_id);
  CREATE INDEX IF NOT EXISTS idx_care_garden_date ON care_events(garden_id, date_key);
`)

function httpError(status, code, message) {
  const error = new Error(message)
  error.status = status
  error.code = code
  return error
}

function randomHex(bytes) {
  return crypto.randomBytes(bytes).toString('hex')
}

function randomFromAlphabet(length, alphabet = RECOVERY_ALPHABET) {
  let value = ''
  for (let i = 0; i < length; i += 1) {
    value += alphabet[crypto.randomInt(0, alphabet.length)]
  }
  return value
}

function makeRecoveryCode() {
  return `${randomFromAlphabet(4)}-${randomFromAlphabet(4)}-${randomFromAlphabet(4)}`
}

function makeUserToken() {
  return randomHex(24)
}

function makeUser(nickname, nicknameKey) {
  const id = randomHex(10)
  let recoveryCode = makeRecoveryCode()
  while (db.prepare('SELECT 1 FROM users WHERE recovery_code = ?').get(recoveryCode)) {
    recoveryCode = makeRecoveryCode()
  }
  const token = makeUserToken()
  db.prepare('INSERT INTO users (id, token, recovery_code, nickname, nickname_key, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, token, recoveryCode, nickname, nicknameKey, Date.now())
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id)
}

function publicUser(user) {
  if (!user) return null
  return {
    id: user.id,
    nickname: user.nickname,
    recoveryCode: user.recovery_code
  }
}

function sanitizeNickname(value, fallback = '花友') {
  const text = String(value || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const chars = Array.from(text).slice(0, 8)
  return chars.length ? chars.join('') : fallback
}

function validateNickname(value) {
  const nickname = sanitizeNickname(value, '')
  const length = Array.from(nickname).length
  if (length < 2 || length > 8) throw httpError(400, 'BAD_NICKNAME', '昵称需要 2 到 8 个字符')
  const nicknameKey = nickname.normalize('NFKC').toLowerCase()
  return { nickname, nicknameKey }
}

function validatePin(value) {
  const pin = String(value || '')
  if (!/^\d{6}$/.test(pin)) throw httpError(400, 'BAD_PIN', '密码必须是 6 位数字')
  return pin
}

function passwordHash(pin, salt) {
  return crypto.scryptSync(pin, salt, 32).toString('hex')
}

function verifyPassword(pin, salt, expected) {
  try {
    const actual = Buffer.from(passwordHash(pin, salt), 'hex')
    const target = Buffer.from(String(expected || ''), 'hex')
    return actual.length === target.length && crypto.timingSafeEqual(actual, target)
  } catch (error) {
    return false
  }
}

function hasAccount(userId) {
  return Boolean(db.prepare('SELECT 1 FROM accounts WHERE user_id = ?').get(userId))
}

function ensureNicknameKeys() {
  const columns = db.prepare('PRAGMA table_info(users)').all()
  if (!columns.some((column) => column.name === 'nickname_key')) {
    db.exec('ALTER TABLE users ADD COLUMN nickname_key TEXT')
  }
  const users = db.prepare("SELECT id, nickname FROM users WHERE nickname_key IS NULL OR nickname_key = '' ORDER BY created_at").all()
  const used = new Set(db.prepare("SELECT nickname_key FROM users WHERE nickname_key IS NOT NULL AND nickname_key != ''").all()
    .map((row) => row.nickname_key))
  const update = db.prepare('UPDATE users SET nickname = ?, nickname_key = ? WHERE id = ?')
  let fallbackIndex = 1
  for (const user of users) {
    let base = sanitizeNickname(user.nickname, `花友${fallbackIndex++}`)
    let candidate = base
    let key = candidate.normalize('NFKC').toLowerCase()
    let suffix = 2
    while (used.has(key)) {
      const suffixText = String(suffix++)
      candidate = Array.from(base).slice(0, Math.max(1, 8 - suffixText.length)).join('') + suffixText
      key = candidate.normalize('NFKC').toLowerCase()
    }
    used.add(key)
    update.run(candidate, key, user.id)
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname_key ON users(nickname_key)')
}

function getUserByToken(token) {
  if (!token) return null
  return db.prepare('SELECT * FROM users WHERE token = ?').get(String(token))
}

function getUserById(id) {
  if (!id) return null
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id)
}

function authUser(req) {
  const header = String(req.headers['x-bloom-token'] || '')
  const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const cookie = parseCookies(req)[SESSION_COOKIE]
  for (const token of [header, bearer, cookie]) {
    const user = getUserByToken(token)
    if (user) return user
  }
  return null
}

function requireUser(req) {
  const user = authUser(req)
  if (!user) throw httpError(401, 'UNAUTHORIZED', '请先创建或恢复你的花园身份')
  return user
}

function categoryLabel(category) {
  return CATEGORY_LABELS[category] || ''
}

function plantForCategory(category) {
  const list = category === 'flower' ? FLOWERS : GRASSES
  return list[crypto.randomInt(0, list.length)]
}

function dayKey(ms = Date.now()) {
  return new Date(Number(ms) + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

function getDayState(garden, now = Date.now()) {
  if (!garden || !garden.bound_at) {
    return { day: 0, revealed: false, revealAt: 0, daysLeft: null, energyReady: false, energyNeeded: config.revealEnergy }
  }
  const revealAt = garden.bound_at + DAY_MS * config.revealDays
  const elapsed = Math.max(0, now - garden.bound_at)
  const energyReady = Number(garden.energy || 0) >= config.revealEnergy
  return {
    day: Math.min(config.revealDays, Math.floor(elapsed / DAY_MS) + 1),
    revealed: now >= revealAt && energyReady,
    revealAt,
    daysLeft: Math.max(0, Math.ceil((revealAt - now) / DAY_MS)),
    energyReady,
    energyNeeded: Math.max(0, config.revealEnergy - Number(garden.energy || 0))
  }
}

function energyTitle(energy) {
  if (energy >= config.energyMax) return '满盛'
  if (energy >= config.revealEnergy) return '盛放'
  if (energy >= 50) return '初绽'
  return '共同成长'
}

function publicPlant(plant) {
  return {
    id: plant.id,
    name: plant.name,
    english: plant.english,
    category: plant.category,
    categoryLabel: plant.categoryLabel,
    tagline: plant.tagline,
    flowerLanguage: plant.flowerLanguage,
    description: plant.description,
    image: `/assets/plants/${plant.id}.png`
  }
}

function baseUrlFor(batch, req) {
  if (batch && batch.base_url) return batch.base_url
  if (config.publicBaseUrl) return config.publicBaseUrl.replace(/\/+$/, '')
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0]
  return `${proto}://${req.headers.host}`
}

function shareUrlFor(token, baseUrl) {
  return `${baseUrl.replace(/\/+$/, '')}/c/${encodeURIComponent(token)}`
}

function getCode(token) {
  return db.prepare('SELECT * FROM codes WHERE token = ?').get(token)
}

function getGarden(token) {
  return db.prepare('SELECT * FROM gardens WHERE token = ?').get(token)
}

function getBatch(id) {
  return db.prepare('SELECT * FROM batches WHERE id = ?').get(id)
}

function isMember(garden, user) {
  return Boolean(garden && user && (garden.owner_id === user.id || garden.partner_id === user.id))
}

function careStatus(garden, user, now = Date.now()) {
  if (!garden || !user) return null
  const dateKeyValue = dayKey(now)
  const rows = db.prepare('SELECT type FROM care_events WHERE garden_id = ? AND user_id = ? AND date_key = ?')
    .all(garden.token, user.id, dateKeyValue)
  const done = new Set(rows.map((row) => row.type))
  return {
    date: dateKeyValue,
    water: done.has('water'),
    fertilizer: done.has('fertilizer'),
    sun: done.has('sun'),
    count: done.size
  }
}

function syncToday(garden, now = Date.now()) {
  return Boolean(db.prepare('SELECT 1 FROM sync_days WHERE garden_id = ? AND date_key = ?')
    .get(garden.token, dayKey(now)))
}

function calculateGardenEnergy(garden) {
  const rows = db.prepare('SELECT user_id, type, date_key FROM care_events WHERE garden_id = ?')
    .all(garden.token)
  let actionEnergy = 0
  const days = new Map()
  for (const row of rows) {
    actionEnergy += Number(config.tasks[row.type]?.energy || 0)
    if (!days.has(row.date_key)) days.set(row.date_key, new Map())
    const users = days.get(row.date_key)
    if (!users.has(row.user_id)) users.set(row.user_id, new Set())
    users.get(row.user_id).add(row.type)
  }
  let fullPairDays = 0
  if (garden.partner_id) {
    for (const users of days.values()) {
      const ownerDone = users.get(garden.owner_id)
      const partnerDone = users.get(garden.partner_id)
      if (ownerDone?.size === TASK_TYPES.length && partnerDone?.size === TASK_TYPES.length) {
        fullPairDays += 1
      }
    }
  }
  const completionBonus = fullPairDays >= config.revealDays ? config.completionBonus : 0
  return Math.min(config.energyMax, actionEnergy + completionBonus)
}

function migrateEnergyScoring() {
  const version = 'three-day-100-points-v1'
  const current = db.prepare('SELECT value FROM app_meta WHERE key = ?').get('energy_scoring_version')
  if (current?.value === version) return
  const gardens = db.prepare('SELECT * FROM gardens').all()
  const update = db.prepare('UPDATE gardens SET energy = ? WHERE token = ?')
  withTransaction(() => {
    for (const garden of gardens) update.run(calculateGardenEnergy(garden), garden.token)
    db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run('energy_scoring_version', version)
  })
}

function gardenView(garden, code, user, req) {
  const now = Date.now()
  const batch = getBatch(garden.batch_id)
  const baseUrl = baseUrlFor(batch, req)
  const owner = getUserById(garden.owner_id)
  const partner = getUserById(garden.partner_id)
  const category = garden.category
  const label = categoryLabel(category)
  const dayState = getDayState(garden, now)
  const member = isMember(garden, user)
  const partnerUser = user && garden.owner_id === user.id ? partner : owner
  const myCare = member ? careStatus(garden, user, now) : null
  const partnerCare = member && partnerUser ? careStatus(garden, partnerUser, now) : null
  const plant = PLANT_MAP[garden.plant_id]
  const revealed = dayState.revealed
  const publicData = {
    state: 'bound',
    token: garden.token,
    category,
    categoryLabel: label,
    day: dayState.day,
    revealAt: dayState.revealAt,
    revealed,
    daysLeft: dayState.daysLeft,
    energyReady: dayState.energyReady,
    energyNeeded: dayState.energyNeeded,
    energyMax: config.energyMax,
    revealEnergy: config.revealEnergy,
    energy: garden.energy,
    energyTitle: energyTitle(garden.energy),
    mysteryImage: '/assets/plants/mystery-seed.png',
    plant: revealed ? publicPlant(plant) : null,
    members: [
      {
        nickname: owner ? owner.nickname : '花友',
        isMe: Boolean(user && owner && owner.id === user.id),
        role: '发起人'
      },
      partner ? {
        nickname: partner.nickname,
        isMe: Boolean(user && partner.id === user.id),
        role: '共植人'
      } : null
    ].filter(Boolean),
    partner: partnerUser ? {
      nickname: partnerUser.nickname,
      isMe: Boolean(user && partnerUser.id === user.id)
    } : null,
    today: {
      water: Boolean(myCare && myCare.water),
      fertilizer: Boolean(myCare && myCare.fertilizer),
      sun: Boolean(myCare && myCare.sun),
      partnerWater: Boolean(partnerCare && partnerCare.water),
      partnerFertilizer: Boolean(partnerCare && partnerCare.fertilizer),
      partnerSun: Boolean(partnerCare && partnerCare.sun),
      sync: syncToday(garden, now)
    },
    tasks: Object.entries(config.tasks).map(([type, value]) => ({
      type,
      label: value.label,
      energy: value.energy
    })),
    canCare: member && !revealed && now < dayState.revealAt,
    member,
    certificateReady: member && revealed,
    certificateTitle: energyTitle(garden.energy),
    shareUrl: shareUrlFor(garden.token, baseUrl),
    boundAt: garden.bound_at
  }
  if (!member) {
    return {
      state: 'bound-choice',
      token: garden.token,
      category,
      categoryLabel: label,
      owner: { nickname: owner ? owner.nickname : '发起人' }
    }
  }
  return publicData
}

function codeView(code, user, req) {
  if (!code) throw httpError(404, 'NOT_FOUND', '没有找到这张共植卡')
  const garden = getGarden(code.token)
  if (!garden) {
    return {
      state: 'unactivated',
      token: code.token,
      categoryChoices: [
        { value: 'flower', label: '花', copy: '想和 TA 一起养一株会开花的植物' },
        { value: 'grass', label: '草', copy: '想和 TA 一起养一株安静生长的草' }
      ],
      me: publicUser(user)
    }
  }
  if (garden.status === 'waiting') {
    const owner = getUserById(garden.owner_id)
    const ownerIsMe = Boolean(user && garden.owner_id === user.id)
    const batch = getBatch(garden.batch_id)
    const baseUrl = baseUrlFor(batch, req)
    if (!ownerIsMe) {
      return {
        state: 'waiting-choice',
        token: garden.token,
        category: garden.category,
        categoryLabel: categoryLabel(garden.category),
        owner: { nickname: owner ? owner.nickname : '一位花友' },
        canBind: Boolean(user),
        shareUrl: shareUrlFor(garden.token, baseUrl),
        me: publicUser(user)
      }
    }
    return {
      state: 'waiting-owner',
      token: garden.token,
      category: garden.category,
      categoryLabel: categoryLabel(garden.category),
      owner: { nickname: owner ? owner.nickname : '一位花友' },
      canBind: Boolean(user && !ownerIsMe),
      shareUrl: shareUrlFor(garden.token, baseUrl),
      me: publicUser(user)
    }
  }
  return gardenView(garden, code, user, req)
}

function conversationView(req) {
  const user = requireUser(req)
  return {
    user: { ...publicUser(user), accountReady: hasAccount(user.id) },
    gardens: db.prepare(`
      SELECT g.*, c.batch_id as code_batch
      FROM gardens g
      JOIN codes c ON c.token = g.token
      WHERE g.owner_id = ? OR g.partner_id = ?
      ORDER BY COALESCE(g.bound_at, g.activated_at) DESC
    `).all(user.id, user.id).map((garden) => {
      const dayState = getDayState(garden)
      const partnerId = garden.owner_id === user.id ? garden.partner_id : garden.owner_id
      const partner = getUserById(partnerId)
      const plant = PLANT_MAP[garden.plant_id]
      return {
        token: garden.token,
        category: garden.category,
        categoryLabel: categoryLabel(garden.category),
        state: garden.status === 'bound' ? 'bound' : 'waiting',
        day: dayState.day,
        daysLeft: dayState.daysLeft,
        revealed: dayState.revealed,
        energy: garden.energy,
        plant: dayState.revealed ? publicPlant(plant) : null,
        partner: partner ? { nickname: partner.nickname } : null
      }
    })
  }
}

function requireMemberGarden(token, user) {
  const code = getCode(token)
  const garden = getGarden(token)
  if (!code) throw httpError(404, 'NOT_FOUND', '没有找到这张共植卡')
  if (!garden) throw httpError(409, 'NOT_ACTIVATED', '这张共植卡还没有被激活')
  if (!isMember(garden, user)) throw httpError(403, 'SEALED', '这张共植卡已经被其他人绑定')
  return { code, garden }
}

function withTransaction(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    try { db.exec('ROLLBACK') } catch (rollbackError) { /* ignore */ }
    throw error
  }
}

function activateGarden(req, token, body) {
  const user = requireUser(req)
  const code = getCode(token)
  if (!code) throw httpError(404, 'NOT_FOUND', '没有找到这张共植卡')
  if (code.status === 'waiting' || code.status === 'bound') {
    const existing = getGarden(token)
    if (existing && isMember(existing, user)) return gardenView(existing, code, user, req)
    if (existing && existing.status === 'waiting') throw httpError(409, 'WAITING', '这张卡已经有发起人了，请直接绑定')
    throw httpError(409, 'SEALED', '这张共植卡已经被两个人绑定')
  }
  const category = body.category === 'flower' ? 'flower' : body.category === 'grass' ? 'grass' : ''
  if (!category) throw httpError(400, 'BAD_CATEGORY', '请选择花或草')
  const plant = plantForCategory(category)
  const now = Date.now()
  withTransaction(() => {
    db.prepare('UPDATE codes SET category = ?, plant_id = ?, status = ?, owner_id = ? WHERE token = ?')
      .run(category, plant.id, 'waiting', user.id, token)
    db.prepare('INSERT INTO gardens (token, batch_id, category, plant_id, owner_id, status, activated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(token, code.batch_id, category, plant.id, user.id, 'waiting', now)
  })
  const garden = getGarden(token)
  return codeView(getCode(token), user, req)
}

function bindGarden(req, token, body) {
  const user = requireUser(req)
  const code = getCode(token)
  const garden = getGarden(token)
  if (!code) throw httpError(404, 'NOT_FOUND', '没有找到这张共植卡')
  if (!garden) throw httpError(409, 'NOT_ACTIVATED', '这张共植卡还没有被激活')
  if (garden.owner_id === user.id) return gardenView(garden, code, user, req)
  if (garden.partner_id) {
    if (garden.partner_id === user.id) return gardenView(garden, code, user, req)
    throw httpError(409, 'SEALED', '这张共植卡已经完成绑定')
  }
  if (garden.status !== 'waiting') throw httpError(409, 'SEALED', '这张共植卡已经完成绑定')
  const now = Date.now()
  withTransaction(() => {
    db.prepare('UPDATE gardens SET partner_id = ?, status = ?, bound_at = ? WHERE token = ?')
      .run(user.id, 'bound', now, token)
    db.prepare('UPDATE codes SET status = ? WHERE token = ?').run('bound', token)
  })
  return gardenView(getGarden(token), getCode(token), user, req)
}

function careGarden(req, token, body) {
  const user = requireUser(req)
  const { code, garden } = requireMemberGarden(token, user)
  if (garden.status !== 'bound') throw httpError(409, 'NOT_BOUND', '等另一个人绑定后才能一起照顾')
  const dayState = getDayState(garden)
  if (Date.now() >= dayState.revealAt) throw httpError(409, 'FINISHED', '3 天养育时间已经结束')
  const type = String(body.type || '')
  if (!config.tasks[type]) throw httpError(400, 'BAD_TASK', '不认识这个照顾动作')
  const date = dayKey()
  const now = Date.now()
  withTransaction(() => {
    const inserted = db.prepare('INSERT OR IGNORE INTO care_events (garden_id, user_id, type, date_key, energy, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(token, user.id, type, date, config.tasks[type].energy, now)
    if (!inserted.changes) throw httpError(409, 'ALREADY_DONE', `今天已经${TASK_LABELS[type]}过了`)
    const participants = db.prepare('SELECT COUNT(DISTINCT user_id) AS count FROM care_events WHERE garden_id = ? AND date_key = ?')
      .get(token, date).count
    if (participants >= 2) {
      db.prepare('INSERT OR IGNORE INTO sync_days (garden_id, date_key, created_at) VALUES (?, ?, ?)')
        .run(token, date, now)
    }
    db.prepare('UPDATE gardens SET energy = ? WHERE token = ?').run(calculateGardenEnergy(garden), token)
  })
  return gardenView(getGarden(token), getCode(token), user, req)
}

function listCodesForBatch(batchId, page = 0, pageSize = 100) {
  const offset = Math.max(0, page) * pageSize
  const batch = getBatch(batchId)
  if (!batch) throw httpError(404, 'NOT_FOUND', '批次不存在')
  const total = db.prepare('SELECT COUNT(*) AS count FROM codes WHERE batch_id = ?').get(batchId).count
  const rows = db.prepare('SELECT * FROM codes WHERE batch_id = ? ORDER BY created_at ASC, token ASC LIMIT ? OFFSET ?')
    .all(batchId, pageSize, offset)
  return {
    batch,
    total,
    page,
    pageSize,
    codes: rows.map((row) => ({
      token: row.token,
      status: row.status,
      category: row.category,
      categoryLabel: row.category ? categoryLabel(row.category) : '',
      plantName: row.plant_id ? PLANT_MAP[row.plant_id].name : '',
      qrUrl: `/qr/${batchId}/${row.token}.svg`,
      url: `${batch.base_url}/c/${row.token}`
    }))
  }
}

function adminBatches() {
  return db.prepare(`
    SELECT b.*,
      (SELECT COUNT(*) FROM codes c WHERE c.batch_id = b.id) AS code_count,
      (SELECT COUNT(*) FROM codes c WHERE c.batch_id = b.id AND c.status = 'unactivated') AS unactivated,
      (SELECT COUNT(*) FROM codes c WHERE c.batch_id = b.id AND c.status = 'waiting') AS waiting,
      (SELECT COUNT(*) FROM codes c WHERE c.batch_id = b.id AND c.status = 'bound') AS bound
    FROM batches b ORDER BY b.created_at DESC
  `).all()
}

function adminStats() {
  return {
    codes: db.prepare('SELECT COUNT(*) AS count FROM codes').get().count,
    unactivated: db.prepare("SELECT COUNT(*) AS count FROM codes WHERE status = 'unactivated'").get().count,
    waiting: db.prepare("SELECT COUNT(*) AS count FROM codes WHERE status = 'waiting'").get().count,
    bound: db.prepare("SELECT COUNT(*) AS count FROM codes WHERE status = 'bound'").get().count,
    gardens: db.prepare('SELECT COUNT(*) AS count FROM gardens').get().count
  }
}

function qrSvg(text, options = {}) {
  const qr = new QRCode(0, QRErrorCorrectLevel.M)
  qr.addData(String(text))
  qr.make()
  const count = qr.getModuleCount()
  const scale = Number(options.scale || 8)
  const margin = Number(options.margin || 4)
  const size = (count + margin * 2) * scale
  const cells = []
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        cells.push(`<rect x="${(col + margin) * scale}" y="${(row + margin) * scale}" width="${scale}" height="${scale}"/>`)
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#fffdf7"/>
    <g fill="#1e2f24">${cells.join('')}</g>
  </svg>`
}

function safeBaseUrl(value, fallback) {
  const candidate = String(value || fallback || '').trim().replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(candidate)) throw httpError(400, 'BAD_URL', '网页地址必须以 http:// 或 https:// 开头')
  try {
    const parsed = new URL(candidate)
    return `${parsed.protocol}//${parsed.host}`.replace(/\/+$/, '')
  } catch (error) {
    throw httpError(400, 'BAD_URL', '网页地址格式不正确')
  }
}

function adminCreateBatch(req, body) {
  const requestedCount = Number(body.count) || 1000
  const count = Math.max(1, Math.min(1000, Math.floor(requestedCount)))
  const fallback = baseUrlFor(null, req)
  const baseUrl = safeBaseUrl(body.baseUrl, fallback)
  const batchId = `B${Date.now().toString(36).toUpperCase()}${randomFromAlphabet(4)}`
  const now = Date.now()
  const tokens = new Set()
  while (tokens.size < count) tokens.add(randomFromAlphabet(12))
  withTransaction(() => {
    db.prepare('INSERT INTO batches (id, count, base_url, created_at) VALUES (?, ?, ?, ?)')
      .run(batchId, count, baseUrl, now)
    const insert = db.prepare('INSERT INTO codes (token, batch_id, status, created_at) VALUES (?, ?, ?, ?)')
    for (const token of tokens) insert.run(token, batchId, 'unactivated', now)
  })
  return listCodesForBatch(batchId, 0, 20)
}

function requireAdmin(req, body) {
  const key = String(req.headers['x-admin-key'] || body.adminKey || '')
  if (key !== config.adminKey) throw httpError(401, 'ADMIN_REQUIRED', '管理员密钥不正确')
}

function clientAddress(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown'
}

function loginAttemptKey(req, nicknameKey) {
  return `${clientAddress(req)}:${nicknameKey}`
}

function assertLoginAllowed(key) {
  const record = loginFailures.get(key)
  if (!record) return
  if (Date.now() - record.startedAt > LOGIN_WINDOW_MS) {
    loginFailures.delete(key)
    return
  }
  if (record.count >= LOGIN_MAX_FAILURES) {
    throw httpError(429, 'LOGIN_LIMIT', '密码错误次数过多，请 10 分钟后再试')
  }
}

function recordLoginFailure(key) {
  const now = Date.now()
  const record = loginFailures.get(key)
  if (!record || now - record.startedAt > LOGIN_WINDOW_MS) {
    loginFailures.set(key, { count: 1, startedAt: now })
  } else {
    record.count += 1
  }
}

function registerAccount(req, body) {
  const { nickname, nicknameKey } = validateNickname(body.nickname)
  const pin = validatePin(body.password)
  const current = authUser(req)
  if (current && hasAccount(current.id)) {
    throw httpError(409, 'ALREADY_REGISTERED', '当前花园已经设置过登录密码')
  }
  const existingNickname = db.prepare('SELECT id FROM users WHERE nickname_key = ?').get(nicknameKey)
  if (existingNickname && (!current || existingNickname.id !== current.id)) {
    throw httpError(409, 'NICKNAME_TAKEN', '这个昵称已经被使用了，请换一个')
  }
  const salt = randomHex(16)
  const hash = passwordHash(pin, salt)
  const user = withTransaction(() => {
    let accountUser = current
    if (accountUser) {
      db.prepare('UPDATE users SET nickname = ?, nickname_key = ? WHERE id = ?')
        .run(nickname, nicknameKey, accountUser.id)
      accountUser = getUserById(accountUser.id)
    } else {
      accountUser = makeUser(nickname, nicknameKey)
    }
    db.prepare('INSERT INTO accounts (user_id, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?)')
      .run(accountUser.id, salt, hash, Date.now())
    return accountUser
  })
  return {
    token: user.token,
    user: { ...publicUser(user), accountReady: true }
  }
}

function loginAccount(req, body) {
  let nicknameKey
  try {
    nicknameKey = validateNickname(body.nickname).nicknameKey
  } catch (error) {
    throw httpError(401, 'LOGIN_FAILED', '昵称或密码不正确')
  }
  const pin = String(body.password || '')
  const attemptKey = loginAttemptKey(req, nicknameKey)
  assertLoginAllowed(attemptKey)
  const account = db.prepare(`
    SELECT u.*, a.password_salt, a.password_hash
    FROM users u JOIN accounts a ON a.user_id = u.id
    WHERE u.nickname_key = ?
  `).get(nicknameKey)
  if (!account || !verifyPassword(pin, account.password_salt, account.password_hash)) {
    recordLoginFailure(attemptKey)
    throw httpError(401, 'LOGIN_FAILED', '昵称或密码不正确')
  }
  loginFailures.delete(attemptKey)
  return {
    token: account.token,
    user: { ...publicUser(account), accountReady: true }
  }
}

function parseCookies(req) {
  const result = {}
  const raw = String(req.headers.cookie || '')
  for (const item of raw.split(';')) {
    const index = item.indexOf('=')
    if (index < 0) continue
    const key = item.slice(0, index).trim()
    const value = item.slice(index + 1).trim()
    if (!key) continue
    try {
      result[key] = decodeURIComponent(value)
    } catch (error) {
      result[key] = value
    }
  }
  return result
}

function sessionCookie(req, token) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim()
  const secure = forwardedProto === 'https' || Boolean(req.socket.encrypted)
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
}

function expiredSessionCookie(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim()
  const secure = forwardedProto === 'https' || Boolean(req.socket.encrypted)
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  })
  res.end(body)
}

function sendError(res, error) {
  const status = error.status || 500
  if (status >= 500) console.error(error)
  sendJson(res, status, {
    ok: false,
    error: {
      code: error.code || 'INTERNAL',
      message: status >= 500 ? '花园里起了一阵小风，请稍后再试' : error.message
    }
  })
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 2 * 1024 * 1024) {
        req.destroy()
        reject(httpError(413, 'TOO_LARGE', '请求内容太大'))
      }
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try { resolve(JSON.parse(raw)) } catch (error) { reject(httpError(400, 'BAD_JSON', '请求格式不正确')) }
    })
    req.on('error', reject)
  })
}

function contentType(file) {
  const ext = path.extname(file).toLowerCase()
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml; charset=utf-8',
    '.ico': 'image/x-icon',
    '.ico': 'image/x-icon'
  }[ext] || 'application/octet-stream'
}

function serveFile(res, filePath, cache = false) {
  fs.readFile(filePath, (error, buffer) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not found')
      return
    }
    res.writeHead(200, {
      'Content-Type': contentType(filePath),
      'Cache-Control': cache ? 'public, max-age=3600' : 'no-cache'
    })
    res.end(buffer)
  })
}

function serveApp(req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname
  if (pathname === '/' || pathname === '/admin' || pathname === '/collection' || pathname === '/profile' || pathname.startsWith('/c/') || pathname.startsWith('/garden/') || pathname.startsWith('/enter/') || pathname === '/recover') {
    serveFile(res, path.join(PUBLIC_DIR, pathname === '/admin' ? 'admin.html' : 'index.html'))
    return true
  }
  if (pathname.startsWith('/api/') || pathname.startsWith('/qr/')) return false
  const decoded = decodeURIComponent(pathname)
  const filePath = path.resolve(PUBLIC_DIR, '.' + decoded)
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403)
    res.end('Forbidden')
    return true
  }
  serveFile(res, filePath, /\.(png|svg|ico)$/i.test(filePath))
  return true
}

async function handleApi(req, res, pathname, body) {
  const currentUser = authUser(req)
  const accountBypass = pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/admin/') ||
    pathname === '/api/me' ||
    pathname === '/api/recover'
  if (currentUser && !hasAccount(currentUser.id) && !accountBypass) {
    throw httpError(403, 'REGISTER_REQUIRED', '请先为当前花园设置昵称和密码')
  }
  if (pathname === '/api/auth/register' && req.method === 'POST') {
    const data = registerAccount(req, body)
    return sendJson(res, 200, { ok: true, data }, {
      'Set-Cookie': sessionCookie(req, data.token)
    })
  }
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const data = loginAccount(req, body)
    return sendJson(res, 200, { ok: true, data }, {
      'Set-Cookie': sessionCookie(req, data.token)
    })
  }
  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    return sendJson(res, 200, { ok: true, data: { loggedOut: true } }, {
      'Set-Cookie': expiredSessionCookie(req)
    })
  }
  if (pathname === '/api/session' && req.method === 'POST') {
    throw httpError(410, 'AUTH_REQUIRED', '请先注册或登录账号')
  }
  if (pathname === '/api/recover' && req.method === 'POST') {
    const code = String(body.recoveryCode || '').toUpperCase().replace(/\s+/g, '')
    const user = db.prepare('SELECT * FROM users WHERE recovery_code = ?').get(code)
    if (!user) throw httpError(404, 'NOT_FOUND', '没有找到这个花园密钥')
    return sendJson(res, 200, { ok: true, data: { token: user.token, user: publicUser(user) } }, {
      'Set-Cookie': sessionCookie(req, user.token)
    })
  }
  if (pathname === '/api/me' && req.method === 'GET') {
    const user = requireUser(req)
    return sendJson(res, 200, { ok: true, data: conversationView(req) }, {
      'Set-Cookie': sessionCookie(req, user.token)
    })
  }
  if (pathname === '/api/me' && req.method === 'PATCH') {
    const user = requireUser(req)
    const { nickname, nicknameKey } = validateNickname(body.nickname)
    const existing = db.prepare('SELECT id FROM users WHERE nickname_key = ?').get(nicknameKey)
    if (existing && existing.id !== user.id) throw httpError(409, 'NICKNAME_TAKEN', '这个昵称已经被使用了，请换一个')
    db.prepare('UPDATE users SET nickname = ?, nickname_key = ? WHERE id = ?').run(nickname, nicknameKey, user.id)
    return sendJson(res, 200, {
      ok: true,
      data: { user: { ...publicUser(user), nickname, accountReady: hasAccount(user.id) } }
    })
  }
  if (pathname === '/api/catalog' && req.method === 'GET') {
    requireUser(req)
    return sendJson(res, 200, {
      ok: true,
      data: { plants: PLANTS.map(publicPlant) }
    })
  }

  const claimMatch = pathname.match(/^\/api\/claims\/([^/]+)$/)
  if (claimMatch && req.method === 'GET') {
    const user = requireUser(req)
    const code = getCode(decodeURIComponent(claimMatch[1]))
    return sendJson(res, 200, { ok: true, data: codeView(code, user, req) })
  }
  const activateMatch = pathname.match(/^\/api\/claims\/([^/]+)\/activate$/)
  if (activateMatch && req.method === 'POST') {
    const token = decodeURIComponent(activateMatch[1])
    return sendJson(res, 200, { ok: true, data: activateGarden(req, token, body) })
  }
  const bindMatch = pathname.match(/^\/api\/claims\/([^/]+)\/bind$/)
  if (bindMatch && req.method === 'POST') {
    const token = decodeURIComponent(bindMatch[1])
    return sendJson(res, 200, { ok: true, data: bindGarden(req, token, body) })
  }
  const gardenMatch = pathname.match(/^\/api\/gardens\/([^/]+)$/)
  if (gardenMatch && req.method === 'GET') {
    const user = requireUser(req)
    const token = decodeURIComponent(gardenMatch[1])
    const code = getCode(token)
    return sendJson(res, 200, { ok: true, data: codeView(code, user, req) })
  }
  const careMatch = pathname.match(/^\/api\/gardens\/([^/]+)\/care$/)
  if (careMatch && req.method === 'POST') {
    const token = decodeURIComponent(careMatch[1])
    return sendJson(res, 200, { ok: true, data: careGarden(req, token, body) })
  }

  if (pathname === '/api/admin/login' && req.method === 'POST') {
    requireAdmin(req, body)
    return sendJson(res, 200, { ok: true, data: { ok: true } })
  }
  if (pathname === '/api/admin/stats' && req.method === 'GET') {
    requireAdmin(req, {})
    return sendJson(res, 200, { ok: true, data: adminStats() })
  }
  if (pathname === '/api/admin/batches' && req.method === 'GET') {
    requireAdmin(req, {})
    return sendJson(res, 200, { ok: true, data: { batches: adminBatches() } })
  }
  if (pathname === '/api/admin/batches' && req.method === 'POST') {
    requireAdmin(req, body)
    return sendJson(res, 200, { ok: true, data: adminCreateBatch(req, body) })
  }
  const adminBatchMatch = pathname.match(/^\/api\/admin\/batches\/([^/]+)$/)
  if (adminBatchMatch && req.method === 'GET') {
    requireAdmin(req, {})
    const page = Math.max(0, Number(new URL(req.url, 'http://localhost').searchParams.get('page')) || 0)
    return sendJson(res, 200, { ok: true, data: listCodesForBatch(decodeURIComponent(adminBatchMatch[1]), page, 100) })
  }
  const fastForwardMatch = pathname.match(/^\/api\/admin\/gardens\/([^/]+)\/fast-forward$/)
  if (fastForwardMatch && req.method === 'POST') {
    requireAdmin(req, body)
    const token = decodeURIComponent(fastForwardMatch[1])
    const garden = getGarden(token)
    if (!garden) throw httpError(404, 'NOT_FOUND', '花园不存在')
    const days = Math.max(1, Math.min(30, Number(body.days) || 8))
    db.prepare('UPDATE gardens SET bound_at = bound_at - ? WHERE token = ?').run(days * DAY_MS, token)
    return sendJson(res, 200, { ok: true, data: { token, days } })
  }
  return false
}

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost')
    const pathname = decodeURIComponent(url.pathname)
    if (pathname.startsWith('/qr/')) {
      const match = pathname.match(/^\/qr\/([^/]+)\/([^/]+)\.svg$/)
      if (!match) throw httpError(404, 'NOT_FOUND', '二维码不存在')
      const batchId = decodeURIComponent(match[1])
      const token = decodeURIComponent(match[2])
      const code = getCode(token)
      const batch = getBatch(batchId)
      if (!code || !batch || code.batch_id !== batchId) throw httpError(404, 'NOT_FOUND', '二维码不存在')
      const svg = qrSvg(`${batch.base_url}/c/${token}`, { scale: 8, margin: 4 })
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600'
      })
      res.end(svg)
      return
    }
    if (pathname.startsWith('/print/')) {
      const batchId = decodeURIComponent(pathname.slice('/print/'.length))
      const batch = getBatch(batchId)
      if (!batch) throw httpError(404, 'NOT_FOUND', '批次不存在')
      const codes = db.prepare('SELECT token FROM codes WHERE batch_id = ? ORDER BY created_at, token').all(batchId)
      const cards = codes.map((row, index) => `
        <article class="print-card">
          <div class="print-card__top"><span>一码同心 · 云端共植</span><span>NO.${String(index + 1).padStart(4, '0')}</span></div>
          <img src="/qr/${batchId}/${row.token}.svg" alt="共植二维码">
          <div class="print-card__title">一株花或草，等你和 TA 一起养</div>
          <div class="print-card__code">${row.token}</div>
          <div class="print-card__hint">两个人扫同一张卡，先扫码的人发起，后扫码的人绑定</div>
        </article>`).join('')
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
        <title>花园卡打印 · ${batchId}</title>
        <style>
          @page { size: A4; margin: 10mm; }
          * { box-sizing: border-box; }
          body { margin: 0; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; background: #f3efe3; }
          .print-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; padding: 6mm; }
          .print-card { background: #fffdf7; border: 0.4mm solid #d8dfd2; border-radius: 4mm; padding: 4mm; break-inside: avoid; text-align: center; }
          .print-card__top { display: flex; justify-content: space-between; color: #7f8b7a; font-size: 7pt; letter-spacing: .5pt; }
          .print-card img { width: 37mm; height: 37mm; margin: 3mm auto 1mm; display: block; }
          .print-card__title { color: #38523e; font-family: "Songti SC", "SimSun", serif; font-size: 11pt; font-weight: 600; }
          .print-card__code { color: #9a7849; font-family: "Courier New", monospace; font-size: 9pt; letter-spacing: 1pt; margin-top: 1.5mm; }
          .print-card__hint { color: #9ba69a; font-size: 6.5pt; line-height: 1.4; margin-top: 1.5mm; }
          .print-toolbar { padding: 12mm 6mm 0; display: flex; justify-content: space-between; align-items: center; }
          .print-toolbar a, .print-toolbar button { color: #3f6b4e; background: #fffdf7; border: 1px solid #cfdac9; border-radius: 99px; padding: 2mm 4mm; text-decoration: none; font-size: 10pt; }
          @media print { .print-toolbar { display: none; } body { background: white; } .print-grid { padding: 0; } }
        </style></head><body>
        <div class="print-toolbar"><span>${batchId} · ${codes.length} 张共植卡</span><span><a href="/admin">返回后台</a> <button onclick="print()">打印 / 保存 PDF</button></span></div>
        <div class="print-grid">${cards}</div>
        </body></html>`)
      return
    }
    if (pathname.startsWith('/api/')) {
      if (req.method === 'GET') {
        const handled = await handleApi(req, res, pathname, {})
        if (handled !== false) return
      } else {
        const body = await readBody(req)
        const handled = await handleApi(req, res, pathname, body)
        if (handled !== false) return
      }
      throw httpError(404, 'NOT_FOUND', '接口不存在')
    }
    if (serveApp(req, res)) return
    throw httpError(404, 'NOT_FOUND', '页面不存在')
  } catch (error) {
    sendError(res, error)
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => sendError(res, error))
})

ensureNicknameKeys()
migrateEnergyScoring()

server.listen(config.port, '0.0.0.0', () => {
  console.log(`一起开花 Web MVP listening at http://localhost:${config.port}`)
  console.log(`Admin key: ${config.adminKey}`)
  console.log(`Plants: ${FLOWERS.length} flowers + ${GRASSES.length} grasses`)
})
