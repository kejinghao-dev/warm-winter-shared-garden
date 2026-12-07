const fs = require('fs')

const file = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\resources\\app.asar'
const source = fs.readFileSync(file, 'latin1')
for (const needle of ['RS_BLOCK_TABLE', 'qrcode', 'QRCode', 'qrCode', 'makeQRCode', 'createQRCode']) {
  let index = source.indexOf(needle)
  let count = 0
  while (index !== -1 && count < 3) {
    console.log(`\n=== ${needle} @ ${index} ===`)
    console.log(source.slice(Math.max(0, index - 600), Math.min(source.length, index + 1600)))
    index = source.indexOf(needle, index + needle.length)
    count += 1
  }
}
