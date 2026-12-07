/* global location, sessionStorage, fetch, document */

const $admin = document.getElementById('admin-app')
const $toast = document.getElementById('toast')
const ADMIN_KEY_STORAGE = 'bloom_admin_key'
let adminKey = sessionStorage.getItem(ADMIN_KEY_STORAGE) || ''
let batches = []
let selectedBatch = null
let codePage = 0
let pageCount = 1
let codeTotal = 0

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]))
}

function toast(message) {
  $toast.textContent = message
  $toast.classList.add('show')
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => $toast.classList.remove('show'), 2200)
}

async function adminApi(path, options = {}) {
  const headers = Object.assign({ 'Content-Type': 'application/json', 'x-admin-key': adminKey }, options.headers || {})
  const response = await fetch(path, Object.assign({}, options, { headers }))
  let payload
  try { payload = await response.json() } catch (error) { payload = null }
  if (!response.ok || !payload || !payload.ok) {
    const error = new Error((payload && payload.error && payload.error.message) || '操作没有完成')
    error.status = response.status
    throw error
  }
  return payload.data
}

function loginView() {
  $admin.innerHTML = `<section class="page">
    <div class="card login-card">
      <div class="eyebrow">GARDEN KEEPER CONSOLE</div>
      <h1>共植管理后台</h1>
      <p>这里只给活动运营人员使用。输入启动服务时控制台打印的管理员密钥。</p>
      <div class="field"><label>管理员密钥</label><input id="admin-key" type="password" placeholder="ADMIN_KEY"></div>
      <button class="btn" data-action="login">进入后台</button>
      <div class="form-error" id="login-error"></div>
    </div>
    <div class="admin-footer">一码同心 · 云端共植<br>1000 张码 · 12 花 + 12 草 · 3 天揭晓</div>
  </section>`
}

function renderShell() {
  $admin.innerHTML = `<header class="admin-head">
    <div><div class="eyebrow">GARDEN KEEPER CONSOLE</div><h1>共植管理后台</h1><p>批量生成二维码、打印花园卡、查看激活进度。</p></div>
    <div class="admin-key">ADMIN · <a href="/" style="color:#5f805f">前台首页</a></div>
  </header>
  <div class="admin-body">
    <div id="admin-stats" class="admin-stats"></div>
    <section class="admin-panel">
      <div class="eyebrow">CREATE A BATCH</div><h2>生成共植卡</h2>
      <div class="admin-form">
        <div><label>数量（最多 1000）</label><input id="batch-count" type="number" min="1" max="1000" value="1000"></div>
        <div><label>二维码要打开的网页地址</label><input id="batch-base-url" placeholder="https://garden.example.com"></div>
        <button class="btn" data-action="create-batch">生成二维码</button>
      </div>
      <div class="admin-hint">当前地址会写入每张二维码。正式发卡时请填公网 HTTPS 地址；本地测试可填当前电脑的局域网地址。</div>
    </section>
    <section class="admin-panel">
      <div class="eyebrow">BATCHES</div><h2>二维码批次</h2>
      <div id="batch-list" class="batch-list"></div>
    </section>
    <section class="admin-panel">
      <div class="admin-toolbar"><div><div class="eyebrow">CODES IN THIS BATCH</div><h2 id="codes-title">选择批次</h2></div><div class="tools"><button class="btn btn--ghost btn--small" data-action="print">打印全部</button><button class="btn btn--ghost btn--small" data-action="reload">刷新</button></div></div>
      <div id="code-grid" class="code-grid"></div>
      <div id="pager" class="admin-pager"></div>
    </section>
    <div class="admin-footer">每一张码对应一个花园位置。用户扫码后自己选择花或草，系统会从对应类别中随机种下一株植物。</div>
  </div>`
  document.getElementById('batch-base-url').value = location.origin
}

async function loadDashboard() {
  renderShell()
  try {
    const [stats, batchData] = await Promise.all([
      adminApi('/api/admin/stats'),
      adminApi('/api/admin/batches')
    ])
    renderStats(stats)
    batches = batchData.batches || []
    renderBatches()
    if (batches.length) {
      selectBatch(batches[0].id)
    } else {
      selectedBatch = null
      document.getElementById('codes-title').textContent = '还没有生成批次'
      document.getElementById('code-grid').innerHTML = '<div class="admin-empty">先生成一批共植卡。</div>'
    }
  } catch (error) {
    if (error.status === 401) {
      adminKey = ''
      sessionStorage.removeItem(ADMIN_KEY_STORAGE)
      loginView()
    } else {
      toast(error.message)
    }
  }
}

function renderStats(stats) {
  const node = document.getElementById('admin-stats')
  if (!node) return
  node.innerHTML = [
    ['总码数', stats.codes],
    ['未激活', stats.unactivated],
    ['等待绑定', stats.waiting],
    ['已绑定', stats.bound],
    ['花园', stats.gardens]
  ].map(([label, value]) => `<div class="admin-stat"><strong>${value}</strong><span>${label}</span></div>`).join('')
}

