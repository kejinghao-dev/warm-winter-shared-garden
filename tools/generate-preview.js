const fs = require('fs')
const path = require('path')

const DEPENDENCIES = process.env.CODEX_NODE_MODULES ||
  'C:/Users/1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'
let sharp
try {
  sharp = require('sharp')
} catch (error) {
  sharp = require(path.join(DEPENDENCIES, 'sharp'))
}

const ROOT = path.resolve(__dirname, '..')
const ASSETS = path.join(ROOT, 'miniprogram', 'assets')
const OUTPUT = path.join(ROOT, 'outputs')

function dataUri(relative) {
  const file = path.join(ASSETS, relative)
  return `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`
}

function phoneFrame(x, y, width, height) {
  return `<g transform="translate(${x} ${y})">
    <rect x="0" y="0" width="${width}" height="${height}" rx="52" fill="#21362a" opacity=".2" filter="url(#phoneShadow)"/>
    <rect x="0" y="0" width="${width}" height="${height}" rx="48" fill="#1E2F24"/>
    <rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="40" fill="#F7F3E8"/>
    <rect x="${width / 2 - 42}" y="18" width="84" height="22" rx="11" fill="#1E2F24"/>
  </g>`
}

function chip(x, y, label, width = 150) {
  return `<g>
    <rect x="${x}" y="${y}" width="${width}" height="44" rx="22" fill="#FFFDF7" stroke="#DEE5D8"/>
    <circle cx="${x + 22}" cy="${y + 22}" r="4" fill="#7C9B71"/>
    <text x="${x + 38}" y="${y + 28}" font-family="'Microsoft YaHei', sans-serif" font-size="18" fill="#5E735E">${label}</text>
  </g>`
}

