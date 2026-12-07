/* global location, localStorage, fetch, navigator, document, Image, URL */

const TOKEN_KEY = 'bloom_web_token'
const ENERGY_MAX = 100
const state = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: null,
  selectedCategory: '',
  data: null,
  busy: false,
  authMode: 'register'
}

const $app = document.getElementById('app')
const $toast = document.getElementById('toast')
const $modal = document.getElementById('modal-root')

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]))
}

function initials(name) {
  const text = String(name || '花友').trim()
  return escapeHtml(Array.from(text)[0] || '花')
}

function formatDate(ms) {
  if (!ms) return ''
  const date = new Date(Number(ms))
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

function formatDateTime(ms) {
  if (!ms) return ''
  const date = new Date(Number(ms))
  return `${formatDate(ms)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function categoryClass(category) {
  return category === 'flower' ? 'rose' : 'green'
}

function personalEntryUrl(code) {
  return `${location.origin}/enter/${encodeURIComponent(code || '')}`
}

function taskIcon(type) {
  if (type === 'water') return '<span class="water-drop-web"></span>'
  return { fertilizer: '✿', sun: '☀' }[type] || '·'
}

function showToast(message) {
  $toast.textContent = message
  $toast.classList.add('show')
  clearTimeout(showToast.timer)
  showToast.timer = setTimeout(() => $toast.classList.remove('show'), 2200)
}

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const input = document.createElement('textarea')
      input.value = text
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
    }
    showToast('链接已复制')
  } catch (error) {
    showToast('复制失败，请长按链接复制')
  }
}

async function api(path, options = {}) {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {})
  if (state.token) headers['x-bloom-token'] = state.token
  const response = await fetch(path, Object.assign({}, options, { headers }))
  let payload
  try { payload = await response.json() } catch (error) { payload = null }
  if (!response.ok || !payload || !payload.ok) {
    const error = new Error((payload && payload.error && payload.error.message) || '网络好像走丢了')
    error.code = payload && payload.error && payload.error.code
    error.status = response.status
    throw error
  }
  return payload.data
}

async function ensureSession() {
  try {
    const data = await api('/api/me')
    state.user = data.user
    if (!data.user.accountReady) {
      const error = new Error('请先为当前花园设置昵称和密码')
      error.code = 'REGISTER_REQUIRED'
      error.status = 403
      throw error
    }
    return data
  } catch (error) {
    if (error.status === 401) {
      state.token = ''
      localStorage.removeItem(TOKEN_KEY)
      const authError = new Error('请先登录')
      authError.code = 'AUTH_REQUIRED'
      authError.status = 401
      throw authError
    }
    throw error
  }
}

function topbar(options = {}) {
  return `<header class="topbar">
    <a class="brand" href="/"><strong>一码同心</strong><span>云端共植</span></a>
    ${options.right !== undefined ? options.right : '<a class="top-link" href="/recover">花园密钥</a>'}
  </header>`
}

function renderLoading() {
  $app.innerHTML = `<div class="loading-screen"><div class="loading-seed"></div><p>正在打开你们的花园…</p></div>`
}

function renderAuth(mode = 'register', message = '') {
  setTabbar(false)
  state.authMode = mode === 'login' ? 'login' : 'register'
  const isRegister = state.authMode === 'register'
  const homeContact = location.pathname === '/' ? '<div class="support-contact">使用中遇到问题，可微信联系：Ke19830672815</div>' : ''
  $app.innerHTML = `${topbar({ right: '' })}<section class="page auth-page">
    <div class="hero-copy"><div class="eyebrow">YOUR GARDEN ACCOUNT</div><h1>${isRegister ? '先给花园<br>留一个名字' : '回到你的<br>共植花园'}</h1><p>${isRegister ? '昵称是你在活动中的唯一身份。以后即使微信重新打开页面，也可以用昵称和六位数字密码回到原来的花园。' : '输入注册时的昵称和六位数字密码，你的花园钥匙和所有共植记录都会回来。'}</p></div>
    <div class="card auth-card">
      <div class="auth-tabs"><button class="${isRegister ? 'active' : ''}" data-action="auth-mode" data-mode="register">注册账号</button><button class="${!isRegister ? 'active' : ''}" data-action="auth-mode" data-mode="login">已有账号</button></div>
      <div class="field"><label>唯一昵称</label><input id="auth-nickname" maxlength="8" autocomplete="username" value="${escapeHtml(state.user && !state.user.accountReady ? state.user.nickname : '')}" placeholder="2–8 个字符"></div>
      <div class="field"><label>${isRegister ? '设置六位数字密码' : '六位数字密码'}</label><input id="auth-password" type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="${isRegister ? 'new-password' : 'current-password'}" placeholder="例如：082417"></div>
      ${isRegister ? '<div class="field"><label>再次输入密码</label><input id="auth-password-confirm" type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="new-password" placeholder="再次输入六位数字"></div>' : ''}
      <button class="btn btn--wide" data-action="${isRegister ? 'register-account' : 'login-account'}">${isRegister ? '注册并进入花园' : '登录并进入花园'}</button>
      <div class="form-error" id="form-error">${escapeHtml(message)}</div>
      <p class="auth-note">${isRegister ? '昵称不能与他人重复。密码仅保存加密结果，请务必自己记住。' : '密码连续错误 8 次会暂时限制登录 10 分钟。'}</p>
    </div>
    ${homeContact}
  </section>`
}

function renderError(message) {
  setTabbar(false)
  $app.innerHTML = `${topbar()}<section class="page">
    <div class="card sealed-card" style="margin-top:70px">
      <div class="seal-icon">?</div>
      <h2>花园暂时没打开</h2>
      <p>${escapeHtml(message || '请检查网络后重试')}</p>
      <a class="btn btn--small" href="/">回我的花园</a>
    </div>
  </section>`
}

function emptyHero() {
  return `<section class="card empty-hero">
    <div class="seed-scene">
      <div class="sun-dot"></div>
      <div class="scene-label">一张共植卡 · 两个人</div>
      <img class="mystery-image" src="/assets/plants/mystery-seed.png" alt="神秘种子">
      <div class="scene-note">第 3 天 · 80 格揭晓</div>
    </div>
    <div class="empty-hero__body">
      <div class="eyebrow">A SEED FOR TWO</div>
      <h2>一码同心，<br>云端共植</h2>
      <p>扫描一张共植卡，先来的人选择花或草，把位置留给另一个人。两个人先后扫码绑定，一起照顾这株神秘植物 3 天，并攒到 80 格能量。</p>
      <a class="btn btn--wide" href="/recover" style="margin-top:18px">输入花园密钥</a>
    </div>
  </section>`
}

function gardenCard(garden) {
  const isWaiting = garden.state === 'waiting'
  const plantName = garden.revealed && garden.plant ? garden.plant.name : `神秘的${garden.categoryLabel}`
  const partnerText = garden.partner ? `与 ${escapeHtml(garden.partner.nickname)} 一起` : '等待另一个人'
  const dayText = isWaiting ? '等待绑定' : garden.revealed ? '第 3 天 · 已揭晓' : `第 ${garden.day} 天 / 第 3 天揭晓`
  const progress = Math.min(100, (Number(garden.energy || 0) / ENERGY_MAX) * 100)
  return `<a class="card garden-card" href="/c/${encodeURIComponent(garden.token)}">
    <div class="garden-card__art">
      <img src="${garden.revealed && garden.plant ? garden.plant.image : '/assets/plants/mystery-seed.png'}" alt="">
    </div>
    <div class="garden-card__body">
      <div class="garden-card__title">${escapeHtml(plantName)}</div>
      <div class="garden-card__sub">${partnerText}</div>
      <div class="garden-card__bar"><span style="width:${progress}%"></span></div>
      <div class="garden-card__foot"><span>${escapeHtml(dayText)}</span><span>${garden.energy || 0} 能量</span></div>
    </div>
  </a>`
}

function tabIcon(name) {
  const paths = {
    garden: '<path d="M12 21c-4.8-2.2-7.2-5.8-7.2-10.2C7.9 11 11 12.7 12 14.1c1-1.4 4.1-3.1 7.2-3.3 0 4.4-2.4 8-7.2 10.2Z"/><path d="M12 14.1V6.8c0-1.7 1.1-3.1 2.8-3.6"/>',
    collection: '<path d="M5 4.5h5.5A2.5 2.5 0 0 1 13 7v13a3 3 0 0 0-3-3H5V4.5Z"/><path d="M19 4.5h-3.5A2.5 2.5 0 0 0 13 7v13a3 3 0 0 1 3-3h3V4.5Z"/>',
    profile: '<circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.5-4 2.7-6 6.5-6s6 2 6.5 6"/>'
  }
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`
}

function bottomTabs(active) {
  const tabs = [
    ['garden', '/', '花园'],
    ['collection', '/collection', '图鉴'],
    ['profile', '/profile', '我的']
  ]
  return `<nav class="tabbar" aria-label="主导航">${tabs.map(([key, href, label]) => `
    <a class="tabbar__item ${active === key ? 'active' : ''}" href="${href}" ${active === key ? 'aria-current="page"' : ''}>
      <span class="tabbar__icon">${tabIcon(key)}</span><span>${label}</span>
    </a>`).join('')}</nav>`
}

function setTabbar(visible) {
  document.body.classList.toggle('has-tabbar', visible)
}

function mainHeader(user, action = '') {
  return `<header class="topbar app-topbar">
    <a class="brand" href="/"><strong>一码同心</strong><span>云端共植</span></a>
    ${action || `<div class="account-chip"><span>${initials(user.nickname)}</span><b>${escapeHtml(user.nickname)}</b></div>`}
  </header>`
}

function collectionSummary(gardens) {
  const discovered = new Map()
  for (const garden of gardens) {
    if (garden.revealed && garden.plant) discovered.set(garden.plant.id, garden)
  }
  const flowers = [...discovered.values()].filter((garden) => garden.plant.category === 'flower')
  const grasses = [...discovered.values()].filter((garden) => garden.plant.category === 'grass')
  return {
    discovered,
    flowers,
    grasses,
    totalEnergy: gardens.reduce((sum, garden) => sum + Number(garden.energy || 0), 0)
  }
}

function catalogSection(plants, category, title, discovered) {
  const cards = plants.map((plant) => {
    const garden = discovered.get(plant.id)
    const art = `<div class="catalog-item__art"><img src="${plant.image}" alt="${escapeHtml(plant.name)}"></div>`
    const body = `<strong>${escapeHtml(plant.name)}</strong><span>${escapeHtml(plant.categoryLabel)} · ${garden ? '已收集' : '未收集'}</span>`
    return garden
      ? `<a class="catalog-item found" href="/c/${encodeURIComponent(garden.token)}">${art}${body}</a>`
      : `<div class="catalog-item dim">${art}${body}</div>`
  }).join('')
  const collected = plants.filter((plant) => discovered.has(plant.id)).length
  return `<div class="section-head catalog-head"><div><div class="eyebrow">${category === 'flower' ? 'FLOWER COLLECTION' : 'GRASS COLLECTION'}</div><h2>${title}</h2></div><span class="meta">${collected} / ${plants.length}</span></div>
    <div class="catalog-grid">${cards}</div>`
}

function renderHome(data) {
  setTabbar(true)
  state.data = data
  state.user = data.user
  const gardens = data.gardens || []
  const summary = collectionSummary(gardens)
  const content = gardens.length
    ? `<div class="mobile-hello"><div class="eyebrow">MY LITTLE GARDEN</div><h1>你好，${escapeHtml(data.user.nickname)}</h1><p>这里有 ${gardens.length} 座由你们共同照顾的花园。</p></div>
       <div class="home-stats"><div><strong>${gardens.length}</strong><span>共植花园</span></div><div><strong>${summary.discovered.size}</strong><span>已遇见</span></div><div><strong>${summary.totalEnergy}</strong><span>累计能量</span></div></div>
       <div class="section-head"><div><div class="eyebrow">MY GARDENS</div><h2>我的共植花园</h2></div><span class="meta">${gardens.length} 座</span></div>
       <div class="garden-list">${gardens.map(gardenCard).join('')}</div>`
    : `<div class="mobile-hello"><div class="eyebrow">WELCOME TO YOUR GARDEN</div><h1>你好，${escapeHtml(data.user.nickname)}</h1><p>扫一张共植卡，和 TA 一起种下第一株神秘植物。</p></div>${emptyHero()}`
  $app.innerHTML = `${mainHeader(data.user)}<section class="page tab-page">${content}
    <div class="card usage-note"><h3>怎么开始</h3><p>在现场领取一张共植卡，扫卡片上的二维码。选择想养花还是草，把卡片寄给 TA；TA 扫同一张卡后，你们就会进入同一座花园。</p></div>
    <div class="footer-note">一码同心 · 云端共植<br>每一座花园，只属于两个人</div>
    <div class="support-contact">使用中遇到问题，可微信联系：Ke19830672815</div>
  </section>${bottomTabs('garden')}`
}

function renderCollection(data, catalog) {
  setTabbar(true)
  state.data = data
  state.user = data.user
  const gardens = data.gardens || []
  const summary = collectionSummary(gardens)
  const plants = catalog && Array.isArray(catalog.plants) ? catalog.plants : []
  const flowers = plants.filter((plant) => plant.category === 'flower')
  const grasses = plants.filter((plant) => plant.category === 'grass')
  $app.innerHTML = `${mainHeader(data.user)}<section class="page tab-page">
    <div class="mobile-hello collection-hello"><div class="eyebrow">A FIELD GUIDE OF ENCOUNTERS</div><h1>我的花草图鉴</h1><p>所有花草品种都在这里。共同养育并成功揭晓后，会点亮对应图鉴。</p></div>
    <div class="collection-total"><strong>${summary.discovered.size}</strong><span>/ 24</span><p>种花草已经点亮</p></div>
    ${catalogSection(flowers, 'flower', '花', summary.discovered)}
    ${catalogSection(grasses, 'grass', '草', summary.discovered)}
    <div class="footer-note">每一种相遇，都来自两个人共同的照顾</div>
  </section>${bottomTabs('collection')}`
}

function renderProfile(data) {
  setTabbar(true)
  state.data = data
  state.user = data.user
  const gardens = data.gardens || []
  const summary = collectionSummary(gardens)
  const accountId = String(data.user.id || '').slice(-6).toUpperCase()
  $app.innerHTML = `${mainHeader(data.user)}<section class="page tab-page">
    <div class="profile-card card">
      <div class="profile-avatar">${initials(data.user.nickname)}</div>
      <div><div class="eyebrow">GARDEN KEEPER</div><h1>${escapeHtml(data.user.nickname)}</h1><p>花园 ID · ${escapeHtml(accountId)}</p></div>
    </div>
    <div class="home-stats profile-stats"><div><strong>${gardens.length}</strong><span>共植花园</span></div><div><strong>${summary.discovered.size}</strong><span>花草图鉴</span></div><div><strong>${summary.totalEnergy}</strong><span>累计能量</span></div></div>
    <div class="card recovery-card">
      <div class="recovery-card__top"><div><div class="eyebrow">YOUR GARDEN KEY</div><div class="profile-section-title">花园密钥</div></div><button class="btn btn--ghost btn--small" data-action="copy" data-copy="${escapeHtml(data.user.recoveryCode)}">复制</button></div>
      <div class="recovery-code">${escapeHtml(data.user.recoveryCode)}</div>
      <p>换手机或微信重新打开页面时，可以用这组密钥找回账号。也可以通过昵称和六位数字密码登录。</p>
    </div>
    <div class="profile-menu card">
      <button data-action="copy" data-copy="${escapeHtml(personalEntryUrl(data.user.recoveryCode))}"><span>保存我的专属入口</span><b>复制链接</b></button>
      <a href="/recover"><span>找回其他花园</span><b>花园密钥</b></a>
      <button data-action="logout-account"><span>账号管理</span><b>切换账号</b></button>
    </div>
    <div class="footer-note">一码同心 · 云端共植<br>每一座花园，只属于两个人</div>
  </section>${bottomTabs('profile')}`
}

function renderClaim(data) {
  setTabbar(false)
  state.data = data
  if (data.state === 'bound') {
    renderGarden(data)
    return
  }
  if (data.state === 'bound-choice') {
    $app.innerHTML = `${topbar()}<section class="page">
      <div class="card sealed-card" style="margin-top:50px">
        <div class="seal-icon">✦</div>
        <h2>这张花园已经有两位参与者</h2>
        <p>这座花园已经完成绑定，发起人为 ${escapeHtml(data.owner.nickname)}。如果当前不是你的账号，请切换账号登录，或使用花园密钥找回。</p>
        <div class="garden-actions"><a class="btn btn--small" href="/recover">使用花园密钥进入</a><button class="btn btn--ghost btn--small" data-action="logout-account">切换账号</button></div>
      </div>
    </section>`
    return
  }
  if (data.state === 'waiting-owner') {
    $app.innerHTML = `${topbar()}<section class="page">
      <div class="hero-copy"><div class="eyebrow">A PLACE RESERVED FOR TWO</div><h1>位置留好了，<br>等 TA 来打开</h1><p>${data.autoOwner ? '已通过这张共植卡恢复你的发起人身份。' : ''}你已经为这株${escapeHtml(data.categoryLabel)}留好了位置。把同一张共植卡交给 TA，对方扫码后你们就会绑定。</p></div>
      ${data.autoOwner ? '<div class="sync-banner">✦ 已回到你之前发起的花园</div>' : ''}
      <div class="card waiting-card">
        <div class="chip chip--${categoryClass(data.category)}">${escapeHtml(data.categoryLabel)} · 神秘植物</div>
        <h2>这张卡正在等另一个人</h2>
        <p>不用两个人同时在线。对方什么时候收到信、什么时候扫码都可以。</p>
        <div class="share-link">${escapeHtml(data.shareUrl)}</div>
        <div class="garden-actions"><button class="btn" data-action="copy" data-copy="${escapeHtml(data.shareUrl)}">复制花园链接</button><a class="btn btn--ghost" href="/">回我的花园</a></div>
        <button class="btn btn--ghost btn--wide" style="margin-top:10px" data-action="logout-account">我不是发起人，切换账号绑定</button>
      </div>
      <div class="card recovery-card">
        <div class="recovery-card__top"><div><div class="eyebrow">YOUR PRIVATE WAY BACK</div><div style="margin-top:4px;color:#405944;font-size:14px;font-weight:600">保存你的专属入口</div></div><button class="btn btn--ghost btn--small" data-action="copy" data-copy="${escapeHtml(personalEntryUrl(data.me && data.me.recoveryCode))}">复制入口</button></div>
        <p>复制后发给自己并收藏。微信重复扫码会打开新的临时页面，但打开这个专属入口可以直接回到原账号。</p>
      </div>
      <div class="card reveal-note"><strong>第 3 天 · 80 格揭晓</strong><br>绑定成功后，植物会先以一颗神秘种子出现。你们每天浇水、施肥、晒太阳；三天满且达到 80 格能量后，才会看到它真正的品种。</div>
    </section>`
    return
  }
  if (data.state === 'waiting-choice') {
    $app.innerHTML = `${topbar()}<section class="page">
      <div class="hero-copy"><div class="eyebrow">A GARDEN FOR BOTH OF YOU</div><h1>有人为你留下<br>一株${escapeHtml(data.categoryLabel)}</h1><p>${escapeHtml(data.owner.nickname)} 已经发起这座花园。扫到这张卡的第二位参与者，现在就可以领养它。</p></div>
      <div class="card form-card adopt-card">
        <div class="chip chip--${categoryClass(data.category)}">${escapeHtml(data.categoryLabel)} · 品种保密</div>
        <h2>领养这株${escapeHtml(data.categoryLabel)}</h2>
        <p class="adopt-card__copy">和 ${escapeHtml(data.owner.nickname)} 一起照顾它 3 天，共同积攒能量。具体品种会在揭晓时出现。</p>
        <div class="choice-block">
          <button class="btn btn--wide" data-action="bind">以 ${escapeHtml(state.user ? state.user.nickname : '我的账号')} 的身份领养</button>
        </div>
        <div class="form-error" id="form-error"></div>
      </div>
      <div class="card owner-return-card">
        <strong>当前账号：${escapeHtml(state.user ? state.user.nickname : '')}</strong>
        <p>如果你其实是发起人，说明当前账号登录错了。请切换账号，用发起人的昵称和密码重新登录。</p>
        <button class="btn btn--ghost btn--wide" data-action="logout-account">不是我的账号，切换登录</button>
        <a class="owner-return-card__key" href="/recover">改用花园密钥进入</a>
      </div>
      <div class="card reveal-note"><strong>绑定后会发生什么</strong><br>你们会拥有同一颗种子、同一份能量和同一张纪念证书。三天满并达到 80 格能量后，品种才会揭晓。</div>
    </section>`
    return
  }
  $app.innerHTML = `${topbar()}<section class="page">
    <div class="hero-copy"><div class="eyebrow">A CARD WITH A SECRET</div><h1>先选一株<br>想一起养的花或草</h1><p>这张共植卡还没有被激活。选择类别后，系统会从这一类里随机种下一株；品种会保密到三天满且能量达到 80 格。</p></div>
    <div class="card form-card">
      <div class="category-picker">
        <button class="category-option category-option--flower ${state.selectedCategory === 'flower' ? 'selected' : ''}" data-category="flower"><div class="category-option__icon">✿</div><div class="category-option__name">花</div><div class="category-option__copy">会开花的植物，随机选一种</div></button>
        <button class="category-option category-option--grass ${state.selectedCategory === 'grass' ? 'selected' : ''}" data-category="grass"><div class="category-option__icon">❧</div><div class="category-option__name">草</div><div class="category-option__copy">安静生长的草，随机选一种</div></button>
      </div>
      <div class="field__hint">当前账号：${escapeHtml(state.user ? state.user.nickname : '')}</div>
      <button class="btn btn--wide" data-action="activate" ${state.selectedCategory ? '' : 'disabled'}>${state.selectedCategory ? `种下这株神秘${state.selectedCategory === 'grass' ? '草' : '花'}` : '先选择花或草'}</button>
      <div class="form-error" id="form-error"></div>
    </div>
    <div class="card reveal-note"><strong>它会先是一颗种子</strong><br>选择花或草后，系统只会告诉你们类别。三天满且达到 80 格能量后，品种、花色和名字才会一起揭晓。</div>
  </section>`
}

function dayTrack(garden) {
  return `<div class="day-track">${Array.from({ length: 3 }, (_, index) => {
    const day = index + 1
    const reached = garden.day >= day
    const current = garden.day === day && !garden.revealed
    return `<div class="day-dot ${reached ? 'reached' : ''} ${current ? 'current' : ''}"><i></i><span>${day}</span></div>`
  }).join('')}</div>`
}

function flowerGrowthFigure(day) {
  const stems = {
    1: 'M80 206 C80 188 80 168 80 154',
    2: 'M80 206 C80 174 80 136 80 103',
    3: 'M80 206 C81 167 79 104 80 50'
  }
  const leaves = {
    1: `
      <path class="growth-leaf" d="M80 166 C69 159 59 155 51 157 C57 166 69 172 80 174 Z"/>
      <path class="growth-leaf" d="M80 153 C91 145 101 142 109 145 C102 154 91 160 80 162 Z"/>`,
    2: `
      <path class="growth-leaf" d="M80 159 C67 150 54 147 45 150 C53 162 67 168 80 170 Z"/>
      <path class="growth-leaf" d="M80 143 C93 134 106 132 115 136 C107 147 93 153 80 155 Z"/>
      <path class="growth-leaf growth-leaf--inner" d="M80 126 C72 120 65 118 59 120 C65 128 73 132 80 134 Z"/>
      <path class="growth-leaf growth-leaf--inner" d="M80 114 C88 107 96 105 102 108 C96 116 88 120 80 122 Z"/>`,
    3: `
      <path class="growth-leaf" d="M80 168 C67 157 53 152 43 156 C52 168 67 176 80 178 Z"/>
      <path class="growth-leaf" d="M80 146 C94 135 108 132 118 137 C109 150 94 157 80 160 Z"/>
      <path class="growth-leaf growth-leaf--inner" d="M80 126 C71 118 62 115 55 117 C62 127 72 133 80 136 Z"/>
      <path class="growth-leaf growth-leaf--inner" d="M80 110 C89 102 99 99 106 102 C99 112 89 118 80 121 Z"/>
      <path class="growth-leaf growth-leaf--inner" d="M80 91 C73 86 67 84 62 86 C67 93 73 97 80 99 Z"/>
      <path class="growth-leaf growth-leaf--inner" d="M80 78 C87 73 94 72 100 74 C94 81 87 85 80 87 Z"/>`
  }
  const bud = day === 1 ? '' : day === 2
    ? `<path class="growth-bud" d="M80 105 C73 105 69 97 71 89 C73 83 77 80 80 78 C83 80 87 83 89 89 C91 97 87 105 80 105 Z"/>
       <path class="growth-sepal" d="M78 106 C73 101 69 99 66 99 C68 105 73 110 80 111"/>`
    : `<path class="growth-bud" d="M80 53 C70 53 64 42 67 30 C69 21 75 16 80 13 C85 16 91 21 93 30 C96 42 90 53 80 53 Z"/>
       <path class="growth-sepal" d="M77 54 C71 47 65 44 60 45 C63 52 70 58 80 60"/>`
  return `<svg class="growth-flower-svg" viewBox="0 0 160 210" role="img" aria-label="第 ${day} 天的花苗">
    <defs>
      <radialGradient id="bud-gradient" cx="35%" cy="24%" r="75%">
        <stop offset="0" stop-color="#e0ebce"/>
        <stop offset=".28" stop-color="#b8cfa2"/>
        <stop offset=".68" stop-color="#87a873"/>
        <stop offset="1" stop-color="#64845a"/>
      </radialGradient>
    </defs>
    <path class="growth-stem" d="${stems[day]}"/>
    ${leaves[day]}
    ${bud}
  </svg>`
}

function growthHero(garden) {
  const day = Math.max(1, Math.min(6, Number(garden.day) || 1))
  const category = garden.category === 'grass' ? 'grass' : 'flower'
  let plant = ''
  if (garden.revealed && garden.plant) {
    plant = `<img class="revealed-plant" src="${garden.plant.image}" alt="${escapeHtml(garden.plant.name)}">`
  } else if (category === 'flower') {
    plant = flowerGrowthFigure(day)
  } else {
    plant = `<div class="growth-plant growth-plant--grass growth-day-${day}">
      ${Array.from({ length: 7 }, (_, index) => `<i class="grass-blade grass-blade--${index + 1}"></i>`).join('')}
    </div>`
  }
  return `<div class="pot-scene">
    ${plant}
    <div class="flower-pot" aria-hidden="true">
      <div class="pot-shadow"></div>
      <div class="pot-rim"></div>
      <div class="pot-body"><span class="pot-shine"></span></div>
      <div class="pot-soil"></div>
    </div>
  </div>`
}

function renderGarden(garden) {
  setTabbar(false)
  state.data = garden
  const members = garden.members || []
  const partner = garden.partner
  const doneCount = ['water', 'fertilizer', 'sun'].filter((type) => garden.today[type]).length
  const partnerDone = ['water', 'fertilizer', 'sun'].filter((type) => garden.today[`partner${type[0].toUpperCase()}${type.slice(1)}`]).length
  const title = garden.revealed && garden.plant ? garden.plant.name : `一株神秘的${garden.categoryLabel}`
  const tagline = garden.revealed && garden.plant ? garden.plant.tagline : '第 3 天，才知道它到底是谁'
  const progress = Math.min(100, Math.round((Number(garden.energy || 0) / ENERGY_MAX) * 100))
  const taskHtml = garden.tasks.map((task) => {
    const done = Boolean(garden.today[task.type])
    const partnerKey = `partner${task.type[0].toUpperCase()}${task.type.slice(1)}`
    const partnerDid = Boolean(garden.today[partnerKey])
    return `<button class="task-btn task-btn--${task.type} ${done ? 'done' : ''}" data-action="care" data-type="${task.type}" ${done || !garden.canCare ? 'disabled' : ''}>
      <div class="task-icon">${taskIcon(task.type)}</div>
      <strong>${done ? '已' : ''}${escapeHtml(task.label)}</strong>
      <small>${done ? '今天已完成' : `能量 +${task.energy}`}</small>
      <em>${partnerDid ? 'TA 也来过' : '等 TA 来'}</em>
    </button>`
  }).join('')
  const flowerOrGrass = garden.category === 'flower' ? '花' : '草'
  const heroImage = garden.revealed && garden.plant ? garden.plant.image : '/assets/plants/mystery-seed.png'
  const energyNeeded = Math.max(0, Number(garden.energyNeeded || 0))
  const energyGoal = Number(garden.revealEnergy || 80)
  const revealNote = garden.revealed
    ? `<div class="certificate-card"><img class="certificate-logo" src="/assets/szu-student-union-logo.png" alt="深圳大学学生会"><div class="eyebrow">暖冬书信漂流活动</div><h2>共同养育证书</h2><div class="certificate-slogan">暖冬活动｜花笺载意　冬信相逢</div><p>恭喜你们一起照顾了这株${escapeHtml(garden.plant.name)}。愿你们在花笺与冬信之间，继续相逢，继续相伴。</p><button class="btn btn--wide" data-action="certificate">生成纪念卡</button></div>`
    : `<div class="card reveal-note"><strong>第 3 天 · ${energyGoal} 格能量揭晓</strong><br>${garden.daysLeft > 0 ? `还有 ${garden.daysLeft} 天，当前 ${garden.energy} / 100 格能量${energyNeeded ? `，还差 ${energyNeeded} 格` : ''}。三天满时达到 ${energyGoal} 格就会揭晓。` : `三天养育时间已到，当前 ${garden.energy} / 100 格能量${energyNeeded ? `，还差 ${energyNeeded} 格` : ''}。`} 两个人每天都可以浇水、施肥、晒太阳。</div>`
  const taskCard = garden.revealed
    ? `<div class="card task-card"><div class="eyebrow">THREE SMALL DAYS</div><h2>3 天养育完成</h2><div class="task-hint">你们一起积攒了 ${garden.energy} 点能量。植物已经长大，接下来的时间留给纪念卡和你们自己。</div></div>`
    : `<div class="card task-card">
        <div class="eyebrow">TODAY'S LITTLE TASKS</div><h2>今天也来看看它吧</h2>
        <div class="task-hint">${!garden.canCare ? `三天时间已经结束，当前 ${garden.energy} / 100 格能量。` : doneCount === 3 ? '你今天已经完成全部任务，等 TA 也来一次。' : '每个人每天可以浇水、施肥、晒太阳各一次，每次增加 5 格能量。'}</div>
        ${garden.today.sync ? '<div class="sync-banner">✦ 今天两个人都来过，默契同步</div>' : ''}
        <div class="task-grid">${taskHtml}</div>
        <div class="partner-status">${partner ? `TA 今天完成了 ${partnerDone} / 3 个动作。${partnerDone === 3 ? '今天的 TA 很认真。' : '等 TA 来接力。'}` : '还没有另一位照料人。'}</div>
      </div>`
  $app.innerHTML = `${topbar({ right: '<a class="top-link" href="/">我的花园</a>' })}
    <main class="garden-main garden-screen">
      <div class="garden-title-row"><div><h1>${escapeHtml(title)}</h1><div class="sub">${escapeHtml(flowerOrGrass)} · ${garden.revealed ? '已揭晓' : '品种保密'} · 第 ${garden.day} 天</div></div><div class="chip chip--${categoryClass(garden.category)}">${escapeHtml(garden.categoryLabel)}</div></div>
      ${garden.autoOwner ? '<div class="sync-banner">✦ 已通过这张共植卡恢复发起人身份</div>' : ''}
      <div class="garden-hero" style="${garden.revealed ? '' : 'background:linear-gradient(180deg,#f8f0dd,#edf2e2 58%,#dbe7d0);'}">
        <div class="sun-dot"></div><div class="pot-table"></div><div class="hero-label">${garden.revealed ? 'THE REVEAL' : 'A MYSTERY SEED'}</div>
        ${growthHero(garden)}
        <div class="hero-copy-bottom"><div class="small">${garden.revealed ? garden.plant.flowerLanguage : '第 3 天才知道'}</div><div class="name">${escapeHtml(title)}</div><div class="tagline">${escapeHtml(tagline)}</div></div>
      </div>
      <div class="card progress-card">
        <div class="progress-top"><div><div class="eyebrow">SHARED ENERGY</div><div style="margin-top:4px;color:#405944;font-family:'Songti SC',serif;font-size:22px;font-weight:600">${garden.energy} / 100 格能量</div></div><span>${garden.revealed ? garden.energyTitle : '一起积攒'}</span></div>
        <div class="energy-bar"><span style="width:${progress}%"></span></div>
        <div class="energy-meta"><span>${garden.revealed ? '3 天养育完成' : garden.daysLeft > 0 ? `距离揭晓还有 ${garden.daysLeft} 天 · 还需 ${energyNeeded} 格` : `三天已满 · 还需 ${energyNeeded} 格`}</span><span>${garden.revealed ? '✦' : `${energyGoal} 格绽放`}</span></div>
        ${dayTrack(garden)}
      </div>
      <div class="card members-card">
        ${members.map((member, index) => `<div class="members-card__person"><div class="avatar-initial">${initials(member.nickname)}</div><div class="member-copy"><strong>${escapeHtml(member.nickname)}${member.isMe ? ' · 你' : ''}</strong><span>${member.role}</span></div></div>${index === 0 ? '<div class="members-card__link"></div>' : ''}`).join('')}
      </div>
      ${taskCard}
      ${revealNote}
      <div class="card share-card"><div class="row"><div><div class="eyebrow">SHARE THE GARDEN</div><div style="margin-top:4px;color:#405944;font-size:13px;font-weight:600">把花园链接发给 TA</div></div><button class="btn btn--ghost btn--small" data-action="share">分享</button></div><div class="share-link">${escapeHtml(garden.shareUrl)}</div><p>你们不用同时在线；对方打开链接后就能绑定这张共植卡。</p></div>
      <div class="footer-note">每一座花园，只属于两个人</div>
    </main>`
}

function renderRecover() {
  setTabbar(false)
  $app.innerHTML = `${topbar()}<section class="page">
    <div class="hero-copy"><div class="eyebrow">BRING YOUR GARDENS WITH YOU</div><h1>找回你的<br>花园密钥</h1><p>换手机或换浏览器时，输入之前保存的花园密钥，就能找回你领过的所有花园。</p></div>
    <div class="card form-card"><div class="field"><label>花园密钥</label><input id="recovery-code" autocomplete="off" placeholder="例如：ABCD-EFGH-JKLM"></div><button class="btn btn--wide" data-action="recover">找回我的花园</button><div class="form-error" id="form-error"></div></div>
    <div class="card reveal-note"><strong>第一次使用？</strong><br>先扫一张共植卡，注册唯一昵称并设置六位数字密码，系统会为你创建账号和花园密钥。</div>
  </section>`
}

async function route() {
  renderLoading()
  const path = decodeURIComponent(location.pathname)
  if (path === '/recover') {
    renderRecover()
    return
  }
  if (path.startsWith('/enter/')) {
    const code = path.slice('/enter/'.length).trim()
    try {
      const data = await api('/api/recover', { method: 'POST', body: JSON.stringify({ recoveryCode: code }) })
      state.token = data.token
      state.user = data.user
      localStorage.setItem(TOKEN_KEY, data.token)
      location.replace('/')
    } catch (error) {
      renderError(error.message)
    }
    return
  }
  try {
    await ensureSession()
    if (path.startsWith('/c/') || path.startsWith('/garden/')) {
      const token = path.split('/').filter(Boolean)[1]
      if (!token) throw new Error('这张共植卡缺少编号')
      const data = await api(`/api/claims/${encodeURIComponent(token)}`)
      if (data.sessionToken) {
        state.token = data.sessionToken
        localStorage.setItem(TOKEN_KEY, data.sessionToken)
        if (data.me) state.user = data.me
      }
      if (data.state === 'unactivated') state.selectedCategory = ''
      renderClaim(data)
      return
    }
    if (path === '/collection') {
      const [data, catalog] = await Promise.all([api('/api/me'), api('/api/catalog')])
      renderCollection(data, catalog)
    } else {
      const data = await api('/api/me')
      if (path === '/profile') renderProfile(data)
      else renderHome(data)
    }
  } catch (error) {
    if (error.code === 'AUTH_REQUIRED' || error.status === 401) {
      state.token = ''
      localStorage.removeItem(TOKEN_KEY)
      renderAuth('register')
      return
    }
    if (error.code === 'REGISTER_REQUIRED') {
      renderAuth('register', '当前花园还没有登录密码，请先设置。')
      return
    }
    renderError(error.message)
  }
}

function authFormError(message) {
  const node = document.getElementById('form-error')
  if (node) node.textContent = message
  else showToast(message)
}

async function registerAccount() {
  if (state.busy) return
  const nickname = document.getElementById('auth-nickname')?.value.trim() || ''
  const password = document.getElementById('auth-password')?.value || ''
  const confirmPassword = document.getElementById('auth-password-confirm')?.value || ''
  if (!nickname) return authFormError('请填写唯一昵称')
  if (!/^\d{6}$/.test(password)) return authFormError('密码必须是 6 位数字')
  if (password !== confirmPassword) return authFormError('两次输入的密码不一致')
  state.busy = true
  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nickname, password })
    })
    state.token = data.token
    state.user = data.user
    localStorage.setItem(TOKEN_KEY, data.token)
    await route()
  } catch (error) {
    authFormError(error.message)
  } finally {
    state.busy = false
  }
}

