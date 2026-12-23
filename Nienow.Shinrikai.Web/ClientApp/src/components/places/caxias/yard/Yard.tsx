import { memo } from 'react'
import { useDef } from '../../../battle/art'
import { at } from '../draw'
import { Inks } from '../Inks'
import type { Season } from '../layout'
import { bandstandDetails } from './bandstand'
import { churchDetails, towerDetails } from './church'
import { cart } from './cart'
import { Hens } from './Hens'
import { houseDetails } from './houses'
import { Laundry } from './Laundry'
import { FLUE, oven } from './oven'

/** Pátio e acabamento das construções. */
export const HouseDetails = memo(({ s, k }: { s: Season; k: number }) => <Inks of={houseDetails(s, k)} />)
export const ChurchDetails = memo(({ s }: { s: Season }) => <Inks of={[...churchDetails(s), ...towerDetails(s)]} />)
export const BandstandDetails = memo(({ s }: { s: Season }) => <Inks of={bandstandDetails(s)} />)
export const Yard = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={id('cx-yard-clay')} cx="0.36" cy="0.42" r="0.72" fx="0.24" fy="0.34">
          <stop offset="0" stopColor="#F6DDB4" />
          <stop offset="0.35" stopColor="#DDB183" />
          <stop offset="0.7" stopColor="#A8714F" />
          <stop offset="1" stopColor="#5E3A30" />
        </radialGradient>
      </defs>
      <Inks of={[...oven(s, url('cx-yard-clay')), ...cart(s)]} />
    </g>
  )
})
/** O que se move no pátio: a fumaça do forno, que arde no outono e na geada, e, de dia, as galinhas e a roupa no varal. */
export const YardLife = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  return (
    <g>
      {s > 1 && (
        <g transform={`translate(${at(FLUE)})`}>
          <defs>
            <radialGradient id={id('cx-yard-haze')}>
              <stop offset="0" stopColor="#F2F0EC" stopOpacity="0.7" />
              <stop offset="0.6" stopColor="#DEDEDE" stopOpacity="0.3" />
              <stop offset="1" stopColor="#DEDEDE" stopOpacity="0" />
            </radialGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((k) => <circle key={k} className="cx-yard-fume" style={{ animationDelay: `${-k * 1.7}s` }} r={6 + (k % 3) * 1.5} fill={url('cx-yard-haze')} />)}
        </g>
      )}
      <g className="place-day">
        <Laundry s={s} />
        <Hens />
      </g>
    </g>
  )
})
