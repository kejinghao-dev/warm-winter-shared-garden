const fs = require('fs')
const path = require('path')

const root = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\WeappLog\\logs'
if (!fs.existsSync(root)) {
  console.log('LOG DIR MISSING')
  process.exit(0)
}
for (const name of fs.readdirSync(root).slice(-20)) {
  const full = path.join(root, name)
  const stat = fs.statSync(full)
  console.log(stat.isDirectory() ? 'DIR ' : `${stat.size} `, name)
}
