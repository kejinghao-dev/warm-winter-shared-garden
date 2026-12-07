const fs = require('fs')
const path = require('path')
const { PLANTS } = require('../web/plants-source')

const runtime = PLANTS.map((plant) => ({
  id: plant.id,
  name: plant.name,
  english: plant.english,
  category: plant.category,
  categoryLabel: plant.categoryLabel,
  rarity: plant.rarity,
  rarityName: plant.rarityName,
  tagline: plant.tagline,
  flowerLanguage: plant.flowerLanguage,
  description: plant.description,
  tip: plant.tip
}))

const source = `// Generated from web/plants-source.js. 12 flowers + 12 grasses.
const PLANTS = ${JSON.stringify(runtime, null, 2)}

const PLANT_MAP = PLANTS.reduce((map, plant) => {
  map[plant.id] = plant
  return map
}, {})

const CATEGORIES = [
  { value: 'flower', label: '花', copy: '想和 TA 一起养一株会开花的植物' },
  { value: 'grass', label: '草', copy: '想和 TA 一起养一株安静生长的草' }
]

function plantOf(id) {
  return PLANT_MAP[id] || PLANTS[0]
}

module.exports = { PLANTS, PLANT_MAP, CATEGORIES, plantOf }
`

const output = path.resolve(__dirname, '..', 'miniprogram', 'data', 'plants.js')
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${runtime.length} plants -> ${output}`)
