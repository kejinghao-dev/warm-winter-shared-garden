const { spawn } = require('child_process')

const executable = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\微信开发者工具.exe'
const child = spawn(executable, [], {
  detached: true,
  stdio: 'ignore',
  windowsHide: false
})
child.unref()
console.log(`已启动微信开发者工具（PID ${child.pid}）`)
