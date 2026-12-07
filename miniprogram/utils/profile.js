const AVATARS = [
  { id: 'a1', src: '/assets/avatars/a1.png', name: '山茶' },
  { id: 'a2', src: '/assets/avatars/a2.png', name: '小菊' },
  { id: 'a3', src: '/assets/avatars/a3.png', name: '蔷薇' },
  { id: 'a4', src: '/assets/avatars/a4.png', name: '蓝铃' },
  { id: 'a5', src: '/assets/avatars/a5.png', name: '木槿' },
  { id: 'a6', src: '/assets/avatars/a6.png', name: '桔梗' },
  { id: 'a7', src: '/assets/avatars/a7.png', name: '薄荷' },
  { id: 'a8', src: '/assets/avatars/a8.png', name: '小橘' }
]

const AVATAR_MAP = AVATARS.reduce((map, item) => {
  map[item.id] = item
  return map
}, {})

function avatarSrc(id) {
  return (AVATAR_MAP[id] || AVATARS[0]).src
}

function loadLocal() {
  try {
    const value = wx.getStorageSync('bloom_profile')
    if (value && value.nickname) return value
  } catch (error) {
    console.warn('read profile failed', error)
  }
  return null
}

function saveLocal(profile) {
  try {
    wx.setStorageSync('bloom_profile', profile)
  } catch (error) {
    console.warn('save profile failed', error)
  }
}

function fallbackProfile() {
  return {
    nickname: '花友',
    avatarId: 'a1'
  }
}

module.exports = {
  AVATARS,
  AVATAR_MAP,
  avatarSrc,
  loadLocal,
  saveLocal,
  fallbackProfile
}
