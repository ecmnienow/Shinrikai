import type { Pen, Stroke } from '../brush'
import type { Layer } from '../layers'
import { bats } from './bats'
import { drops } from './drops'
import { floor } from './floor'
import { flowstone } from './flowstone'
import { fangs } from './frame'
import { gems } from './gems'
import { mist, motes, sparks, trickles } from './light'
import { pillar } from './pillar'
import { sprouts } from './sprout'
import { strata } from './strata'

/** O que a caverna sente a cada quadro: quanto ele andou, o abalo e a brecha (0 a 1) e há quantos segundos foi o último abalo forte. */
export interface Air { t: number; dist: number; rumble: number; startled: number; open: number }

/** Pintado uma vez por cima de cada camada: on só cai no que já está desenhado; over, em qualquer lugar da folha, um passo de cada vez. */
export const ETCHED: Partial<Record<Layer, { on?: Stroke; over?: Stroke[] }>> = {
  far: { on: strata },
  columns: { on: pillar, over: flowstone },
  floor: { over: [floor] },
  gems: { over: [gems] },
  near: { on: fangs },
}
/** Por quadro, atrás do dragão, depois das camadas. */
export function behind(pen: Pen, air: Air) {
  mist(pen, air, false)
  drops(pen, air, false)
  bats(pen, air)
  sparks(pen, air)
  sprouts(pen, air)
  motes(pen, air, false)
  trickles(pen, air, false)
}
/** Por quadro, na frente do dragão, antes da moldura escura. */
export function before(pen: Pen, air: Air) {
  drops(pen, air, true)
  trickles(pen, air, true)
  motes(pen, air, true)
  mist(pen, air, true)
}
