import { noise } from '../../../battle/art'
import { fissure, type Pen, type Pt } from '../brush'
import { glow } from '../sheet'

/*
 * O que se vê dentro e em volta dos cristais: os fantasmas (a ponta que cada um tinha quando era menor), as estrias de través,
 * véus de bolhas, a aresta que acende e a drusa miúda que forra o pé. Coordenadas da camada gems.
 */
/** Cada prisma: ponta, os ombros (esquerda, aresta do meio, direita), a base e, dos ombros à base (0 a 1), os fantasmas, o véu e até onde nada o encobre. */
interface Prism { tip: Pt; left: Pt; ridge: Pt; right: Pt; from: Pt; to: Pt; ghosts: number[]; veil: number; seen: number }
const PRISMS: Prism[] = [
  { tip: [1080.3, 449.1], left: [1073.2, 484.7], ridge: [1085.5, 477.8], right: [1096.7, 486.9], from: [1077, 610], to: [1101, 600], ghosts: [0.15, 0.33], veil: 0.4, seen: 0.46 },
  { tip: [1039.6, 509.1], left: [1037, 525.7], ridge: [1046.2, 524.9], right: [1056.8, 528.3], from: [1060.4, 608.4], to: [1076, 590], ghosts: [0.2, 0.42], veil: 0.55, seen: 0.7 },
  { tip: [1144.3, 497.8], left: [1124.8, 527.6], ridge: [1138, 523], right: [1148.4, 523.6], from: [1103, 600], to: [1126, 608], ghosts: [0.16, 0.36], veil: 0.36, seen: 0.6 },
  { tip: [1173.9, 542.1], left: [1159.7, 551.7], ridge: [1168, 557.9], right: [1174.3, 559.3], from: [1126, 602], to: [1137, 607], ghosts: [0.24], veil: 0.5, seen: 1 },
  { tip: [1020.1, 555.2], left: [1022, 569.6], ridge: [1029.7, 565.9], right: [1034.5, 562.7], from: [1053.8, 611], to: [1063.6, 604], ghosts: [0.26], veil: 0.3, seen: 1 },
  { tip: [1078.9, 544.6], left: [1076, 560.6], ridge: [1085, 562.7], right: [1091.6, 565.9], from: [1081.4, 610.6], to: [1095.6, 608.4], ghosts: [0.26], veil: 0.6, seen: 1 },
  { tip: [1130.1, 557.1], left: [1113.9, 570.8], ridge: [1125.1, 577.9], right: [1130.7, 577.9], from: [1109.5, 615], to: [1119, 615], ghosts: [0.3], veil: 0.4, seen: 0.86 },
  { tip: [1107, 580.1], left: [1099.2, 594.9], ridge: [1106.6, 593], right: [1112.4, 591.6], from: [1096, 616], to: [1109, 617], ghosts: [0.34], veil: 0.5, seen: 1 },
]
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const shape = (pen: Pen, points: Pt[]) => {
  pen.beginPath()
  points.forEach((p) => pen.lineTo(...p))
}

