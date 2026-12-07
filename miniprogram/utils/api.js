const env = require('../config/env')

const MESSAGES = {
  BAD_CODE: '花园口令不正确',
  NOT_FOUND: '没有找到这座花园',
  NOT_MEMBER: '先扫码加入这座花园吧',
  NOT_PAIRED: '等另一个人来了，再一起照顾它吧',
  FULL: '这株植物已经有两位照料人了',
  ALREADY_DONE: '今天已经做过这件事啦',
  REVOKED: '这张花园卡片已经失效了',
  FORBIDDEN: '你还不是花园管理员',
  NO_OPENID: '请先在微信中登录',
  CLOUD_UNAVAILABLE: '云开发还没有连接',
  NETWORK: '网络好像走丢了，再试一次吧'
}

function cloudAvailable() {
  return Boolean(wx.cloud)
}

function errorOf(message, code, raw) {
  const error = new Error(message || code || 'ERROR')
  error.code = code || 'ERROR'
  error.raw = raw
  return error
}

function callFunction(name, data) {
  if (!cloudAvailable()) {
    return Promise.reject(errorOf(MESSAGES.CLOUD_UNAVAILABLE, 'CLOUD_UNAVAILABLE'))
  }
  return wx.cloud.callFunction({ name, data }).then((response) => {
    const result = response && response.result
    if (!result) {
      throw errorOf(MESSAGES.NETWORK, 'EMPTY_RESULT', response)
    }
    if (!result.ok) {
      throw errorOf(
        result.message || MESSAGES[result.code] || '花园里起了一阵小风',
        result.code || 'ERROR',
        result
      )
    }
    return result.data
  }).catch((error) => {
    if (error && error.code && error.code !== 'ERROR') throw error
    const message = error && (error.errMsg || error.message)
    if (message && /timeout|network|fail/i.test(message)) {
      throw errorOf(MESSAGES.NETWORK, 'NETWORK', error)
    }
    throw errorOf(message || MESSAGES.NETWORK, 'NETWORK', error)
  })
}

function call(action, data) {
  return callFunction(env.GARDEN_FUNCTION, Object.assign({ action }, data || {}))
}

function admin(action, data) {
  return callFunction(env.ADMIN_FUNCTION, Object.assign({ action }, data || {}))
}

function messageOf(error) {
  if (!error) return MESSAGES.NETWORK
  return error.message || MESSAGES[error.code] || MESSAGES.NETWORK
}

module.exports = {
  call,
  admin,
  callFunction,
  messageOf,
  MESSAGES,
  cloudAvailable
}
