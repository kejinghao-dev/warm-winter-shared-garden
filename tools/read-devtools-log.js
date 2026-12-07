const fs = require('fs')
const path = require('path')

const root = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\WeappLog\\logs'
const files = fs.readdirSync(root).sort()
for (const name of files.slice(-3)) {
  console.log(`\n=== ${name} ===`)
  console.log(fs.readFileSync(path.join(root, name), 'utf8').slice(-12000))
}
