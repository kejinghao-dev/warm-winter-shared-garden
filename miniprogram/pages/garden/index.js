const app = getApp()
const api = require('../../utils/api')
const { avatarSrc } = require('../../utils/profile')
const { todayLabel } = require('../../utils/format')

const ENERGY_MAX = 595

Page({
  data: {
    code: '',
    loading: true,
    error: '',
    garden: null,
    plant: null,
    myMember: null,
    partner: null,
    myAvatar: '',
    partnerAvatar: '',
    heroImage: '/assets/plants/full/mystery-seed.png',
    displayName: '一株神秘的花',
    categoryLabel: '',
    day: 0,
    days: [1, 2, 3],
    daysLeft: 3,
    energy: 0,
    energyPercent: 0,
    tasks: [],
    logs: [],
    revealed: false,
    isWaiting: false,
    canCare: false,
    certificateReady: false,
    certificateSaving: false,
    actionLoading: '',
    fxVisible: false,
    fxType: '',
    todayLabel: ''
  },

  onLoad(options) {
    this.setData({
      code: String(options.code || '').toUpperCase(),
      todayLabel: todayLabel()
    })
    this.load()
  },

  onShow() {
    this.pageVisible = true
    if (this.hasLoaded) this.load(true)
    this.startPolling()
  },

  onHide() {
    this.pageVisible = false
    this.stopPolling()
  },

  onUnload() {
    this.pageVisible = false
    this.stopPolling()
    this.clearFx()
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh())
  },

  refresh() {
    this.load(false)
  },

  load(silent) {
    const seq = (this.loadSeq || 0) + 1
    this.loadSeq = seq
    if (!silent) this.setData({ loading: true, error: '' })
    return app.ensureSession().then(() => {
      return api.call('getGarden', { code: this.data.code })
    }).then((data) => {
      if (seq !== this.loadSeq) return
      this.hasLoaded = true
      this.applyGarden(data.garden)
    }).catch((error) => {
      if (seq !== this.loadSeq) return
      if (error.code === 'NOT_MEMBER') {
        wx.redirectTo({ url: `/pages/adopt/index?code=${this.data.code}` })
        return
      }
      if (silent && this.data.garden) return
      this.setData({ loading: false, error: api.messageOf(error) })
    })
  },

  applyGarden(garden) {
    const myMember = (garden.members || []).find((member) => member.isMe) || null
    const partner = garden.partner || null
    const plant = garden.plant || null
    const categoryLabel = garden.categoryLabel || ''
    const energy = Number(garden.energy || 0)
    const tasks = (garden.tasks || []).map((task) => ({
      type: task.type,
      label: task.label,
      energy: task.energy,
      done: Boolean(garden.today[task.type]),
      partnerDone: Boolean(garden.today[`partner${task.type[0].toUpperCase()}${task.type.slice(1)}`]),
      disabled: !garden.canCare || Boolean(garden.today[task.type]),
      icon: task.type === 'water' ? '◌' : task.type === 'fertilizer' ? '✿' : '☀'
    }))
    this.setData({
      loading: false,
      error: '',
      garden,
      plant,
      myMember,
      partner,
      myAvatar: myMember ? avatarSrc(myMember.avatarId) : '',
      partnerAvatar: partner ? avatarSrc(partner.avatarId) : '',
      heroImage: garden.revealed && plant ? plant.image : garden.mysteryImage,
      displayName: plant ? plant.name : `一株神秘的${categoryLabel}`,
      categoryLabel,
      day: garden.day,
      daysLeft: garden.daysLeft,
      energy,
      energyPercent: Math.min(100, Math.round((energy / ENERGY_MAX) * 100)),
      tasks,
      logs: garden.logs || [],
      revealed: Boolean(garden.revealed),
      isWaiting: garden.status === 'waiting',
      canCare: Boolean(garden.canCare),
      certificateReady: Boolean(garden.certificateReady),
      actionLoading: ''
    })
    wx.setNavigationBarTitle({ title: plant ? plant.name : '神秘的共植花园' })
  },

  startPolling() {
    this.stopPolling()
    this.pollTimer = setInterval(() => {
      if (this.pageVisible && !this.data.actionLoading && this.hasLoaded) this.load(true)
    }, 30000)
  },

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },

  care(event) {
    const type = event.currentTarget.dataset.type
    if (!type || this.data.actionLoading) return
    const task = this.data.tasks.find((item) => item.type === type)
    if (!task || task.disabled) return
    this.setData({ actionLoading: type })
    api.call('care', { code: this.data.code, type }).then((data) => {
      this.applyGarden(data.garden)
      this.playFx(type)
      const result = data.result || {}
      try { wx.vibrateShort({ type: 'light' }) } catch (error) { /* optional */ }
      wx.showToast({
        title: result.syncBonus ? '今日默契 +15 能量' : (type === 'sun' ? '晒到太阳啦' : type === 'water' ? '水浇好啦' : '肥施好啦'),
        icon: 'none',
        duration: 1600
      })
    }).catch((error) => {
      this.setData({ actionLoading: '' })
      wx.showToast({ title: api.messageOf(error), icon: 'none' })
      if (error.code === 'ALREADY_DONE' || error.code === 'FINISHED') this.load(true)
    })
  },

  playFx(type) {
    this.clearFx()
    this.setData({ fxVisible: true, fxType: type })
    this.fxTimer = setTimeout(() => this.setData({ fxVisible: false, fxType: '' }), 1300)
  },

  clearFx() {
    if (this.fxTimer) {
      clearTimeout(this.fxTimer)
      this.fxTimer = null
    }
  },

  saveCertificate() {
    if (!this.data.certificateReady || !this.data.plant || this.data.certificateSaving) return
    this.setData({ certificateSaving: true })
    const ctx = wx.createCanvasContext('certificateCanvas', this)
    const plant = this.data.plant
    const names = (this.data.garden.members || []).map((member) => member.nickname).join(' 与 ')
    ctx.setFillStyle('#f7f3e8')
    ctx.fillRect(0, 0, 600, 900)
    ctx.setStrokeStyle('#dfe6d7')
    ctx.setLineWidth(2)
    ctx.strokeRect(26, 26, 548, 848)
    ctx.setFillStyle('#8d9a8a')
    ctx.setFontSize(13)
    ctx.setTextAlign('center')
    ctx.fillText('ONE CODE · TWO PEOPLE', 300, 92)
    ctx.setFillStyle('#2d4935')
    ctx.setFontSize(40)
    ctx.fillText('共同养育证书', 300, 145)
    ctx.setFillStyle('#9a7b4f')
    ctx.setFontSize(16)
    ctx.fillText('一码同心 · 云端共植', 300, 174)
    ctx.drawImage(plant.image, 150, 205, 300, 280)
    ctx.setFillStyle('#334f3a')
    ctx.setFontSize(28)
    ctx.fillText(plant.name, 300, 535)
    ctx.setFillStyle('#7c8b7b')
    ctx.setFontSize(15)
    ctx.fillText(`恭喜 ${names}`, 300, 578)
    ctx.fillText('一起完成了这株植物的 3 天养育工作', 300, 603)
    ctx.setFillStyle('#b07e46')
    ctx.setFontSize(19)
    ctx.fillText(`“${plant.flowerLanguage}”`, 300, 650)
    ctx.setFillStyle('#7c8b7b')
    ctx.setFontSize(14)
    ctx.fillText(`能量 ${this.data.garden.energy} · ${this.data.garden.personality}`, 300, 700)
    ctx.fillText(`${this.formatDate(this.data.garden.boundAtMs)} — ${this.formatDate(this.data.garden.revealAtMs)}`, 300, 728)
    ctx.setFillStyle('#9ca79a')
    ctx.setFontSize(12)
    ctx.fillText('希望你们的友谊，也像这株植物一样长久', 300, 795)
    ctx.draw(false, () => {
      wx.canvasToTempFilePath({
        canvasId: 'certificateCanvas',
        success: (res) => {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              this.setData({ certificateSaving: false })
              wx.showToast({ title: '证书已保存到相册', icon: 'success' })
            },
            fail: () => {
              this.setData({ certificateSaving: false })
              wx.showToast({ title: '需要允许保存到相册', icon: 'none' })
            }
          })
        },
        fail: () => {
          this.setData({ certificateSaving: false })
          wx.showToast({ title: '证书生成失败，请重试', icon: 'none' })
        }
      }, this)
    })
  },

  formatDate(ms) {
    if (!ms) return ''
    const date = new Date(Number(ms))
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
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
    if (!garden) return { title: '一码同心 · 云端共植', path: '/pages/home/index' }
    return {
      title: this.data.isWaiting
        ? `${this.data.myMember ? this.data.myMember.nickname : '我'} 给你留了一株神秘的${this.data.categoryLabel}`
        : `我们在「一码同心」养了一株${this.data.plant ? this.data.plant.name : '神秘植物'}`,
      path: `/pages/adopt/index?code=${this.data.code}`,
      imageUrl: '/assets/ui/share-cover.png'
    }
  },

  onShareTimeline() {
    return {
      title: '一码同心 · 云端共植',
      query: `code=${this.data.code}`
    }
  }
})
