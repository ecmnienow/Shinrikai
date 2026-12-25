import type { Pt } from '../../battle/art'
import { lerp, ramp } from '../body/kin'
import { lerpTable } from '../parts/proportions'

/*
 * Assenta sob o rosto dela (HONE_FACE) o crânio de medidas reais projetado no espaço de 200×240: a órbita cai no olho, a linha dos dentes na
 * boca e a borda da mandíbula corre por dentro da pele.
 */
/** Alturas na frente do rosto e no lado de cá, onde a mandíbula sobe para a orelha. */
const FRONT: Pt[] = [[33.5, 41], [57, 58.5], [100, 92], [127, 118], [143, 134.5], [156.7, 153], [168, 164.5], [174.5, 170.3], [183, 177.5], [202, 192.5]]
const SIDE: Pt[] = [[33.5, 41], [57, 58.5], [100, 92], [127, 117], [138.5, 126.5], [146.5, 133], [167, 149], [177, 157], [184, 163.5], [202, 181]]
/** Quanto o lado de lá se encolhe em cada altura: a maçã um pouco, o queixo quase todo. */
const FAR: Pt[] = [[60, 0.06], [95, 0.06], [120, 0.2], [145, 0.2], [170, 0.28], [180, 0.45], [188, 0.6], [195, 0.8], [201, 0.95]]

export function seat([x, y]: Pt): Pt {
  const mouth = 2.6 * ramp(y, 150, 168) * (1 - ramp(y, 184, 196)) * (1 - ramp(x, 92, 125))
  const nape = 15 * ramp(x, 140, 196) * (1 - ramp(y, 90, 180))
  const squeezed = x < 84 ? 84 - (84 - x) * (1 - lerpTable(FAR, y, false)) : x
  return [squeezed - mouth + nape, lerp(lerpTable(FRONT, y, true), lerpTable(SIDE, y, true), ramp(x, 104, 150))]
}
