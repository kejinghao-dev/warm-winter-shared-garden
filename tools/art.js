const BASE_Y = 538

function round(n) {
  return Math.round(n * 100) / 100
}

function seeded(seedText) {
  let seed = 2166136261
  for (let i = 0; i < seedText.length; i += 1) {
    seed ^= seedText.charCodeAt(i)
    seed = Math.imul(seed, 16777619)
  }
  return function random() {
    seed += 0x6d2b79f5
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function leaf(x, y, angle, length, width, fill, dark) {
  const stem = `M0 0 C ${round(length * 0.3)} ${round(-width)} ${round(length * 0.75)} ${round(-width * 0.72)} ${round(length)} 0 C ${round(length * 0.72)} ${round(width * 0.86)} ${round(length * 0.28)} ${round(width * 1.02)} 0 0 Z`
  const vein = `M ${round(length * 0.16)} 0 C ${round(length * 0.44)} ${round(-width * 0.2)} ${round(length * 0.66)} ${round(-width * 0.12)} ${round(length * 0.88)} 0`
  return `<g transform="translate(${round(x)} ${round(y)}) rotate(${angle})">
    <path d="${stem}" fill="${fill}" />
    <path d="${vein}" fill="none" stroke="${dark}" stroke-opacity=".36" stroke-width="${round(Math.max(1.2, length * 0.025))}" stroke-linecap="round"/>
  </g>`
}

function smallLeaf(x, y, angle, length, width, fill, dark) {
  return `<g transform="translate(${round(x)} ${round(y)}) rotate(${angle})">
    <path d="M0 0 C ${round(length * 0.35)} ${round(-width)} ${round(length * 0.78)} ${round(-width * 0.55)} ${round(length)} 0 C ${round(length * 0.72)} ${round(width * 0.76)} ${round(length * 0.3)} ${round(width * 0.9)} 0 0Z" fill="${fill}"/>
    <path d="M2 0 L ${round(length * 0.84)} 0" stroke="${dark}" stroke-opacity=".28" stroke-width="1.5" stroke-linecap="round"/>
  </g>`
}

function stemPath(topY, bend = 12) {
  return `M300 ${BASE_Y} C ${300 - bend} ${BASE_Y - 45} ${300 + bend * 0.6} ${BASE_Y - 105} 300 ${round(BASE_Y - (BASE_Y - topY) * 0.46)} C ${300 - bend * 0.8} ${round(BASE_Y - (BASE_Y - topY) * 0.7)} ${300 + bend} ${round(BASE_Y - (BASE_Y - topY) * 0.86)} 300 ${topY}`
}

function branchPath(x1, y1, x2, y2, curve) {
  const mx = (x1 + x2) / 2 + curve
  const my = (y1 + y2) / 2
  return `<path d="M${round(x1)} ${round(y1)} Q ${round(mx)} ${round(my)} ${round(x2)} ${round(y2)}" fill="none" stroke-width="7" stroke-linecap="round"/>`
}

function bud(cx, cy, r, petal, stem) {
  return `<g transform="translate(${cx} ${cy})">
    <path d="M0 ${r * 0.8} C ${-r * 0.75} ${r * 0.35} ${-r * 0.8} ${-r * 0.5} 0 ${-r} C ${r * 0.8} ${-r * 0.5} ${r * 0.75} ${r * 0.35} 0 ${r * 0.8}Z" fill="${petal}" stroke="${stem}" stroke-opacity=".35" stroke-width="2"/>
    <path d="M0 ${r * 0.62} C ${-r * 0.45} ${r * 0.2} ${-r * 0.4} ${-r * 0.35} 0 ${-r * 0.75}" fill="none" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="2"/>
    <path d="M0 ${r * 0.7} C ${-r * 0.35} ${r * 0.95} ${-r * 0.55} ${r * 0.92} ${-r * 0.62} ${r * 1.15}" fill="none" stroke="${stem}" stroke-width="3" stroke-linecap="round"/>
  </g>`
}

function daisyHead(cx, cy, r, petal, inner, center, count = 12) {
  let out = ''
  for (let i = 0; i < count; i += 1) {
    const fill = i % 2 === 0 ? petal[0] : petal[1]
    out += `<ellipse cx="${cx}" cy="${round(cy - r * 0.53)}" rx="${round(r * 0.2)}" ry="${round(r * 0.58)}" fill="${fill}" transform="rotate(${(360 / count) * i} ${cx} ${cy})"/>`
  }
  out += `<circle cx="${cx}" cy="${cy}" r="${round(r * 0.3)}" fill="${inner}"/>`
  out += `<circle cx="${cx - r * 0.06}" cy="${cy - r * 0.07}" r="${round(r * 0.16)}" fill="${center}" opacity=".75"/>`
  return out
}

function starHead(cx, cy, r, petal, center, rot = 0) {
  let out = ''
  for (let i = 0; i < 5; i += 1) {
    out += `<ellipse cx="${cx}" cy="${round(cy - r * 0.5)}" rx="${round(r * 0.22)}" ry="${round(r * 0.58)}" fill="${i % 2 ? petal[1] : petal[0]}" transform="rotate(${rot + i * 72} ${cx} ${cy})"/>`
  }
  out += `<circle cx="${cx}" cy="${cy}" r="${round(r * 0.24)}" fill="${center}"/>`
  out += `<circle cx="${cx}" cy="${cy}" r="${round(r * 0.1)}" fill="#FFF9D8"/>`
  return out
}

function roseHead(cx, cy, r, petal, center, rot = 0) {
  let out = `<g transform="rotate(${rot} ${cx} ${cy})">`
  for (let i = 0; i < 7; i += 1) {
    const angle = (360 / 7) * i
    out += `<ellipse cx="${cx}" cy="${round(cy - r * 0.48)}" rx="${round(r * 0.3)}" ry="${round(r * 0.54)}" fill="${petal[i % 2]}" transform="rotate(${angle} ${cx} ${cy})"/>`
  }
  out += `<circle cx="${cx}" cy="${cy}" r="${round(r * 0.5)}" fill="${petal[1]}"/>`
  out += `<path d="M ${cx - r * 0.22} ${cy + r * 0.08} C ${cx - r * 0.3} ${cy - r * 0.3} ${cx + r * 0.3} ${cy - r * 0.34} ${cx + r * 0.24} ${cy - r * 0.02} C ${cx + r * 0.2} ${cy + r * 0.3} ${cx - r * 0.14} ${cy + r * 0.28} ${cx - r * 0.05} ${cy + r * 0.08} C ${cx + r * 0.02} ${cy - r * 0.08} ${cx + r * 0.12} ${cy - r * 0.04} ${cx + r * 0.1} ${cy + r * 0.03}" fill="none" stroke="${center}" stroke-width="${round(r * 0.075)}" stroke-linecap="round" opacity=".8"/>`
  out += `<circle cx="${cx - r * 0.05}" cy="${cy - r * 0.05}" r="${round(r * 0.1)}" fill="${center}" opacity=".55"/>`
  out += '</g>'
  return out
}

function sunHead(cx, cy, r, petal, center, rot = 0) {
  let out = ''
  for (let i = 0; i < 18; i += 1) {
    out += `<ellipse cx="${cx}" cy="${round(cy - r * 0.57)}" rx="${round(r * 0.16)}" ry="${round(r * 0.55)}" fill="${i % 3 === 0 ? petal[1] : petal[0]}" transform="rotate(${rot + i * 20} ${cx} ${cy})"/>`
  }
  out += `<circle cx="${cx}" cy="${cy}" r="${round(r * 0.46)}" fill="${center}"/>`
  out += `<circle cx="${cx}" cy="${cy}" r="${round(r * 0.34)}" fill="#7D5631" opacity=".55"/>`
  for (let i = 0; i < 14; i += 1) {
    const angle = (Math.PI * 2 * i) / 14
    const rr = r * (0.1 + (i % 4) * 0.055)
    out += `<circle cx="${round(cx + Math.cos(angle) * rr)}" cy="${round(cy + Math.sin(angle) * rr)}" r="${round(r * 0.022)}" fill="#3B2B1F" opacity=".65"/>`
  }
  return out
}

function clusterHead(cx, cy, r, petal, center, random) {
  let out = ''
  for (let i = 0; i < 40; i += 1) {
    const angle = random() * Math.PI * 2
    const dist = Math.sqrt(random()) * r * 0.84
    const fx = cx + Math.cos(angle) * dist
    const fy = cy + Math.sin(angle) * dist
    const fr = r * (0.13 + random() * 0.055)
    const fill = petal[i % petal.length]
    for (let p = 0; p < 4; p += 1) {
      out += `<ellipse cx="${round(fx)}" cy="${round(fy - fr * 0.52)}" rx="${round(fr * 0.34)}" ry="${round(fr * 0.6)}" fill="${fill}" transform="rotate(${p * 90 + random() * 12} ${round(fx)} ${round(fy)})"/>`
    }
    out += `<circle cx="${round(fx)}" cy="${round(fy)}" r="${round(fr * 0.15)}" fill="${center}"/>`
  }
  return out
}

function bell(cx, cy, r, petal, center, angle = 0) {
  return `<g transform="translate(${cx} ${cy}) rotate(${angle})">
    <path d="M ${-r * 0.55} ${-r * 0.2} C ${-r * 0.68} ${r * 0.45} ${-r * 0.4} ${r * 0.72} ${-r * 0.24} ${r * 0.75} L ${r * 0.24} ${r * 0.75} C ${r * 0.4} ${r * 0.72} ${r * 0.68} ${r * 0.45} ${r * 0.55} ${-r * 0.2} C ${r * 0.3} ${-r * 0.5} ${-r * 0.3} ${-r * 0.5} ${-r * 0.55} ${-r * 0.2}Z" fill="${petal[0]}" stroke="${petal[1]}" stroke-width="1.6"/>
    <path d="M ${-r * 0.24} ${r * 0.74} Q 0 ${r * 1.08} ${r * 0.24} ${r * 0.74}" fill="none" stroke="${petal[1]}" stroke-width="${round(r * 0.1)}" stroke-linecap="round"/>
    <circle cx="0" cy="${round(r * 0.86)}" r="${round(r * 0.12)}" fill="${center}"/>
    <path d="M0 ${-r * 0.42} C ${-r * 0.12} ${-r * 0.15} ${r * 0.08} ${r * 0.1} 0 ${r * 0.35}" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.5"/>
  </g>`
}

function spikeHead(cx, cy, height, petal, center, random) {
  let out = ''
  for (let i = 0; i < 12; i += 1) {
    const t = i / 11
    const y = cy + height * t
    const r = 5.2 - t * 2.2
    const offset = 4.4
    out += `<ellipse cx="${round(cx - offset)}" cy="${round(y)}" rx="${round(r)}" ry="${round(r * 1.55)}" fill="${i % 2 ? petal[0] : petal[1]}" transform="rotate(-18 ${round(cx - offset)} ${round(y)})"/>`
    out += `<ellipse cx="${round(cx + offset)}" cy="${round(y + 2)}" rx="${round(r)}" ry="${round(r * 1.5)}" fill="${i % 2 ? petal[1] : petal[0]}" transform="rotate(18 ${round(cx + offset)} ${round(y + 2)})"/>`
    out += `<path d="M${round(cx)} ${round(y - 4)} l ${round((random() - 0.5) * 7)} 3" stroke="${center}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`
  }
  out += `<ellipse cx="${cx}" cy="${round(cy - 5)}" rx="2.4" ry="4.4" fill="${center}"/>`
  return out
}

function tomatoFruit(cx, cy, r, petal, leaf) {
  return `<g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${petal[0]}"/>
    <circle cx="${round(cx + r * 0.16)}" cy="${round(cy + r * 0.2)}" r="${round(r * 0.72)}" fill="${petal[1]}" opacity=".38"/>
    <ellipse cx="${round(cx - r * 0.28)}" cy="${round(cy - r * 0.34)}" rx="${round(r * 0.22)}" ry="${round(r * 0.14)}" fill="#FFF4E4" opacity=".62" transform="rotate(-35 ${round(cx - r * 0.28)} ${round(cy - r * 0.34)})"/>
    <path d="M ${cx} ${cy - r * 0.82} L ${cx - r * 0.38} ${cy - r * 0.46} L ${cx - r * 0.12} ${cy - r * 0.5} L ${cx} ${cy - r * 0.8} L ${cx + r * 0.18} ${cy - r * 0.5} L ${cx + r * 0.4} ${cy - r * 0.48}Z" fill="${leaf[1]}" transform="rotate(12 ${cx} ${cy})"/>
    <path d="M ${cx} ${cy - r * 0.8} L ${cx} ${cy - r * 1.18}" stroke="${leaf[1]}" stroke-width="3.2" stroke-linecap="round"/>
  </g>`
}

function cloverLeaf(cx, cy, r, angle, fill, dark) {
  return `<g transform="translate(${cx} ${cy}) rotate(${angle})">
    <path d="M0 0 C ${-r * 0.22} ${-r * 0.48} ${-r * 0.92} ${-r * 0.88} ${-r * 0.98} ${-r * 0.23} C ${-r * 1.03} ${r * 0.18} ${-r * 0.42} ${r * 0.22} 0 ${r * 0.03} C ${r * 0.42} ${r * 0.22} ${r * 1.03} ${r * 0.18} ${r * 0.98} ${-r * 0.23} C ${r * 0.92} ${-r * 0.88} ${r * 0.22} ${-r * 0.48} 0 0Z" fill="${fill}" stroke="${dark}" stroke-opacity=".26" stroke-width="1.8"/>
    <path d="M0 0 C ${-r * 0.2} ${-r * 0.15} ${-r * 0.48} ${-r * 0.27} ${-r * 0.8} ${-r * 0.34}" fill="none" stroke="${dark}" stroke-opacity=".22" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M0 0 C ${r * 0.2} ${-r * 0.15} ${r * 0.48} ${-r * 0.27} ${r * 0.8} ${-r * 0.34}" fill="none" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="1.5" stroke-linecap="round"/>
  </g>`
}

function mintLeaf(x, y, angle, length, width, fill, dark) {
  return `<g transform="translate(${round(x)} ${round(y)}) rotate(${angle})">
    <path d="M0 0 C ${length * 0.16} ${-width * 0.35} ${length * 0.26} ${-width * 0.9} ${length * 0.36} ${-width * 0.74} C ${length * 0.44} ${-width * 1.02} ${length * 0.55} ${-width * 0.9} ${length * 0.64} ${-width * 0.6} C ${length * 0.76} ${-width * 0.68} ${length * 0.9} ${-width * 0.45} ${length} 0 C ${length * 0.86} ${width * 0.5} ${length * 0.68} ${width * 0.66} ${length * 0.5} ${width * 0.5} C ${length * 0.32} ${width * 0.72} ${length * 0.14} ${width * 0.46} 0 0Z" fill="${fill}"/>
    <path d="M2 0 C ${length * 0.3} ${-width * 0.18} ${length * 0.64} ${-width * 0.14} ${length * 0.9} 0" fill="none" stroke="${dark}" stroke-opacity=".28" stroke-width="1.5" stroke-linecap="round"/>
  </g>`
}

function grassBlade(x, y, height, lean, color, opacity = 0.9, width = 3.2) {
  return `<path d="M${x} ${y} Q ${round(x + lean * 0.45)} ${round(y - height * 0.55)} ${round(x + lean)} ${round(y - height)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`
}

function plume(cx, cy, height, petal, random, lean = 0) {
  let out = `<ellipse cx="${round(cx + lean * 0.45)}" cy="${round(cy - height * 0.5)}" rx="${round(30 + height * 0.1)}" ry="${round(height * 0.58)}" fill="${petal[0]}" opacity=".09" transform="rotate(${round(lean * 0.12)} ${cx} ${cy})"/>`
  for (let i = 0; i < 54; i += 1) {
    const t = random()
    const y = cy - height * t + (random() - 0.5) * 7
    const spread = (18 + height * 0.13) * Math.sin(Math.PI * Math.min(1, t + 0.08))
    const px = cx + lean * t + (random() - 0.5) * spread * 2
    const len = 7 + random() * 13
    const angle = (random() - 0.5) * 3.2
    out += `<path d="M${round(px)} ${round(y)} q ${round(Math.sin(angle) * len * 0.46)} ${round(-Math.cos(angle) * len * 0.46)} ${round(Math.sin(angle) * len)} ${round(-Math.cos(angle) * len)}" stroke="${petal[i % petal.length]}" stroke-width="${round(2 + random() * 2.1)}" stroke-linecap="round" opacity="${round(0.42 + random() * 0.44)}"/>`
    if (i % 8 === 0) {
      out += `<circle cx="${round(px)}" cy="${round(y)}" r="2.2" fill="${petal[2] || petal[0]}" opacity=".55"/>`
    }
  }
  return out
}

function cactusPad(cx, cy, rx, ry, fill, dark, dots = true) {
  let out = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${dark}" stroke-opacity=".28" stroke-width="3"/>`
  out += `<ellipse cx="${round(cx - rx * 0.24)}" cy="${round(cy - ry * 0.25)}" rx="${round(rx * 0.4)}" ry="${round(ry * 0.35)}" fill="#FFFFFF" opacity=".12"/>`
  if (dots) {
    const positions = [
      [-0.35, -0.35], [0.22, -0.48], [0.5, -0.05], [0.22, 0.34],
      [-0.25, 0.42], [-0.54, 0.06], [0.02, 0.03], [-0.05, -0.15]
    ]
    positions.forEach(([px, py], index) => {
      out += `<circle cx="${round(cx + rx * px)}" cy="${round(cy + ry * py)}" r="${index % 2 ? 1.5 : 2}" fill="#F7F0D6" opacity=".75"/>`
      out += `<path d="M${round(cx + rx * px)} ${round(cy + ry * py)} l ${index % 2 ? -4 : 4} ${index % 3 ? -5 : 5}" stroke="#F7F0D6" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>`
    })
  }
  return out
}

function seedStage(plant) {
  const { art } = plant
  const random = seeded(`${plant.id}-seed`)
  const seedColor = art.center || '#A68155'
  let out = `<ellipse cx="300" cy="528" rx="100" ry="23" fill="#5D6E4E" opacity=".13"/>`
  out += `<path d="M210 532 Q300 497 390 532 Q350 558 300 560 Q250 558 210 532Z" fill="#8C7558" opacity=".2"/>`
  out += `<circle cx="300" cy="500" r="58" fill="${art.petal[0]}" opacity=".06"/>`
  out += `<circle cx="300" cy="500" r="45" fill="none" stroke="${art.petal[0]}" stroke-width="1.5" stroke-dasharray="2 7" opacity=".35"/>`
  out += `<path d="M300 520 C 291 497 305 479 318 466" fill="none" stroke="${art.stem}" stroke-width="6" stroke-linecap="round"/>`
  out += leaf(310, 490, -54, 36, 11, art.leaf[0], art.leaf[1])
  out += leaf(300, 506, 211, 30, 9, art.leaf[0], art.leaf[1])
  out += `<g transform="translate(296 523) rotate(-14) scale(1.25)">
    <path d="M-23 4 C -27 -13 -12 -26 3 -23 C 20 -20 27 -5 21 8 C 14 22 -10 23 -23 4Z" fill="${seedColor}" opacity=".9"/>
    <path d="M-10 -17 C -2 -22 10 -18 14 -10" fill="none" stroke="#FFF8E7" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
  </g>`
  for (let i = 0; i < 7; i += 1) {
    const x = 252 + random() * 96
    const y = 539 + random() * 7
    out += `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1.2 + random() * 1.4)}" fill="#6B5B45" opacity=".35"/>`
  }
  return out
}

function tallBase(plant, h) {
  const { art } = plant
  const top = BASE_Y - h
  let out = `<ellipse cx="300" cy="540" rx="${round(56 + h * 0.15)}" ry="17" fill="#405D47" opacity=".12"/>`
  out += `<path d="${stemPath(top)}" fill="none" stroke="${art.stem}" stroke-width="${round(6.5 + h * 0.012)}" stroke-linecap="round"/>`
  return { out, top }
}

function addLeaves(plant, h, opacities = [0.3, 0.49, 0.67], size = 1) {
  const { art } = plant
  let out = ''
  opacities.forEach((t, index) => {
    const y = BASE_Y - h * t
    const length = (55 + h * 0.1) * size * (1 - t * 0.18)
    const width = length * 0.34
    const side = index % 2 === 0 ? 1 : -1
    out += leaf(300 + side * 5, y, side === 1 ? -34 : -146, length, width, art.leaf[index % 2], art.leaf[1])
  })
  return out
}

function sproutLeaves(plant, h) {
  const { art } = plant
  const y = BASE_Y - h + 18
  return `${leaf(301, y, -36, 34, 12, art.leaf[0], art.leaf[1])}
    ${leaf(299, y + 12, -144, 28, 10, art.leaf[1], art.leaf[0])}`
}

function sprayBranches(plant, h, count, topInset = 0) {
  const { art } = plant
  const positions = []
  for (let i = 0; i < count; i += 1) {
    const t = 0.42 + (i / Math.max(1, count - 1)) * 0.42
    const side = i % 2 === 0 ? 1 : -1
    const y1 = BASE_Y - h * Math.min(0.86, t)
    const x2 = 300 + side * (art.spread * (0.2 + (i % 3) * 0.14))
    const y2 = BASE_Y - h * (0.72 + (i % 2) * 0.13) + topInset
    positions.push({ x1: 300, y1, x2, y2, side })
  }
  return positions
}

function drawBell(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.68, 0.88, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) body += addLeaves(plant, h, stage === 2 ? [0.38, 0.62] : [0.26, 0.44, 0.61], 1.05)
  if (stage >= 3) {
    const branches = sprayBranches(plant, h, stage === 3 ? 3 : 5, 12)
    branches.forEach((b, index) => {
      body += `<g stroke="${art.stem}" stroke-width="4.5" stroke-linecap="round" fill="none">${branchPath(b.x1, b.y1, b.x2, b.y2, b.side * 18)}</g>`
      if (stage === 3) {
        body += bud(b.x2, b.y2 + 8, 13, art.petal[1], art.stem)
      } else {
        body += bell(b.x2, b.y2 + 15, 17 + (index % 2) * 2, art.petal, art.center, b.side * (8 + index * 2))
      }
    })
    if (stage === 4) {
      body += `<path d="M300 ${top + 35} C 292 ${top + 10} 308 ${top - 2} 300 ${top - 22}" fill="none" stroke="${art.stem}" stroke-width="4" stroke-linecap="round"/>`
      body += bell(300, top + 12, 18, art.petal, art.center, -4)
      body += bell(276, top + 36, 15, art.petal, art.center, -14)
      body += bell(325, top + 54, 14, art.petal, art.center, 12)
    }
  }
  return body
}

function drawCluster(plant, stage) {
  const { art } = plant
  const random = seeded(`${plant.id}-cluster`)
  const h = art.height * [0, 0.28, 0.65, 0.88, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) body += addLeaves(plant, h, stage === 2 ? [0.28, 0.52, 0.74] : [0.24, 0.43, 0.62], 1.2)
  if (stage >= 3) {
    const branches = [
      { x: 300, y: top + 8, r: 46, side: 0 },
      { x: 236, y: top + 82, r: 38, side: -1 },
      { x: 365, y: top + 70, r: 41, side: 1 }
    ].slice(0, stage === 3 ? 2 : 3)
    branches.forEach((b) => {
      if (b.side !== 0) {
        body += `<path d="M300 ${BASE_Y - h * (b.side === -1 ? 0.54 : 0.62)} Q ${(300 + b.x) / 2} ${b.y + 32} ${b.x} ${b.y + b.r * 0.6}" fill="none" stroke="${art.stem}" stroke-width="5" stroke-linecap="round"/>`
      }
      if (stage === 3) {
        body += `<circle cx="${b.x}" cy="${b.y}" r="${round(b.r * 0.72)}" fill="${art.petal[1]}" opacity=".32"/>`
        body += bud(b.x - 12, b.y + 2, 14, art.petal[0], art.stem)
        body += bud(b.x + 14, b.y - 4, 11, art.petal[2] || art.petal[0], art.stem)
      } else {
        body += clusterHead(b.x, b.y, b.r, art.petal, art.center, random)
      }
    })
  }
  return body
}

function drawSun(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.66, 0.88, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) {
    body += addLeaves(plant, h, stage === 2 ? [0.26, 0.5] : [0.24, 0.41, 0.59], 1.5)
    body += leaf(306, BASE_Y - h * 0.76, -32, 84, 36, art.leaf[0], art.leaf[1])
  }
  if (stage === 3) {
    body += `<path d="M300 ${top + 18} C 296 ${top + 2} 306 ${top - 6} 300 ${top - 24}" fill="none" stroke="${art.stem}" stroke-width="5" stroke-linecap="round"/>`
    body += bud(300, top + 4, 20, art.petal[1], art.stem)
    body += leaf(300, top + 46, -38, 46, 18, art.leaf[0], art.leaf[1])
  }
  if (stage === 4) {
    body += sunHead(300, top + 10, 54, art.petal, art.center, -12)
  }
  return body
}

