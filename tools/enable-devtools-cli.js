const fs = require('fs')
const path = require('path')

const userDir = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\Default'
fs.mkdirSync(userDir, { recursive: true })
fs.writeFileSync(path.join(userDir, '.ide-status'), 'On', 'utf8')
console.log('已启用微信开发者工具 CLI 服务端口')
