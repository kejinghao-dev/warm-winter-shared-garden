const { spawn } = require('child_process')
const path = require('path')

const installDir = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具'
const executable = path.join(installDir, '微信开发者工具.exe')
const child = spawn(executable, [
  '.',
  '--cli',
  '--remote-port',
  '3799',
  '--enable-service-port',
  '--ide-http-port',
  '9420'
], {
  cwd: installDir,
  detached: true,
  stdio: 'ignore',
  windowsHide: false
})
child.unref()
console.log(`已用 CLI 参数启动微信开发者工具（PID ${child.pid}）`)