function drawRose(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.66, 0.88, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) body += addLeaves(plant, h, stage === 2 ? [0.34, 0.58] : [0.26, 0.4, 0.57, 0.7], 1.1)
  if (stage >= 3) {
    const heads = [
      { x: 300, y: top + 10, r: 40, side: 0 },
      { x: 378, y: top + 78, r: 34, side: 1 },
      { x: 226, y: top + 112, r: 37, side: -1 }
    ].slice(0, stage === 3 ? 2 : 3)
    heads.forEach((head, index) => {
      if (head.side !== 0) {
        body += `<path d="M300 ${BASE_Y - h * (head.side === 1 ? 0.6 : 0.68)} Q ${(300 + head.x) / 2} ${head.y + 40} ${head.x} ${head.y + head.r * 0.8}" fill="none" stroke="${art.stem}" stroke-width="5" stroke-linecap="round"/>`
      }
      if (stage === 3) {
        body += bud(head.x, head.y, head.r * 0.45, art.petal[1], art.stem)
        body += leaf(head.x, head.y + head.r * 0.7, head.side === 1 ? 35 : 145, 42, 14, art.leaf[0], art.leaf[1])
      } else {
        body += roseHead(head.x, head.y, head.r, art.petal, art.center, index * 21)
      }
    })
  }
  return body
}

