const { validCode, extractFromScanResult } = require('../../utils/code')

Page({
  data: {
    code: '',
    focused: false,
    error: ''
  },

  onCodeInput(event) {
    const code = String(event.detail.value || '')
      .toUpperCase()
      .replace(/[^A-Z2-9]/g, '')
      .slice(0, 8)
    this.setData({ code, error: '' })
  },

  submit() {
    if (!validCode(this.data.code)) {
      this.setData({ error: '花园口令是 8 位字母和数字，再检查一下吧' })
      return
    }
    wx.navigateTo({ url: `/pages/adopt/index?code=${this.data.code}` })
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
      }
    })
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/index' })
  }
})
