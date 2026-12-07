function pad(value) {
  return String(value).padStart(2, '0')
}

function formatClock(ms) {
  if (!ms) return ''
  const date = new Date(Number(ms))
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatDate(ms) {
  if (!ms) return ''
  const date = new Date(Number(ms))
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`
}

function relativeTime(ms, nowMs) {
  if (!ms) return '还没有人来过'
  const now = Number(nowMs || Date.now())
  const diff = Math.max(0, now - Number(ms))
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 48 * 60 * 60 * 1000) return '昨天'
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`
  return formatDate(ms)
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

function stageImage(plantId, stage) {
  const safeStage = Math.max(0, Math.min(4, Number(stage) || 0))
  return `/assets/plants/${plantId}-${safeStage}.png`
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function todayLabel() {
  const date = new Date()
  const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 · 周${week}`
}

module.exports = {
  pad,
  formatClock,
  formatDate,
  relativeTime,
  greeting,
  stageImage,
  clamp,
  todayLabel
}
