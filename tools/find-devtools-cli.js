const fs = require('fs')
const path = require('path')

const roots = [
  'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources',
  'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar.unpacked\\js\\common\\cli'
]

for (const root of roots) {
  if (!fs.existsSync(root)) continue
  console.log('ROOT', root)
  for (const name of fs.readdirSync(root)) {
    const full = path.join(root, name)
    let stat
    try { stat = fs.statSync(full) } catch (e) { continue }
    console.log(stat.isDirectory() ? 'DIR ' : `${stat.size} `, name)
  }
}