function renderBatches() {
  const node = document.getElementById('batch-list')
  if (!node) return
  if (!batches.length) {
    node.innerHTML = '<div class="admin-empty">还没有批次。</div>'
    return
  }
  node.innerHTML = batches.map((batch) => `<div class="batch-row ${selectedBatch && selectedBatch.id === batch.id ? 'active' : ''}" data-batch="${escapeHtml(batch.id)}">
    <div class="batch-row__main"><strong>${escapeHtml(batch.id)}</strong><span>${new Date(batch.created_at).toLocaleString()} · ${escapeHtml(batch.base_url)}</span></div>
    <div class="batch-row__count">${batch.code_count} 张</div>
  </div>`).join('')
}

async function selectBatch(id) {
  selectedBatch = batches.find((batch) => batch.id === id) || null
  renderBatches()
  codePage = 0
  await loadCodes()
}

async function loadCodes() {
  if (!selectedBatch) return
  const data = await adminApi(`/api/admin/batches/${encodeURIComponent(selectedBatch.id)}?page=${codePage}`)
  codeTotal = data.total
  pageCount = Math.max(1, Math.ceil(data.total / data.pageSize))
  document.getElementById('codes-title').textContent = `${selectedBatch.id} · ${data.total} 张`
  document.getElementById('code-grid').innerHTML = data.codes.map((code) => `<div class="code-mini">
    <img loading="lazy" src="${code.qrUrl}" alt="二维码 ${escapeHtml(code.token)}">
    <strong>${escapeHtml(code.token)}</strong>
    <span>${code.status === 'bound' ? `已绑定 · ${escapeHtml(code.plantName)}` : code.status === 'waiting' ? `等待绑定 · ${escapeHtml(code.categoryLabel)}` : '未激活'}</span>
    <button data-action="copy-token" data-token="${escapeHtml(code.token)}">复制口令</button>
  </div>`).join('')
  document.getElementById('pager').innerHTML = `<button data-action="prev" ${codePage <= 0 ? 'disabled' : ''}>上一页</button><span>第 ${codePage + 1} / ${pageCount} 页</span><button data-action="next" ${codePage + 1 >= pageCount ? 'disabled' : ''}>下一页</button>`
}

async function createBatch() {
  const count = Number(document.getElementById('batch-count').value) || 1000
  const baseUrl = document.getElementById('batch-base-url').value.trim()
  if (!baseUrl) {
    toast('请填写二维码要打开的网页地址')
    return
  }
  const button = document.querySelector('[data-action="create-batch"]')
  if (button) { button.disabled = true; button.textContent = '正在生成…' }
  try {
    const data = await adminApi('/api/admin/batches', {
      method: 'POST',
      body: JSON.stringify({ count, baseUrl })
    })
    toast(`已生成 ${data.total} 张共植卡`)
    await loadDashboard()
    if (data.batch) await selectBatch(data.batch.id)
  } catch (error) {
    toast(error.message)
  } finally {
    if (button) { button.disabled = false; button.textContent = '生成二维码' }
  }
}

document.addEventListener('click', async (event) => {
  const batchRow = event.target.closest('[data-batch]')
  if (batchRow) {
    selectBatch(batchRow.dataset.batch).catch((error) => toast(error.message))
    return
  }
  const actionNode = event.target.closest('[data-action]')
  if (!actionNode) return
  const action = actionNode.dataset.action
  if (action === 'login') {
    const value = document.getElementById('admin-key').value.trim()
    if (!value) { toast('请输入管理员密钥'); return }
    adminKey = value
    try {
      await adminApi('/api/admin/login', { method: 'POST', body: JSON.stringify({}) })
      sessionStorage.setItem(ADMIN_KEY_STORAGE, value)
      loadDashboard()
    } catch (error) {
      adminKey = ''
      document.getElementById('login-error').textContent = error.message
    }
  } else if (action === 'create-batch') {
    createBatch()
  } else if (action === 'print') {
    if (selectedBatch) window.open(`/print/${encodeURIComponent(selectedBatch.id)}`, '_blank')
  } else if (action === 'reload') {
    loadDashboard()
  } else if (action === 'prev') {
    if (codePage > 0) { codePage -= 1; loadCodes().catch((error) => toast(error.message)) }
  } else if (action === 'next') {
    if (codePage + 1 < pageCount) { codePage += 1; loadCodes().catch((error) => toast(error.message)) }
  } else if (action === 'copy-token') {
    const token = actionNode.dataset.token
    if (navigator.clipboard) navigator.clipboard.writeText(token).then(() => toast('口令已复制')).catch(() => toast(token))
    else toast(token)
  }
})

if (!adminKey) {
  loginView()
} else {
  loadDashboard()
}
