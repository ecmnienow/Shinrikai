import { useDef } from '../../battle/art'
import { Bough } from './Bough'
import { Cedar } from './Cedar'
import { CedarFronds } from './CedarFronds'
import { Fox } from './Fox'
import { FrontGround, NearGrowth } from './FrontGround'
import { H, on, type Season } from './layout'

/**
 * Primeiro plano: a raposa da espiga, à esquerda; o galho da estação no alto; e, à direita, o cedro sagrado (shinboku) com
 * a corda de palha, que fecha a boca do túnel. Tudo emoldura: nada entra na frente do portão nem da boca do túnel.
 */
export function Front({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-front-edge')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#171424" stopOpacity="0" />
          <stop offset="1" stopColor="#171424" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect x="1040" width="240" height={H} fill={def.url('fi-front-edge')} opacity={on(s, 3) ? 0.5 : 1} />
      <CedarFronds s={s} />
      <Cedar s={s} />
      <FrontGround s={s} />
      <ellipse cx="150" cy="706" rx="100" ry="13" fill="#17131F" opacity="0.35" />
      <Fox s={s} foot={[126, 710]} k={1.62} held="espiga" fine />
      <NearGrowth s={s} />
      <Bough s={s} />
    </g>
  )
}
