import type { DragonEvent } from '../../monsters/Dragon'
import { ProcessionHill, Ranges } from './HillsRanges'
import { Procession } from './Procession'
import { Village } from './Village'

/** Montes ao longe, o morro do cortejo das raposas e a vila de colmo aos pés dele. */
export function Hills({ s, event }: { s: number; event: DragonEvent | null }) {
  return (
    <g>
      <Ranges s={s} />
      <ProcessionHill s={s} />
      <Procession s={s} event={event} />
      <Village s={s} />
    </g>
  )
}
