// Canonical plant catalog used by the asset generator.
// Runtime copies live in miniprogram/data/plants.js and cloudfunctions/*/plants.js.

const PLANTS = [
  {
    id: 'moonbell',
    name: '月光铃兰',
    english: 'Lily of the Valley',
    category: '花',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '把没说出口的话，挂成一串小铃铛',
    flowerLanguage: '幸福正在回来的路上',
    description: '它喜欢安静的窗边和一点点散射光。风经过的时候，白色的小铃铛会替你们把心事轻轻摇响。',
    tip: '别让土壤一直湿漉漉的，摸起来微干时再浇透。',
    art: {
      kind: 'bell',
      height: 318,
      stem: '#4F7A52',
      leaf: ['#86A978', '#4D744D'],
      petal: ['#FFFDF1', '#E7E5C9'],
      center: '#D8C76F',
      flowers: 8,
      spread: 150
    }
  },
  {
    id: 'hydrangea',
    name: '云朵绣球',
    english: 'Cloud Hydrangea',
    category: '花',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '一小团蓝紫色的云，停在你们的花园里',
    flowerLanguage: '团圆，以及被理解的温柔',
    description: '绣球会把土壤的颜色藏进花瓣。有人陪它慢慢长大时，它就把整团云朵都开出来。',
    tip: '喜欢明亮但柔和的光，夏天记得避开正午暴晒。',
    art: {
      kind: 'cluster',
      height: 310,
      stem: '#4B744E',
      leaf: ['#7FA270', '#416A46'],
      petal: ['#A8BFE8', '#C7B6E2', '#92AFD9'],
      center: '#F7F1DC',
      flowers: 3,
      spread: 150
    }
  },
  {
    id: 'sunflower',
    name: '小太阳',
    english: 'Little Sunflower',
    category: '花',
    rarity: 'common',
    rarityName: '普通',
    tagline: '总把脸转向有光的地方',
    flowerLanguage: '沉默又坚定的偏爱',
    description: '一棵不太会掩饰开心的向日葵。你浇的水，它会认真记在每一片叶子的朝向里。',
    tip: '需要充足日照，盆土表面干了就浇透。',
    art: {
      kind: 'sun',
      height: 342,
      stem: '#557C45',
      leaf: ['#7FA24F', '#456E3D'],
      petal: ['#F4C84D', '#E7A936'],
      center: '#6D4A2B',
      flowers: 1,
      spread: 120
    }
  },
  {
    id: 'rose',
    name: '星夜蔷薇',
    english: 'Starry Rose',
    category: '花',
    rarity: 'epic',
    rarityName: '珍藏',
    tagline: '只在被耐心照顾的夜晚，悄悄多开一层',
    flowerLanguage: '你是很长很长的欢喜',
    description: '花瓣边缘有一圈像星光一样的浅色。它不急着盛开，因为知道等待本身也是相处的一部分。',
    tip: '保持通风，浇水时尽量只浇根部。',
    art: {
      kind: 'rose',
      height: 330,
      stem: '#4B6B4A',
      leaf: ['#6F9464', '#3E6041'],
      petal: ['#E88D91', '#D36572', '#F3B7B4'],
      center: '#B94C5D',
      flowers: 3,
      spread: 130
    }
  },
  {
    id: 'mint',
    name: '清凉薄荷',
    english: 'Garden Mint',
    category: '草',
    rarity: 'common',
    rarityName: '普通',
    tagline: '掐一片叶子，夏天就凉了一点',
    flowerLanguage: '请慢一点，也请自在一点',
    description: '最好养的绿色小室友。它喜欢把日子过得蓬松，一不留神就长满整个花盆。',
    tip: '喜欢湿润，但别积水。偶尔修剪会更有精神。',
    art: {
      kind: 'mint',
      height: 280,
      stem: '#4F7D52',
      leaf: ['#8FB77A', '#4F7A4F'],
      petal: ['#DDEACB', '#A8C98E'],
      center: '#F3F8E7',
      flowers: 0,
      spread: 170
    }
  },
  {
    id: 'bunnycactus',
    name: '兔耳仙人掌',
    english: 'Bunny Ear Cactus',
    category: '草',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '看起来很好抱，其实有点小脾气',
    flowerLanguage: '慢慢靠近，也是一种尊重',
    description: '两片软乎乎的兔耳，认真储存每一次被照顾的水分。它长得慢，但从不辜负时间。',
    tip: '宁干勿湿，通风和阳光比频繁浇水更重要。',
    art: {
      kind: 'cactus',
      height: 305,
      stem: '#6E9364',
      leaf: ['#94B484', '#5E845A'],
      petal: ['#F0B3A2', '#E28278'],
      center: '#F4D98A',
      flowers: 1,
      spread: 140
    }
  },
  {
    id: 'clover',
    name: '四叶幸运草',
    english: 'Four-leaf Clover',
    category: '草',
    rarity: 'epic',
    rarityName: '珍藏',
    tagline: '把普通的三片叶子，长成一个小小的奇迹',
    flowerLanguage: '遇见你，就是运气本身',
    description: '据说十万株里才会有一株四叶草。它把幸运藏得很低调，只愿意被两个刚好遇见的人发现。',
    tip: '喜欢凉爽和散射光，保持土壤微微湿润。',
    art: {
      kind: 'clover',
      height: 225,
      stem: '#4D7A4D',
      leaf: ['#75A75C', '#3E6A43'],
      petal: ['#F6EDC9', '#E8D9A5'],
      center: '#6E9B5C',
      flowers: 0,
      spread: 150
    }
  },
  {
    id: 'bluestar',
    name: '蓝星花',
    english: 'Blue Star Flower',
    category: '花',
    rarity: 'common',
    rarityName: '普通',
    tagline: '五颗小星星，落在同一根枝条上',
    flowerLanguage: '今天也想见到你',
    description: '花朵小得像不小心洒出来的星光。清晨开得最认真，傍晚会安静地合上一点。',
    tip: '喜欢阳光和排水良好的土壤，保持通风。',
    art: {
      kind: 'star',
      height: 265,
      stem: '#58785C',
      leaf: ['#7CA18C', '#486E5A'],
      petal: ['#9BC5E4', '#7FA9D3'],
      center: '#F8E9AE',
      flowers: 7,
      spread: 145
    }
  },
  {
    id: 'pinkgrass',
    name: '粉黛乱子草',
    english: 'Pink Muhly Grass',
    category: '草',
    rarity: 'rare',
    rarityName: '稀有',
    tagline: '把一整片晚霞，种进你们的阳台',
    flowerLanguage: '平凡日子里，也有柔软的浪漫',
    description: '风一吹，粉色的花穗就像一团会呼吸的雾。它不需要太多照顾，却总能把角落变得很温柔。',
    tip: '喜欢阳光，耐旱。等土干一点再浇透。',
    art: {
      kind: 'grass',
      height: 300,
      stem: '#8D8E69',
      leaf: ['#A2AB7D', '#737C5B'],
      petal: ['#F0B8C8', '#DB96AD', '#F8D4DE'],
      center: '#D8A0B3',
      flowers: 9,
      spread: 175
    }
  },
  {
    id: 'tomato',
    name: '樱桃番茄',
    english: 'Cherry Tomato',
    category: '果',
    rarity: 'common',
    rarityName: '普通',
    tagline: '认真生活的人，会等到一颗甜甜的红色',
    flowerLanguage: '把收获分你一半',
    description: '从一朵黄色小花开始，慢慢结出圆滚滚的小番茄。它提醒你们，好事情都需要一点时间。',
    tip: '需要充足阳光，结果期保持水分稳定。',
    art: {
      kind: 'tomato',
      height: 300,
      stem: '#547B46',
      leaf: ['#7A9E58', '#436B3D'],
      petal: ['#E45F4E', '#C7443B'],
      center: '#F2C84B',
      flowers: 4,
      spread: 155
    }
  },
  {
    id: 'lavender',
    name: '暮色薰衣草',
    english: 'Dusk Lavender',
    category: '草',
    rarity: 'common',
    rarityName: '普通',
    tagline: '傍晚的风经过时，会带一点紫色香气',
    flowerLanguage: '安静地等你回来',
    description: '不张扬，也不着急。每一根细长的花穗都在慢慢积攒颜色，像一段越相处越安心的关系。',
    tip: '喜光、怕涝。土壤干透后再浇水。',
    art: {
      kind: 'spike',
      height: 310,
      stem: '#73836A',
      leaf: ['#91A286', '#5E715B'],
      petal: ['#A68BC8', '#7F69AC'],
      center: '#D9C9E9',
      flowers: 7,
      spread: 130
    }
  },
  {
    id: 'daisy',
    name: '奶油雏菊',
    english: 'Butter Daisy',
    category: '花',
    rarity: 'common',
    rarityName: '普通',
    tagline: '小小一朵，也认真把今天过得很亮',
    flowerLanguage: '天真，以及重新开始的勇气',
    description: '像一小勺奶油落在草地上。它开得轻快，最适合提醒两个忙碌的人：今天也可以从一件小事开始开心。',
    tip: '喜欢阳光，见干见湿，花谢后及时修剪。',
    art: {
      kind: 'daisy',
      height: 255,
      stem: '#5A7E4D',
      leaf: ['#87A66B', '#4D7145'],
      petal: ['#FFFDF5', '#F3E9CC'],
      center: '#E9BB4C',
      flowers: 5,
      spread: 140
    }
  }
]

module.exports = { PLANTS }