async function loginAccount() {
  if (state.busy) return
  const nickname = document.getElementById('auth-nickname')?.value.trim() || ''
  const password = document.getElementById('auth-password')?.value || ''
  if (!nickname) return authFormError('请填写昵称')
  if (!/^\d{6}$/.test(password)) return authFormError('密码必须是 6 位数字')
  state.busy = true
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ nickname, password })
    })
    state.token = data.token
    state.user = data.user
    localStorage.setItem(TOKEN_KEY, data.token)
    await route()
  } catch (error) {
    authFormError(error.message)
  } finally {
    state.busy = false
  }
}

async function logoutAccount() {
  if (state.busy) return
  state.busy = true
  try {
    await api('/api/auth/logout', { method: 'POST', body: '{}' })
  } catch (error) {
    // The local identity is cleared even if the network request fails.
  } finally {
    state.token = ''
    state.user = null
    localStorage.removeItem(TOKEN_KEY)
    state.busy = false
    renderAuth('login', '请登录正确的账号')
  }
}

async function activate(category) {
  if (state.busy) return
  if (!category) {
    showToast('先选择花或草')
    return
  }
  const token = state.data.token
  state.busy = true
  try {
    const data = await api(`/api/claims/${encodeURIComponent(token)}/activate`, {
      method: 'POST',
      body: JSON.stringify({ category })
    })
    renderClaim(data)
    showToast('种子已经种下')
  } catch (error) {
    const errorNode = document.getElementById('form-error')
    if (errorNode) errorNode.textContent = error.message
    else showToast(error.message)
  } finally {
    state.busy = false
  }
}

