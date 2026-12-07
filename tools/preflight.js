const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const checks = []

function check(name, ok, detail) {
  checks.push({ name, ok, detail })
}

const project = JSON.parse(fs.readFileSync(path.join(ROOT, 'project.config.json'), 'utf8'))
check(
  '小程序 AppID',
  /^wx[0-9a-f]{16}$/i.test(project.appid || ''),
  project.appid || '未填写'
)

const envSource = fs.readFileSync(path.join(ROOT, 'miniprogram', 'config', 'env.js'), 'utf8')
const envMatch = envSource.match(/CLOUD_ENV\s*:\s*['"]([^'"]*)['"]/)
const cloudEnv = envMatch ? envMatch[1] : ''
check('云开发环境 ID', Boolean(cloudEnv), cloudEnv || '未填写')

const functionRoots = [
  path.join(ROOT, 'cloudfunctions', 'garden'),
  path.join(ROOT, 'cloudfunctions', 'admin')
]
check(
  '云函数目录',
  functionRoots.every((dir) => fs.existsSync(path.join(dir, 'index.js')) && fs.existsSync(path.join(dir, 'package.json'))),
  'garden / admin'
)

const devtoolsCandidates = [
  'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\cli.bat',
  'C:\\Program Files\\Tencent\\微信web开发者工具\\cli.bat',
  'C:\\Program Files (x86)\\Tencent\\微信开发者工具\\cli.bat',
  'C:\\Program Files\\Tencent\\微信开发者工具\\cli.bat',
  'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\cli.bat',
  'C:\\Users\\1\\AppData\\Local\\Programs\\微信开发者工具\\cli.bat'
]
const devtools = devtoolsCandidates.find((file) => fs.existsSync(file))
check('微信开发者工具', Boolean(devtools), devtools || '未检测到已安装版本')

console.log('一起开花 · 部署前检查\n')
for (const item of checks) {
  console.log(`${item.ok ? 'PASS' : 'WAIT'}  ${item.name}  ${item.detail}`)
}
console.log('')

if (!checks.every((item) => item.ok)) {
  console.log('下一步：安装并登录微信开发者工具，创建云开发环境，把环境 ID 填入 miniprogram/config/env.js。')
  process.exitCode = 1
} else {
  console.log('代码侧配置已就绪，可以在开发者工具中编译、上传和部署云函数。')
}
