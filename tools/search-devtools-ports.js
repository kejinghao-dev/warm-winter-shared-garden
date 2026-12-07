const fs = require('fs')
const path = require('path')

const root = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\WeappLog\\logs'
const files = fs.readdirSync(root).sort()
for (const name of files) {
  const text = fs.readFileSync(path.join(root, name), 'utf8')
  const lines = text.split(/\r?\n/).filter((line) => /12657|24327|32123|37605|54954|remote-port|ide-http-port|cli port|cliPort/i.test(line))
  if (lines.length) {
    console.log(`\n=== ${name} ===`)
    console.log(lines.slice(-120).join('\n'))
  }
}
