const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const userDir = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\Default'
for (const name of ['.cli', '.ide', '.ide-status']) {
  const file = path.join(userDir, name)
  try {
    console.log(name, JSON.stringify(fs.readFileSync(file, 'utf8')))
  } catch (error) {
    console.log(name, 'MISSING')
  }
}

try {
  const output = execFileSync('netstat', ['-ano'], { encoding: 'utf8' })
  console.log(output.split(/\r?\n/).filter((line) => line.includes('3799') || line.includes('9420')).join('\n') || 'PORT MISSING')
} catch (error) {
  console.log('netstat failed', error.message)
}

try {
  const output = execFileSync('tasklist', [], { encoding: 'utf8' })
  console.log(output.split(/\r?\n/).filter((line) => /wechat|微信|devtools/i.test(line)).join('\n') || 'PROCESS MISSING')
} catch (error) {
  console.log('tasklist failed', error.message)
}
