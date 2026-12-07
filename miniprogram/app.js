const env = require('./config/env')
const api = require('./utils/api')
const profiles = require('./utils/profile')

App({
  globalData: {
    cloudReady: false,
    cloudError: '',
    profile: null,
    session: null,
    ready: null
  },

  onLaunch() {
    this.initCloud()
    this.globalData.profile = profiles.loadLocal()
    try {
      wx.showShareMenu({
        withShareTicket: false,
        menus: ['shareAppMessage', 'shareTimeline']
      })
    } catch (error) {
      console.warn('share menu unavailable', error)
    }
    this.globalData.ready = this.refreshSession()
  },

  initCloud() {
    if (!wx.cloud) {
      this.globalData.cloudError = '当前微信版本不支持云开发'
      return
    }
    try {
      const options = { traceUser: true }
      if (env.CLOUD_ENV) options.env = env.CLOUD_ENV
      wx.cloud.init(options)
      this.globalData.cloudReady = true
    } catch (error) {
      console.error('cloud init failed', error)
      this.globalData.cloudError = '云开发初始化失败，请检查环境 ID'
    }
  },

  refreshSession() {
    if (!this.globalData.cloudReady) {
      return Promise.resolve(null)
    }
    return api.call('session').then((data) => {
      this.globalData.session = data
      this.globalData.cloudError = ''
      if (data && data.profile) {
        this.globalData.profile = data.profile
        profiles.saveLocal(data.profile)
      } else if (!this.globalData.profile && data && data.fallbackProfile) {
        this.globalData.profile = data.fallbackProfile
      }
      return data
    }).catch((error) => {
      console.warn('session failed', error)
      this.globalData.cloudError = api.messageOf(error)
      return null
    })
  },

  ensureSession(force) {
    if (force || !this.globalData.ready) {
      this.globalData.ready = this.refreshSession()
    }
    return Promise.resolve(this.globalData.ready).then(() => this.globalData.session)
  },

  currentProfile() {
    return this.globalData.profile || profiles.loadLocal() || profiles.fallbackProfile()
  },

  setProfile(profile) {
    const next = {
      nickname: profile.nickname,
      avatarId: profile.avatarId
    }
    this.globalData.profile = next
    profiles.saveLocal(next)
    return next
  },

  saveProfile(profile) {
    return api.call('saveProfile', profile).then((data) => {
      this.setProfile(data.profile)
      return data.profile
    })
  }
})
