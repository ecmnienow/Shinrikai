import type { Pt } from '../../battle/art'
import { fix } from '../body/kin'
import { mapPath, lerpTable } from '../parts/proportions'

/*
 * Do crânio de parts/Face.tsx para o do rosto novo, no espaço da cabeça: a testa encurta, os olhos sobem para o meio da
 * cabeça, o queixo recua e a nuca ganha fundo. Serve às peças desenhadas para o antigo; do ombro para baixo e longe da
 * cabeça, nada muda.
 */
const HEIGHTS: Pt[] = [[-60, -46], [8, 21], [57, 58.5], [100, 90], [128, 118], [163, 150], [180, 167.4], [200, 191.8], [226, 226]]
const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** No espaço de 200×240 do rosto. */
function onFace([x, y]: Pt): Pt {
  if (y >= 226) return [x, y]
  const head = 1 - step(70, 170, Math.abs(x - 110))
  const side = step(-10, 30, x) * (1 - step(230, 330, x)) * (1 - step(150, 224, y) * (1 - head))
  const brow = 2.6 * Math.exp(-(((x - 102) / 17) ** 2)) * step(30, 56, y) * (1 - step(66, 88, y))
  const nape = 15 * step(140, 196, x) * (1 - step(215, 300, x)) * (1 - step(90, 180, y))
  return [x + nape, y + (lerpTable(HEIGHTS, y, true) - y) * side + brow]
}
export function toSkull([px, py]: Pt): Pt {
  const [x, y] = onFace([(px - 325.34) / 0.29, (py - 46.51) / 0.29])
  return [fix(325.34 + 0.29 * x), fix(46.51 + 0.29 * y)]
}
export const ontoSkull = (d: string) => mapPath(d, toSkull)
