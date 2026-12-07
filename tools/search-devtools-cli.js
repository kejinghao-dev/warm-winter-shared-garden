const fs = require('fs')

const file = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar.unpacked\\js\\common\\cli\\index.js'
const source = fs.readFileSync(file, 'utf8')
const needles = ['.cli', 'service port', 'servicePort', 'cli capability', 'Service Port', 'port disabled']

for (const needle of needles) {
  let index = source.indexOf(needle)
  let count = 0
  while (index !== -1 && count < 3) {
    console.log(`\n=== ${needle} @ ${index} ===`)
    console.log(source.slice(Math.max(0, index - 700), Math.min(source.length, index + 1200)))
    index = source.indexOf(needle, index + needle.length)
    count += 1
  }
}
