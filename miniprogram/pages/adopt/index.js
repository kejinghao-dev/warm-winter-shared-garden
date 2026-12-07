const app = getApp()
const api = require('../../utils/api')
const { extractScene } = require('../../utils/code')
const { avatarSrc } = require('../../utils/profile')

Page({
  data: {
    code: '',
    loading: true,
    error: '',
    claiming: false,
    garden: null,
    status: '',
    category: '',
    categoryLabel: '',
    categoryChoices: [],
    selectedCategory: '',
    creator: null,
    partner: null,
    profile: null,
    profileAvatar: '',
    nickname: '',
    isMember: false,
    isFull: false,
    needsPartner: false,
    revoked: false
  },

  onLoad(options) {
    const code = extractScene(options)
    const profile = app.currentProfile()
    this.setData({
      code,
      profile,
      profileAvatar: avatarSrc(profile.avatarId),
      nickname: profile.nickname
    })
    if (!code) {
      this.setData({ loading: false, error: '这张卡片上没有找到花园口令' })
      return
    }
    this.load()
  },

  load() {
    this.setData({ loading: true, error: '' })
    return app.ensureSession().then(() => {
      const profile = app.currentProfile()
      this.setData({
        profile,
        profileAvatar: avatarSrc(profile.avatarId),
        nickname: profile.nickname
      })
      return api.call('preview', { code: this.data.code })
    }).then((data) => {
      this.applyPreview(data)
    }).catch((error) => {
      this.setData({ loading: false, error: api.messageOf(error) })
    })
  },

  applyPreview(data) {
    const garden = data.garden
    const status = garden.status
    if (garden.isMember && status === 'paired') {
      wx.redirectTo({ url: `/pages/garden/index?code=${this.data.code}` })
      return
    }
    this.setData({
      loading: false,
      error: '',
      garden,
      status,
      category: garden.category || '',
      categoryLabel: garden.categoryLabel || '',
      categoryChoices: data.categoryChoices || [],
      creator: garden.creator,
      partner: garden.partner,
      isMember: garden.isMember,
      isFull: garden.isFull,
      needsPartner: data.needsPartner,
      revoked: data.revoked
    })
  },

  chooseCategory(event) {
    this.setData({ selectedCategory: event.currentTarget.dataset.category })
  },

  onNicknameInput(event) {
    this.setData({ nickname: event.detail.value })
  },

  primaryAction() {
    if (this.data.claiming) return
    if (this.data.status === 'waiting' && this.data.isMember) {
      this.goGarden()
      return
    }
    if (this.data.isFull) {
      this.goHome()
      return
    }
    if (!this.data.isMember && this.data.status === 'unclaimed' && !this.data.selectedCategory) {
      wx.showToast({ title: '先选择花或草', icon: 'none' })
      return
    }
    const nickname = String(this.data.nickname || '').trim().slice(0, 8)
    if (!nickname) {
      wx.showToast({ title: '给自己留一个称呼吧', icon: 'none' })
      return
    }
    this.claim(nickname)
  },

  claim(nickname) {
    const profile = { ...(this.data.profile || {}), nickname }
    this.setData({ claiming: true })
    wx.showLoading({ title: '正在种下…', mask: true })
    api.call('claim', {
      code: this.data.code,
      category: this.data.selectedCategory,
      nickname,
      avatarId: profile.avatarId
    }).then((data) => {
      wx.hideLoading()
      app.setProfile(profile)
      const garden = data.garden
      const title = garden.memberCount >= 2 ? '两个人到齐啦' : '种子已经种下'
      wx.showToast({ title, icon: 'none', duration: 900 })
      setTimeout(() => {
        wx.redirectTo({ url: `/pages/garden/index?code=${this.data.code}` })
      }, 800)
    }).catch((error) => {
      wx.hideLoading()
      this.setData({ claiming: false })
      wx.showToast({ title: api.messageOf(error), icon: 'none' })
      if (['FULL', 'REVOKED', 'NOT_FOUND', 'BAD_CATEGORY'].includes(error.code)) this.load()
    })
  },

  goGarden() {
    wx.redirectTo({ url: `/pages/garden/index?code=${this.data.code}` })
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/index' })
  },

  copyCode() {
    wx.setClipboardData({
      data: this.data.code,
      success: () => wx.showToast({ title: '共植卡口令已复制', icon: 'none' })
    })
  },

  onShareAppMessage() {
    const garden = this.data.garden
    const categoryLabel = this.data.categoryLabel || '花或草'
    return {
      title: garden && garden.creator && !garden.isMember
        ? `${garden.creator.nickname} 给你留了一株神秘的${categoryLabel}`
        : '来和我一起养一株花或草',
      path: `/pages/adopt/index?code=${this.data.code}`,
      imageUrl: '/assets/ui/share-cover.png'
    }
  }
})
