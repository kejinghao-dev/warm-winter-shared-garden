const fs = require('fs')
const path = require('path')

const DEPENDENCIES = process.env.CODEX_NODE_MODULES ||
  'C:/Users/1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'
let sharp
try {
  sharp = require('sharp')
} catch (error) {
  try {
    sharp = require(path.join(DEPENDENCIES, 'sharp'))
  } catch (fallbackError) {
    console.error('请先安装 sharp：npm install sharp，或设置 CODEX_NODE_MODULES 指向包含 sharp 的 node_modules。')
    process.exit(1)
  }
}

const { PLANTS } = require('../design/plants')
const { plantSvg, seeded } = require('./art')

const ROOT = path.resolve(__dirname, '..')
const MINI = path.join(ROOT, 'miniprogram')
const PLANT_DIR = path.join(MINI, 'assets', 'plants')
const AVATAR_DIR = path.join(MINI, 'assets', 'avatars')
const TAB_DIR = path.join(MINI, 'assets', 'tab')
const UI_DIR = path.join(MINI, 'assets', 'ui')

const STAGES = [
  { index: 0, name: '种子', short: '入土', min: 0, max: 9, hint: '它正在土里悄悄醒来' },
  { index: 1, name: '萌芽', short: '萌芽', min: 10, max: 29, hint: '两片小叶子探出了头' },
  { index: 2, name: '展叶', short: '展叶', min: 30, max: 54, hint: '绿色的日子正在舒展开' },
  { index: 3, name: '含苞', short: '含苞', min: 55, max: 79, hint: '有一个小小的心事快要藏不住了' },
  { index: 4, name: '盛放', short: '盛放', min: 80, max: 100, hint: '它把最好的样子开给你们看' }
]

