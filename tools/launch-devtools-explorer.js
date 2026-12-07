const { spawn } = require('child_process')

const executable = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\微信开发者工具.exe'
const child = spawn('explorer.exe', [executable], {
  detached: true,
  stdio: 'ignore',
  windowsHide: false
})
child.unref()
console.log('已通过 Explorer 请求启动微信开发者工具')
