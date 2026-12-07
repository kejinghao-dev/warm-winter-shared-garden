function extractScene(options) {
  const source = options || {}
  if (source.code) return String(source.code).toUpperCase()
  if (source.scene) {
    try {
      return decodeURIComponent(source.scene)
        .replace(/^code=/i, '')
        .toUpperCase()
    } catch (error) {
      return String(source.scene).replace(/^code=/i, '').toUpperCase()
    }
  }
  if (source.q) {
    let query = String(source.q)
    try {
      query = decodeURIComponent(query)
    } catch (error) {
      // Keep the raw query if it contains an invalid escape sequence.
    }
    const matched = query.match(/[?&](?:code|scene)=([A-Za-z2-9]{8})/)
    if (matched) return matched[1].toUpperCase()
  }
  return ''
}

function extractFromScanResult(result) {
  if (!result) return ''
  if (result.path) {
    const query = String(result.path).split('?')[1] || ''
    const matched = query.match(/(?:^|&)(?:code|scene)=([^&]+)/)
    if (matched) {
      return decodeURIComponent(matched[1]).replace(/^code=/i, '').toUpperCase()
    }
  }
  const raw = String(result.result || '').trim()
  if (/^[A-Za-z2-9]{8}$/.test(raw)) return raw.toUpperCase()
  const matched = raw.match(/[?&](?:code|scene)=([A-Za-z2-9]{8})/)
  return matched ? matched[1].toUpperCase() : ''
}

function validCode(code) {
  return /^[A-Z2-9]{8}$/.test(String(code || '').toUpperCase())
}

module.exports = { extractScene, extractFromScanResult, validCode }
