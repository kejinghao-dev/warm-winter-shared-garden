const app = getApp()
const { AVATARS, avatarSrc } = require('../../utils/profile')

Page({
  data: {
    nickname: '',
    avatarId: 'a1',
    avatarUrl: '',
    avatars: AVATARS,
    saving: false,
    error: ''
  },

  onLoad() {
    const profile = app.currentProfile()
    this.setData({
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      avatarUrl: avatarSrc(profile.avatarId)
    })
  },

  onNicknameInput(event) {
    this.setData({ nickname: event.detail.value, error: '' })
  },

  chooseAvatar(event) {
    const avatarId = event.currentTarget.dataset.id
    this.setData({
      avatarId,
      avatarUrl: avatarSrc(avatarId)
    })
  },

  save() {
    if (this.data.saving) return
    const nickname = String(this.data.nickname || '').trim().slice(0, 8)
    if (!nickname) {
      this.setData({ error: '给自己留一个称呼吧' })
      return
    }
    const profile = {
      nickname,
      avatarId: this.data.avatarId
    }
    this.setData({ saving: true, error: '' })
    app.setProfile(profile)
    app.saveProfile(profile).then(() => {
      this.setData({ saving: false })
      wx.showToast({ title: '记住你啦', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 500)
    }).catch((error) => {
      console.warn('save profile failed', error)
      this.setData({
        saving: false,
        error: '已经保存在本机，但云端还没有同步，请稍后再试一次'
      })
    })
  }
})
