const fs = require('fs')
const path = require('path')

const root = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\Default'
function walk(dir, depth) {
  if (depth > 2) return
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch (error) {
    return
  }
  for (const entry of entries.slice(0, 80)) {
    const full = path.join(dir, entry.name)
    console.log(`${'  '.repeat(depth)}${entry.isDirectory() ? '[D]' : '[F]'} ${entry.name}`)
    if (entry.isDirectory()) walk(full, depth + 1)
  }
}

walk(root, 0)
