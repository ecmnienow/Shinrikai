import type { Detail } from '.'
import { farHorn, nearHorn } from './horns'
import { gullet, lowerMouth, upperMouth } from './mouth'
import { skull } from './skull'

/** Crânio, mandíbula, garganta e chifres. */
export const HEAD: Record<string, Detail> = {
  skull: {
    on: (pen) => {
      skull(pen)
      upperMouth(pen)
    },
  },
  jaw: { on: lowerMouth },
  throat: { on: gullet },
  hornN: { on: nearHorn },
  hornF: { on: farHorn },
}
