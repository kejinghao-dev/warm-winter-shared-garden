const api = require('../../utils/api')
const { formatDate } = require('../../utils/format')

function dateTime(ms) {
  if (!ms) return ''
  const date = new Date(Number(ms))
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${formatDate(ms)} ${hh}:${mm}`
}

Page({
  data: {
    loading: true,
    isAdmin: false,
    openid: '',
    adminConfigured: false,
    envVersion: 'release',
    error: '',
    stats: null,
    batches: [],
    selectedBatch: null,
    codes: [],
    codeTotal: 0,
    codePage: 0,
    pageCount: 1,
    canPrev: false,
    canNext: false,
    selectedBatchId: '',
    codesLoading: false,
    creating: false,
    batchName: '',
    count: 12,
    quickCounts: [12, 60, 120, 240, 1000],
    generationNote: ''
  },

  onLoad() {
    this.bootstrap()
  },

  onPullDownRefresh() {
    this.bootstrap(true).then(() => wx.stopPullDownRefresh())
  },

  bootstrap(silent) {
    if (!silent) this.setData({ loading: true, error: '' })
    return api.admin('whoami').then((info) => {
      this.setData({
        loading: false,
        isAdmin: info.isAdmin,
        openid: info.openid,
        adminConfigured: info.adminConfigured,
        envVersion: info.envVersion,
        error: ''
      })
      if (info.isAdmin) return this.loadDashboard()
      return null
    }).catch((error) => {
      this.setData({
        loading: false,
        error: api.messageOf(error)
      })
    })
  },

  loadDashboard() {
    return Promise.all([
      api.admin('stats'),
      api.admin('listBatches')
    ]).then(([stats, batchData]) => {
      const batches = (batchData.batches || []).map((batch) => Object.assign({}, batch, {
        createdText: dateTime(batch.createdAtMs),
        statusText: batch.status === 'partial' ? '部分二维码待重试' : (batch.status === 'generating' ? '生成中' : '已就绪')
      }))
      const selectedBatch = this.data.selectedBatch
        ? batches.find((batch) => batch._id === this.data.selectedBatch._id) || batches[0]
        : batches[0]
      this.setData({
        stats,
        batches,
        selectedBatch: selectedBatch || null,
        selectedBatchId: selectedBatch ? selectedBatch._id : ''
      })
      if (selectedBatch) return this.loadCodes(selectedBatch._id, 0)
      this.setData({ codes: [], codeTotal: 0, codePage: 0 })
      return null
    })
  },

  loadCodes(batchId, page) {
    this.setData({ codesLoading: true })
    return api.admin('listCodes', { batchId, page }).then((data) => {
      const codes = (data.codes || []).map((item) => Object.assign({}, item, {
        statusText: this.statusText(item),
        createdText: dateTime(item.createdAtMs)
      }))
      this.setData({
        codes,
        codeTotal: data.total || 0,
        codePage: page,
        pageCount: Math.max(1, Math.ceil((data.total || 0) / 20)),
        canPrev: page > 0,
        canNext: (page + 1) * 20 < (data.total || 0),
        codesLoading: false
      })
    }).catch((error) => {
      this.setData({ codesLoading: false })
      wx.showToast({ title: api.messageOf(error), icon: 'none' })
    })
  },

  statusText(item) {
    if (item.revoked) return '已失效'
    if (item.memberCount >= 2) return '双人照料中'
    if (item.memberCount === 1) return '等第二人'
    return '待激活'
  },

  onNameInput(event) {
    this.setData({ batchName: event.detail.value })
  },

  minus() {
    this.setData({ count: Math.max(1, this.data.count - 1) })
  },

  plus() {
    this.setData({ count: Math.min(1000, this.data.count + 1) })
  },

  setQuickCount(event) {
    this.setData({ count: Number(event.currentTarget.dataset.count) || 12 })
  },

  createBatch() {
    if (this.data.creating) return
    const total = this.data.count
    let remaining = total
    let createdCount = 0
    let batchId = ''
    let qrFailures = 0
    this.setData({
      creating: true,
      generationNote: `正在生成第 1 / ${total} 张共植卡…`
    })
    const runChunk = () => {
      const chunk = Math.min(12, remaining)
      const payload = batchId
        ? { batchId, count: chunk }
        : { name: this.data.batchName, count: chunk }
      return api.admin('createBatch', payload).then((data) => {
        batchId = data.batch._id
        createdCount += chunk
        remaining -= chunk
        qrFailures += data.qrFailures || 0
        this.setData({
          generationNote: remaining > 0
            ? `已经生成 ${createdCount} / ${total} 张，继续生成下一组…`
            : `最后 ${chunk} 张已经生成，正在整理卡片…`
        })
        if (remaining > 0) return runChunk()
        return { batchId, createdCount, qrFailures }
      })
    }
    runChunk().then((summary) => {
      const message = summary.qrFailures
        ? `有 ${summary.qrFailures} 张小程序码没有生成成功，稍后可以单张重试`
        : `${summary.createdCount} 张花园卡已经准备好了`
      wx.showModal({
        title: '这一批种好了',
        content: message,
        showCancel: false,
        success: () => {
          const batch = this.data.batches.find((item) => item._id === summary.batchId) || {
            _id: summary.batchId,
            name: this.data.batchName || '新的花园卡批次'
          }
          this.setData({
            creating: false,
            selectedBatch: batch,
            selectedBatchId: summary.batchId,
            generationNote: ''
          })
          this.loadDashboard()
        }
      })
    }).catch((error) => {
      this.setData({ creating: false, generationNote: '' })
      wx.showModal({
        title: '没有生成成功',
        content: createdCount > 0
          ? `已经生成 ${createdCount} 张，但后面一组遇到了问题：${api.messageOf(error)}。可以刷新后在这个批次里继续追加。`
          : api.messageOf(error),
        showCancel: false
      })
    })
  },

  appendBatch() {
    const batch = this.data.selectedBatch
    if (!batch || this.data.creating) return
    wx.showModal({
      title: '给这一批追加花园卡',
      content: '将在同一批次里再生成 12 张卡片，方便继续打印和分发。',
      confirmText: '继续生成',
      success: (result) => {
        if (!result.confirm) return
        this.setData({
          creating: true,
          generationNote: '正在为这一批继续种下 12 株植物…'
        })
        api.admin('createBatch', {
          batchId: batch._id,
          count: 12
        }).then(() => {
          this.setData({ creating: false, generationNote: '' })
          this.loadDashboard()
        }).catch((error) => {
          this.setData({ creating: false, generationNote: '' })
          wx.showToast({ title: api.messageOf(error), icon: 'none' })
        })
      }
    })
  },

  selectBatch(event) {
    const id = event.currentTarget.dataset.id
    const batch = this.data.batches.find((item) => item._id === id)
    if (!batch) return
    this.setData({ selectedBatch: batch, selectedBatchId: batch._id })
    this.loadCodes(id, 0)
  },

  reloadCodes() {
    if (!this.data.selectedBatch) return
    this.loadCodes(this.data.selectedBatch._id, 0)
  },

  prevPage() {
    if (!this.data.canPrev) return
    this.loadCodes(this.data.selectedBatch._id, this.data.codePage - 1)
  },

  nextPage() {
    if (!this.data.canNext) return
    this.loadCodes(this.data.selectedBatch._id, this.data.codePage + 1)
  },

  saveQr(event) {
    const index = event.currentTarget.dataset.index
    const item = this.data.codes[index]
    if (!item) return
    if (!item.qrFileId) {
      wx.showToast({ title: '这张还没有二维码，请先重试生成', icon: 'none' })
      return
    }
    wx.showLoading({ title: '保存中…', mask: true })
    wx.cloud.downloadFile({ fileID: item.qrFileId }).then((result) => {
      return new Promise((resolve, reject) => {
        wx.saveImageToPhotosAlbum({
          filePath: result.tempFilePath,
          success: resolve,
          fail: reject
        })
      })
    }).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '已保存到相册', icon: 'success' })
    }).catch((error) => {
      wx.hideLoading()
      const message = error && /auth|deny/i.test(error.errMsg || '')
        ? '需要允许保存图片到相册'
        : '保存失败，请稍后再试'
      wx.showToast({ title: message, icon: 'none' })
    })
  },

  retryQr(event) {
    const index = event.currentTarget.dataset.index
    const item = this.data.codes[index]
    if (!item) return
    wx.showLoading({ title: '重新生成中…', mask: true })
    api.admin('regenerateQr', { code: item.code }).then((data) => {
      wx.hideLoading()
      this.loadCodes(this.data.selectedBatch._id, this.data.codePage)
      wx.showToast({ title: '二维码好了', icon: 'none' })
    }).catch((error) => {
      wx.hideLoading()
      wx.showToast({ title: api.messageOf(error), icon: 'none' })
    })
  },

  copyCode(event) {
    const code = event.currentTarget.dataset.code
    wx.setClipboardData({
      data: code,
      success: () => wx.showToast({ title: '口令已复制', icon: 'none' })
    })
  },

  copyCsv() {
    const rows = [['code', 'plant', 'rarity', 'status', 'qrFileId']]
    this.data.codes.forEach((item) => {
      rows.push([
        item.code,
        item.plant.name,
        item.plant.rarityName,
        item.statusText,
        item.qrFileId || ''
      ])
    })
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    wx.setClipboardData({
      data: csv,
      success: () => wx.showToast({ title: '当前页 CSV 已复制', icon: 'none' })
    })
  },

  copyOpenid() {
    wx.setClipboardData({
      data: this.data.openid,
      success: () => wx.showToast({ title: 'OpenID 已复制', icon: 'none' })
    })
  },

  refresh() {
    this.bootstrap()
  }
})
