const cloud = require('wx-server-sdk')
const crypto = require('crypto')
const {
  PLANTS,
  TASKS,
  DAY_MS,
  REVEAL_DAYS,
  businessError,
  dayKey,
  categoryOfPlant,
  normalizeProfile,
  defaultProfile,
  newGarden,
  choosePlant,
  publicGarden,
  publicPlant,
  applyCare,
  validateCode,
  isMember,
  dayState
} = require('./core')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const COLLECTIONS = {
  gardens: 'gardens',
  codes: 'codes',
  members: 'garden_members',
  users: 'users',
  logs: 'care_logs'
}
const CATEGORY_CHOICES = [
  { value: 'flower', label: '花', copy: '想和 TA 一起养一株会开花的植物' },
  { value: 'grass', label: '草', copy: '想和 TA 一起养一株安静生长的草' }
]

let collectionsReady = false

async function ensureCollections() {
  if (collectionsReady) return
  if (typeof db.createCollection !== 'function') {
    collectionsReady = true
    return
  }
  for (const name of Object.values(COLLECTIONS)) {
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

function ok(data) {
  return { ok: true, data }
}

function fail(error) {
  return {
    ok: false,
    code: error.code || 'ERROR',
    message: error.isBusiness ? error.message : '花园暂时有点忙，请稍后再试'
  }
}

function shortHash(value) {
  return crypto.createHash('sha1').update(String(value)).digest('hex').slice(0, 16)
}

function memberDocId(gardenId, openid) {
  return `${gardenId}_${shortHash(openid)}`
}

function careLogId(gardenId, openid, dateKeyValue, type) {
  return `${gardenId}_${shortHash(`${openid}_${dateKeyValue}_${type}`)}`
}

function chunk(list, size) {
  const result = []
  for (let i = 0; i < list.length; i += size) result.push(list.slice(i, i + size))
  return result
}

async function readDoc(collection, id) {
  try {
    const result = await db.collection(collection).doc(id).get()
    return result.data || null
  } catch (error) {
    return null
  }
}

async function getProfiles(openids) {
  const unique = Array.from(new Set((openids || []).filter(Boolean)))
  if (!unique.length) return {}
  const profiles = {}
  for (const ids of chunk(unique, 20)) {
    const result = await db.collection(COLLECTIONS.users)
      .where({ _id: _.in(ids) })
      .limit(100)
      .get()
    ;(result.data || []).forEach((profile) => {
      profiles[profile._id] = {
        nickname: profile.nickname,
        avatarId: profile.avatarId
      }
    })
  }
  return profiles
}

async function getLogs(gardenId, limit = 12) {
  try {
    const result = await db.collection(COLLECTIONS.logs)
      .where({ gardenId })
      .orderBy('createdAtMs', 'desc')
      .limit(limit)
      .get()
    return result.data || []
  } catch (error) {
    console.warn('[logs] ordered query failed, falling back', error)
    const result = await db.collection(COLLECTIONS.logs)
      .where({ gardenId })
      .limit(40)
      .get()
    return (result.data || [])
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, limit)
  }
}

async function getGardenView(garden, openid, includeLogs = true) {
  garden = await ensureActivityCycle(garden)
  const memberIds = (garden.members || []).map((member) => member.openid)
  const profiles = await getProfiles(memberIds)
  const logs = includeLogs ? await getLogs(garden._id) : []
  return publicGarden(garden, openid, profiles, logs, Date.now())
}

async function ensureActivityCycle(garden) {
  if (!garden || !garden._id) return garden
  if ((garden.members || []).length < 2) return garden
  const now = Date.now()
  let update = null
  if (!garden.boundAtMs) {
    update = {
      boundAtMs: now,
      revealAtMs: now + DAY_MS * REVEAL_DAYS,
      updatedAtMs: now
    }
  } else {
    const maxRevealAt = Number(garden.boundAtMs) + DAY_MS * REVEAL_DAYS
    if (!garden.revealAtMs || Number(garden.revealAtMs) > maxRevealAt) {
      update = { revealAtMs: maxRevealAt, updatedAtMs: now }
    }
  }
  if (!update) return garden
  await db.collection(COLLECTIONS.gardens).doc(garden._id).update({ data: update }).catch(() => null)
  return Object.assign({}, garden, update)
}

async function ensureProfile(openid, event) {
  const existing = await readDoc(COLLECTIONS.users, openid)
  const now = Date.now()
  if (existing) {
    if (event && (event.nickname || event.avatarId)) {
      const profile = normalizeProfile({
        nickname: event.nickname || existing.nickname,
        avatarId: event.avatarId || existing.avatarId
      }, openid)
      await db.collection(COLLECTIONS.users).doc(openid).update({
        data: {
          nickname: profile.nickname,
          avatarId: profile.avatarId,
          updatedAtMs: now
        }
      })
      return profile
    }
    return {
      nickname: existing.nickname || defaultProfile(openid).nickname,
      avatarId: existing.avatarId || defaultProfile(openid).avatarId
    }
  }
  const profile = normalizeProfile(event || {}, openid)
  await db.collection(COLLECTIONS.users).doc(openid).set({
    data: {
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      createdAtMs: now,
      updatedAtMs: now
    }
  })
  return profile
}

async function runTransaction(handler) {
  let lastError
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await db.runTransaction(handler)
    } catch (error) {
      lastError = error
      if (error && error.isBusiness) throw error
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 40 + attempt * 60))
    }
  }
  throw lastError
}