function ensure(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

async function render(svg, outPath, width, height) {
  await sharp(Buffer.from(svg), { density: 160 })
    .resize(width, height, { fit: 'contain' })
    .png({
      compressionLevel: 9,
      adaptiveFiltering: true,
      palette: true,
      colours: 128,
      effort: 10
    })
    .toFile(outPath)
}

function avatarSvg(index) {
  const palettes = [
    ['#F3E7D3', '#CB6B55', '#3F6B4E'],
    ['#E7EEDF', '#D79C3D', '#55764F'],
    ['#F5E3E6', '#D77B8D', '#5C7651'],
    ['#E3EAF0', '#7B9BC4', '#486957'],
    ['#F6EEDC', '#A9784D', '#65794F'],
    ['#E9E7F2', '#8B7CB4', '#547057'],
    ['#E8EFE7', '#5F9270', '#42634A'],
    ['#F7E8DA', '#D98162', '#5B7157']
  ]
  const [bg, flower, leaf] = palettes[index % palettes.length]
  const random = seeded(`avatar-${index}`)
  let petals = ''
  const cx = 100
  const cy = 94
  for (let i = 0; i < 6; i += 1) {
    petals += `<ellipse cx="${cx}" cy="${cy - 27}" rx="18" ry="31" fill="${flower}" opacity="${i % 2 ? 0.88 : 1}" transform="rotate(${i * 60} ${cx} ${cy})"/>`
  }
  let dots = ''
  for (let i = 0; i < 5; i += 1) {
    const angle = random() * Math.PI * 2
    const distance = 60 + random() * 24
    dots += `<circle cx="${100 + Math.cos(angle) * distance}" cy="${100 + Math.sin(angle) * distance}" r="${1.5 + random() * 2}" fill="${leaf}" opacity=".25"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="98" fill="${bg}"/>
    <circle cx="100" cy="100" r="92" fill="none" stroke="#FFFDF6" stroke-width="3" opacity=".85"/>
    <path d="M100 146 C 92 128 76 122 62 124" fill="none" stroke="${leaf}" stroke-width="6" stroke-linecap="round"/>
    <path d="M84 132 C 70 126 67 112 74 104 C 87 107 92 118 84 132Z" fill="${leaf}"/>
    <path d="M98 124 C 106 108 122 104 132 111 C 129 124 116 131 98 124Z" fill="${leaf}" opacity=".82"/>
    ${petals}
    <circle cx="${cx}" cy="${cy}" r="18" fill="#F7E6A4"/>
    <circle cx="${cx - 4}" cy="${cy - 4}" r="7" fill="#FFF8D9" opacity=".7"/>
    ${dots}
  </svg>`
}

function tabSvg(type, color) {
  const paths = {
    garden: `
      <path d="M15 38V26.5C15 22.9 17.9 20 21.5 20H35.5C39.1 20 42 22.9 42 26.5V38" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M9 40.5H48" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M28.5 40.5V31.8C28.5 28.7 31 26.2 34.1 26.2H42" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M28.5 31.5C28.5 24.5 23.7 19 17.6 20.3C17.3 27.3 21.9 31.8 28.5 31.5Z" fill="${color}" opacity=".92"/>
      <path d="M42 26.2C44.5 21.7 42.1 17.4 38.5 17" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
    `,
    book: `
      <path d="M14.5 16.5C20.5 14.4 25.4 15.6 28.5 18.2C31.6 15.6 36.5 14.4 42.5 16.5V41.2C36.8 39.4 31.8 40.1 28.5 42.8C25.2 40.1 20.2 39.4 14.5 41.2V16.5Z" fill="none" stroke="${color}" stroke-width="3.1" stroke-linejoin="round"/>
      <path d="M28.5 18.2V42.4" stroke="${color}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M20 24.5C22.4 23.9 24.3 24.1 26 25" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M20 30.2C22.4 29.6 24.3 29.8 26 30.7" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/>
    `,
    me: `
      <circle cx="28.5" cy="21" r="7.5" fill="none" stroke="${color}" stroke-width="3.2"/>
      <path d="M14.5 43C15.8 34.8 21.2 30.5 28.5 30.5C35.8 30.5 41.2 34.8 42.5 43" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M18 39.5C22.5 36.8 34.5 36.8 39 39.5" stroke="${color}" stroke-width="1.8" opacity=".32" stroke-linecap="round"/>
    `
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="57" height="57" viewBox="0 0 57 57">
    <g>${paths[type]}</g>
  </svg>`
}

function shareCoverSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="480" viewBox="0 0 600 480">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F8F2E4"/>
      <stop offset="1" stop-color="#E5EEDC"/>
    </linearGradient>
    <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#A8C09A"/>
      <stop offset="1" stop-color="#78956F"/>
    </linearGradient>
  </defs>
  <rect width="600" height="480" rx="28" fill="url(#bg)"/>
  <circle cx="486" cy="96" r="54" fill="#F2D181" opacity=".55"/>
  <circle cx="486" cy="96" r="72" fill="none" stroke="#E6BC5D" stroke-opacity=".22" stroke-width="2"/>
  <path d="M0 360 Q130 300 250 350 T600 330 V480 H0Z" fill="url(#hill)"/>
  <path d="M0 398 Q120 348 250 392 T600 370 V480 H0Z" fill="#5E7A57" opacity=".65"/>
  <g transform="translate(380 162) scale(.62)">
    ${plantSvg(PLANTS[0], 4).replace(/^<svg[^>]*>/, '<g>').replace(/<\/svg>$/, '</g>')}
  </g>
  <text x="62" y="132" font-family="'Microsoft YaHei', 'PingFang SC', sans-serif" font-size="22" letter-spacing="8" fill="#71816D">TWO OF US, ONE GARDEN</text>
  <text x="58" y="208" font-family="'STSong', 'SimSun', serif" font-size="66" font-weight="600" fill="#2E4938" letter-spacing="4">一起开花</text>
  <text x="62" y="258" font-family="'Microsoft YaHei', 'PingFang SC', sans-serif" font-size="24" fill="#5F715F">两个人的小小花园</text>
  <rect x="62" y="300" width="258" height="56" rx="28" fill="#3F6B4E"/>
  <text x="191" y="336" text-anchor="middle" font-family="'Microsoft YaHei', 'PingFang SC', sans-serif" font-size="21" fill="#FFFDF5" letter-spacing="2">扫一扫，一起养一株</text>
  <text x="62" y="424" font-family="'Microsoft YaHei', 'PingFang SC', sans-serif" font-size="17" fill="#F4F1E5" opacity=".88">每一张卡片，都藏着一株不同的植物</text>
</svg>`
}

function runtimeCatalogSource() {
  const runtime = PLANTS.map((plant) => {
    const copy = JSON.parse(JSON.stringify(plant))
    delete copy.art
    return copy
  })
  return `// Generated by tools/generate-assets.js. Edit design/plants.js instead.\n` +
    `const PLANTS = ${JSON.stringify(runtime, null, 2)}\n\n` +
    `const STAGES = ${JSON.stringify(STAGES, null, 2)}\n\n` +
    `const PLANT_MAP = PLANTS.reduce((map, plant) => {\n  map[plant.id] = plant\n  return map\n}, {})\n\n` +
    `const RARITY_ORDER = { common: 0, rare: 1, epic: 2 }\n\n` +
    `function stageOfPercent(percent) {\n` +
    `  const value = Math.max(0, Math.min(100, Number(percent) || 0))\n` +
    `  for (let i = STAGES.length - 1; i >= 0; i -= 1) {\n` +
    `    if (value >= STAGES[i].min) return STAGES[i]\n` +
    `  }\n` +
    `  return STAGES[0]\n` +
    `}\n\n` +
    `function plantOf(id) {\n` +
    `  return PLANT_MAP[id] || PLANTS[0]\n` +
    `}\n\n` +
    `module.exports = { PLANTS, PLANT_MAP, STAGES, RARITY_ORDER, stageOfPercent, plantOf }\n`
}

async function main() {
  ensure(PLANT_DIR)
  ensure(AVATAR_DIR)
  ensure(TAB_DIR)
  ensure(UI_DIR)

  for (const plant of PLANTS) {
    for (let stage = 0; stage < 5; stage += 1) {
      const out = path.join(PLANT_DIR, `${plant.id}-${stage}.png`)
      await render(plantSvg(plant, stage), out, 600, 560)
    }
  }

  for (let i = 0; i < 8; i += 1) {
    await render(avatarSvg(i), path.join(AVATAR_DIR, `a${i + 1}.png`), 200, 200)
  }

  for (const type of ['garden', 'book', 'me']) {
    await render(tabSvg(type, '#98A397'), path.join(TAB_DIR, `${type}.png`), 81, 81)
    await render(tabSvg(type, '#3F6B4E'), path.join(TAB_DIR, `${type}-active.png`), 81, 81)
  }

  await render(shareCoverSvg(), path.join(UI_DIR, 'share-cover.png'), 600, 480)

  const source = runtimeCatalogSource()
  fs.writeFileSync(path.join(MINI, 'data', 'plants.js'), source, 'utf8')
  fs.writeFileSync(path.join(ROOT, 'cloudfunctions', 'garden', 'plants.js'), source, 'utf8')
  fs.writeFileSync(path.join(ROOT, 'cloudfunctions', 'admin', 'plants.js'), source, 'utf8')
  fs.writeFileSync(path.join(ROOT, 'design', 'catalog.generated.json'), JSON.stringify({
    plants: PLANTS.map((plant) => {
      const copy = JSON.parse(JSON.stringify(plant))
      delete copy.art
      return copy
    }),
    stages: STAGES
  }, null, 2), 'utf8')

  console.log(`Generated ${PLANTS.length * 5} plant images, 8 avatars, tab icons and share cover.`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
