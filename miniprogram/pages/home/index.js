const app = getApp()
const api = require('../../utils/api')
const { avatarSrc } = require('../../utils/profile')
const { extractFromScanResult } = require('../../utils/code')
const { greeting, todayLabel, relativeTime } = require('../../utils/format')

const QUOTES = [
  { text: '慢一点也没关系，植物会等你们。', from: '今天的花园' },
  { text: '有些关系，是从一起照顾一件小事开始的。', from: '今天的花园' },
  { text: '你浇下去的水，会从叶子上长出来。', from: '今天的花园' },
  { text: '不必每天都很热烈，偶尔来看看也很好。', from: '今天的花园' },
  { text: '一株植物的时间，刚好够两个人慢慢熟悉。', from: '今天的花园' }
]

Page({
  data: {
    loading: true,
    gardens: [],
    profile: { nickname: '花友', avatarId: 'a1' },
    profileAvatar: '/assets/avatars/a1.png',
    greeting: '',
    todayLabel: '',
    quote: QUOTES[0],
    error: '',
    cloudError: ''
  },

  onLoad() {
    this.refreshHeader()
    this.load()
  },

  onShow() {
    this.refreshHeader()
    if (this.hasLoaded) this.load(true)
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh())
  },

  refreshHeader() {
    const profile = app.currentProfile()
    const day = new Date().getDate()
    this.setData({
      profile,
      profileAvatar: avatarSrc(profile.avatarId),
      greeting: `${greeting()}，${profile.nickname}`,
      todayLabel: todayLabel(),
      quote: QUOTES[day % QUOTES.length]
    })
  },

  load(silent) {
    if (!silent) this.setData({ loading: true, error: '' })
    return app.ensureSession().then(() => {
      this.refreshHeader()
      return api.call('myGardens')
    }).then((data) => {
      const gardens = (data.gardens || []).map((garden) => this.decorate(garden))
      this.hasLoaded = true
      this.setData({
        loading: false,
        gardens,
        error: '',
        cloudError: app.globalData.cloudError || ''
      })
    }).catch((error) => {
      console.warn('load gardens failed', error)
      this.hasLoaded = true
      this.setData({
        loading: false,
        error: api.messageOf(error),
        cloudError: app.globalData.cloudError || ''
      })
    })
  },

  decorate(garden) {
    const waiting = garden.status === 'waiting'
    const revealed = Boolean(garden.revealed)
    const complete = revealed
    let statusText = '一起照料中'
    let statusClass = 'paired'
    if (waiting) {
      statusText = '等一个人来'
      statusClass = 'waiting'
    } else if (garden.status === 'revoked') {
      statusText = '卡片已失效'
      statusClass = 'muted'
    } else if (revealed) {
      statusText = '已经揭晓'
      statusClass = 'bloom'
    }
    const partner = garden.partner || null
    const mine = garden.today && (garden.today.water || garden.today.fertilizer)
    const mineSun = garden.today && garden.today.sun
    const partnerDid = garden.today && (garden.today.partnerWater || garden.today.partnerFertilizer || garden.today.partnerSun)
    let todayText = '今天还没来看看'
    if (garden.today && garden.today.synced) todayText = '今日双人照料完成'
    else if ((mine || mineSun) && partnerDid) todayText = '两个人都来过啦'
    else if (mine || mineSun) todayText = '你来过，等 TA 接力'
    else if (partnerDid) todayText = 'TA 已经来照顾过'
    const categoryLabel = garden.categoryLabel || '植物'
    const plant = garden.plant
      ? Object.assign({}, garden.plant, { tagline: garden.plant.tagline || '它已经来到你们面前' })
      : { id: '', name: `神秘的${categoryLabel}`, tagline: '第 3 天才知道它到底是谁', rarity: 'common', rarityName: '神秘', category: garden.category }
    const percent = Math.max(0, Math.min(100, Number(garden.percentExact || 0)))
    return Object.assign({}, garden, {
      isWaiting: waiting,
      isRevealed: revealed,
      isComplete: complete,
      statusText,
      statusClass,
      partnerAvatar: partner ? avatarSrc(partner.avatarId) : '',
      plant,
      plantName: plant.name,
      image: garden.plant ? garden.plant.image : '/assets/plants/full/mystery-seed.png',
      stage: revealed ? 4 : 0,
      stageName: waiting ? '等待绑定' : revealed ? '第 3 天已揭晓' : `第 ${garden.day || 1} 天`,
      todayText,
      lastCareText: garden.lastCareAtMs ? `上次照顾 ${relativeTime(garden.lastCareAtMs)}` : '还没有开始照顾',
      progressStyle: `width: ${percent}%`
    })
  },

  openGarden(event) {
    const code = event.currentTarget.dataset.code
    wx.navigateTo({ url: `/pages/garden/index?code=${code}` })
  },

  scan() {
    wx.scanCode({
      success: (result) => {
        const code = extractFromScanResult(result)
        if (!code) {
          wx.showToast({ title: '这不是花园卡上的二维码', icon: 'none' })
          return
        }
        wx.navigateTo({ url: `/pages/adopt/index?code=${code}` })
      },
      fail: (error) => {
        if (error && /cancel/.test(error.errMsg || '')) return
        wx.showToast({ title: '没有扫到花园卡', icon: 'none' })
      }
    })
  },

  joinByCode() {
    wx.navigateTo({ url: '/pages/join/index' })
  },

  openProfile() {
    wx.switchTab({ url: '/pages/me/index' })
  },

  retry() {
    this.load()
  },

  onShareAppMessage() {
    return {
      title: '一起开花：两个人的小小花园',
      path: '/pages/home/index',
      imageUrl: '/assets/ui/share-cover.png'
    }
  }
})