async function session(openid) {
  await ensureCollections()
  const user = await readDoc(COLLECTIONS.users, openid)
  return {
    profile: user ? { nickname: user.nickname, avatarId: user.avatarId } : null,
    fallbackProfile: defaultProfile(openid),
    serverDay: dayKey(Date.now())
  }
}

async function saveProfile(openid, event) {
  const profile = await ensureProfile(openid, event)
  return { profile }
}

async function preview(openid, event) {
  await ensureCollections()
  const code = validateCode(event.code)
  const codeDoc = await readDoc(COLLECTIONS.codes, code)
  if (!codeDoc) throw businessError('NOT_FOUND', '没有找到这张共植卡')
  const garden = await readDoc(COLLECTIONS.gardens, code)
  if (!garden) throw businessError('NOT_FOUND', '这株植物还没有种下')
  const member = isMember(garden, openid)
  const revoked = Boolean(codeDoc.revoked)
  if (revoked && !member) throw businessError('REVOKED', '这张共植卡已经失效了')
  const view = await getGardenView(garden, openid, false)
  return {
    code,
    garden: view,
    categoryChoices: CATEGORY_CHOICES,
    revoked,
    canClaim: !member && (garden.members || []).length < 2 && !revoked,
    needsPartner: member && (garden.members || []).length === 1
  }
}

async function claim(openid, event) {
  await ensureCollections()
  const code = validateCode(event.code)
  const profile = await ensureProfile(openid, event)
  const now = Date.now()

  const result = await runTransaction(async (transaction) => {
    const codeResult = await transaction.collection(COLLECTIONS.codes).doc(code).get()
    const codeDoc = codeResult.data
    if (!codeDoc) throw businessError('NOT_FOUND', '没有找到这张共植卡')
    if (codeDoc.revoked) throw businessError('REVOKED', '这张共植卡已经失效了')

    const gardenResult = await transaction.collection(COLLECTIONS.gardens).doc(code).get()
    const garden = gardenResult.data
    if (!garden) throw businessError('NOT_FOUND', '这株植物还没有种下')
    const members = (garden.members || []).slice()
    if (members.some((member) => member.openid === openid)) {
      return {
        newlyJoined: false,
        role: members.find((member) => member.openid === openid).role
      }
    }
    if (members.length >= 2) throw businessError('FULL', '这株植物已经有两位照料人了')

    const role = members.length === 0 ? 'creator' : 'partner'
    const category = event.category === 'flower' ? 'flower' : event.category === 'grass' ? 'grass' : ''
    const plantId = garden.plantId || ''
    let resolvedCategory = garden.category || categoryOfPlant(plantId)
    let resolvedPlantId = plantId

    if (!resolvedPlantId) {
      if (!category) throw businessError('BAD_CATEGORY', '请先选择花或草')
      const chosen = choosePlant(category)
      resolvedPlantId = chosen.id
      resolvedCategory = category
    }

    members.push({ openid, role, joinedAtMs: now })
    const paired = members.length >= 2
    const update = {
      members,
      plantId: resolvedPlantId,
      category: resolvedCategory,
      status: paired ? 'paired' : 'waiting',
      activatedAtMs: garden.activatedAtMs || now,
      updatedAtMs: now
    }
    if (paired) {
      update.pairedAtMs = now
      update.boundAtMs = now
      update.revealAtMs = now + DAY_MS * REVEAL_DAYS
    }
    await transaction.collection(COLLECTIONS.gardens).doc(code).update({ data: update })
    await transaction.collection(COLLECTIONS.members).doc(memberDocId(code, openid)).set({
      data: {
        gardenId: code,
        openid,
        role,
        joinedAtMs: now,
        nickname: profile.nickname,
        avatarId: profile.avatarId
      }
    })
    return { newlyJoined: true, role, paired }
  })

  const garden = await readDoc(COLLECTIONS.gardens, code)
  return {
    newlyJoined: result.newlyJoined,
    role: result.role,
    garden: await getGardenView(garden, openid, true)
  }
}

