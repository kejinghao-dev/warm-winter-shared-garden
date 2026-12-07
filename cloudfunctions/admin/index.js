const crypto = require('crypto')
const cloud = require('wx-server-sdk')
const { PLANTS, plantOf } = require('./plants')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
// Bootstrap admins are useful before environment variables are configured.
// For a shared/public repository, move this list to the ADMIN_OPENIDS env var.
const BOOTSTRAP_ADMIN_OPENIDS = []
const COLLECTION_NAMES = ['gardens', 'codes', 'garden_members', 'users', 'care_logs', 'code_batches']
let collectionsReady = false

async function ensureCollections() {
  if (collectionsReady) return
  if (typeof db.createCollection !== 'function') {
    collectionsReady = true
    return
  }
  for (const name of COLLECTION_NAMES) {
    try {
      await db.createCollection(name)
    } catch (error) {
      const message = String((error && (error.errMsg || error.message)) || '')
      if (!/exist|already|已存在|DATABASE_COLLECTION_EXIST/i.test(message)) {
        console.warn('[collections] create failed', name, message)
      }
    }
  }
  collectionsReady = true
}

function businessError(code, message) {
  const error = new Error(message || code)
  error.code = code
  error.isBusiness = true
  return error
}

function ok(data) {
  return { ok: true, data }
}

function fail(error) {
  return {
    ok: false,
    code: error.code || 'ERROR',
    message: error.isBusiness ? error.message : '操作没有完成，请稍后重试'
  }
}

