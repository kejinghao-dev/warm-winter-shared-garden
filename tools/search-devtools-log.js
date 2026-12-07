const fs = require('fs')
const path = require('path')

const root = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\WeappLog\\logs'
const files = fs.readdirSync(root).sort().slice(-5)
for (const name of files) {
  const text = fs.readFileSync(path.join(root, name), 'utf8')
  const lines = text.split(/\r?\n/).filter((line) => /remote-port|ide-http-port|service port|Service Port|CLI|cli/i.test(line))
  if (lines.length) {
    console.log(`\n=== ${name} ===`)
    console.log(lines.slice(-80).join('\n'))
  }
}