async function bind() {
  if (state.busy) return
  const token = state.data.token
  state.busy = true
  try {
    const data = await api(`/api/claims/${encodeURIComponent(token)}/bind`, {
      method: 'POST',
      body: JSON.stringify({})
    })
    renderGarden(data)
    showToast('你们已经住进同一座花园')
  } catch (error) {
    const errorNode = document.getElementById('form-error')
    if (errorNode) errorNode.textContent = error.message
    else showToast(error.message)
  } finally {
    state.busy = false
  }
}

async function care(type) {
  if (state.busy) return
  const token = state.data.token
  state.busy = true
  try {
    const data = await api(`/api/gardens/${encodeURIComponent(token)}/care`, {
      method: 'POST',
      body: JSON.stringify({ type })
    })
    renderGarden(data)
    showToast(type === 'water' ? '水浇好啦' : type === 'fertilizer' ? '肥施好啦' : '晒到太阳啦')
  } catch (error) {
    showToast(error.message)
  } finally {
    state.busy = false
  }
}

async function recover() {
  const input = document.getElementById('recovery-code')
  const code = input ? input.value.trim().toUpperCase() : ''
  if (!code) {
    showToast('请输入花园密钥')
    return
  }
  try {
    const data = await api('/api/recover', { method: 'POST', body: JSON.stringify({ recoveryCode: code }) })
    state.token = data.token
    state.user = data.user
    localStorage.setItem(TOKEN_KEY, data.token)
    showToast('找到你的花园了')
    location.href = '/'
  } catch (error) {
    const errorNode = document.getElementById('form-error')
    if (errorNode) errorNode.textContent = error.message
    else showToast(error.message)
  }
}

function loadCanvasImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('证书素材加载失败'))
    image.src = src
  })
}

async function drawCertificate(garden) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1600
  const ctx = canvas.getContext('2d')
  const plant = garden.plant
  const memberNames = (garden.members || []).map((member) => member.nickname)
  const [image, logo] = await Promise.all([
    loadCanvasImage(plant.image),
    loadCanvasImage('/assets/szu-student-union-logo.png')
  ])
  ctx.fillStyle = '#f7f3e8'
  ctx.fillRect(0, 0, 1200, 1600)
  ctx.fillStyle = '#e9f0e2'
  ctx.beginPath()
  ctx.arc(1100, 100, 270, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f3e5c9'
  ctx.beginPath()
  ctx.arc(60, 1510, 280, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(63, 107, 78, .2)'
  ctx.lineWidth = 2
  ctx.strokeRect(52, 52, 1096, 1496)

  ctx.drawImage(logo, 74, 68, 170, 170)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#2d4935'
  ctx.font = '600 28px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText('深圳大学学生会', 285, 112)
  ctx.fillStyle = '#7d8e7c'
  ctx.font = '21px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText('暖冬书信漂流活动', 285, 151)
  ctx.fillStyle = '#9a7442'
  ctx.font = '600 24px "Songti SC", "SimSun", serif'
  ctx.fillText('暖冬活动｜花笺载意　冬信相逢', 285, 195)
  ctx.strokeStyle = 'rgba(63, 107, 78, .14)'
  ctx.beginPath()
  ctx.moveTo(85, 260)
  ctx.lineTo(1115, 260)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#8b9b89'
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText('ONE CODE · TWO PEOPLE', 600, 315)
  ctx.fillStyle = '#2d4935'
  ctx.font = '66px "Songti SC", "SimSun", serif'
  ctx.fillText('共同养育证书', 600, 390)

  ctx.fillStyle = 'rgba(229, 237, 220, .7)'
  ctx.beginPath()
  ctx.arc(600, 670, 275, 0, Math.PI * 2)
  ctx.fill()
  ctx.drawImage(image, 310, 395, 580, 541)

  ctx.fillStyle = '#334f3a'
  ctx.font = '48px "Songti SC", "SimSun", serif'
  ctx.fillText(plant.name, 600, 1005)
  ctx.fillStyle = '#7d8c7b'
  ctx.font = '23px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText(`恭喜 ${memberNames.join(' 与 ')}`, 600, 1065)
  ctx.fillText('一起完成了这株植物的 3 天养育工作', 600, 1108)
  ctx.fillStyle = '#b07e46'
  ctx.font = '28px "Songti SC", "SimSun", serif'
  ctx.fillText(`“${plant.flowerLanguage}”`, 600, 1170)

  ctx.fillStyle = '#56705a'
  ctx.font = '26px "Songti SC", "SimSun", serif'
  ctx.fillText('愿你们在花笺与冬信之间，继续相逢，继续相伴。', 600, 1245)
  ctx.strokeStyle = 'rgba(63, 107, 78, .13)'
  ctx.beginPath()
  ctx.moveTo(350, 1292)
  ctx.lineTo(850, 1292)
  ctx.stroke()

  ctx.fillStyle = '#7e8e7c'
  ctx.font = '20px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText(`能量 ${garden.energy} / 100 · ${garden.energyTitle}`, 600, 1340)
  ctx.fillText(`${formatDate(garden.boundAt)} — ${formatDate(garden.revealAt)}`, 600, 1380)
  ctx.fillStyle = '#9ca79a'
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText('一码同心 · 云端共植', 600, 1460)
  const dataUrl = canvas.toDataURL('image/png')
  $modal.innerHTML = `<div class="modal-mask" data-action="close-modal"><div class="certificate-modal" data-stop="1">
    <img src="${dataUrl}" alt="共同养育证书">
    <div class="modal-actions"><a class="btn" href="${dataUrl}" download="暖冬书信漂流-共同养育证书.png">下载图片</a><button class="btn btn--ghost" data-action="close-modal">关闭</button></div>
    <div class="tip">微信内打不开下载时，可以长按上面的图片保存</div>
  </div></div>`
}

function openCertificate() {
  if (!state.data || !state.data.certificateReady || !state.data.plant) return
  $modal.innerHTML = '<div class="modal-mask"><div class="loading-screen"><div class="loading-seed"></div><p>正在生成纪念证书…</p></div></div>'
  drawCertificate(state.data).catch((error) => {
    $modal.innerHTML = ''
    showToast(error.message)
  })
}

document.addEventListener('click', (event) => {
  const actionNode = event.target.closest('[data-action]')
  if (!actionNode) return
  const action = actionNode.dataset.action
  if (action === 'copy') {
    copyText(actionNode.dataset.copy || '')
  } else if (action === 'auth-mode') {
    renderAuth(actionNode.dataset.mode || 'register')
  } else if (action === 'register-account') {
    registerAccount()
  } else if (action === 'login-account') {
    loginAccount()
  } else if (action === 'logout-account') {
    logoutAccount()
  } else if (action === 'activate') {
    activate(state.selectedCategory)
  } else if (action === 'bind') {
    bind()
  } else if (action === 'care') {
    care(actionNode.dataset.type)
  } else if (action === 'certificate') {
    openCertificate()
  } else if (action === 'close-modal') {
    if (event.target.closest('.certificate-modal') && !event.target.closest('[data-action="close-modal"]')) {
      return
    }
    $modal.innerHTML = ''
  } else if (action === 'recover') {
    recover()
  } else if (action === 'share') {
    const url = state.data && state.data.shareUrl
    if (navigator.share && url) {
      navigator.share({ title: '一码同心 · 云端共植', text: '来和我一起养一株植物吧', url }).catch(() => {})
    } else if (url) {
      copyText(url)
    }
  }
})

document.addEventListener('click', (event) => {
  const option = event.target.closest('[data-category]')
  if (!option) return
  state.selectedCategory = option.dataset.category
  document.querySelectorAll('[data-category]').forEach((node) => {
    node.classList.toggle('selected', node.dataset.category === state.selectedCategory)
  })
  const button = document.querySelector('[data-action="activate"]')
  if (button) {
    button.disabled = !state.selectedCategory
    button.textContent = state.selectedCategory ? `种下这株神秘${state.selectedCategory === 'grass' ? '草' : '花'}` : '先选择花或草'
  }
})

route()
