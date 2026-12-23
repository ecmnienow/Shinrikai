import type { Pt } from '../../battle/art'
import { bole, ramify, twig } from '../fushimi/leafage'
import { Batch, dab, disc, fill, poly, puff, stroke, tint, type Ink, type Rng } from './draw'
import { FROST } from './layout'

/** Cores de uma copa, do fundo escuro ao topo aceso. */
export type Leaves = [string, string, string, string, string]
type Crown = { n?: number; leaf?: number; dense?: number }

/** Copa de folhosa: massas de trás para a frente, cada uma com a sombra, o corpo, o topo aceso e folhas soltas. */
export const foliage = (r: Rng, [x, y]: Pt, rx: number, ry: number, [deep, dark, mid, light, hot]: Leaves, { n = 16, leaf = 4, dense = 1 }: Crown = {}): Ink[] => {
  const lobes = Array.from({ length: n }, () => {
    const [a, d] = [r(6.28), r() ** 0.5]
    return { u: Math.cos(a) * d * 0.76, v: Math.sin(a) * d * 0.74, k: r(0.24, 0.42) }
  }).sort((a, b) => b.v - a.v)
  const back = new Batch()
  for (let i = 0; i < 7 * n; i++) {
    const [a, d] = [r(6.28), r() ** 0.5 * 0.96]
    back.add(tint(deep, dark, i % 2 ? 0.55 : 0.95), dab(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, leaf * r(1, 2), leaf * 0.6, r(-0.9, 1.1)))
  }
  return [fill(puff(r, x, y + ry * 0.06, rx * 0.93, ry * 0.93, 19), deep), ...back.fills(), ...lobes.flatMap(({ u, v, k }) => {
    const [lx, ly, w, h] = [x + u * rx, y + v * ry, rx * k, Math.min(ry, rx) * k * 0.82]
    const lit = Math.max(0, Math.min(1, 0.62 - v * 0.5 - u * 0.32))
    const leaves = new Batch()
    for (let i = 0; i < 26 * dense; i++) {
      const [a, d] = [r(6.28), r() ** 0.5 * 1.12]
      const [p, q] = [Math.cos(a) * d, Math.sin(a) * d]
      const sun = lit * 0.7 - q * 0.55 - p * 0.3 + r(-0.18, 0.18)
      leaves.add(sun > 0.75 ? hot : sun > 0.4 ? light : sun > 0.05 ? mid : dark, dab(lx + p * w, ly + q * h, leaf * r(0.8, 1.7), leaf * 0.55, r(-0.9, 1.1)))
    }
    return [
      fill(puff(r, lx + w * 0.06, ly + h * 0.12, w, h, 12), deep, 0.75), fill(puff(r, lx, ly, w * 0.94, h * 0.92, 12), tint(dark, mid, lit)),
      fill(puff(r, lx - w * 0.16, ly - h * 0.24, w * 0.64, h * 0.56, 10), tint(mid, light, lit * 0.8), 0.85), ...leaves.fills(),
    ]
  })]
}

/** Folhosa sem folhas: tronco e ramagem até os raminhos, com um fio de geada por cima dos galhos. */
export const bareTree = (base: Pt, len: number, seed: number): Ink[] => {
  const limbs = ramify(base, -90, len, { fork: [3, 3, 3, 3], spread: 86, level: 0.12, ratio: 0.72, wander: 0.3 }, seed)
  const width = (lvl: number) => (len * 0.11) / 1.9 ** lvl
  const thin = limbs.filter((l) => l.lvl > 1)
  return [
    ...[4, 3, 2].map((lvl) => stroke(thin.filter((l) => l.lvl === lvl).map(twig).join(''), ['', '', '#5A4C46', '#6B5C56', '#7F716B'][lvl], Math.max(0.6, width(lvl)))),
    fill(limbs.filter((l) => l.lvl < 2).map((l) => bole(l, width(l.lvl) / 2, width(l.lvl + 1) / 2)).join(''), '#4A3E39'),
    stroke(limbs.filter((l) => l.lvl > 0 && l.lvl < 4).map(twig).join(''), FROST[0], len * 0.008, 0.6),
  ]
}

/** Moita: copa baixa sobre um chão de sombra. */
export const bush = (r: Rng, p: Pt, rx: number, ry: number, leaves: Leaves, crown: Crown): Ink[] =>
  [fill(disc([p[0] + rx * 0.15, p[1] + ry * 0.7], rx, ry * 0.4), '#12261A', 0.4), ...foliage(r, p, rx, ry, leaves, crown)]

// Folha de cinco lobos, em torno do pecíolo, e a miúda, para longe.
const LOBES: Pt[] = [[0, 0.35], [0.62, 0.62], [0.5, 0.18], [1, -0.05], [0.6, -0.32], [0.55, -0.8], [0.2, -0.55], [0, -1.05], [-0.2, -0.55], [-0.55, -0.8], [-0.6, -0.32], [-1, -0.05], [-0.5, 0.18], [-0.62, 0.62]]
const SMALL: Pt[] = [[0, 0.4], [0.6, 0.6], [1, -0.05], [0.5, -0.35], [0, -1.05], [-0.5, -0.35], [-1, -0.05], [-0.6, 0.6]]
export const vineLeaf = (x: number, y: number, z: number, a: number, flat = 0.7) => {
  const [c, k] = [Math.cos(a) * z, Math.sin(a) * z]
  return poly((z > 7 ? LOBES : SMALL).map(([u, v]) => [x + u * c - v * k, y + (u * k + v * c) * flat]))
}
