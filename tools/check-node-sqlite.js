try {
  const sqlite = require('node:sqlite')
  console.log('node:sqlite OK', Object.keys(sqlite))
} catch (error) {
  console.log('node:sqlite MISSING', error.message)
}
