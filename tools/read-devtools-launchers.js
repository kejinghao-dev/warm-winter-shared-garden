const fs = require('fs')
const path = require('path')

const root = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具'
for (const name of ['wechatide.cmd', 'wechatidecli.cmd', 'cli.bat']) {
  console.log(`\n=== ${name} ===`)
  console.log(fs.readFileSync(path.join(root, name), 'utf8').slice(0, 4000))
}
