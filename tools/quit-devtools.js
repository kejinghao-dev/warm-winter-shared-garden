const { spawnSync } = require('child_process')

const result = spawnSync('taskkill', ['/IM', '微信开发者工具.exe', '/F'], {
  encoding: 'utf8'
})
console.log(result.stdout || '')
console.error(result.stderr || '')
process.exit(result.status == null ? 1 : result.status)
