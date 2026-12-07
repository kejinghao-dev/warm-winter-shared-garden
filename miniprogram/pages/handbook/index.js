const app = getApp()
const api = require('../../utils/api')
const { PLANTS } = require('../../data/plants')

Page({
  data: {
    loading: true,
    collectedIds: [],
    plants: [],
    filteredPlants: [],
    total: PLANTS.length,
    collectedCount: 0,
    progressStyle: 'width: 0%',
    filter: 'all',
    filters: [
      { key: 'all', label: '全部' },
      { key: 'flower', label: '花' },
      { key: 'grass', label: '草' }
    ],
    detail: null,
    showDetail: false,
    error: ''
  },

  onLoad() {
    this.load()
  },

  onShow() {
    if (this.hasLoaded) this.load(true)
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh())
  },

  load(silent) {
    if (!silent) this.setData({ loading: true })
    return app.ensureSession().then(() => {
      return api.call('handbook')
    }).then((data) => {
      this.applyCollected(data.collectedIds || [])
      this.setData({ error: '' })
    }).catch((error) => {
      if (!this.data.plants.length) this.applyCollected([])
      this.setData({ error: api.messageOf(error) })
    }).then(() => {
      this.hasLoaded = true
      this.setData({ loading: false })
    })
  },

  applyCollected(collectedIds) {
    const collected = new Set(collectedIds)
    const plants = PLANTS.map((plant) => Object.assign({}, plant, {
      collected: collected.has(plant.id),
      displayName: collected.has(plant.id) ? plant.name : '神秘花草',
      displayTagline: collected.has(plant.id) ? plant.tagline : '它还在某张没有翻开的共植卡里',
      displayImage: collected.has(plant.id) ? `/assets/plants/full/${plant.id}.png` : '/assets/plants/full/mystery-seed.png',
      displayMeta: collected.has(plant.id) ? `${plant.categoryLabel} · ${plant.english}` : '还没有翻开这张共植卡'
    }))
    const collectedCount = plants.filter((plant) => plant.collected).length
    this.setData({
      collectedIds,
      plants,
      collectedCount,
      total: plants.length,
      progressStyle: `width: ${(collectedCount / plants.length) * 100}%`
    })
    this.applyFilter(this.data.filter, plants)
  },

  filterTap(event) {
    this.applyFilter(event.currentTarget.dataset.key, this.data.plants)
  },

  applyFilter(filter, source) {
    const plants = source || this.data.plants
    const filteredPlants = filter === 'all'
      ? plants
      : plants.filter((plant) => plant.category === filter)
    this.setData({ filter, filteredPlants })
  },

  openPlant(event) {
    const id = event.currentTarget.dataset.id
    const plant = this.data.plants.find((item) => item.id === id)
    if (!plant) return
    const detail = Object.assign({}, plant, {
      displayDescription: plant.collected ? plant.description : '它还在某张没有翻开的共植卡里。等你们把它养到第 3 天，它才会出现。',
      displayFlowerLanguage: plant.collected ? plant.flowerLanguage : '等你和另一个人一起把它养大',
      displayTip: plant.collected ? plant.tip : ''
    })
    this.setData({
      detail,
      showDetail: true
    })
  },

  closeDetail() {
    this.setData({ showDetail: false })
  },

  noop() {},

  goHome() {
    wx.switchTab({ url: '/pages/home/index' })
  },

  onShareAppMessage() {
    return {
      title: '一起开花 · 花房图鉴',
      path: '/pages/home/index',
      imageUrl: '/assets/ui/share-cover.png'
    }
  }
})
