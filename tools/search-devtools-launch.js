const fs = require('fs')

const file = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar.unpacked\\js\\common\\cli\\index.js'
const source = fs.readFileSync(file, 'utf8')
for (const needle of ['cliPort', 'idePort', '--cli', 'cli-port', 'start({']) {
  let index = source.indexOf(needle)
  let count = 0
  while (index !== -1 && count < 4) {
    console.log(`\n=== ${needle} @ ${index} ===`)
    console.log(source.slice(Math.max(0, index - 500), Math.min(source.length, index + 900)))
    index = source.indexOf(needle, index + needle.length)
    count += 1
  }
}
