const { PLANTS, PLANT_MAP } = require('./plants')

const DAY_MS = 86400000
const DAY_OFFSET_MS = 8 * 60 * 60 * 1000
const REVEAL_DAYS = 3
const SYNC_BONUS = 15
const TASKS = {
  water: { label: '浇水', energy: 10 },
  fertilizer: { label: '施肥', energy: 15 },
  sun: { label: '晒太阳', energy: 10 }
}
const AVATAR_IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8']
const STAGES = [
  { index: 0, name: '种子', short: '入土', min: 0, max: 19, hint: '它正在土里悄悄醒来' },
  { index: 1, name: '萌芽', short: '萌芽', min: 20, max: 39, hint: '两片小叶子探出了头' },
  { index: 2, name: '展叶', short: '展叶', min: 40, max: 59, hint: '绿色的日子正在舒展开' },
  { index: 3, name: '含苞', short: '含苞', min: 60, max: 79, hint: '有一个小小的心事快要藏不住了' },
  { index: 4, name: '盛放', short: '盛放', min: 80, max: 100, hint: '它把最好的样子开给你们看' }
]

function businessError(code, message) {
  const error = new Error(message || code)
  error.code = code
  error.isBusiness = true
  return error
}

function dayKey(ms) {
  return new Date(Number(ms) + DAY_OFFSET_MS).toISOString().slice(0, 10)
}