function homePhone() {
  const x = 840
  const y = 82
  const width = 390
  const height = 920
  const sunflower = dataUri('plants/sunflower-4.png')
  const avatarA = dataUri('avatars/a1.png')
  const avatarB = dataUri('avatars/a5.png')
  return `${phoneFrame(x, y, width, height)}
  <g transform="translate(${x + 10} ${y + 10})" clip-path="url(#phoneClip1)">
    <rect width="${width - 20}" height="${height - 20}" fill="#F7F3E8"/>
    <text x="26" y="94" font-family="'Microsoft YaHei', sans-serif" font-size="12" letter-spacing="4" fill="#96A195">TWO OF US, ONE GARDEN</text>
    <text x="24" y="155" font-family="'STSong','SimSun',serif" font-size="50" fill="#2A432F" letter-spacing="3">一起开花</text>
    <text x="28" y="190" font-family="'Microsoft YaHei', sans-serif" font-size="17" fill="#849182">下午好，阿岚</text>
    <text x="284" y="190" font-family="'Microsoft YaHei', sans-serif" font-size="15" fill="#A08B6F">10 月 17 日</text>
    <circle cx="350" cy="128" r="32" fill="#ECE6D7"/>
    <image href="${avatarA}" x="318" y="96" width="64" height="64"/>

    <text x="27" y="254" font-family="'Microsoft YaHei', sans-serif" font-size="12" letter-spacing="4" fill="#98A397">OUR GARDENS</text>
    <text x="26" y="292" font-family="'STSong','SimSun',serif" font-size="27" fill="#2F4935">我们的小花园</text>
    <rect x="300" y="266" width="66" height="30" rx="15" fill="#FFFDF7" stroke="#E4E9DF"/>
    <text x="333" y="286" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#7C8C79">1 座</text>

    <rect x="20" y="316" width="340" height="300" rx="27" fill="#FFFDF7" stroke="#E5E9E0"/>
    <rect x="38" y="334" width="48" height="24" rx="12" fill="#EDF2E6"/>
    <text x="62" y="350" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#5D765C">普通</text>
    <text x="98" y="350" font-family="'Microsoft YaHei', sans-serif" font-size="11" letter-spacing="2" fill="#A1AB9D">NO. 0327</text>
    <circle cx="318" cy="346" r="4" fill="#7FA47B"/>
    <text x="330" y="350" text-anchor="end" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#648064">一起照料中</text>

    <rect x="36" y="374" width="150" height="184" rx="20" fill="#E8EFDD"/>
    <circle cx="173" cy="399" r="17" fill="#F0D087" opacity=".72"/>
    <path d="M36 500 Q86 464 135 493 T186 500 V558 H36Z" fill="#AEC69E"/>
    <path d="M36 526 Q92 494 144 520 T186 524 V558 H36Z" fill="#87A275"/>
    <image href="${sunflower}" x="50" y="374" width="126" height="118"/>
    <text x="207" y="403" font-family="'STSong','SimSun',serif" font-size="28" fill="#314B37">小太阳</text>
    <text x="207" y="428" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#879485">总把脸转向有光的地方</text>
    <circle cx="216" cy="468" r="14" fill="#EAE4D8"/>
    <image href="${avatarA}" x="202" y="454" width="28" height="28"/>
    <circle cx="240" cy="468" r="14" fill="#E9E2D4"/>
    <image href="${avatarB}" x="226" y="454" width="28" height="28"/>
    <text x="262" y="473" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#607360">与 小树 一起</text>

    <text x="207" y="510" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#7C8B7A">盛放</text>
    <text x="354" y="510" text-anchor="end" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#4F6F54">86.4%</text>
    <rect x="207" y="520" width="148" height="7" rx="4" fill="#E9EDE2"/>
    <rect x="207" y="520" width="128" height="7" rx="4" fill="#6B9169"/>
    <text x="207" y="548" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#A0AA9D">今日双人照料完成</text>
    <text x="354" y="548" text-anchor="end" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#B17A50">连续 3 天</text>

    <rect x="20" y="636" width="340" height="172" rx="27" fill="#FFFDF7" stroke="#E5E9E0"/>
    <text x="38" y="667" font-family="'Microsoft YaHei', sans-serif" font-size="11" letter-spacing="3" fill="#98A397">TODAY'S CARE</text>
    <text x="38" y="695" font-family="'STSong','SimSun',serif" font-size="24" fill="#2F4935">今天也来看看它吧</text>
    <rect x="302" y="674" width="40" height="26" rx="13" fill="#EFF3E8"/>
    <text x="322" y="691" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#6F886D">2 / 2</text>
    <rect x="36" y="714" width="150" height="76" rx="19" fill="#E8F1F1"/>
    <circle cx="66" cy="742" r="16" fill="#FFFFFF" opacity=".55"/>
    <path d="M61 736 Q70 746 66 752 Q58 750 58 742 Q58 738 61 736Z" fill="#6E9CA2"/>
    <text x="92" y="743" font-family="'Microsoft YaHei', sans-serif" font-size="16" fill="#41626B">已浇水</text>
    <text x="92" y="765" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#7E9799">TA 也来过啦</text>
    <rect x="196" y="714" width="146" height="76" rx="19" fill="#F6EDDA"/>
    <circle cx="226" cy="742" r="16" fill="#FFFFFF" opacity=".5"/>
    <path d="M218 746 Q225 732 235 737 Q233 750 218 746Z" fill="#9A834E"/>
    <text x="252" y="743" font-family="'Microsoft YaHei', sans-serif" font-size="16" fill="#725B36">已施肥</text>
    <text x="252" y="765" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#9C8968">明天再来看它</text>

    <rect x="20" y="832" width="340" height="54" rx="27" fill="#FFFDF7" stroke="#E5E9E0"/>
    <text x="70" y="865" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#3F6B4E">花园</text>
    <text x="168" y="865" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#9AA59A">图鉴</text>
    <text x="268" y="865" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#9AA59A">我的</text>
    <circle cx="82" cy="847" r="4" fill="#4D7355"/>
    <circle cx="180" cy="847" r="4" fill="#C3CBC0"/>
    <circle cx="280" cy="847" r="4" fill="#C3CBC0"/>
  </g>`
}

