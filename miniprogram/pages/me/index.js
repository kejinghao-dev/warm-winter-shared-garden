const app = getApp()
const api = require('../../utils/api')
const { avatarSrc } = require('../../utils/profile')

Page({
  data: {
    profile: { nickname: '花友', avatarId: 'a1' },
    profileAvatar: '/assets/avatars/a1.png',
    loading: true,
    isAdmin: false,
    stats: {
      gardenCount: 0,
      pairedCount: 0,
      careTotal: 0,
      harmony: 0,
      streakBest: 0
    },
    cloudError: '',
    showAbout: false,
    version: '1.1.9'
  },

  onLoad() {
    this.refreshProfile()
    this.load()
  },

  onShow() {
    this.refreshProfile()
    if (this.hasLoaded) this.load(true)
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh())
  },

  refreshProfile() {
    const profile = app.currentProfile()
    this.setData({
      profile,
      profileAvatar: avatarSrc(profile.avatarId)
    })
  },

  load(silent) {
    if (!silent) this.setData({ loading: true })
    return app.ensureSession(true).then(() => {
      this.refreshProfile()
      return api.call('stats')
    }).then((stats) => {
      this.hasLoaded = true
      this.setData({
        loading: false,
        stats,
        cloudError: ''
      })
      return api.admin('whoami').catch(() => null)
    }).then((adminInfo) => {
      if (adminInfo) this.setData({ isAdmin: Boolean(adminInfo.isAdmin) })
    }).catch((error) => {
      this.hasLoaded = true
      this.setData({
        loading: false,
        cloudError: api.messageOf(error) || app.globalData.cloudError
      })
    })
  },

  editProfile() {
    wx.navigateTo({ url: '/pages/profile/index' })
  },

  goGardens() {
    wx.switchTab({ url: '/pages/home/index' })
  },

  goHandbook() {
    wx.switchTab({ url: '/pages/handbook/index' })
  },

  joinByCode() {
    wx.navigateTo({ url: '/pages/join/index' })
  },

  openAdmin() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '这是活动方入口', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/index' })
  },

  scan() {
    wx.scanCode({
      success: (result) => {
        const raw = String(result.path || result.result || '')
        const matched = raw.match(/(?:code|scene)=([A-Za-z2-9]{8})/)
        if (matched) {
          wx.navigateTo({ url: `/pages/adopt/index?code=${matched[1].toUpperCase()}` })
        } else {
          wx.showToast({ title: '这是别处的二维码', icon: 'none' })
        }
      }
    })
  },

  openAbout() {
    this.setData({ showAbout: true })
  },

  closeAbout() {
    this.setData({ showAbout: false })
  },

  noop() {},

  copyOpenidHint() {
    wx.showToast({ title: '管理员信息在“花园管理”里', icon: 'none' })
  },

  onShareAppMessage() {
    return {
      title: '一起开花：两个人的小小花园',
      path: '/pages/home/index',
      imageUrl: '/assets/ui/share-cover.png'
    }
  }
})
