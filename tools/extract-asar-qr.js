const fs = require('fs')
const path = require('path')

const asar = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar'
const output = path.resolve(__dirname, '..', 'web', 'vendor', 'qrcode-terminal')
const fd = fs.openSync(asar, 'r')
const head = Buffer.alloc(16)
fs.readSync(fd, head, 0, 16, 0)
const headerLength = head.readUInt32LE(4) - 8
const dataOffset = 16 + headerLength
const headerBuffer = Buffer.alloc(headerLength)
fs.readSync(fd, headerBuffer, 0, headerLength, 16)
const header = JSON.parse(headerBuffer.toString('utf8'))

const hits = []
function walk(node, prefix) {
  if (!node || typeof node !== 'object') return
  if (node.files) {
    for (const [name, child] of Object.entries(node.files)) {
      walk(child, prefix + '/' + name)
    }
    return
  }
  if (node.offset != null && typeof node.size === 'number' && /qrcode-terminal\/vendor\/QRCode\//i.test(prefix)) {
    hits.push({ path: prefix, offset: Number(node.offset), size: node.size })
  }
}
walk(header, '')

if (!hits.length) {
  console.log('No QRCode vendor files found')
  process.exit(1)
}

for (const item of hits) {
  const relative = item.path.split('/qrcode-terminal/').pop()
  const target = path.join(output, relative)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const buffer = Buffer.alloc(item.size)
  fs.readSync(fd, buffer, 0, item.size, dataOffset + item.offset)
  fs.writeFileSync(target, buffer)
  console.log(relative, item.size)
}

fs.closeSync(fd)
console.log('Extracted to', output)