function adoptPhone() {
  const x = 1268
  const y = 140
  const width = 340
  const height = 800
  const grass = dataUri('plants/pinkgrass-4.png')
  const avatar = dataUri('avatars/a1.png')
  return `${phoneFrame(x, y, width, height)}
  <g transform="translate(${x + 10} ${y + 10})" clip-path="url(#phoneClip2)">
    <rect width="${width - 20}" height="${height - 20}" fill="#F7F3E8"/>
    <rect width="${width - 20}" height="382" fill="#E8EFDD"/>
    <circle cx="288" cy="70" r="34" fill="#F1D084" opacity=".65"/>
    <path d="M0 300 Q72 250 150 294 T320 282 V382 H0Z" fill="#C2D4B2"/>
    <path d="M0 332 Q95 288 190 330 T320 320 V382 H0Z" fill="#8FA77D"/>
    <image href="${grass}" x="28" y="30" width="264" height="340"/>
    <rect x="18" y="18" width="160" height="28" rx="14" fill="#FFFDF7" opacity=".8"/>
    <text x="98" y="37" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="10" letter-spacing="2" fill="#5E725E">A GARDEN CARD · NO. 0716</text>
    <rect x="0" y="250" width="320" height="132" fill="url(#heroShade)"/>
    <text x="20" y="300" font-family="'Microsoft YaHei', sans-serif" font-size="12" letter-spacing="3" fill="#F4F1E5" opacity=".8">你扫到了一株</text>
    <text x="20" y="342" font-family="'STSong','SimSun',serif" font-size="39" fill="#FFFDF7">粉黛乱子草</text>
    <text x="20" y="364" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#F5F0E2" opacity=".8">草 · Pink Muhly Grass</text>
    <rect x="236" y="291" width="64" height="24" rx="12" fill="#EAF0F6"/>
    <text x="268" y="307" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#587493">稀有</text>

    <rect x="14" y="370" width="292" height="106" rx="22" fill="#FFFDF7" stroke="#E4E9DF"/>
    <text x="30" y="396" font-family="'STSong','SimSun',serif" font-size="15" fill="#354E39">“把一整片晚霞，</text>
    <text x="30" y="414" font-family="'STSong','SimSun',serif" font-size="15" fill="#354E39">种进你们的阳台”</text>
    <line x1="30" y1="425" x2="290" y2="425" stroke="#E8ECE4"/>
    <text x="30" y="444" font-family="'Microsoft YaHei', sans-serif" font-size="10" fill="#8A9788">花语</text>
    <text x="64" y="444" font-family="'Microsoft YaHei', sans-serif" font-size="10" fill="#5F745F">平凡日子里，也有柔软的浪漫</text>
    <text x="30" y="464" font-family="'Microsoft YaHei', sans-serif" font-size="10" fill="#8A9788">状态</text>
    <text x="64" y="464" font-family="'Microsoft YaHei', sans-serif" font-size="10" fill="#5F745F">1 / 2 位照料人</text>

    <rect x="14" y="488" width="292" height="118" rx="22" fill="#FFFDF7" stroke="#E4E9DF"/>
    <circle cx="42" cy="522" r="16" fill="#EDF2E5"/>
    <path d="M35 527 Q43 514 51 520 Q49 531 35 527Z" fill="#709267"/>
    <text x="68" y="518" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#435C47" font-weight="600">阿岚 已经在这里等了一会儿。</text>
    <text x="68" y="538" font-family="'Microsoft YaHei', sans-serif" font-size="10" fill="#929D90">你加入后，两个人就可以一起照顾它。</text>
    <line x1="30" y1="552" x2="290" y2="552" stroke="#E8ECE4"/>
    <circle cx="46" cy="574" r="18" fill="#EDE7DB"/>
    <image href="${avatar}" x="28" y="556" width="36" height="36"/>
    <text x="74" y="572" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="#3D5542" font-weight="600">阿岚</text>
    <text x="74" y="587" font-family="'Microsoft YaHei', sans-serif" font-size="9" fill="#98A296">花园的第一位照料人</text>
    <rect x="232" y="562" width="60" height="22" rx="11" fill="#EFF2E8"/>
    <text x="262" y="577" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="9" fill="#6F7F6F">等你加入</text>

    <rect x="14" y="618" width="292" height="54" rx="18" fill="#FFFDF7" stroke="#E4E9DF"/>
    <circle cx="42" cy="645" r="17" fill="#EDE7DB"/>
    <image href="${avatar}" x="25" y="628" width="34" height="34"/>
    <text x="68" y="641" font-family="'Microsoft YaHei', sans-serif" font-size="9" fill="#9AA598">以这个身份加入</text>
    <text x="68" y="657" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#405845" font-weight="600">阿岚</text>
    <text x="288" y="650" text-anchor="end" font-family="'Microsoft YaHei', sans-serif" font-size="10" fill="#7C9875">修改</text>

    <rect x="14" y="690" width="292" height="30" rx="15" fill="#FFFDF7" opacity=".94"/>
    <text x="26" y="709" font-family="'Microsoft YaHei', sans-serif" font-size="8" letter-spacing="1" fill="#A3A49A">TAKE IT HOME</text>
    <rect x="126" y="695" width="170" height="42" rx="21" fill="#3F6B4E"/>
    <text x="211" y="721" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="11" fill="#FFFDF7">和阿岚一起照顾它</text>
  </g>`
}

