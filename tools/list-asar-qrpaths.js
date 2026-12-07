const fs = require('fs')

const asar = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar'
const fd = fs.openSync(asar, 'r')
const head = Buffer.alloc(16)
fs.readSync(fd, head, 0, 16, 0)
const headerLength = head.readUInt32LE(4) - 8
const headerBuffer = Buffer.alloc(headerLength)
fs.readSync(fd, headerBuffer, 0, headerLength, 16)
const header = JSON.parse(headerBuffer.toString('utf8'))

function walk(node, prefix, depth) {
  if (!node || typeof node !== 'object' || depth > 12) return
  if (node.files) {
    for (const [name, child] of Object.entries(node.files)) {
      walk(child, prefix + '/' + name, depth + 1)
    }
    return
  }
  if (/QRCode|qrcode/i.test(prefix)) {
    console.log(prefix, 'offset=', node.offset, 'size=', node.size)
  }
}
walk(header, '', 0)
fs.closeSync(fd)
