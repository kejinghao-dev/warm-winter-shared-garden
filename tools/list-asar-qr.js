const fs = require('fs')

const asar = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar'
const fd = fs.openSync(asar, 'r')
const head = Buffer.alloc(16)
fs.readSync(fd, head, 0, 16, 0)
const headerLength = head.readUInt32LE(4) - 8
const headerBuffer = Buffer.alloc(headerLength)
fs.readSync(fd, headerBuffer, 0, headerLength, 16)
const text = headerBuffer.toString('utf8')
console.log('header length', headerLength, 'text length', text.length)
console.log(text.slice(0, 200))
const index = text.indexOf('qrcode-reader')
console.log('qrcode index', index)
if (index >= 0) console.log(text.slice(index - 200, index + 2000))
fs.closeSync(fd)
