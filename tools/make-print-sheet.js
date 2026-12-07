const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const { PDFDocument, rgb } = require('pdf-lib')

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback
}

function mm(value) {
  return (value * 72) / 25.4
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

async function renderCard({ qrPath, code }) {
  const qr = fs.readFileSync(qrPath)
  const mime = qr[0] === 0xff && qr[1] === 0xd8 ? 'image/jpeg' : 'image/png'
  const qrData = `data:${mime};base64,${qr.toString('base64')}`
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1063" height="709" viewBox="0 0 1063 709">
  <rect width="1063" height="709" fill="#f7f3e8"/>
  <rect x="1" y="1" width="1061" height="707" fill="none" stroke="#d8e2d0" stroke-width="2"/>
  <rect x="66" y="136" width="438" height="438" rx="18" fill="#ffffff"/>
  <image href="${qrData}" x="72" y="142" width="426" height="426" preserveAspectRatio="xMidYMid meet"/>
  <text x="540" y="120" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="64" font-weight="600" fill="#2d4935">一码同心</text>
  <text x="542" y="166" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="28" fill="#8a978a" letter-spacing="3">双人共植花园卡</text>
  <line x1="542" y1="206" x2="990" y2="206" stroke="#dfe6d7" stroke-width="2"/>
  <text x="542" y="258" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="24" fill="#9a7b4f" letter-spacing="3">花园口令</text>
  <text x="542" y="330" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="62" font-weight="700" fill="#2d4935" letter-spacing="4">${esc(code)}</text>
  <text x="542" y="404" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="27" fill="#6f7f6f">扫一扫，和 TA 一起养一株</text>
  <text x="542" y="448" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="24" fill="#8a978a">第 3 天揭晓它是什么</text>
  <line x1="542" y1="500" x2="990" y2="500" stroke="#e7ebdf" stroke-width="2"/>
  <text x="542" y="548" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="23" fill="#7c8b7b">把这张卡交给另一个人</text>
  <text x="542" y="586" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="23" fill="#7c8b7b">两个人扫同一张码，住进同一座花园</text>
  <g transform="translate(958 642)">
    <ellipse cx="0" cy="-16" rx="12" ry="17" fill="#d9846b" transform="rotate(0)"/>
    <ellipse cx="0" cy="-16" rx="12" ry="17" fill="#d9846b" transform="rotate(72)"/>
    <ellipse cx="0" cy="-16" rx="12" ry="17" fill="#d9846b" transform="rotate(144)"/>
    <ellipse cx="0" cy="-16" rx="12" ry="17" fill="#d9846b" transform="rotate(216)"/>
    <ellipse cx="0" cy="-16" rx="12" ry="17" fill="#d9846b" transform="rotate(288)"/>
    <circle cx="0" cy="0" r="10" fill="#f2ce7c"/>
  </g>
</svg>`
  return sharp(Buffer.from(svg), { density: 300 })
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer()
}

async function main() {
  const qrPath = arg('qr')
  const code = arg('code', 'ABCD2345')
  const out = arg('out', 'work/print-sample.pdf')
  const copies = Math.max(1, Math.min(8, Number(arg('copies', 8)) || 8))
  if (!qrPath || !fs.existsSync(qrPath)) {
    throw new Error('请用 --qr 指定二维码图片路径')
  }

  const card = await renderCard({ qrPath, code })
  const doc = await PDFDocument.create()
  const page = doc.addPage([mm(210), mm(297)])
  const image = await doc.embedJpg(card)
  const cardW = mm(90)
  const cardH = mm(60)
  const startX = mm(10)
  const startY = mm(16.5)
  const gapX = mm(10)
  const gapY = mm(8)
  let drawn = 0
  for (let row = 0; row < 4 && drawn < copies; row += 1) {
    for (let col = 0; col < 2 && drawn < copies; col += 1) {
      const x = startX + col * (cardW + gapX)
      const y = page.getHeight() - startY - cardH - row * (cardH + gapY)
      page.drawImage(image, { x, y, width: cardW, height: cardH })
      page.drawRectangle({
        x,
        y,
        width: cardW,
        height: cardH,
        borderColor: rgb(0.82, 0.85, 0.79),
        borderWidth: 0.4,
        borderDashArray: [3, 3]
      })
      drawn += 1
    }
  }
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, await doc.save())
  console.log(`wrote ${out} (${copies} cards)`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
