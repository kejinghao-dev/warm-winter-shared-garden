const fs = require('fs')

const file = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar.unpacked\\js\\common\\cli\\index.js'
const source = fs.readFileSync(file, 'utf8')
let index = source.indexOf('enableCLI')
let count = 0
while (index !== -1 && count < 12) {
  console.log(`\n=== @ ${index} ===`)
  console.log(source.slice(Math.max(0, index - 500), Math.min(source.length, index + 700)))
  index = source.indexOf('enableCLI', index + 9)
  count += 1
}
