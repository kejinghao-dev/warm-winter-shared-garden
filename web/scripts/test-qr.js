const fs = require('fs')
const path = require('path')
let sharp
try { sharp = require('sharp') } catch (error) {
  sharp = require(path.join('C:/Users/1/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules', 'sharp'))
}
const QRCode = require('../vendor/qrcode-terminal/vendor/QRCode')
const QRErrorCorrectLevel = require('../vendor/qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel')

function qrSvg(text) {
  const qr = new QRCode(0, QRErrorCorrectLevel.M)
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  const scale = 8
  const margin = 4
  const size = (count + margin * 2) * scale
  const cells = []
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        cells.push(`<rect x="${(col + margin) * scale}" y="${(row + margin) * scale}" width="${scale}" height="${scale}"/>`)
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#fffdf7"/>
    <g fill="#1e2f24">${cells.join('')}</g>
  </svg>`
}

const output = path.join(__dirname, '..', '..', 'work', 'test-qr.svg')
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, qrSvg('http://localhost:3000/c/testtoken123'), 'utf8')
sharp(Buffer.from(qrSvg('http://localhost:3000/c/testtoken123')))
  .png()
  .toFile(path.join(__dirname, '..', '..', 'work', 'test-qr.png'))
  .then(() => console.log(output))