async function renderBoard() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1650" height="1080" viewBox="0 0 1650 1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F8F2E4"/>
      <stop offset=".55" stop-color="#F1F2E4"/>
      <stop offset="1" stop-color="#E4ECD9"/>
    </linearGradient>
    <linearGradient id="heroShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#263D2A" stop-opacity="0"/>
      <stop offset="1" stop-color="#263D2A" stop-opacity=".55"/>
    </linearGradient>
    <filter id="phoneShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="24" stdDeviation="26" flood-color="#24382A" flood-opacity=".22"/>
    </filter>
    <clipPath id="phoneClip1"><rect x="0" y="0" width="370" height="900" rx="40"/></clipPath>
    <clipPath id="phoneClip2"><rect x="0" y="0" width="320" height="780" rx="40"/></clipPath>
    <pattern id="grain" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r=".8" fill="#748B70" opacity=".09"/>
      <circle cx="18" cy="14" r=".6" fill="#9B7C52" opacity=".08"/>
    </pattern>
  </defs>
  <rect width="1650" height="1080" fill="url(#bg)"/>
  <rect width="1650" height="1080" fill="url(#grain)"/>
  <circle cx="80" cy="820" r="260" fill="#DCE8D1" opacity=".55"/>
  <circle cx="690" cy="80" r="190" fill="#F4E4C8" opacity=".45"/>

  <text x="94" y="112" font-family="'Microsoft YaHei', sans-serif" font-size="15" letter-spacing="7" fill="#7F907C">TWO OF US, ONE GARDEN</text>
  <text x="88" y="238" font-family="'STSong','SimSun',serif" font-size="112" fill="#294330" letter-spacing="6">一起开花</text>
  <text x="94" y="294" font-family="'STSong','SimSun',serif" font-size="34" fill="#60755F" letter-spacing="3">两个人的小小花园</text>
  <text x="94" y="356" font-family="'Microsoft YaHei', sans-serif" font-size="21" fill="#748373">两个人扫同一张花园卡，住进同一座花园。</text>
  <text x="94" y="391" font-family="'Microsoft YaHei', sans-serif" font-size="21" fill="#748373">每天浇浇水、施施肥，看它从种子长到盛放。</text>
  <text x="94" y="426" font-family="'Microsoft YaHei', sans-serif" font-size="21" fill="#748373">每一个二维码里，都藏着一株不同的植物。</text>

  ${chip(94, 470, '一码两人', 144)}
  ${chip(254, 470, '12 种植物', 158)}
  ${chip(428, 470, '5 个阶段', 144)}
  <g>
    <rect x="94" y="552" width="478" height="122" rx="26" fill="#FFFDF7" opacity=".9" stroke="#DFE6D8"/>
    <rect x="116" y="574" width="76" height="76" rx="16" fill="#EEF3E7"/>
    <g transform="translate(130 588)">
      <rect x="0" y="0" width="16" height="16" fill="#5F7F5E"/>
      <rect x="20" y="0" width="16" height="16" fill="#5F7F5E" opacity=".45"/>
      <rect x="0" y="20" width="16" height="16" fill="#5F7F5E" opacity=".45"/>
      <rect x="20" y="20" width="16" height="16" fill="#5F7F5E"/>
      <rect x="8" y="8" width="16" height="16" rx="2" fill="#D2A958"/>
    </g>
    <text x="214" y="598" font-family="'Microsoft YaHei', sans-serif" font-size="22" fill="#3B5540" font-weight="600">一码一座双人花园</text>
    <text x="214" y="627" font-family="'Microsoft YaHei', sans-serif" font-size="16" fill="#8A9788">最多两位照料人，同一天都来过会长得更快</text>
    <text x="214" y="651" font-family="'Microsoft YaHei', sans-serif" font-size="16" fill="#8A9788">植物不会枯死，慢一点也没关系</text>
  </g>

  <g>
    <rect x="94" y="704" width="478" height="166" rx="26" fill="#2F4D3A"/>
    <text x="120" y="742" font-family="'Microsoft YaHei', sans-serif" font-size="12" letter-spacing="4" fill="#B8C9B1">A LITTLE BOTANICA</text>
    <text x="120" y="785" font-family="'STSong','SimSun',serif" font-size="27" fill="#FFFDF7">花房图鉴 · 12 种可遇见的植物</text>
    <text x="120" y="817" font-family="'Microsoft YaHei', sans-serif" font-size="15.5" fill="#DCE6D4">月光铃兰 · 云朵绣球 · 星夜蔷薇 · 四叶幸运草</text>
    <text x="120" y="844" font-family="'Microsoft YaHei', sans-serif" font-size="15.5" fill="#DCE6D4">粉黛乱子草 · 兔耳仙人掌 · 蓝星花 · 奶油雏菊</text>
  </g>

  ${homePhone()}
  ${adoptPhone()}

  <text x="840" y="1038" font-family="'Microsoft YaHei', sans-serif" font-size="16" fill="#8A9788">双人花园主页 · 界面示意</text>
  <text x="1268" y="976" font-family="'Microsoft YaHei', sans-serif" font-size="16" fill="#8A9788">扫码领养页 · 界面示意</text>
  <text x="94" y="1040" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#9AA598">实际界面以微信小程序运行为准</text>