function drawMint(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.64, 0.86, 1][stage]
  const random = seeded(`${plant.id}-mint`)
  let body = `<ellipse cx="300" cy="540" rx="${round(62 + h * 0.14)}" ry="18" fill="#405D47" opacity=".12"/>`
  const stemCount = stage <= 1 ? 1 : 3
  for (let s = 0; s < stemCount; s += 1) {
    const lean = (s - (stemCount - 1) / 2) * 64
    const stemH = h * (0.8 + s * 0.08)
    const topX = 300 + lean
    const topY = BASE_Y - stemH
    body += `<path d="M${300 + (s - 1) * 10} ${BASE_Y - 4} Q ${300 + lean * 0.5} ${BASE_Y - stemH * 0.54} ${topX} ${topY}" fill="none" stroke="${art.stem}" stroke-width="5" stroke-linecap="round"/>`
    if (stage >= 1) body += leaf(topX, topY + 18, -38, 32, 12, art.leaf[0], art.leaf[1])
    for (let i = 0; i < (stage === 2 ? 4 : 6); i += 1) {
      const t = 0.16 + i * 0.12
      const y = BASE_Y - stemH * t
      const x = 300 + lean * t
      const size = 32 + random() * 12
      body += mintLeaf(x, y, -30 - random() * 16, size, size * 0.54, art.leaf[i % 2], art.leaf[1])
      body += mintLeaf(x + 2, y + 9, 150 + random() * 16, size * 0.82, size * 0.43, art.leaf[(i + 1) % 2], art.leaf[1])
    }
    body += mintLeaf(topX, topY + 8, -90, 26, 12, art.leaf[0], art.leaf[1])
  }
  return body
}

