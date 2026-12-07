const fs = require('fs')
const path = require('path')
const { PLANTS, CATEGORIES } = require('../miniprogram/data/plants')

const ROOT = path.resolve(__dirname, '..')
const MINI = path.join(ROOT, 'miniprogram')
const problems = []

function fail(message) {
  problems.push(message)
}

function walk(dir, extensions, output = []) {
  for (const name of fs.readdirSync(dir)) {
    if (['node_modules', 'work', 'outputs', '.git'].includes(name)) continue
    const full = path.join(dir, name)
    const stat = fs.statSync(full)
    if (stat.isDirectory()) walk(full, extensions, output)
    else if (extensions.includes(path.extname(name))) output.push(full)
  }
  return output
}

function checkJson(file) {
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail(`Invalid JSON: ${path.relative(ROOT, file)}: ${error.message}`)
  }
}

function checkJs(file) {
  const source = fs.readFileSync(file, 'utf8')
  try {
    // Parse only; never execute page or cloud code in this validator.
    new Function(source)
  } catch (error) {
    fail(`JS syntax error: ${path.relative(ROOT, file)}: ${error.message}`)
  }
}

function checkWxml(file) {
  const source = fs.readFileSync(file, 'utf8')
  if (/<=/.test(source)) {
    fail(`Unescaped <= in WXML attribute: ${path.relative(ROOT, file)}`)
  }
  const stack = []
  let index = 0
  const voidTags = new Set(['input'])
  while (index < source.length) {
    const open = source.indexOf('<', index)
    if (open === -1) break
    if (source.startsWith('<!--', open)) {
      const end = source.indexOf('-->', open + 4)
      if (end === -1) {
        fail(`Unclosed comment: ${path.relative(ROOT, file)}`)
        break
      }
      index = end + 3
      continue
    }
    let cursor = open + 1
    let quote = ''
    while (cursor < source.length) {
      const char = source[cursor]
      if (quote) {
        if (char === quote) quote = ''
      } else if (char === '"' || char === "'") {
        quote = char
      } else if (char === '>') {
        break
      }
      cursor += 1
    }
    if (cursor >= source.length) {
      fail(`Unclosed tag: ${path.relative(ROOT, file)}`)
      break
    }
    const raw = source.slice(open + 1, cursor).trim()
    const closing = raw.startsWith('/')
    const selfClosing = raw.endsWith('/')
    const body = raw.replace(/^\//, '').replace(/\/$/, '').trim()
    const tag = (body.match(/^([a-zA-Z0-9-]+)/) || [])[1]
    if (tag) {
      if (closing) {
        const last = stack.pop()
        if (last !== tag) {
          fail(`Mismatched WXML tag in ${path.relative(ROOT, file)}: expected </${last || 'none'}>, found </${tag}>`)
        }
      } else if (!selfClosing && !voidTags.has(tag)) {
        stack.push(tag)
      }
    }
    index = cursor + 1
  }
  if (stack.length) {
    fail(`Unclosed WXML tags in ${path.relative(ROOT, file)}: ${stack.join(', ')}`)
  }
}

function checkAssetReferences() {
  const files = [
    ...walk(MINI, ['.js', '.wxml', '.wxss'])
  ]
  const pattern = /\/assets\/[A-Za-z0-9_./-]+\.(?:png|jpg|jpeg|svg|webp)/g
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    let match
    while ((match = pattern.exec(source))) {
      const asset = match[0]
      const full = path.join(MINI, asset.replace(/^\//, ''))
      if (!fs.existsSync(full)) {
        fail(`Missing asset ${asset} referenced by ${path.relative(ROOT, file)}`)
      }
    }
  }
}

function checkPages() {
  const app = JSON.parse(fs.readFileSync(path.join(MINI, 'app.json'), 'utf8'))
  for (const page of app.pages) {
    for (const extension of ['.js', '.json', '.wxml', '.wxss']) {
      const file = path.join(MINI, page + extension)
      if (!fs.existsSync(file)) fail(`Missing page file: ${page}${extension}`)
    }
    const js = fs.readFileSync(path.join(MINI, page + '.js'), 'utf8')
    const wxml = fs.readFileSync(path.join(MINI, page + '.wxml'), 'utf8')
    const methods = new Set()
    const methodPattern = /^\s{2}([A-Za-z_$][\w$]*)\s*\(/gm
    let methodMatch
    while ((methodMatch = methodPattern.exec(js))) methods.add(methodMatch[1])
    const bindingPattern = /\b(?:bind|catch)[a-zA-Z]+\s*=\s*"([^"]+)"/g
    let bindingMatch
    while ((bindingMatch = bindingPattern.exec(wxml))) {
      const handler = bindingMatch[1].replace(/\s+/g, '')
      if (handler && handler !== 'true' && !handler.includes('{{') && !methods.has(handler)) {
        fail(`Missing handler ${handler} in ${page}.js`)
      }
    }
  }
  for (const item of app.tabBar.list) {
    if (!app.pages.includes(item.pagePath)) fail(`Tab page not registered: ${item.pagePath}`)
    for (const icon of [item.iconPath, item.selectedIconPath].filter(Boolean)) {
      if (!fs.existsSync(path.join(MINI, icon))) fail(`Missing tab icon: ${icon}`)
    }
  }
  for (const component of Object.values(app.usingComponents || {})) {
    const base = path.join(MINI, component.replace(/^\//, ''))
    for (const extension of ['.js', '.json', '.wxml', '.wxss']) {
      if (!fs.existsSync(base + extension)) fail(`Missing component file: ${component}${extension}`)
    }
  }
}

function checkCatalog() {
  if (PLANTS.length !== 24) fail(`Expected 24 plants, found ${PLANTS.length}`)
  if (CATEGORIES.length !== 2) fail(`Expected flower/grass categories, found ${CATEGORIES.length}`)
  const flowers = PLANTS.filter((plant) => plant.category === 'flower').length
  const grasses = PLANTS.filter((plant) => plant.category === 'grass').length
  if (flowers !== 12 || grasses !== 12) fail(`Expected 12 flowers and 12 grasses, found ${flowers}/${grasses}`)
  const ids = new Set()
  for (const plant of PLANTS) {
    if (ids.has(plant.id)) fail(`Duplicate plant id: ${plant.id}`)
    ids.add(plant.id)
    const image = path.join(MINI, 'assets', 'plants', 'full', `${plant.id}.png`)
    if (!fs.existsSync(image)) fail(`Missing plant art: full/${plant.id}.png`)
  }
  if (!fs.existsSync(path.join(MINI, 'assets', 'plants', 'full', 'mystery-seed.png'))) {
    fail('Missing mystery seed art')
  }
  for (let i = 1; i <= 8; i += 1) {
    const avatar = path.join(MINI, 'assets', 'avatars', `a${i}.png`)
    if (!fs.existsSync(avatar)) fail(`Missing avatar: a${i}.png`)
  }
}

const jsonFiles = walk(ROOT, ['.json']).filter((file) => !file.includes(`${path.sep}node_modules${path.sep}`))
const jsFiles = walk(ROOT, ['.js']).filter((file) => !file.includes(`${path.sep}node_modules${path.sep}`))
const wxmlFiles = walk(MINI, ['.wxml'])

jsonFiles.forEach(checkJson)
jsFiles.forEach(checkJs)
wxmlFiles.forEach(checkWxml)
checkAssetReferences()
checkPages()
checkCatalog()

let packageBytes = 0
walk(MINI, ['.js', '.json', '.wxml', '.wxss', '.png', '.jpg', '.jpeg', '.svg', '.webp']).forEach((file) => {
  packageBytes += fs.statSync(file).size
})
if (packageBytes > 2 * 1024 * 1024) {
  fail(`Miniprogram package is ${(packageBytes / 1024 / 1024).toFixed(2)} MB, above the 2 MB main-package guidance`)
}

if (problems.length) {
  console.error(problems.map((problem) => `- ${problem}`).join('\n'))
  process.exit(1)
}

console.log(`validation passed: ${jsonFiles.length} JSON, ${jsFiles.length} JS, ${wxmlFiles.length} WXML files, ${(packageBytes / 1024).toFixed(0)} KB miniprogram assets/code`)
