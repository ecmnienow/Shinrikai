import { noise } from '../../../battle/art'
import { fissure, groove, type Pen, type Pt } from '../brush'
import { brink, bundle, terrace } from './flowstone'
import { once, sculpt, type Knot, type Skin } from './relief'

/*
 * O chão que ele pisa: a poça rasa com o ninho de pérolas de caverna, cascalho caído do teto, rachas do peso dele, película de
 * água e, no fundo, estalagmites baixas. Coordenadas da camada do chão, que corre com o passo.
 */
const GROUND: Skin = { ramp: ['#0c0e0c', '#171813', '#25241c', '#363327', '#494433', '#605943'], rings: [5, 0.5], wet: 0.16, rim: 0.16, rough: 0.2 }
const DISTANT: Skin = { ramp: ['#0b1010', '#111716', '#1a1f1b', '#262822', '#343429'], rings: [6, 1], rim: 0.2 }
const PEARL: Skin = { ramp: ['#191a15', '#29281f', '#3a372a', '#4b4636', '#5e5743'], wet: 0.3, rim: 0.2, rough: 0.16 }

/** A poça de cá: meio, linha da água e meios eixos do espelho. Nela cai a gota de drops.ts. */
const POND = [446, 727, 84, 13] as const
/** Pérolas de caverna: poucas e desiguais, da cor da pedra e com água pela metade; muitas, claras e juntas leem como ovos. */
const PEARLS: [x: number, y: number, r: number][] = [[470, 733, 3], [483, 730.6, 4.6], [492.5, 734, 2.4], [505, 729.6, 2]]
/** Cascalho em montes: meio, quantas pedras, quanto se espalha e o tamanho da maior. */
const RUBBLE: [x: number, y: number, count: number, spread: Pt, size: number][] = [
  [226, 640, 9, [30, 6], 4.6], [352, 664, 11, [34, 7], 5.6], [418, 607, 7, [26, 5], 3.6], [596, 642, 10, [34, 7], 4.8], [662, 716, 12, [40, 9], 7.4], [782, 662, 9, [28, 6], 5.2], [842, 606, 8, [30, 5], 3.8], [905, 741, 10, [34, 8], 8], [560, 748, 7, [26, 5], 7], [306, 744, 9, [30, 7], 7.4],
]
/** Estalagmites baixas ao fundo: eixo, do topo ao pé. */
const STUMPS: Knot[][] = [
  [[351, 511, 0.5], [352, 518, 4], [352, 532, 9], [350, 552, 17]], [[379, 530, 0.5], [380, 536, 3.6], [380, 556, 11]], [[330, 540, 0.5], [330, 545, 3], [329, 558, 8]],
  [[883, 516, 0.5], [884, 523, 4], [886, 538, 9], [888, 560, 18]], [[914, 536, 0.5], [914, 542, 3.6], [913, 562, 11]], [[858, 546, 0.5], [858, 551, 3], [857, 563, 8]],
]
/** Rachas: por onde passam e a largura no começo. */
const CRACKS: [width: number, ...path: Pt[]][] = [
  [2.6, [262, 604], [286, 611], [302, 624], [334, 629], [350, 641], [392, 646]],
  [1.7, [302, 624], [296, 636], [306, 648], [298, 660]],
  [2.8, [716, 626], [688, 634], [664, 633], [640, 645], [610, 648], [582, 659]],
  [1.8, [664, 633], [672, 645], [664, 656], [676, 668]],
  [2.2, [486, 586], [512, 592], [530, 602], [566, 604], [588, 612]],
  [1.4, [530, 602], [526, 612], [538, 621]],
  [2.4, [902, 632], [872, 630], [850, 640], [812, 641], [790, 650]],
  [1.6, [850, 640], [856, 651], [846, 660]],
  [3, [604, 734], [640, 738], [668, 732], [716, 742], [752, 739], [800, 750]],
  [1.8, [716, 742], [722, 750], [742, 756]],
]
/** Água que não chega a ser poça: meio, meios eixos e o quanto brilha. */
const FILMS: [x: number, y: number, rx: number, ry: number, bright: number][] = [[560, 574, 58, 3.4, 0.7], [742, 598, 46, 3, 0.8], [288, 584, 40, 2.8, 0.7], [826, 684, 34, 3.2, 1], [630, 690, 30, 2.6, 0.9]]

const pebbles = RUBBLE.flatMap(([x, y, count, [dx, dy], size], n) => Array.from({ length: count }, (_, i) => {
  const [a, far] = [noise(i * 5 + n * 31) * 6.3, Math.sqrt(noise(i * 9 + n * 17))]
  const r = size * (0.28 + 0.72 * noise(i * 13 + n) ** 2)
  return { x: x + Math.cos(a) * far * dx, y: y + Math.sin(a) * far * dy, r, wide: 1.1 + 0.6 * noise(i + n * 7) }
})).sort((a, b) => a.y - b.y)