function previousDayKey(key) {
  const date = new Date(`${key}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

function daysBetween(startKey, endKey) {
  const start = Date.parse(`${startKey}T00:00:00.000Z`)
  const end = Date.parse(`${endKey}T00:00:00.000Z`)
  return Math.max(0, Math.round((end - start) / DAY_MS))
}

function hashText(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function gardenNo(code) {
  return String(hashText(code) % 10000).padStart(4, '0')
}

function normalizeNickname(value, seed = 'garden') {
  const raw = String(value || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const chars = Array.from(raw).slice(0, 8)
  if (chars.length) return chars.join('')
  return `花友${String(hashText(seed) % 90 + 10)}`
}

function normalizeAvatar(value, seed = 'garden') {
  if (AVATAR_IDS.includes(value)) return value
  return AVATAR_IDS[hashText(seed) % AVATAR_IDS.length]
}

function normalizeProfile(input, openid) {
  return {
    nickname: normalizeNickname(input && input.nickname, openid),
    avatarId: normalizeAvatar(input && input.avatarId, openid)
  }
}

function defaultProfile(openid) {
  return normalizeProfile({}, openid || 'anon')
}

function categoryOfPlant(plantId) {
  const plant = PLANT_MAP[plantId]
  return plant ? (plant.category === 'flower' ? 'flower' : 'grass') : ''
}

function newGarden(code, batchId, nowMs, plantId = '', category = '') {
  return {
    code,
    plantId: plantId || '',
    category: category || categoryOfPlant(plantId),
    batchId: batchId || '',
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

function choosePlant(category) {
  const list = PLANTS.filter((plant) => (category === 'flower' ? plant.category === 'flower' : plant.category === 'grass'))
  if (!list.length) throw businessError('BAD_CATEGORY', '请选择花或草')
  return list[Math.floor(Math.random() * list.length)]
}

function dayState(garden, nowMs) {
  const boundAt = Number(garden.boundAtMs || garden.pairedAtMs || 0)
  if (!boundAt) return { day: 0, revealed: false, revealAtMs: 0, daysLeft: null }
  const maxRevealAt = boundAt + DAY_MS * REVEAL_DAYS
  const revealAtMs = Math.min(Number(garden.revealAtMs || maxRevealAt), maxRevealAt)
  const elapsed = Math.max(0, Number(nowMs) - boundAt)
  return {
    day: Math.min(REVEAL_DAYS, Math.floor(elapsed / DAY_MS) + 1),
    revealed: Number(nowMs) >= revealAtMs,
    revealAtMs,
    daysLeft: Math.max(0, Math.ceil((revealAtMs - Number(nowMs)) / DAY_MS))
  }
}

function stageIndex(energy) {
  const percent = Math.max(0, Math.min(100, Number(energy || 0) / 5.95))
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (percent >= STAGES[i].min) return i
  }
  return 0
}

function publicPlant(plantId) {
  const plant = PLANT_MAP[plantId] || PLANTS[0]
  return {
    id: plant.id,
    name: plant.name,
    english: plant.english,
    category: plant.category,
    categoryLabel: plant.categoryLabel,
    rarity: plant.rarity,
    rarityName: plant.rarityName,
    tagline: plant.tagline,
    flowerLanguage: plant.flowerLanguage,
    description: plant.description,
    tip: plant.tip,
    image: `/assets/plants/full/${plant.id}.png`
  }
}

function profileFor(openid, profiles) {
  return (profiles && profiles[openid]) || defaultProfile(openid)
}

function publicMember(member, viewerOpenid, profiles) {
  const profile = profileFor(member.openid, profiles)
  return {
    nickname: profile.nickname,
    avatarId: profile.avatarId,
    role: member.role,
    isMe: member.openid === viewerOpenid
  }
}

function displayTime(ms) {
  const date = new Date(Number(ms) + DAY_OFFSET_MS)
  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`
}

function actionName(type) {
  return TASKS[type] ? `${TASKS[type].label}了` : '照顾了它'
}

function publicLogs(logs, viewerOpenid, profiles) {
  return (logs || []).map((log) => {
    const profile = profileFor(log.openid, profiles)
    return {
      id: log._id || '',
      type: log.type,
      actor: log.openid === viewerOpenid ? '你' : profile.nickname,
      actorAvatarId: profile.avatarId,
      action: actionName(log.type),
      time: displayTime(log.createdAtMs),
      gain: log.gain || 0
    }
  })
}

function energyTitle(energy) {
  if (energy >= 480) return '满盛'
  if (energy >= 360) return '盛放'
  if (energy >= 240) return '初绽'
  return '共同成长'
}

function publicGarden(garden, viewerOpenid, profiles, logs, nowMs) {
  const today = dayKey(nowMs)
  const members = garden.members || []
  const viewerMember = members.find((member) => member.openid === viewerOpenid)
  const partnerMember = members.find((member) => member.openid !== viewerOpenid)
  const profiledMembers = members.map((member) => publicMember(member, viewerOpenid, profiles))
  const partner = partnerMember ? publicMember(partnerMember, viewerOpenid, profiles) : null
  const creator = members[0] ? publicMember(members[0], viewerOpenid, profiles) : null
  const rawDaily = garden.daily && garden.daily.date === today ? garden.daily : null
  const daily = {
    date: rawDaily ? rawDaily.date : today,
    water: rawDaily ? (rawDaily.water || []) : [],
    fertilizer: rawDaily ? (rawDaily.fertilizer || []) : [],
    sun: rawDaily ? (rawDaily.sun || []) : [],
    participants: rawDaily ? (rawDaily.participants || []) : [],
    synced: rawDaily ? Boolean(rawDaily.synced) : false
  }
  const myWatered = Boolean(viewerMember && daily.water.includes(viewerOpenid))
  const myFertilized = Boolean(viewerMember && daily.fertilizer.includes(viewerOpenid))
  const mySun = Boolean(viewerMember && daily.sun.includes(viewerOpenid))
  const partnerWatered = Boolean(partnerMember && daily.water.includes(partnerMember.openid))
  const partnerFertilized = Boolean(partnerMember && daily.fertilizer.includes(partnerMember.openid))
  const partnerSun = Boolean(partnerMember && daily.sun.includes(partnerMember.openid))
  const state = dayState(garden, nowMs)
  const category = garden.category || categoryOfPlant(garden.plantId)
  const plant = state.revealed ? publicPlant(garden.plantId) : null
  const status = members.length >= 2 ? 'paired' : (members.length === 1 ? 'waiting' : 'unclaimed')
  return {
    code: garden.code || garden._id,
    gardenNo: gardenNo(garden.code || garden._id),
    plant,
    category,
    categoryLabel: category === 'flower' ? '花' : category === 'grass' ? '草' : '',
    mysteryImage: '/assets/plants/full/mystery-seed.png',
    status: garden.status === 'revoked' ? 'revoked' : status,
    memberCount: members.length,
    members: profiledMembers,
    creator,
    partner,
    isMember: Boolean(viewerMember),
    myRole: viewerMember ? viewerMember.role : '',
    isFull: members.length >= 2,
    canCare: Boolean(viewerMember && members.length >= 2 && !state.revealed),
    energy: garden.energy || 0,
    personality: energyTitle(garden.energy || 0),
    day: state.day,
    daysLeft: state.daysLeft,
    revealed: state.revealed,
    revealAtMs: state.revealAtMs,
    boundAtMs: garden.boundAtMs || garden.pairedAtMs || 0,
    streak: garden.streak || 0,
    careDays: garden.careDays || 0,
    harmony: garden.harmony || 0,
    careTotal: garden.careTotal || 0,
    waterTotal: garden.waterTotal || 0,
    fertilizerTotal: garden.fertilizerTotal || 0,
    sunTotal: garden.sunTotal || 0,
    today: {
      date: today,
      water: myWatered,
      fertilizer: myFertilized,
      sun: mySun,
      partnerWater: partnerWatered,
      partnerFertilizer: partnerFertilized,
      partnerSun,
      myComplete: myWatered && myFertilized && mySun,
      partnerComplete: partnerWatered && partnerFertilized && partnerSun,
      synced: Boolean(daily.synced),
      careCount: daily.participants.length
    },
    tasks: Object.entries(TASKS).map(([type, value]) => ({
      type,
      label: value.label,
      energy: value.energy
    })),
    certificateReady: Boolean(viewerMember && state.revealed),
    certificateTitle: energyTitle(garden.energy || 0),
    percent: Math.min(100, Math.round((garden.energy || 0) / 5.95)),
    percentExact: Number(Math.min(100, (garden.energy || 0) / 5.95).toFixed(1)),
    stage: state.revealed ? 4 : 0,
    stageName: state.revealed ? '已揭晓' : '神秘生长',
    stageHint: state.revealed ? '它已经来到你们面前' : '第 3 天才知道它是谁',
    logs: publicLogs(logs, viewerOpenid, profiles),
    createdAtMs: garden.createdAtMs || 0,
    activatedAtMs: garden.activatedAtMs || 0,
    pairedAtMs: garden.pairedAtMs || 0,
    updatedAtMs: garden.updatedAtMs || 0,
    lastCareAtMs: garden.lastCareAtMs || 0,
    completedAtMs: garden.completedAtMs || 0
  }
}

function applyCare(garden, openid, type, nowMs) {
  if (!TASKS[type]) throw businessError('BAD_TYPE', '不认识这种照顾方式')
  if (!garden.members || garden.members.length < 2) throw businessError('NOT_PAIRED', '等另一个人来了，再一起照顾它吧')
  if (!garden.members.some((member) => member.openid === openid)) throw businessError('NOT_MEMBER', '你还没有加入这座花园')
  if (!garden.boundAtMs) {
    garden = Object.assign({}, garden, {
      boundAtMs: nowMs,
      revealAtMs: nowMs + DAY_MS * REVEAL_DAYS
    })
  }
  const state = dayState(garden, nowMs)
  if (state.revealed) throw businessError('FINISHED', '3 天养育已经结束，植物已经在纪念页里了')
  const today = dayKey(nowMs)
  const raw = garden.daily && garden.daily.date === today ? garden.daily : null
  const daily = {
    date: today,
    water: raw ? (raw.water || []).slice() : [],
    fertilizer: raw ? (raw.fertilizer || []).slice() : [],
    sun: raw ? (raw.sun || []).slice() : [],
    participants: raw ? (raw.participants || []).slice() : [],
    synced: raw ? Boolean(raw.synced) : false
  }
  const bucket = daily[type]
  if (bucket.includes(openid)) throw businessError('ALREADY_DONE', `今天已经${TASKS[type].label}过了`)
  bucket.push(openid)
  if (!daily.participants.includes(openid)) daily.participants.push(openid)
  let gain = TASKS[type].energy
  let syncBonus = 0
  if (daily.participants.length >= 2 && !daily.synced) {
    daily.synced = true
    syncBonus = SYNC_BONUS
    gain += SYNC_BONUS
  }
  let streak = garden.streak || 0
  let careDays = garden.careDays || 0
  if (garden.lastCareDate !== today) {
    streak = garden.lastCareDate === previousDayKey(today) ? streak + 1 : 1
    careDays += 1
  }
  const maxRevealAt = Number(garden.boundAtMs) + DAY_MS * REVEAL_DAYS
  const next = Object.assign({}, garden, {
    energy: (garden.energy || 0) + gain,
    daily,
    streak,
    careDays,
    harmony: (garden.harmony || 0) + (syncBonus ? 1 : 0),
    waterTotal: (garden.waterTotal || 0) + (type === 'water' ? 1 : 0),
    fertilizerTotal: (garden.fertilizerTotal || 0) + (type === 'fertilizer' ? 1 : 0),
    sunTotal: (garden.sunTotal || 0) + (type === 'sun' ? 1 : 0),
    careTotal: (garden.careTotal || 0) + 1,
    lastCareDate: today,
    lastCareAtMs: nowMs,
    lastCareBy: openid,
    updatedAtMs: nowMs,
    revealAtMs: Math.min(Number(garden.revealAtMs || maxRevealAt), maxRevealAt)
  })
  return {
    garden: next,
    result: {
      type,
      gain,
      syncBonus,
      energy: next.energy,
      streak,
      day: state.day
    }
  }
}

function validateCode(code) {
  const value = String(code || '').trim().toUpperCase()
  if (!/^[A-Z2-9]{8}$/.test(value)) throw businessError('BAD_CODE', '花园口令不正确')
  return value
}

function isMember(garden, openid) {
  return Boolean(garden && (garden.members || []).some((member) => member.openid === openid))
}

module.exports = {
  DAY_MS,
  REVEAL_DAYS,
  SYNC_BONUS,
  TASKS,
  PLANTS,
  STAGES,
  AVATAR_IDS,
  businessError,
  dayKey,
  previousDayKey,
  daysBetween,
  hashText,
  gardenNo,
  normalizeNickname,
  normalizeAvatar,
  normalizeProfile,
  defaultProfile,
  categoryOfPlant,
  newGarden,
  choosePlant,
  dayState,
  stageIndex,
  publicPlant,
  publicGarden,
  applyCare,
  validateCode,
  isMember
}