function drawCactus(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.28, 0.58, 0.84, 1][stage]
  let body = `<ellipse cx="300" cy="541" rx="${round(66 + h * 0.1)}" ry="20" fill="#405D47" opacity=".12"/>`
  if (stage === 0) return seedStage(plant)
  const rx = 34 + h * 0.1
  const ry = h * 0.45
  const cy = BASE_Y - ry - 4
  body += cactusPad(300, cy, rx, ry, art.stem, art.leaf[1])
  if (stage >= 2) {
    body += cactusPad(246, cy + 18, rx * 0.55, ry * 0.55, art.stem, art.leaf[1])
    body += `<ellipse cx="257" cy="${round(cy + 4)}" rx="${round(rx * 0.24)}" ry="${round(ry * 0.32)}" fill="#FFFFFF" opacity=".08"/>`
    body += `<path d="M254 ${cy + 38} Q 242 ${cy + 70} 264 ${cy + 88}" fill="none" stroke="${art.stem}" stroke-width="11" stroke-linecap="round"/>`
  }
  if (stage >= 3) {
    body += cactusPad(355, cy + 2, rx * 0.48, ry * 0.5, art.stem, art.leaf[1])
    body += `<ellipse cx="365" cy="${round(cy - 8)}" rx="${round(rx * 0.2)}" ry="${round(ry * 0.3)}" fill="#FFFFFF" opacity=".08"/>`
    body += `<path d="M344 ${cy + 30} Q 350 ${cy + 55} 336 ${cy + 78}" fill="none" stroke="${art.stem}" stroke-width="10" stroke-linecap="round"/>`
  }
  if (stage === 3) body += bud(300, cy - ry + 14, 12, art.petal[1], art.stem)
  if (stage === 4) {
    body += `<circle cx="300" cy="${round(cy - ry + 6)}" r="17" fill="${art.petal[1]}"/>`
    for (let i = 0; i < 6; i += 1) {
      body += `<ellipse cx="300" cy="${round(cy - ry + 2)}" rx="7" ry="17" fill="${i % 2 ? art.petal[0] : art.petal[1]}" transform="rotate(${i * 60} 300 ${round(cy - ry + 6)})"/>`
    }
    body += `<circle cx="300" cy="${round(cy - ry + 6)}" r="7" fill="${art.center}"/>`
  }
  return body
}