const relief = once(() => sculpt([170, 500, 860, 260], GROUND, (chisel) => {
  terrace(chisel, POND, 1, 11)
  pebbles.forEach(({ x, y, r, wide }, i) => {
    chisel.block([x, y], r * wide * 1.2, r * 0.86, r * 0.9, i * 0.1, i * 7)
    if (r > 4) chisel.block([x - r * 0.2, y - r * 0.2], r * wide * 0.7, r * 0.42, r * 0.4, i * 0.1 + r * 0.8, i * 7 + 3)
  })
}))
const stumps = once(() => {
  const made = sculpt([310, 498, 620, 70], DISTANT, (chisel) => STUMPS.forEach((knots, i) => {
    chisel.turn(knots, { seed: i * 7, sway: 0.4, base: 4 })
    bundle(chisel, knots.map(([x, y, r], n): Knot => [x, y + 4, n ? r * 1.1 : 1]), 3, i * 5, 0.3)
  }))
  // O pé se perde no chão, sem corte.
  const pen = made.image.getContext('2d')!
  const sink = pen.createLinearGradient(0, 42, 0, 60)
  sink.addColorStop(0, 'rgba(0,0,0,0)')
  sink.addColorStop(1, '#000')
  pen.globalCompositeOperation = 'destination-out'
  pen.fillStyle = sink
  pen.fillRect(0, 42, 620, 30)
  return made
})
const nest = once(() => {
  const made = sculpt([460, 720, 52, 24], PEARL, ({ dome }) => PEARLS.forEach(([x, y, r]) => dome([x, y], r, r * 0.94, r * 1.1)))
  // Da linha d'água para baixo não se vê.
  const pen = made.image.getContext('2d')!
  PEARLS.forEach(([x, y, r]) => pen.clearRect(x - r - 461, y - 720 + r * 0.2, r * 2 + 2, r))
  return made
})

function films(pen: Pen) {
  for (const [x, y, rx, ry, bright] of FILMS) {
    const shine = pen.createLinearGradient(x - rx, 0, x + rx, 0)
    shine.addColorStop(0, 'rgba(96,130,124,0)')
    shine.addColorStop(0.4, `rgba(104,138,130,${0.26 * bright})`)
    shine.addColorStop(0.62, `rgba(150,178,164,${0.3 * bright})`)
    shine.addColorStop(1, 'rgba(96,130,124,0)')
    for (const [grow, color] of [[1.1, 'rgba(8,11,10,.2)'], [1, shine]] as const) {
      pen.fillStyle = color
      pen.beginPath()
      for (let i = 0; i < 26; i++) pen.lineTo(...brink([x, y, rx * grow, ry * grow], (i / 26) * Math.PI * 2))
      pen.fill()
    }
  }
}
/** O espelho da poça: escuro, com as pontas do teto de cabeça para baixo e a claridade fria do lado dos cristais. */
function mirror(pen: Pen) {
  const [x, y, half, deep] = POND
  pen.save()
  pen.beginPath()
  for (let i = 0; i < 60; i++) pen.lineTo(...brink([x, y, half - 3, deep - 1.6], (i / 60) * Math.PI * 2))
  pen.clip()
  const depth = pen.createLinearGradient(x - half, y - deep, x + half * 0.7, y + deep)
  depth.addColorStop(0, '#0a1011')
  depth.addColorStop(0.5, '#13201f')
  depth.addColorStop(1, '#35524e')
  pen.fillStyle = depth
  pen.fillRect(x - half * 1.3, y - deep * 1.3, half * 2.6, deep * 2.6)
  pen.fillStyle = 'rgba(5,9,10,.36)'
  for (const [at, wide, long] of [[-62, 13, 15], [-43, 8, 9], [-22, 15, 20], [-4, 7, 10], [16, 12, 16], [40, 9, 11], [60, 14, 17]]) {
    pen.fill(fissure([[x + at, y - deep * 1.2], [x + at + 0.6, y - deep * 1.2 + long * 0.5], [x + at, y - deep * 1.2 + long]], wide * 0.8, 0))
    pen.fill(fissure([[x + at + 3, y - deep * 1.2], [x + at + 4, y - deep * 1.2 + long * 0.7]], wide * 1.4, 0))
  }
  // Fundo raso, que se vê perto da borda de cá.
  const shallow = pen.createLinearGradient(0, y + deep * 0.1, 0, y + deep)
  shallow.addColorStop(0, 'rgba(120,124,98,0)')
  shallow.addColorStop(1, 'rgba(128,130,102,.42)')
  pen.fillStyle = shallow
  pen.fillRect(x - half * 1.3, y, half * 2.6, deep * 1.3)
  // O reflexo de cada uma, curto e escuro, encostado na linha d'água.
  pen.fillStyle = 'rgba(9,14,13,.5)'
  PEARLS.forEach(([a, b, r]) => {
    pen.beginPath()
    pen.ellipse(a, b + r * 0.2, r * 0.96, r * 0.5, 0, 0, Math.PI)
    pen.fill()
  })
  const { image, box } = nest()
  pen.drawImage(image, ...box)
  pen.fillStyle = 'rgba(170,206,194,.30)'
  for (const [at, down, long, width] of [[-34, 4.6, 28, 0.8], [-6, 7.4, 17, 0.6], [22, -3.4, 21, 0.6], [56, 6, 14, 0.7]]) {
    pen.beginPath()
    pen.ellipse(x + at, y + down, long, width, 0, 0, 7)
    pen.fill()
  }
  pen.restore()
}

export function floor(pen: Pen) {
  films(pen)
  for (const [width, ...path] of CRACKS) groove(pen, path, width, 'rgba(10,11,9,.84)', 'rgba(184,170,128,.30)')
  const back = stumps()
  pen.drawImage(back.image, ...back.box)
  pen.fillStyle = 'rgba(6,8,7,.46)'
  for (const { x, y, r, wide } of pebbles) {
    pen.beginPath()
    pen.ellipse(x + r * 0.5, y + r * 0.5, r * wide * 1.1, r * 0.42, 0, 0, 7)
    pen.fill()
  }
  const { image, box } = relief()
  pen.drawImage(image, ...box)
  mirror(pen)
}