function adminOpenids() {
  const configured = String(process.env.ADMIN_OPENIDS || '')
    .split(/[\s,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
  return Array.from(new Set([...BOOTSTRAP_ADMIN_OPENIDS, ...configured]))
}

function isAdmin(openid) {
  if (String(process.env.ALLOW_ANY_ADMIN || '').toLowerCase() === 'true') return true
  return adminOpenids().includes(openid)
}

function assertAdmin(openid) {
  if (!isAdmin(openid)) {
    throw businessError('FORBIDDEN', '你还不是花园管理员')
  }
}

function chunk(list, size) {
  const result = []
  for (let i = 0; i < list.length; i += size) result.push(list.slice(i, i + size))
  return result
}

function randomCode() {
  const bytes = crypto.randomBytes(8)
  return Array.from(bytes).map((byte) => ALPHABET[byte % ALPHABET.length]).join('')
}

function shuffle(list) {
  const copy = list.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = crypto.randomBytes(4).readUInt32BE(0) % (i + 1)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

async function uniqueCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomCode()
    const result = await db.collection('gardens').where({ _id: code }).limit(1).get()
    if (!(result.data || []).length) return code
  }
  throw businessError('CODE_COLLISION', '生成花园口令失败，请重试')
}

function newGarden(code, batchId, nowMs) {
  return {
    code,
    plantId: '',
    category: '',
    batchId,
    status: 'unclaimed',
    members: [],
    energy: 0,
    streak: 0,
    careDays: 0,
    harmony: 0,
    waterTotal: 0,
    fertilizerTotal: 0,
    sunTotal: 0,
    careTotal: 0,
    daily: null,
    lastCareDate: '',
    lastCareAtMs: 0,
    lastCareBy: '',
    createdAtMs: nowMs,
    activatedAtMs: 0,
    pairedAtMs: 0,
    boundAtMs: 0,
    revealAtMs: 0,
    updatedAtMs: nowMs,
    completedAtMs: 0
  }
}

function defaultBatchName() {
  const now = new Date(Date.now() + 8 * 60 * 60 * 1000)
  return `${now.getUTCMonth() + 1}月${now.getUTCDate()}日 · 双人花园卡`
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let cursor = 0
  async function run() {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await worker(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

async function createQr(code, batchId) {
  const qr = await cloud.openapi.wxacode.getUnlimited({
    scene: code,
    page: 'pages/adopt/index',
    width: 430,
    checkPath: false,
    envVersion: process.env.QR_ENV_VERSION || 'trial',
    autoColor: false,
    lineColor: { r: 63, g: 107, b: 78 }
  })
  if (qr.errCode && qr.errCode !== 0) {
    throw new Error(qr.errMsg || `wxacode error ${qr.errCode}`)
  }
  if (!qr.buffer) throw new Error('小程序码没有返回图片')
  const upload = await cloud.uploadFile({
    cloudPath: `qrcodes/${batchId}/${code}.png`,
    fileContent: qr.buffer
  })
  return upload.fileID
}

async function whoami(openid) {
  await ensureCollections()
  return {
    openid,
    isAdmin: isAdmin(openid),
    adminConfigured: adminOpenids().length > 0 || String(process.env.ALLOW_ANY_ADMIN || '').toLowerCase() === 'true',
    envVersion: process.env.QR_ENV_VERSION || 'trial'
  }
}

async function createBatch(openid, event) {
  assertAdmin(openid)
  const count = Math.max(1, Math.min(12, Number(event.count) || 12))
  const now = Date.now()
  let batchId = String(event.batchId || '').trim()
  let existingBatch = null

  if (batchId) {
    const result = await db.collection('code_batches').doc(batchId).get().catch(() => null)
    existingBatch = result && result.data
    if (!existingBatch) throw businessError('NOT_FOUND', '找不到这一批花园卡')
  } else {
    batchId = `B${now.toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`
  }

  const name = String(event.name || (existingBatch && existingBatch.name) || defaultBatchName())
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 28) || defaultBatchName()
  const offset = existingBatch ? Number(existingBatch.count || 0) : 0
  const created = []

  if (!existingBatch) {
    await db.collection('code_batches').doc(batchId).set({
      data: {
        name,
        createdBy: openid,
        createdAtMs: now,
        updatedAtMs: now,
        count: 0,
        status: 'generating',
        plantCounts: {}
      }
    })
  }

  for (let i = 0; i < count; i += 1) {
    const code = await uniqueCode()
    const garden = newGarden(code, batchId, now + i)
    await db.collection('gardens').doc(code).set({ data: garden })
    await db.collection('codes').doc(code).set({
      data: {
        code,
        gardenId: code,
        batchId,
        plantId: '',
        createdAtMs: now + i,
        createdBy: openid,
        revoked: false,
        qrFileId: '',
        qrError: ''
      }
    })
    created.push({ code })
  }

  const qrResults = await mapLimit(created, 4, async (item) => {
    try {
      const fileID = await createQr(item.code, batchId)
      await db.collection('codes').doc(item.code).update({
        data: { qrFileId: fileID, qrError: '' }
      })
      return { code: item.code, fileID, error: '' }
    } catch (error) {
      console.error('[qr]', item.code, error)
      const message = String(error.message || error.errMsg || '生成失败').slice(0, 120)
      await db.collection('codes').doc(item.code).update({
        data: { qrError: message }
      }).catch(() => null)
      return { code: item.code, fileID: '', error: message }
    }
  })

  const plantCounts = {}
  const qrFailures = qrResults.filter((item) => item.error).length
  const totalCount = offset + count
  const status = qrFailures ? 'partial' : 'ready'
  await db.collection('code_batches').doc(batchId).update({
    data: {
      name,
      count: totalCount,
      plantCounts,
      status,
      updatedAtMs: Date.now()
    }
  })

  return {
    batch: {
      _id: batchId,
      name,
      count: totalCount,
      plantCounts,
      status,
      createdAtMs: existingBatch ? existingBatch.createdAtMs : now,
      updatedAtMs: Date.now()
    },
    codes: created.map((item, index) => ({
      code: item.code,
      plant: item.plantId ? publicPlant(item.plantId) : { id: '', name: '待选花/草', rarity: 'common', rarityName: '', category: '' },
      qrFileId: qrResults[index].fileID,
      qrError: qrResults[index].error
    })),
    qrFailures
  }
}

function publicPlant(plantId) {
  if (!plantId) return { id: '', name: '待选花/草', rarity: 'common', rarityName: '', category: '' }
  const plant = plantOf(plantId)
  return {
    id: plant.id,
    name: plant.name,
    rarity: plant.rarity,
    rarityName: plant.rarityName,
    category: plant.category
  }
}

async function listBatches(openid) {
  assertAdmin(openid)
  try {
    const result = await db.collection('code_batches')
      .orderBy('createdAtMs', 'desc')
      .limit(20)
      .get()
    return { batches: result.data || [] }
  } catch (error) {
    const result = await db.collection('code_batches').limit(20).get()
    return {
      batches: (result.data || []).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
    }
  }
}

async function listCodes(openid, event) {
  assertAdmin(openid)
  const batchId = String(event.batchId || '').trim()
  if (!batchId) throw businessError('BAD_BATCH', '缺少批次编号')
  const page = Math.max(0, Number(event.page) || 0)
  const pageSize = 20
  const countResult = await db.collection('codes').where({ batchId }).count()
  let codeDocs
  try {
    const result = await db.collection('codes')
      .where({ batchId })
      .orderBy('createdAtMs', 'asc')
      .skip(page * pageSize)
      .limit(pageSize)
      .get()
    codeDocs = result.data || []
  } catch (error) {
    console.warn('[codes] ordered query failed, falling back', error)
    const result = await db.collection('codes')
      .where({ batchId })
      .skip(page * pageSize)
      .limit(pageSize)
      .get()
    codeDocs = result.data || []
  }
  const ids = codeDocs.map((item) => item.gardenId || item.code)
  const gardens = {}
  for (const group of chunk(ids, 20)) {
    const gardenResult = await db.collection('gardens').where({ _id: _.in(group) }).limit(100).get()
    ;(gardenResult.data || []).forEach((garden) => {
      gardens[garden._id] = garden
    })
  }
  const fileIDs = codeDocs.map((item) => item.qrFileId).filter(Boolean)
  const urlMap = {}
  if (fileIDs.length) {
    try {
      const urls = await cloud.getTempFileURL({ fileList: fileIDs })
      ;(urls.fileList || []).forEach((item) => {
        if (item.tempFileURL) urlMap[item.fileID] = item.tempFileURL
      })
    } catch (error) {
      console.warn('[qr] temp url failed', error)
    }
  }
  return {
    total: countResult.total || 0,
    page,
    pageSize,
    codes: codeDocs.map((item) => {
      const garden = gardens[item.gardenId] || {}
      const members = garden.members || []
      const plantId = item.plantId || garden.plantId
      return {
        code: item.code,
        plant: plantId ? publicPlant(plantId) : { id: '', name: '待选花/草', rarity: 'common', rarityName: '', category: '' },
        qrFileId: item.qrFileId || '',
        qrUrl: urlMap[item.qrFileId] || '',
        qrError: item.qrError || '',
        revoked: Boolean(item.revoked),
        createdAtMs: item.createdAtMs,
        status: garden.status || 'unclaimed',
        memberCount: members.length
      }
    })
  }
}

async function regenerateQr(openid, event) {
  assertAdmin(openid)
  const code = String(event.code || '').trim().toUpperCase()
  const result = await db.collection('codes').doc(code).get().catch(() => null)
  const codeDoc = result && result.data
  if (!codeDoc) throw businessError('NOT_FOUND', '找不到这个花园口令')
  const fileID = await createQr(code, codeDoc.batchId)
  await db.collection('codes').doc(code).update({
    data: { qrFileId: fileID, qrError: '' }
  })
  return { code, qrFileId: fileID }
}

async function revoke(openid, event) {
  assertAdmin(openid)
  const code = String(event.code || '').trim().toUpperCase()
  const result = await db.collection('codes').doc(code).get().catch(() => null)
  const codeDoc = result && result.data
  if (!codeDoc) throw businessError('NOT_FOUND', '找不到这个花园口令')
  await db.collection('codes').doc(code).update({ data: { revoked: true } })
  const gardenResult = await db.collection('gardens').doc(code).get().catch(() => null)
  const garden = gardenResult && gardenResult.data
  if (garden && (garden.members || []).length < 2) {
    await db.collection('gardens').doc(code).update({ data: { status: 'revoked' } })
  }
  return { code, revoked: true }
}

async function stats(openid) {
  assertAdmin(openid)
  const [codes, paired, waiting, unclaimed, batches] = await Promise.all([
    db.collection('codes').count(),
    db.collection('gardens').where({ status: 'paired' }).count(),
    db.collection('gardens').where({ status: 'waiting' }).count(),
    db.collection('gardens').where({ status: 'unclaimed' }).count(),
    db.collection('code_batches').count()
  ])
  return {
    codes: codes.total || 0,
    paired: paired.total || 0,
    waiting: waiting.total || 0,
    unclaimed: unclaimed.total || 0,
    batches: batches.total || 0
  }
}

const handlers = {
  whoami,
  createBatch,
  listBatches,
  listCodes,
  regenerateQr,
  revoke,
  stats
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const action = event && event.action
  if (!OPENID) return fail(businessError('NO_OPENID', '请先登录微信'))
  if (!handlers[action]) return fail(businessError('BAD_ACTION', '未知的管理指令'))
  try {
    const data = await handlers[action](OPENID, event)
    return ok(data)
  } catch (error) {
    console.error('[admin]', action, error)
    return fail(error)
  }
}