function drawClover(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.34, 0.7, 0.9, 1][stage]
  let body = `<ellipse cx="300" cy="540" rx="${round(50 + h * 0.2)}" ry="17" fill="#405D47" opacity=".12"/>`
  const count = stage <= 1 ? 1 : 3
  for (let s = 0; s < count; s += 1) {
    const lean = (s - (count - 1) / 2) * (art.spread * 0.55)
    const topX = 300 + lean
    const topY = BASE_Y - h * (0.8 + s * 0.07)
    body += `<path d="M${300 + (s - 1) * 8} ${BASE_Y - 2} Q ${300 + lean * 0.3} ${BASE_Y - h * 0.5} ${topX} ${topY}" fill="none" stroke="${art.stem}" stroke-width="4.5" stroke-linecap="round"/>`
    if (stage >= 2) {
      body += smallLeaf(topX - 4, topY + h * 0.3, 160, 30, 11, art.leaf[0], art.leaf[1])
      body += smallLeaf(topX + 4, topY + h * 0.38, -25, 28, 10, art.leaf[0], art.leaf[1])
    }
    const leaves = stage >= 4 && s === 1 ? 4 : 3
    for (let i = 0; i < leaves; i += 1) {
      const angle = (360 / leaves) * i + (stage === 4 ? 12 : 0)
      body += cloverLeaf(topX, topY, stage >= 3 ? 34 : 27, angle, art.leaf[i % 2], art.leaf[1])
    }
    body += `<circle cx="${topX}" cy="${topY}" r="3" fill="${art.center}"/>`
  }
  return body
}

function drawStar(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.65, 0.87, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) body += addLeaves(plant, h, stage === 2 ? [0.32, 0.56, 0.78] : [0.26, 0.45, 0.63], 0.9)
  if (stage >= 3) {
    const count = stage === 3 ? 3 : 6
    const points = [
      { x: 300, y: top + 10 },
      { x: 246, y: top + 58 },
      { x: 356, y: top + 48 },
      { x: 228, y: top + 118 },
      { x: 372, y: top + 112 },
      { x: 300, y: top + 102 }
    ].slice(0, count)
    points.forEach((p, index) => {
      if (index > 0) {
        body += `<path d="M300 ${BASE_Y - h * (0.52 + (index % 3) * 0.06)} Q ${(300 + p.x) / 2} ${p.y + 25} ${p.x} ${p.y + 8}" fill="none" stroke="${art.stem}" stroke-width="3.6" stroke-linecap="round"/>`
      }
      if (stage === 3) {
        body += bud(p.x, p.y, 8.5, art.petal[1], art.stem)
      } else {
        body += starHead(p.x, p.y, 17 + (index % 2) * 3, art.petal, art.center, index * 14)
      }
    })
  }
  return body
}

