import type { ReactNode } from 'react'
import { Boy, FAMILY_CAST, Grandma, GRANDMA_CAST, Mother } from './Family'
import { Figure, Walk } from './Figure'
import type { P3, Season } from './layout'
import { Man, MAN_CAST } from './Man'
import { PHOTO_CAST, Photographer } from './Photographer'
import { SchoolBoy, SchoolGirl, STUDENT_CAST } from './Students'
import { type Look, Woman, WOMAN_CAST } from './Woman'

/**
 * Os visitantes do dia, na primavera, no verão e no outono, soltos pela cena para não formar bando. Estão em duas
 * camadas de profundidade: Far fica atrás do casal e da miko, Near à frente.
 */
const FRIENDS: Look[][] = [
  [
    { cloth: '#7DA294', lining: '#F6F8F0', obi: '#C86A7C', cord: '#F8E8B4', prints: ['#FFFFFF', '#F4D8DE'] },
    { cloth: '#8577AE', lining: '#F8F0F8', obi: '#E8C870', cord: '#A83A54', prints: ['#FFFFFF', '#F0C4D4'], flower: '#F7D7E2', hair: '#4A2E26', bag: false },
  ],
  [
    { cloth: '#D6D0C6', lining: '#FFFFFF', obi: '#3E5A9C', cord: '#F0C850', prints: ['#C8443E', '#5A8CC8'] },
    { cloth: '#34406E', lining: '#E8ECF4', obi: '#F0C04A', cord: '#C8443E', prints: ['#F2F4FA', '#E88AA0'], flower: '#F0C850', hair: '#4A2E26', bag: false },
  ],
  [
    { cloth: '#4E6A5A', lining: '#E8D8B0', obi: '#D89A3C', cord: '#8E2A24', prints: ['#F0B45A', '#C8502E'] },
    { cloth: '#8A3448', lining: '#F0DCC0', obi: '#D8C08A', cord: '#3E5A54', prints: ['#F4C868', '#E8884A'], flower: '#F4E2B0', hair: '#4A2E26', bag: false },
  ],
]
const PILGRIM = [['#8A7A66', '#3E4250'], ['#A9C4D8', '#5A5648'], ['#4A5A4C', '#3A3432']]

/** Parado: os passos e a barra descansam, só a cabeça se move. */
const Still = ({ at, cast, turn, children }: { at: P3; cast: string; turn?: string; children: ReactNode }) => (
  <Figure at={at} cast={cast} className="fi-still">
    <g transform={turn}>{children}</g>
  </Figure>
)

export function Far({ s }: { s: Season }) {
  const [coat, pants] = PILGRIM[s]
  return (
    <g>
      <Still at={[-8.2, 2.3, 44]} cast={MAN_CAST} turn="scale(-1 1)"><Man s={s} coat={coat} pants={pants} /></Still>
      {/* Sobe-se pela esquerda da escadaria e desce-se pela direita. */}
      <Walk from={[-5.6, 2.2, 42.2]} to={[-5.6, 0.6, 38.6]} dur={24} delay={9}>
        <Figure at={[-6.2, 2.2, 42.2]} cast={STUDENT_CAST}><SchoolBoy s={s} /></Figure>
        <Figure at={[-5.4, 2.2, 42.2]} cast={STUDENT_CAST}><SchoolGirl s={s} /></Figure>
      </Walk>
      <Walk from={[-11.6, 0.2, 37.6]} to={[-11.6, 2.2, 42.2]} dur={28} delay={10}>
        <Figure at={[-11.6, 0.2, 37.6]} cast={FAMILY_CAST}><Mother s={s} /></Figure>
      </Walk>
    </g>
  )
}

export function Near({ s }: { s: Season }) {
  return (
    <g>
      <Figure at={[-4.32, 0, 18]} cast={GRANDMA_CAST}><Grandma s={s} /></Figure>
      <Figure at={[-2.77, 0, 15.6]} cast={PHOTO_CAST}><Photographer s={s} /></Figure>
      <Figure at={[-4.1, 0, 13.7]} shadow={16} tall={26}><Boy s={s} /></Figure>
      <Still at={[4.2, 0.22, 13]} cast={WOMAN_CAST}><Woman s={s} look={FRIENDS[s][0]} /></Still>
      <Still at={[5.2, 0.32, 14.6]} cast={WOMAN_CAST} turn="scale(-0.95 0.95)"><Woman s={s} look={FRIENDS[s][1]} /></Still>
    </g>
  )
}
