const fs = require('fs')
const path = require('path')

const roots = [
  'C:\\Users\\1\\AppData\\Local\\微信开发者工具',
  'C:\\Users\\1\\AppData\\Roaming\\微信开发者工具'
]
for (const root of roots) {
  if (!fs.existsSync(root)) continue
  const stack = [root]
  while (stack.length) {
    const dir = stack.pop()
    let entries
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch (e) { continue }
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) stack.push(full)
      else if (entry.name === '.ide' || entry.name === '.ide-status') console.log(full)
    }
  }
}