function drawGrass(plant, stage) {
  const { art } = plant
  const random = seeded(`${plant.id}-grass`)
  const h = art.height * [0, 0.24, 0.62, 0.86, 1][stage]
  let body = `<ellipse cx="300" cy="541" rx="${round(70 + h * 0.18)}" ry="18" fill="#405D47" opacity=".12"/>`
  const bladeCount = stage <= 1 ? 7 : 15
  for (let i = 0; i < bladeCount; i += 1) {
    const x = 300 + (i - (bladeCount - 1) / 2) * (8 + random() * 5)
    const lean = (random() - 0.5) * 90
    const bh = h * (0.65 + random() * 0.35)
    body += grassBlade(x, BASE_Y, bh, lean, art.leaf[i % 2], 0.72 + random() * 0.26, 2.4 + random() * 1.8)
  }
  if (stage >= 3) {
    const plumes = stage === 3 ? 3 : 7
    for (let i = 0; i < plumes; i += 1) {
      const cx = 300 + (i - (plumes - 1) / 2) * 25 + (random() - 0.5) * 14
      const top = BASE_Y - h * (0.78 + random() * 0.2)
      const lean = (cx - 300) * 0.55
      body += `<path d="M${round(cx)} ${BASE_Y - 4} Q ${round(cx + lean * 0.35)} ${round(BASE_Y - h * 0.4)} ${round(cx)} ${round(top + 34)}" fill="none" stroke="${art.stem}" stroke-width="2.1" opacity=".75"/>`
      body += plume(cx, top + 52, h * 0.34, art.petal, random, lean)
    }
  }
  return body
}

function drawTomato(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.64, 0.87, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) {
    const leafSpots = [
      [0.24, 1], [0.37, -1], [0.5, 1], [0.63, -1], [0.76, 1]
    ].slice(0, stage === 2 ? 3 : 5)
    leafSpots.forEach(([t, side]) => {
      const y = BASE_Y - h * t
      body += `<path d="M300 ${y} q ${side * 24} -12 ${side * 46} 0" fill="none" stroke="${art.stem}" stroke-width="3.2" stroke-linecap="round"/>`
      body += smallLeaf(300 + side * 24, y, side === 1 ? -22 : -158, 42, 17, art.leaf[0], art.leaf[1])
      body += smallLeaf(300 + side * 41, y + 2, side === 1 ? 20 : 160, 35, 13, art.leaf[0], art.leaf[1])
    })
  }
  if (stage === 3) {
    const flowers = [
      [276, top + 82], [332, top + 46], [300, top + 132], [250, top + 148]
    ]
    flowers.forEach(([x, y]) => {
      body += `<path d="M300 ${BASE_Y - h * 0.6} Q ${(300 + x) / 2} ${y + 30} ${x} ${y}" fill="none" stroke="${art.stem}" stroke-width="3" stroke-linecap="round"/>`
      body += daisyHead(x, y, 13, [art.center, '#F9E7A2'], '#F0C247', 6)
    })
  }
  if (stage === 4) {
    const fruits = [
      [240, top + 104, 23], [332, top + 76, 20], [282, top + 152, 19], [356, top + 150, 16]
    ]
    fruits.forEach(([x, y, r], index) => {
      body += `<path d="M300 ${BASE_Y - h * (0.44 + index * 0.06)} Q ${(300 + x) / 2} ${y - 24} ${x} ${y - r}" fill="none" stroke="${art.stem}" stroke-width="3.2" stroke-linecap="round"/>`
      body += tomatoFruit(x, y, r, art.petal, art.leaf)
    })
    body += daisyHead(300, top + 18, 15, [art.center, '#FFF3BD'], '#F2C947', 6)
  }
  return body
}

function drawSpike(plant, stage) {
  const { art } = plant
  const random = seeded(`${plant.id}-spike`)
  const h = art.height * [0, 0.26, 0.6, 0.85, 1][stage]
  let body = `<ellipse cx="300" cy="541" rx="${round(54 + h * 0.16)}" ry="17" fill="#405D47" opacity=".12"/>`
  const stems = stage <= 1 ? 1 : stage === 2 ? 3 : 5
  for (let s = 0; s < stems; s += 1) {
    const lean = (s - (stems - 1) / 2) * (stage >= 3 ? 26 : 22)
    const sh = h * (0.72 + (s % 3) * 0.1)
    const topX = 300 + lean
    const topY = BASE_Y - sh
    body += `<path d="M${300 + (s - 1) * 5} ${BASE_Y - 2} Q ${300 + lean * 0.25} ${BASE_Y - sh * 0.5} ${topX} ${topY}" fill="none" stroke="${art.stem}" stroke-width="3.6" stroke-linecap="round"/>`
    if (stage >= 2) {
      for (let i = 0; i < 3; i += 1) {
        const y = BASE_Y - sh * (0.18 + i * 0.16)
        const x = 300 + lean * (0.18 + i * 0.16)
        body += smallLeaf(x, y, -62 - random() * 10, 28, 5.5, art.leaf[0], art.leaf[1])
        body += smallLeaf(x, y, 238 + random() * 10, 25, 5, art.leaf[1], art.leaf[0])
      }
    }
    if (stage === 1) body += sproutLeaves(plant, sh)
    if (stage === 3) body += spikeHead(topX, topY + 4, 42, [art.petal[0], art.leaf[0]], art.center, random)
    if (stage === 4) body += spikeHead(topX, topY + 2, 74, art.petal, art.center, random)
  }
  return body
}

function drawDaisy(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.66, 0.88, 1][stage]
  let body = `<ellipse cx="300" cy="540" rx="${round(56 + h * 0.16)}" ry="18" fill="#405D47" opacity=".12"/>`
  const stems = stage <= 1 ? 1 : stage === 2 ? 3 : 5
  for (let s = 0; s < stems; s += 1) {
    const lean = (s - (stems - 1) / 2) * (art.spread * 0.42)
    const sh = h * (0.72 + (s % 3) * 0.11)
    const topX = 300 + lean
    const topY = BASE_Y - sh
    body += `<path d="M${300 + (s - 1) * 6} ${BASE_Y - 2} Q ${300 + lean * 0.35} ${BASE_Y - sh * 0.45} ${topX} ${topY + 12}" fill="none" stroke="${art.stem}" stroke-width="3.2" stroke-linecap="round"/>`
    if (stage >= 2) {
      body += smallLeaf(300 + lean * 0.42, BASE_Y - sh * 0.4, lean > 0 ? 30 : 150, 38, 10, art.leaf[0], art.leaf[1])
    }
    if (stage === 1) body += sproutLeaves(plant, sh)
    if (stage === 3) body += bud(topX, topY + 8, 12, art.petal[1], art.stem)
    if (stage === 4) body += daisyHead(topX, topY + 4, 25 + (s % 2) * 4, art.petal, art.center, '#F6D77D', 13)
  }
  return body
}

