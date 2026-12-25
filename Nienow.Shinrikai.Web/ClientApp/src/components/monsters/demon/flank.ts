import type { Pt } from '../../battle/art'
import { mixPt } from '../body/kin'
import { shape, stroke, type Tone } from './detail/pen'

type Layer = { tone: Tone | 'ink' | 'scale' | 'plate' | 'lava'; d: string; out?: number }
/**
 * Escamas em V, encaixadas uma na outra da axila ao quadril, onde a fila da coxa continua: o bico de cima, a borda de trás e a ponta
 * dela, o vão em que entra a de baixo, a ponta da frente e a borda da frente de volta ao bico.
 */
const CHAIN: Pt[][] = [
  [[244, 230], [264, 231], [279, 243], [286, 258], [272, 251], [257, 250], [253, 261], [247, 271], [237, 260], [235, 243]],
  [[257, 256], [276, 257], [291, 269], [297, 285], [284, 278], [270, 276], [266, 289], [260, 301], [248, 288], [247, 270]],
  [[270, 282], [286, 283], [299, 293], [306, 309], [295, 304], [283, 302], [280, 313], [274, 324], [263, 312], [261, 296]],
  [[283, 307.5], [294, 308], [304, 315], [310, 326], [302, 322.5], [293, 321], [290, 328], [286, 334], [277, 327], [276, 316]],
]
/** Placas das costas, com a ponta fora da silhueta: raiz, ombro, varrida e ponta; e de volta por baixo. */
const FINS: Pt[][] = [
  [[295, 214], [303, 209.5], [324, 214], [333, 225], [318, 226], [305, 228], [297, 223]],
  [[288, 238], [298, 231], [326, 238], [338, 254], [322, 255], [305, 258.5], [291, 252]],
  [[300, 263.5], [306, 260], [322, 262.5], [331, 268], [320, 269.5], [308, 271], [301, 269]],
  [[295, 278], [304, 272.5], [322, 279], [328.5, 296.5], [318, 295.5], [308, 296.5], [298, 290]],
  [[305, 303], [311, 299], [320, 303], [325, 313.5], [317, 312], [311, 313.5], [306, 310]],
]
/** Espinhos só de preto, como os da coxa, com uma lasca acesa: um miúdo entre as placas e o do quadril. O contorno e a lasca. */
const THORNS: Pt[][][] = [
  [[[304, 270], [315, 271], [325, 274], [331, 280], [323, 280.5], [314, 283], [304, 280]], [[313, 273], [319, 273], [326, 277.5], [318, 276.5]]],
  [[[302, 312], [312, 311.5], [325, 318], [331, 330], [320, 329], [310, 334], [302, 328]], [[304, 316.5], [312, 316], [326, 326.5], [313, 322]]],
]

const FIN = [0, 1, 3, 6]
const V = [0, 3, 5, 7]
const EVERY = [0, 1, 2, 3]
/** O contorno alargado: o vão preto em volta da placa. */
function grown(points: Pt[], by: number): Pt[] {
  const [cx, cy] = [0, 1].map((c) => points.reduce((sum, p) => sum + p[c], 0) / points.length)
  return points.map(([x, y]) => {
    const k = by / Math.hypot(x - cx, y - cy)
    return [x + (x - cx) * k, y + (y - cy) * k]
  })
}
/**
 * O motor decide pelo primeiro laço se a camada está à vista, para onde olha e de onde cresce: um losango no mesmo ponto em todas. Nos
 * detalhes, que não o cobrem, o avesso o anula.
 */
function seated([x, y]: Pt) {
  const mark: Pt[] = [[x - 2, y], [x, y - 2], [x + 2, y], [x, y + 2]]
  const seen = shape(mark, EVERY)
  return [seen, seen + shape(mark.reverse(), EVERY)]
}
const thin = () => 1.1
function scale(plate: Pt[]): Layer[] {
  const [apex, back, bend, rear, hem, notch, inner, front, heel, brow] = plate
  const [seen, unseen] = seated(mixPt(apex, notch, 0.6))
  const within = (p: Pt, u: number, by: number) => mixPt(p, mixPt(apex, notch, u), by)
  return [
    { tone: 'ink', d: seen + shape(grown(plate, 3), V) },
    { tone: 'scale', d: seen + shape(plate, V) },
    { tone: 'groove', d: unseen + stroke([rear, within(hem, 1, 0.1), notch], 1.9) + stroke([notch, within(inner, 1, 0.1), front], 1.9) + stroke([apex, mixPt(apex, notch, 0.5), notch], thin) + stroke([within(back, 0.3, 0.3), within(bend, 0.7, 0.34), within(rear, 1, 0.3)], thin) + stroke([within(brow, 0.3, 0.4), within(heel, 0.8, 0.4), within(front, 1, 0.3)], thin) },
    { tone: 'edge', d: unseen + stroke([within(apex, 1, 0.05), within(back, 0.3, 0.08), within(bend, 0.7, 0.08)], 2) + stroke([within(heel, 0.8, 0.1), within(brow, 0.3, 0.1), within(apex, 1, 0.05)], 2) },
  ]
}
function fin(plate: Pt[]): Layer[] {
  const [root, shoulder, sweep, tip, hollow, belly, heel] = plate
  const middle = mixPt(shoulder, belly, 0.5)
  // Rente à beirada das costas: antes disso, o espinho se dobraria por cima do corpo.
  const [seen, unseen] = seated(mixPt(middle, tip, (350 - 0.16 * middle[1] - middle[0]) / (tip[0] - middle[0])))
  const along = (u: number) => [mixPt(root, heel, u), mixPt(shoulder, belly, u), mixPt(sweep, hollow, u)]
  return [
    { tone: 'ink', d: seen + shape(grown(plate, 3), FIN) },
    { tone: 'scale', d: seen + shape(plate, FIN) },
    { tone: 'groove', d: unseen + stroke([...along(0.94), mixPt(hollow, tip, 0.8)], 1.9) + stroke([...along(0.5), mixPt(along(0.5)[2], tip, 0.4)], thin) },
    { tone: 'edge', d: unseen + stroke([...along(0.08).slice(1), tip], 3) },
  ]
}
const thorn = ([spike, shard]: Pt[][]): Layer[] => {
  const [seen, unseen] = seated([294, spike[6][1]])
  return [{ tone: 'ink', d: seen + shape(spike, FIN) }, { tone: 'scale', d: unseen + shape(shard, EVERY) }]
}
/**
 * Placas do flanco e das costas, como se veem com o tronco de lado: x cresce para as costas e y para baixo (torso.ts, flank). Na ordem
 * de pintura, do fundo para a frente: cada placa cobre a raiz da de baixo, e o flanco, a das costas.
 */
export const FLANK: Layer[] = [...THORNS.map(thorn).reverse(), ...FINS.map(fin).reverse(), ...CHAIN.map(scale).reverse()].flat()
