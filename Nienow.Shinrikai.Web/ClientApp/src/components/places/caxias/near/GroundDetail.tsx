import { memo } from 'react'
import { useDef } from '../../../battle/art'
import { Inks } from '../Inks'
import type { Season } from '../layout'
import { meadow } from './meadow'
import { JOINT, paving } from './paving'

/** Gramado e rua de perto, por cima dos de Terra.tsx; ao longe, a junta clareia até a cor da rua de lá. */
export const GroundDetail = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={id('cx-near-joint')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#77706A" />
          <stop offset="0.45" stopColor={JOINT[s]} />
        </linearGradient>
      </defs>
      <Inks of={[...paving(s, url), ...meadow(s)]} />
    </g>
  )
})