function tulipHead(cx, cy, r, petal, center, rot = 0) {
  return `<g transform="translate(${cx} ${cy}) rotate(${rot})">
    <path d="M ${-r * 0.58} ${r * 0.35} C ${-r * 0.8} ${-r * 0.35} ${-r * 0.42} ${-r * 0.95} 0 ${-r * 1.05} C ${r * 0.42} ${-r * 0.95} ${r * 0.8} ${-r * 0.35} ${r * 0.58} ${r * 0.35} C ${r * 0.36} ${r * 0.7} ${-r * 0.36} ${r * 0.7} ${-r * 0.58} ${r * 0.35}Z" fill="${petal[0]}" stroke="${petal[1]}" stroke-width="1.8"/>
    <path d="M0 ${r * 0.58} C ${-r * 0.38} ${r * 0.28} ${-r * 0.45} ${-r * 0.5} ${-r * 0.08} ${-r * 0.95} C ${r * 0.1} ${-r * 0.52} ${r * 0.18} ${r * 0.15} 0 ${r * 0.58}Z" fill="${petal[2] || petal[0]}" opacity=".85"/>
    <path d="M ${-r * 0.18} ${r * 0.62} Q 0 ${r * 0.9} ${r * 0.18} ${r * 0.62}" fill="none" stroke="${center}" stroke-width="${round(r * 0.08)}" stroke-linecap="round" opacity=".8"/>
  </g>`
}

function orchidHead(cx, cy, r, petal, center, rot = 0) {
  let petals = ''
  const positions = [
    [0, -0.62, 0],
    [-0.62, -0.2, -38],
    [0.62, -0.2, 38],
    [-0.45, 0.48, -62],
    [0.45, 0.48, 62]
  ]
  positions.forEach(([px, py, angle], index) => {
    petals += `<ellipse cx="${round(cx + px * r)}" cy="${round(cy + py * r)}" rx="${round(r * 0.3)}" ry="${round(r * 0.5)}" fill="${petal[index % 2]}" transform="rotate(${rot + angle} ${round(cx + px * r)} ${round(cy + py * r)})"/>`
  })
  return `<g>
    ${petals}
    <path d="M${cx} ${cy + r * 0.08} C ${cx - r * 0.36} ${cy + r * 0.28} ${cx - r * 0.18} ${cy + r * 0.72} ${cx} ${cy + r * 0.58} C ${cx + r * 0.18} ${cy + r * 0.72} ${cx + r * 0.36} ${cy + r * 0.28} ${cx} ${cy + r * 0.08}Z" fill="${petal[2] || center}" opacity=".9"/>
    <circle cx="${cx}" cy="${cy}" r="${round(r * 0.16)}" fill="${center}"/>
    <circle cx="${cx}" cy="${cy}" r="${round(r * 0.06)}" fill="#FFF8D9"/>
  </g>`
}

function drawTulip(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.66, 0.88, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) body += addLeaves(plant, h, stage === 2 ? [0.3, 0.58] : [0.25, 0.45, 0.64], 1.2)
  if (stage >= 3) {
    const heads = [
      { x: 300, y: top + 16, r: 38, side: 0 },
      { x: 238, y: top + 78, r: 31, side: -1 },
      { x: 362, y: top + 94, r: 29, side: 1 }
    ].slice(0, stage === 3 ? 2 : 3)
    heads.forEach((head, index) => {
      if (head.side !== 0) {
        body += `<path d="M300 ${BASE_Y - h * (head.side === -1 ? 0.58 : 0.67)} Q ${(300 + head.x) / 2} ${head.y + 35} ${head.x} ${head.y + head.r * 0.7}" fill="none" stroke="${art.stem}" stroke-width="4.5" stroke-linecap="round"/>`
      }
      if (stage === 3) body += bud(head.x, head.y, head.r * 0.52, art.petal[1], art.stem)
      else body += tulipHead(head.x, head.y, head.r, art.petal, art.center, index * 8 - 8)
    })
  }
  return body
}

function drawOrchid(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.28, 0.62, 0.86, 1][stage]
  const { out, top } = tallBase(plant, h)
  let body = out
  if (stage === 1) body += sproutLeaves(plant, h)
  if (stage >= 2) {
    body += leaf(300, BASE_Y - h * 0.18, 215, 78, 26, art.leaf[0], art.leaf[1])
    body += leaf(300, BASE_Y - h * 0.24, -35, 84, 28, art.leaf[0], art.leaf[1])
    if (stage >= 3) body += leaf(300, BASE_Y - h * 0.42, 185, 52, 17, art.leaf[0], art.leaf[1])
  }
  if (stage >= 3) {
    const heads = [
      { x: 300, y: top + 25, r: 35, side: 0 },
      { x: 365, y: top + 103, r: 29, side: 1 },
      { x: 238, y: top + 145, r: 25, side: -1 }
    ].slice(0, stage === 3 ? 2 : 3)
    heads.forEach((head, index) => {
      if (head.side !== 0) {
        body += `<path d="M300 ${BASE_Y - h * (head.side === 1 ? 0.58 : 0.66)} Q ${(300 + head.x) / 2} ${head.y + 35} ${head.x} ${head.y + head.r * 0.7}" fill="none" stroke="${art.stem}" stroke-width="3.8" stroke-linecap="round"/>`
      }
      if (stage === 3) body += bud(head.x, head.y, head.r * 0.48, art.petal[1], art.stem)
      else body += orchidHead(head.x, head.y, head.r, art.petal, art.center, index * 11)
    })
  }
  return body
}

function fernFrond(x, y, height, lean, scale, art) {
  const topX = x + lean
  const topY = y - height
  let out = `<path d="M${round(x)} ${round(y)} Q ${round(x + lean * 0.22)} ${round(y - height * 0.52)} ${round(topX)} ${round(topY)}" fill="none" stroke="${art.stem}" stroke-width="${round(2.5 * scale)}" stroke-linecap="round"/>`
  const steps = 9
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps
    const px = x + lean * t + Math.sin(t * Math.PI) * 10
    const py = y - height * t
    const size = (30 - t * 12) * scale
    const side = i % 2 ? 1 : -1
    out += smallLeaf(px, py, side === 1 ? -34 - t * 16 : -146 + t * 16, size, size * 0.34, art.leaf[i % 2], art.leaf[1])
  }
  return out
}

function drawFern(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.62, 0.86, 1][stage]
  const count = stage <= 1 ? 1 : stage === 2 ? 3 : 5
  let body = `<ellipse cx="300" cy="541" rx="${round(58 + h * 0.2)}" ry="18" fill="#405D47" opacity=".12"/>`
  for (let i = 0; i < count; i += 1) {
    const spread = (i - (count - 1) / 2) * (42 + stage * 3)
    body += fernFrond(300 + spread * 0.18, BASE_Y, h * (0.72 + (i % 3) * 0.1), spread, 0.86 + (i % 2) * 0.12, art)
  }
  if (stage >= 3) {
    body += fernFrond(300, BASE_Y, h * 1.06, -18, 1.15, art)
  }
  return body
}

