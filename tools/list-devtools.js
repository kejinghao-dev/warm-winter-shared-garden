const fs = require('fs')
const path = require('path')

const root = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具'
for (const name of fs.readdirSync(root)) {
  const full = path.join(root, name)
  const stat = fs.statSync(full)
  console.log(`${stat.isDirectory() ? 'DIR ' : 'FILE'} ${name}`)
}