async function getGarden(openid, event) {
  const code = validateCode(event.code)
  const garden = await readDoc(COLLECTIONS.gardens, code)
  if (!garden) throw businessError('NOT_FOUND', '这株植物还没有种下')
  if (!isMember(garden, openid)) throw businessError('NOT_MEMBER', '先扫码加入这座花园吧')
  return { garden: await getGardenView(garden, openid, true) }
}

async function care(openid, event) {
  const code = validateCode(event.code)
  const type = String(event.type || '')
  if (!TASKS[type]) throw businessError('BAD_TYPE', '不认识这种照顾方式')
  const now = Date.now()
  const today = dayKey(now)
  const logId = careLogId(code, openid, today, type)

  const cared = await runTransaction(async (transaction) => {
    const gardenResult = await transaction.collection(COLLECTIONS.gardens).doc(code).get()
    const garden = gardenResult.data
    if (!garden) throw businessError('NOT_FOUND', '这株植物还没有种下')
    if (!isMember(garden, openid)) throw businessError('NOT_MEMBER', '你还没有加入这座花园')
    const applied = applyCare(garden, openid, type, now)
    const next = applied.garden
    await transaction.collection(COLLECTIONS.gardens).doc(code).update({
      data: {
        energy: next.energy,
        // 云数据库 update 会深度合并对象；daily 初始为 null 时必须整体替换。
        daily: _.set(next.daily),
        streak: next.streak,
        careDays: next.careDays,
        harmony: next.harmony,
        waterTotal: next.waterTotal,
        fertilizerTotal: next.fertilizerTotal,
        sunTotal: next.sunTotal,
        careTotal: next.careTotal,
        lastCareDate: next.lastCareDate,
        lastCareAtMs: next.lastCareAtMs,
        lastCareBy: next.lastCareBy,
        updatedAtMs: next.updatedAtMs,
        boundAtMs: next.boundAtMs,
        revealAtMs: next.revealAtMs
      }
    })
    await transaction.collection(COLLECTIONS.logs).doc(logId).set({
      data: {
        gardenId: code,
        openid,
        type,
        dateKey: today,
        gain: applied.result.gain,
        syncBonus: applied.result.syncBonus,
        createdAtMs: now
      }
    })
    return applied.result
  })

  const garden = await readDoc(COLLECTIONS.gardens, code)
  return {
    result: cared,
    garden: await getGardenView(garden, openid, true)
  }
}