function drawRoundleaf(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.32, 0.65, 0.88, 1][stage]
  const random = seeded(`${plant.id}-roundleaf`)
  const count = stage <= 1 ? 2 : stage === 2 ? 4 : 7
  let body = `<ellipse cx="300" cy="541" rx="${round(60 + h * 0.2)}" ry="18" fill="#405D47" opacity=".12"/>`
  for (let i = 0; i < count; i += 1) {
    const lean = (i - (count - 1) / 2) * 24
    const sh = h * (0.6 + random() * 0.38)
    const x = 300 + lean
    const y = BASE_Y - sh
    body += `<path d="M300 ${BASE_Y - 4} Q ${300 + lean * 0.45} ${BASE_Y - sh * 0.5} ${x} ${y}" fill="none" stroke="${art.stem}" stroke-width="3.8" stroke-linecap="round"/>`
    const r = 20 + random() * 10
    body += `<ellipse cx="${round(x + (random() - 0.5) * 10)}" cy="${round(y - r * 0.35)}" rx="${round(r)}" ry="${round(r * 0.83)}" fill="${i % 2 ? art.leaf[0] : art.leaf[1]}" stroke="${art.stem}" stroke-opacity=".25" stroke-width="1.5"/>`
    body += `<path d="M${round(x)} ${round(y + r * 0.35)} L${round(x)} ${round(y - r * 0.9)}" stroke="${art.center}" stroke-opacity=".35" stroke-width="1.2"/>`
  }
  return body
}

function drawMoss(plant, stage) {
  const { art } = plant
  const random = seeded(`${plant.id}-moss`)
  const h = art.height * [0, 0.26, 0.55, 0.82, 1][stage]
  const count = stage <= 1 ? 18 : stage === 2 ? 36 : 72
  let body = `<ellipse cx="300" cy="542" rx="${round(86 + h * 0.24)}" ry="20" fill="#405D47" opacity=".12"/>`
  body += `<ellipse cx="300" cy="526" rx="${round(82 + h * 0.28)}" ry="${round(24 + h * 0.1)}" fill="${art.leaf[1]}" opacity=".3"/>`
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI
    const dist = Math.sqrt(random()) * (74 + h * 0.25)
    const x = 300 + Math.cos(angle) * dist
    const y = 526 - Math.sin(angle) * (h * 0.3 + 4) - random() * 8
    const r = 5 + random() * 9
    body += `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${i % 3 ? art.leaf[0] : art.leaf[1]}" opacity="${round(0.58 + random() * 0.3)}"/>`
    if (i % 9 === 0) {
      body += `<path d="M${round(x)} ${round(y - r * 0.5)} q ${round(4 + random() * 4)} ${round(-6 - random() * 5)} ${round(8 + random() * 4)} ${round(-2)}" fill="none" stroke="${art.petal[0]}" stroke-width="2" stroke-linecap="round"/>`
    }
  }
  return body
}

function bambooStalk(x, height, lean, art, stage) {
  const topX = x + lean
  let out = `<path d="M${x} ${BASE_Y - 2} Q ${x + lean * 0.2} ${BASE_Y - height * 0.55} ${topX} ${BASE_Y - height}" fill="none" stroke="${art.stem}" stroke-width="8" stroke-linecap="round"/>`
  const nodes = 4 + stage
  for (let i = 1; i <= nodes; i += 1) {
    const t = i / (nodes + 1)
    const nx = x + lean * t
    const ny = BASE_Y - height * t
    out += `<path d="M${round(nx - 8)} ${round(ny)} L${round(nx + 8)} ${round(ny)}" stroke="${art.leaf[1]}" stroke-width="2.5" stroke-linecap="round"/>`
    if (i > 1) {
      const side = i % 2 ? 1 : -1
      const len = 34 + (i % 3) * 8
      out += smallLeaf(nx, ny - 6, side === 1 ? -35 : -145, len, 9, art.leaf[i % 2], art.leaf[1])
      out += smallLeaf(nx, ny - 18, side === 1 ? 22 : 158, len * 0.8, 8, art.leaf[(i + 1) % 2], art.leaf[1])
    }
  }
  return out
}

function drawBamboo(plant, stage) {
  const { art } = plant
  const h = art.height * [0, 0.3, 0.62, 0.86, 1][stage]
  const count = stage <= 1 ? 1 : stage === 2 ? 2 : 4
  let body = `<ellipse cx="300" cy="541" rx="${round(55 + h * 0.16)}" ry="18" fill="#405D47" opacity=".12"/>`
  for (let i = 0; i < count; i += 1) {
    const x = 300 + (i - (count - 1) / 2) * 30
    body += bambooStalk(x, h * (0.72 + (i % 3) * 0.1), (i - (count - 1) / 2) * 18, art, stage)
  }
  return body
}

function drawPlant(plant, stage) {
  if (stage === 0) return seedStage(plant)
  switch (plant.art.kind) {
    case 'bell': return drawBell(plant, stage)
    case 'cluster': return drawCluster(plant, stage)
    case 'sun': return drawSun(plant, stage)
    case 'rose': return drawRose(plant, stage)
    case 'mint': return drawMint(plant, stage)
    case 'cactus': return drawCactus(plant, stage)
    case 'clover': return drawClover(plant, stage)
    case 'star': return drawStar(plant, stage)
    case 'grass': return drawGrass(plant, stage)
    case 'tomato': return drawTomato(plant, stage)
    case 'spike': return drawSpike(plant, stage)
    case 'daisy': return drawDaisy(plant, stage)
    case 'tulip': return drawTulip(plant, stage)
    case 'orchid': return drawOrchid(plant, stage)
    case 'fern': return drawFern(plant, stage)
    case 'roundleaf': return drawRoundleaf(plant, stage)
    case 'moss': return drawMoss(plant, stage)
    case 'bamboo': return drawBamboo(plant, stage)
    default: return seedStage(plant)
  }
}

function plantSvg(plant, stage) {
  const { art } = plant
  const random = seeded(`${plant.id}-${stage}`)
  let dust = ''
  for (let i = 0; i < 7; i += 1) {
    const x = 120 + random() * 360
    const y = 300 + random() * 210
    dust += `<circle cx="${round(x)}" cy="${round(y)}" r="${round(1 + random() * 2.2)}" fill="${art.petal[0]}" opacity="${round(0.08 + random() * 0.12)}"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="560" viewBox="0 0 600 560">
  <defs>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#294431" flood-opacity=".12"/>
    </filter>
  </defs>
  <g filter="url(#soft)">
    ${drawPlant(plant, stage)}
  </g>
  ${dust}
</svg>`
}

module.exports = {
  plantSvg,
  seeded,
  BASE_Y
}
