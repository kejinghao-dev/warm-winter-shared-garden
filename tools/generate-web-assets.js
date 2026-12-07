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

const { PLANTS, FLOWERS, GRASSES } = require('../web/plants-source')
const { plantSvg } = require('./art')

const ROOT = path.resolve(__dirname, '..')
const OUTPUT = path.join(ROOT, 'web', 'public', 'assets', 'plants')
fs.mkdirSync(OUTPUT, { recursive: true })

async function render(svg, outPath) {
  await sharp(Buffer.from(svg), { density: 160 })
    .resize(600, 560, { fit: 'contain' })
    .png({ compressionLevel: 9, palette: true, colours: 160 })
    .toFile(outPath)
}

async function main() {
  for (const plant of PLANTS) {
    await render(plantSvg(plant, 4), path.join(OUTPUT, `${plant.id}.png`))
  }
  await render(plantSvg(PLANTS[0], 0), path.join(OUTPUT, 'mystery-seed.png'))
  console.log(`Generated ${PLANTS.length} plant images (${FLOWERS.length} flowers, ${GRASSES.length} grasses)`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
