const { PLANTS: BASE_PLANTS } = require('./base-plants')

const BASE = BASE_PLANTS
  .filter((plant) => plant.id !== 'tomato')
  .map((plant) => Object.assign({}, plant, {
    category: plant.category === '花' ? 'flower' : 'grass',
    categoryLabel: plant.category === '花' ? '花' : '草'
  }))

const EXTRA = [
  {
    id: 'lisianthus',
    name: '洋桔梗',
    english: 'Lisianthus',
    category: 'flower',
    categoryLabel: '花',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '一层一层地打开，像一封写得很慢的信',
    flowerLanguage: '真诚会绕一圈，再回到你身边',
    description: '洋桔梗的花瓣很薄，开起来却很有耐心。它适合被慢慢照顾，也适合用来替人说出那些不太好意思开口的话。',
    tip: '喜欢明亮的散射光，土壤微干时再浇透。',
    art: {
      kind: 'rose',
      height: 300,
      stem: '#587A50',
      leaf: ['#81A16A', '#476A45'],
      petal: ['#E9D8E9', '#CBB1D5', '#F6ECF0'],
      center: '#B78DBB',
      flowers: 3,
      spread: 120
    }
  },
  {
    id: 'tulip',
    name: '郁金香',
    english: 'Tulip',
    category: 'flower',
    categoryLabel: '花',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '把春天收进一只小小的杯子里',
    flowerLanguage: '热烈的相遇，值得被记住',
    description: '郁金香的花苞像一只握紧的手，等它慢慢打开，才知道里面藏了多少颜色。',
    tip: '需要充足光照，花期避免频繁移动花盆。',
    art: {
      kind: 'tulip',
      height: 290,
      stem: '#557A4B',
      leaf: ['#82A762', '#456B42'],
      petal: ['#E88972', '#D65F57', '#F2B08C'],
      center: '#F4D78D',
      flowers: 3,
      spread: 105
    }
  },
  {
    id: 'camellia',
    name: '山茶花',
    english: 'Camellia',
    category: 'flower',
    categoryLabel: '花',
    rarity: 'epic',
    rarityName: '珍藏',
    tagline: '在还冷的时候，先替春天开一次',
    flowerLanguage: '克制，但从不缺席的喜欢',
    description: '山茶花的花瓣厚实，像把温柔藏进了丝绸里。它不急着开满一树，却会在最冷的时候先亮起一朵。',
    tip: '喜欢酸性土和半阴环境，避免根部积水。',
    art: {
      kind: 'rose',
      height: 310,
      stem: '#466744',
      leaf: ['#6B9163', '#385A3A'],
      petal: ['#D96B69', '#B6424D', '#EFA19A'],
      center: '#E7BE65',
      flowers: 3,
      spread: 125
    }
  },
  {
    id: 'cosmos',
    name: '波斯菊',
    english: 'Cosmos',
    category: 'flower',
    categoryLabel: '花',
    rarity: 'common',
    rarityName: '普通',
    tagline: '风往哪里吹，它就往哪里轻轻点头',
    flowerLanguage: '自由生长，也彼此牵挂',
    description: '波斯菊的茎很细，花却开得很坦荡。它适合种在有风的地方，也适合提醒两个人不要忘记抬头看看天空。',
    tip: '喜光、耐旱，不需要频繁施肥。',
    art: {
      kind: 'daisy',
      height: 280,
      stem: '#66824F',
      leaf: ['#91AD6A', '#4F7045'],
      petal: ['#F3C6D4', '#E99AB4'],
      center: '#F0C14E',
      flowers: 6,
      spread: 165
    }
  },
  {
    id: 'orchid',
    name: '蝴蝶兰',
    english: 'Phalaenopsis',
    category: 'flower',
    categoryLabel: '花',
    rarity: 'epic',
    rarityName: '珍藏',
    tagline: '像一只停在枝头的蝴蝶，肯为你们多留一会儿',
    flowerLanguage: '幸福正在向你飞来',
    description: '蝴蝶兰的花瓣轻盈又对称，像两只小心张开的手。它喜欢被耐心对待，也会用很长的花期回应。',
    tip: '喜欢明亮散射光，浇水时避免淋到叶心。',
    art: {
      kind: 'orchid',
      height: 300,
      stem: '#62805A',
      leaf: ['#8FAE7D', '#4D704B'],
      petal: ['#F6E9EF', '#D5AFD0', '#B68BB9'],
      center: '#E8C167',
      flowers: 3,
      spread: 130
    }
  },
  {
    id: 'freesia',
    name: '小苍兰',
    english: 'Freesia',
    category: 'flower',
    categoryLabel: '花',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '把一小段春天，别在风经过的地方',
    flowerLanguage: '纯洁的心意，会被好好接住',
    description: '小苍兰的花朵一串串地开，像把好消息排好了队。它有一点甜甜的香气，适合靠近了才发现。',
    tip: '喜欢凉爽和阳光，花后保留叶片养球。',
    art: {
      kind: 'bell',
      height: 270,
      stem: '#6B8754',
      leaf: ['#9AB36F', '#55764B'],
      petal: ['#F7E7A9', '#E8C96A'],
      center: '#F9F0C7',
      flowers: 6,
      spread: 110
    }
  },
  {
    id: 'rosemary',
    name: '迷迭香',
    english: 'Rosemary',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '把记忆留在叶子的香气里',
    flowerLanguage: '请记得我，也请照顾好自己',
    description: '迷迭香有细长的叶子和清冽的气味，像一封写在旧纸上的信。它喜欢阳光，也喜欢被偶尔修剪。',
    tip: '喜光、怕涝，土壤干透后再浇水。',
    art: {
      kind: 'spike',
      height: 280,
      stem: '#6B805F',
      leaf: ['#8FA58A', '#526A51'],
      petal: ['#A7B9D2', '#8099B8'],
      center: '#DDE6E8',
      flowers: 6,
      spread: 100
    }
  },
  {
    id: 'fern',
    name: '羽毛蕨',
    english: 'Feather Fern',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'common',
    rarityName: '普通',
    tagline: '把一片森林的呼吸，缩小到窗台上',
    flowerLanguage: '安静地长大，也是一种回应',
    description: '羽毛蕨的叶片一层一层展开，像把森林里的阴影搬进了房间。它不需要开花，也有自己的舒展方式。',
    tip: '喜欢湿润和散射光，避免强光直晒。',
    art: {
      kind: 'fern',
      height: 260,
      stem: '#4D7553',
      leaf: ['#85A97A', '#42684A'],
      petal: ['#C7DDB2'],
      center: '#6D9466',
      flowers: 0,
      spread: 155
    }
  },
  {
    id: 'pennywort',
    name: '铜钱草',
    english: 'Pennywort',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'common',
    rarityName: '普通',
    tagline: '圆圆的叶子，像一枚枚小小的好心情',
    flowerLanguage: '日子普通，也要长得热闹',
    description: '铜钱草只要有水和光，就会一茬一茬地冒出新叶子。它很适合提醒两个人：生活可以简单，也可以很茂盛。',
    tip: '喜欢湿润，水培和土培都可以。',
    art: {
      kind: 'roundleaf',
      height: 235,
      stem: '#557C55',
      leaf: ['#91B66F', '#547E4E'],
      petal: ['#D4E5B2'],
      center: '#ECF4D4',
      flowers: 0,
      spread: 150
    }
  },
  {
    id: 'timothy',
    name: '猫尾草',
    english: 'Timothy Grass',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '毛茸茸的穗子，是风写给夏天的短句',
    flowerLanguage: '柔软的东西，也有自己的坚持',
    description: '猫尾草的花穗轻轻摇晃，像一条晒过太阳的尾巴。它不争抢视线，却让整个角落都变得松弛。',
    tip: '喜光、耐旱，保持通风。',
    art: {
      kind: 'grass',
      height: 300,
      stem: '#8B9966',
      leaf: ['#A8B97C', '#718257'],
      petal: ['#D7D39A', '#B8C382', '#EEE7B7'],
      center: '#C9C486',
      flowers: 8,
      spread: 155
    }
  },
  {
    id: 'moss',
    name: '绒绒苔藓',
    english: 'Velvet Moss',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'common',
    rarityName: '普通',
    tagline: '不声不响，也能把一块石头变成森林',
    flowerLanguage: '慢一点，也是在向前',
    description: '苔藓不靠花朵吸引目光，它把潮湿、阴影和时间都变成了柔软的绿色。适合送给一段不急的关系。',
    tip: '喜欢湿润和阴凉，避免阳光直晒。',
    art: {
      kind: 'moss',
      height: 165,
      stem: '#53744F',
      leaf: ['#89AA6E', '#4D714A'],
      petal: ['#B9D29B'],
      center: '#7FA065',
      flowers: 0,
      spread: 180
    }
  },
  {
    id: 'bamboo',
    name: '青竹',
    english: 'Green Bamboo',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '一节一节向上，风来了也不慌',
    flowerLanguage: '各自生长，也彼此守望',
    description: '青竹的节很清楚，叶子很轻。它不急着长成一片竹林，只把每一节都长得笔直、从容。',
    tip: '喜欢明亮通风的环境，保持土壤微湿。',
    art: {
      kind: 'bamboo',
      height: 330,
      stem: '#5F8750',
      leaf: ['#8DB66D', '#4D7548'],
      petal: ['#BBD49B'],
      center: '#E6F0D4',
      flowers: 0,
      spread: 120
    }
  },
  {
    id: 'dogtail',
    name: '狗尾草',
    english: 'Foxtail Grass',
    category: 'grass',
    categoryLabel: '草',
    rarity: 'common',
    rarityName: '普通',
    tagline: '小时候路边的那一株，现在还在风里',
    flowerLanguage: '平凡的日子里，也有值得记住的瞬间',
    description: '狗尾草是很多人共同的童年底色。它不需要精心照料，只要有一点风和阳光，就会轻轻摇起来。',
    tip: '喜光、耐旱，几乎不需要特别照顾。',
    art: {
      kind: 'grass',
      height: 275,
      stem: '#85925D',
      leaf: ['#A3B174', '#6F7F50'],
      petal: ['#C9D39B', '#B5C287', '#E0E5B7'],
      center: '#C6CC94',
      flowers: 8,
      spread: 165
    }
  }
]

const PLANTS = BASE.concat(EXTRA)

const PLANT_MAP = PLANTS.reduce((map, plant) => {
  map[plant.id] = plant
  return map
}, {})

const FLOWERS = PLANTS.filter((plant) => plant.category === 'flower')
const GRASSES = PLANTS.filter((plant) => plant.category === 'grass')

module.exports = {
  PLANTS,
  PLANT_MAP,
  FLOWERS,
  GRASSES
}
