const fs = require('fs')

const file = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar'
const fd = fs.openSync(file, 'r')
const head = Buffer.alloc(32)
fs.readSync(fd, head, 0, 32, 0)
console.log(head.toString('hex'))
for (let i = 0; i < 16; i += 1) {
  console.log(i, head.readUInt32LE(i))
}
fs.closeSync(fd)