</svg>`
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(1650, 1080)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT, 'preview.png'))
}

async function renderCatalog() {
  const { PLANTS } = require('../design/plants')
  const stageImages = PLANTS.map((plant) => ({
    plant,
    uri: dataUri(`plants/${plant.id}-4.png`)
  }))
  const width = 1240
  const height = 1200
  const cardWidth = 270
  const cardHeight = 292
  let content = ''
  stageImages.forEach((item, index) => {
    const col = index % 4
    const row = Math.floor(index / 4)
    const x = 60 + col * (cardWidth + 22)
    const y = 212 + row * (cardHeight + 20)
    content += `<g transform="translate(${x} ${y})">
      <rect width="${cardWidth}" height="${cardHeight}" rx="26" fill="#FFFDF7" stroke="#E2E8DA"/>
      <rect width="${cardWidth}" height="204" rx="26" fill="#E9EFDF"/>
      <rect y="178" width="${cardWidth}" height="26" fill="#E9EFDF"/>
      <image href="${item.uri}" x="26" y="4" width="218" height="204"/>
      <text x="20" y="238" font-family="'STSong','SimSun',serif" font-size="27" fill="#2F4935">${item.plant.name}</text>
      <text x="20" y="264" font-family="'Microsoft YaHei', sans-serif" font-size="14" fill="#98A296">${item.plant.category} · ${item.plant.english}</text>
      <rect x="${cardWidth - 82}" y="216" width="62" height="24" rx="12" fill="${item.plant.rarity === 'epic' ? '#F8EDD5' : item.plant.rarity === 'rare' ? '#E9EFF6' : '#EDF2E6'}"/>
      <text x="${cardWidth - 51}" y="232" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="12" fill="${item.plant.rarity === 'epic' ? '#986B28' : item.plant.rarity === 'rare' ? '#587493' : '#5D765C'}">${item.plant.rarityName}</text>
    </g>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F8F2E4"/>
      <stop offset="1" stop-color="#EBF0E2"/>
    </linearGradient>
    <pattern id="grain" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r=".8" fill="#748B70" opacity=".08"/>
    </pattern>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect width="${width}" height="${height}" fill="url(#grain)"/>
  <text x="60" y="76" font-family="'Microsoft YaHei', sans-serif" font-size="14" letter-spacing="6" fill="#7F907C">THE LITTLE BOTANICA</text>
  <text x="58" y="140" font-family="'STSong','SimSun',serif" font-size="62" fill="#294330" letter-spacing="3">花房图鉴</text>
  <text x="60" y="177" font-family="'Microsoft YaHei', sans-serif" font-size="20" fill="#7E8D7C">12 种植物 · 每一种都有 5 个成长阶段</text>
  <text x="${width - 60}" y="150" text-anchor="end" font-family="'STSong','SimSun',serif" font-size="40" fill="#9B7A4A">12 / 12</text>
  ${content}
  <text x="${width / 2}" y="${height - 28}" text-anchor="middle" font-family="'Microsoft YaHei', sans-serif" font-size="13" fill="#9AA598">每张花园卡在生成时随机绑定其中一种植物</text>
</svg>`
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(width, height)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT, 'plant-catalog.png'))
}

async function main() {
  fs.mkdirSync(OUTPUT, { recursive: true })
  await renderBoard()
  await renderCatalog()
  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true })
  fs.copyFileSync(path.join(OUTPUT, 'preview.png'), path.join(ROOT, 'docs', 'preview.png'))
  fs.copyFileSync(path.join(OUTPUT, 'plant-catalog.png'), path.join(ROOT, 'docs', 'plant-catalog.png'))
  console.log('Generated outputs/preview.png and outputs/plant-catalog.png')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