function prism(pen: Pen, { tip, left, ridge, right, from, to, ghosts, veil, seen }: Prism, n: number) {
  const foot = mix(from, to, 0.52)
  const [ax, ay] = [foot[0] - ridge[0], foot[1] - ridge[1]]
  const wide = Math.hypot(right[0] - left[0], right[1] - left[1])
  pen.save()
  shape(pen, [left, tip, right, mix(right, to, seen), mix(left, from, seen)])
  pen.clip()
  // Estrias: degraus finos de través, só numa das faces.
  pen.lineWidth = 0.35
  for (let v = 0.06; v < 0.8; v += 0.02 + 0.09 * noise(v * 90 + n)) {
    pen.strokeStyle = `rgba(206,244,236,${0.05 + 0.13 * noise(v * 70 + n)})`
    shape(pen, [mix(left, from, v), mix(ridge, foot, v + 0.004)])
    pen.stroke()
  }
  for (const v of ghosts) {
    const [a, b, c]: Pt[] = [mix(left, from, v), mix(ridge, foot, v), mix(right, to, v)]
    const top: Pt = [tip[0] + ax * v, tip[1] + ay * v]
    pen.fillStyle = 'rgba(196,246,234,.13)'
    shape(pen, [a, top, b])
    pen.fill()
    pen.fillStyle = 'rgba(6,52,60,.22)'
    shape(pen, [b, top, c])
    pen.fill()
    pen.strokeStyle = 'rgba(204,246,236,.2)'
    pen.lineWidth = 0.6
    shape(pen, [a, b, c])
    pen.stroke()
  }
  // Véu: fratura curada, cheia de bolhas, atravessada no prisma.
  const [vx, vy] = mix(mix(left, from, veil), mix(right, to, veil + 0.1), 0.5)
  for (let i = 0; i < 26; i++) {
    const k = noise(i * 3 + n) * 2 - 1
    pen.fillStyle = `rgba(224,252,246,${0.16 + 0.34 * noise(i * 7 + n)})`
    pen.beginPath()
    pen.arc(vx + k * wide * 0.5, vy + k * wide * 0.32 + (noise(i * 5 + n) - 0.5) * wide * 0.34, 0.25 + 0.55 * noise(i + n) ** 2, 0, 7)
    pen.fill()
  }
  // Luz que entra pela base e sobe pelo miolo.
  pen.globalCompositeOperation = 'lighter'
  const core = pen.createLinearGradient(...foot, ...ridge)
  core.addColorStop(0, 'rgba(90,180,172,.20)')
  core.addColorStop(0.5, 'rgba(50,130,130,.09)')
  core.addColorStop(1, 'rgba(40,110,120,0)')
  pen.fillStyle = core
  shape(pen, [mix(ridge, left, 0.4), mix(ridge, right, 0.3), mix(foot, to, 0.6), mix(foot, from, 0.6)])
  pen.fill()
  pen.restore()
  // A aresta acende na quina e se apaga descendo.
  pen.globalCompositeOperation = 'lighter'
  pen.fillStyle = 'rgba(180,240,230,.34)'
  for (const [a, b, w] of [[ridge, mix(ridge, foot, Math.min(0.5, seen)), 1], [right, mix(right, to, 0.36), 0.8], [left, mix(left, from, 0.24), 0.6]] as [Pt, Pt, number][]) pen.fill(fissure([a, mix(a, b, 0.5), b], w, 0))
  pen.globalCompositeOperation = 'source-over'
}
const POOL = glow(128, [[0, 'rgba(60,150,148,.30)'], [0.5, 'rgba(46,126,130,.16)'], [1, 'rgba(30,90,100,0)']])

/** Drusa: cristais miúdos em leque, os do fundo antes. Pé, comprimento, inclinação em graus e largura. */
const DRUSE: [x: number, y: number, long: number, lean: number, wide: number][] = [
  [1041, 612, 17, -38, 5.4], [1047, 613, 23, -24, 6.4], [1069, 612, 19, -8, 5.6], [1101, 616, 15, 5, 5], [1131, 615, 21, 20, 6.4], [1139, 617, 16, 38, 5.2],
  [1035, 615, 11, -50, 4.4], [1052, 617, 15, -14, 5.6], [1058, 618, 11, 6, 5], [1064, 619, 16, -22, 5.6], [1074, 619, 13, 4, 5], [1081, 618, 17, -10, 5.8], [1088, 619, 12, 12, 4.8], [1095, 620, 15, -16, 5.4], [1103, 621, 10, 2, 4.6],
  [1111, 620, 14, 14, 5.2], [1118, 621, 17, -6, 5.6], [1125, 621, 12, 22, 5], [1133, 621, 9, 40, 4], [1046, 619, 8, -32, 4], [1070, 623, 8, -4, 4.2], [1085, 623, 9, 10, 4.4], [1108, 624, 8, -12, 4], [1121, 624, 8, 16, 4],
]
function druse(pen: Pen) {
  for (const [x, y, long, lean, wide] of DRUSE) {
    pen.save()
    pen.translate(x, y)
    pen.rotate((lean * Math.PI) / 180)
    const body = pen.createLinearGradient(0, 0, 0, -long)
    body.addColorStop(0, '#8fd8cc')
    body.addColorStop(0.55, '#3f8f8f')
    body.addColorStop(1, '#2b6c70')
    const [half, neck] = [wide / 2, -long * 0.74]
    pen.fillStyle = body
    shape(pen, [[-half, 0], [-half * 0.9, neck], [half * 0.1, -long], [half * 0.86, neck * 0.94], [half, 0]])
    pen.fill()
    pen.fillStyle = 'rgba(8,48,54,.44)'
    shape(pen, [[-half, 0], [-half * 0.9, neck], [half * 0.1, -long], [-half * 0.2, neck * 0.9], [-half * 0.24, 0]])
    pen.fill()
    pen.strokeStyle = 'rgba(208,250,240,.7)'
    pen.lineWidth = 0.4
    shape(pen, [[-half * 0.24, 0], [-half * 0.2, neck * 0.9], [half * 0.1, -long], [half * 0.86, neck * 0.94], [-half * 0.2, neck * 0.9]])
    pen.stroke()
    pen.restore()
  }
}

export function gems(pen: Pen) {
  PRISMS.forEach((one, n) => prism(pen, one, n))
  druse(pen)
  pen.globalCompositeOperation = 'lighter'
  pen.drawImage(POOL, 990, 596, 200, 46)
  pen.globalCompositeOperation = 'source-over'
}
