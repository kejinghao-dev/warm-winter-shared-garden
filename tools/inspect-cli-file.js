const fs = require('fs')

const file = 'C:\\Users\\1\\AppData\\Local\\微信开发者工具\\User Data\\2ca4252ffa87560ea1fd48b913e45179\\Default\\.cli'
try {
  const value = fs.readFileSync(file, 'utf8')
  console.log('length', value.length)
  console.log(value.slice(0, 4000))
} catch (error) {
  console.log(error.message)
}
