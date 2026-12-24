import { noise } from '../../../battle/art'
import { fissure, groove, type Pen, type Pt } from '../brush'
import { once, sculpt, type Skin } from './relief'

/*
 * A coluna grande que já estava na caverna: os anéis de cada cheia, a água que ainda desce por ela e o coral de
 * caverna que brota onde respinga. Coordenadas da camada das colunas.
 */
/** Borda esquerda e direita dela, de 50 em 50, a partir do teto. */
const LEFT = [222, 222, 222, 225, 228, 229, 227, 226, 226, 223, 222, 220]
const RIGHT = [312, 309, 305, 304, 291, 291, 297, 297, 296, 299, 300, 304]
const edge = (side: number[], y: number) => {
  const k = Math.max(0, Math.min(side.length - 2, Math.floor(y / 50)))
  return side[k] + (side[k + 1] - side[k]) * (y / 50 - k)
}
/** Anéis: a altura, de onde a onde eles aparecem na largura (0 a 1) e a fundura. */
const RINGS: [y: number, from: number, to: number, depth: number][] = [
  [28, 0.3, 0.92, 1.3], [47, 0.05, 0.5, 1], [71, 0.44, 0.98, 1.6], [104, 0.4, 0.86, 1.1], [122, 0.02, 0.24, 1.2], [148, 0.46, 0.96, 1.7], [163, 0.52, 0.9, 1], [191, 0.12, 0.4, 1.2], [209, 0.5, 0.97, 1.5],
  [237, 0.55, 0.92, 1], [262, 0.08, 0.72, 1.7], [281, 0.3, 0.8, 1], [316, 0.04, 0.78, 1.8], [331, 0.26, 0.6, 1], [358, 0.1, 0.7, 1.4], [383, 0.34, 0.86, 1.1], [417, 0.05, 0.6, 1.7], [434, 0.2, 0.55, 1], [467, 0.1, 0.8, 1.6], [489, 0.4, 0.95, 1.2], [507, 0.04, 0.6, 1.6], [528, 0.3, 0.96, 1.4],
]
/** Fios de água nas nervuras acesas. */
const SHEEN: [x: number, y: number, long: number, width: number][] = [
  [238, 6, 92, 2.4], [254, 58, 66, 2.8], [285, 120, 62, 3.4], [297, 26, 54, 2.2], [246, 206, 88, 2.4], [262, 286, 70, 3.4], [271, 352, 40, 2], [258, 392, 96, 3], [283, 404, 70, 2], [240, 508, 34, 3.2], [276, 512, 36, 2.6], [277, 212, 50, 2.6],
]
/** Coral de caverna: moitas de botões onde a gota respinga. */
const CORAL: [x: number, y: number, count: number, spread: number][] = [[231, 296, 12, 13], [293, 330, 9, 10], [229, 432, 14, 14], [298, 446, 10, 11], [284, 238, 7, 8]]
const BUDS: Skin = { ramp: ['#141713', '#26281f', '#3a392b', '#524e3a', '#6b644b', '#857b5c'], wet: 0.3, rough: 0.1 }
const buds = once(() => sculpt([210, 220, 110, 250], BUDS, ({ dome }) => {
  for (const [x, y, count, spread] of CORAL) {
    for (let i = 0; i < count; i++) {
      const [a, far] = [noise(i * 3 + y) * 6.3, spread * Math.sqrt(noise(i * 7 + x))]
      const size = 1.5 + 2.6 * noise(i * 11 + x)
      dome([x + Math.cos(a) * far * 0.55, y + Math.sin(a) * far], size, size * 0.92, size, 1 + i * 0.2)
    }
  }
}))

export function pillar(pen: Pen) {
  for (const [y, from, to, depth] of RINGS) {
    const [left, right] = [edge(LEFT, y), edge(RIGHT, y)]
    const ring = (a: number, b: number) => Array.from({ length: 7 }, (_, i): Pt => {
      const k = a + ((b - a) * i) / 6
      return [left + (right - left) * k, y + 9 * (1 - (k * 2 - 1) ** 2) + 1.6 * (noise(i + y) - 0.5)]
    })
    // Cada anel some para os dois lados.
    const middle = (from + to) / 2
    for (const end of [from, to]) groove(pen, ring(middle, end), depth * 1.5, 'rgba(8,11,9,.7)', 'rgba(206,196,154,.30)')
  }
  const { image, box } = buds()
  pen.drawImage(image, ...box)
  pen.globalCompositeOperation = 'lighter'
  for (const [x, y, long, width] of SHEEN) {
    const run = pen.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(96,120,108,0)')
    run.addColorStop(0.3, 'rgba(110,134,120,.20)')
    run.addColorStop(1, 'rgba(96,126,116,.06)')
    pen.fillStyle = run
    for (const wide of [width * 2.4, width]) pen.fill(fissure([[x, y], [x + 1.6, y + long * 0.26], [x + 0.4, y + long * 0.55], [x + 2.2, y + long]], wide))
  }
}
