import type { Pt } from '../../battle/art'
import type { Cloud } from './Clouds'
import { contour, litEdge, relief } from './contour'

/**
 * Nuvem acesa por uma luz só, em poucos caminhos: em cada ponto vale o gomo da frente, tomado como meia esfera, e o quanto
 * ele encara a luz. As curvas de nível desse brilho, sobrepostas e translúcidas, dão a meia-luz do corpo; a borda é o
 * contorno da nuvem inteira do lado da luz, sem parar em cada gomo.
 */
export const relit = ({ puffs, foot, top, x0, x1 }: Cloud, light: Pt, steps = 9) => {
  const box: [number, number, number, number, number] = [x0 - 14, top - 14, x1 + 14, foot + 34, 4]
  const inside = relief(...box, (x, y) => puffs.reduce((best, p) => Math.max(best, 1 - Math.hypot((x - p.x) / 1.16, (y - p.y) / 0.86) / p.r), -1))
  const bright = relief(...box, (x, y) => {
    for (let k = puffs.length - 1; k >= 0; k--) {
      const p = puffs[k]
      const [nx, ny] = [(x - p.x) / (p.r * 1.16), (y - p.y) / (p.r * 0.86)]
      const flat = nx * nx + ny * ny
      if (flat > 1 || p.level === 0) continue
      const [lx, ly] = [light[0] - x, light[1] - y]
      const l = Math.hypot(lx, ly) || 1
      return Math.max(0, (nx * lx + ny * ly) / l) * 0.72 + Math.sqrt(1 - flat) * 0.28 + 0.3 * ((foot - y) / (foot - top) - 0.5)
    }
    return -0.2
  })
  return {
    body: contour(inside, 0),
    tones: Array.from({ length: steps }, (_, k) => contour(bright, 0.12 + (k / steps) * 0.72, 5)),
    edge: litEdge(inside, 0, light),
  }
}
