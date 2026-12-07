const { PLANTS, STAGES } = require('../miniprogram/data/plants')

console.log('plants', PLANTS.length)
console.log('first', PLANTS[0].name, PLANTS[0].category, PLANTS[0].tip.length)
console.log('last', PLANTS[PLANTS.length - 1].name, PLANTS[PLANTS.length - 1].category)
console.log('stage', STAGES[0].name, STAGES[0].hint, STAGES[4].hint)