async function myGardens(openid) {
  await ensureCollections()
  let membershipData
  try {
    const memberships = await db.collection(COLLECTIONS.members)
      .where({ openid })
      .orderBy('joinedAtMs', 'desc')
      .limit(30)
      .get()
    membershipData = memberships.data || []
  } catch (error) {
    console.warn('[members] ordered query failed, falling back', error)
    const memberships = await db.collection(COLLECTIONS.members)
      .where({ openid })
      .limit(50)
      .get()
    membershipData = (memberships.data || [])
      .sort((a, b) => (b.joinedAtMs || 0) - (a.joinedAtMs || 0))
      .slice(0, 30)
  }
  const ids = membershipData.map((item) => item.gardenId)
  if (!ids.length) return { gardens: [] }
  const gardens = []
  for (const group of chunk(ids, 20)) {
    const result = await db.collection(COLLECTIONS.gardens)
      .where({ _id: _.in(group) })
      .limit(100)
      .get()
    gardens.push(...(result.data || []))
  }
  const partnerIds = []
  gardens.forEach((garden) => {
    (garden.members || []).forEach((member) => {
      if (member.openid !== openid) partnerIds.push(member.openid)
    })
  })
  const profiles = await getProfiles(partnerIds)
  const now = Date.now()
  const list = gardens.map((garden) => {
    const view = publicGarden(garden, openid, profiles, [], now)
    return {
      code: view.code,
      gardenNo: view.gardenNo,
      category: view.category,
      categoryLabel: view.categoryLabel,
      plant: view.plant,
      status: view.status,
      memberCount: view.memberCount,
      partner: view.partner,
      myRole: view.myRole,
      isFull: view.isFull,
      energy: view.energy,
      percent: view.percent,
      percentExact: view.percentExact,
      day: view.day,
      daysLeft: view.daysLeft,
      revealed: view.revealed,
      streak: view.streak,
      harmony: view.harmony,
      today: view.today,
      updatedAtMs: view.updatedAtMs,
      lastCareAtMs: view.lastCareAtMs,
      boundAtMs: view.boundAtMs
    }
  })
  list.sort((a, b) => b.updatedAtMs - a.updatedAtMs)
  return { gardens: list }
}

async function stats(openid) {
  await ensureCollections()
  const memberships = await db.collection(COLLECTIONS.members)
    .where({ openid })
    .limit(100)
    .get()
  const ids = (memberships.data || []).map((item) => item.gardenId)
  if (!ids.length) {
    return { gardenCount: 0, pairedCount: 0, careTotal: 0, harmony: 0, streakBest: 0, collectedIds: [] }
  }
  const gardens = []
  for (const group of chunk(ids, 20)) {
    const result = await db.collection(COLLECTIONS.gardens)
      .where({ _id: _.in(group) })
      .limit(100)
      .get()
    gardens.push(...(result.data || []))
  }
  return {
    gardenCount: gardens.length,
    pairedCount: gardens.filter((garden) => (garden.members || []).length >= 2).length,
    careTotal: gardens.reduce((sum, garden) => sum + (garden.careTotal || 0), 0),
    harmony: gardens.reduce((sum, garden) => sum + (garden.harmony || 0), 0),
    streakBest: gardens.reduce((max, garden) => Math.max(max, garden.streak || 0), 0),
    collectedIds: Array.from(new Set(gardens
      .filter((garden) => dayState(garden, Date.now()).revealed)
      .map((garden) => garden.plantId)
      .filter(Boolean)))
  }
}

async function handbook(openid) {
  const info = await stats(openid)
  return {
    collectedIds: info.collectedIds,
    total: PLANTS.length,
    gardenCount: info.gardenCount,
    categories: CATEGORY_CHOICES
  }
}

async function allPlants() {
  return {
    plants: PLANTS.map((plant) => publicPlant(plant.id)),
    categories: CATEGORY_CHOICES,
    serverDay: dayKey(Date.now())
  }
}

const handlers = {
  session,
  saveProfile,
  preview,
  claim,
  getGarden,
  care,
  myGardens,
  stats,
  handbook,
  allPlants
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const action = event && event.action
  if (!OPENID) return fail(businessError('NO_OPENID', '请先登录微信'))
  if (!handlers[action]) return fail(businessError('BAD_ACTION', '未知的花园指令'))
  try {
    return ok(await handlers[action](OPENID, event))
  } catch (error) {
    console.error('[garden]', action, error)
    return fail(error)
  }
}
