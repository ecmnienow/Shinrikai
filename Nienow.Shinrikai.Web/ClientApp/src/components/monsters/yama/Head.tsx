import type { ReactNode } from 'react'
import { useDef } from '../../battle/art'
import { Face } from '../face/Face'
import { FACE_FIT, type Features } from '../face/features'
import type { Expression, FacePalette } from '../parts/Face'
import { BLOOD, COMB_SPOT, YAMA_FACE } from './look'
import { CombArt, Crown } from './Mane'

/*
 * Cabeça da yamahime, no espaço do rosto (o grupo de fora a gira com o rig). Na isca, o rosto de moça, de sorriso doce,
 * e as expressões da coreografia cruzando por cima dele (o rig acende cada uma): os olhos fechados de quem canta, o
 * olhar lânguido, o riso por trás da mão, a piscadela e, sem censura, o lábio mordido da carícia. Revelada, o olhar fica
 * vazio, de ouro velho, e a boca escura de quem bebeu: desdém, fúria, cansaço e, calada, os olhos fechados.
 */
const HOLLOW: Features = { ...YAMA_FACE, hollow: true, rest: 'flat' }
// Rindo, os cantos da boca aberta sobem e a sobrancelha desfaz a aflição do susto ou a raiva do grito.
const LAUGHING: Features = { ...YAMA_FACE, smile: 3.8, browTilt: -3 }
const CACKLING: Features = { ...HOLLOW, smile: 6.4, browTilt: 3.4 }
const MOOD: Expression[] = ['smirk', 'smirk', 'fierce', 'weary', 'closed']
// Boca suja de sangue depois de beber, no espaço de 200×240 do rosto: o lábio de baixo e um fio que desce do canto de cá até o queixo.
const SMEAR = 'M78 169.4C83 171 91 171 98.6 168.8C94.6 173.6 88.6 174.6 83.8 173.4C81 172.6 79 171 78 169.4Z'
const TRICKLE = 'M97.4 169C98.8 172.8 97 175.6 98 179.2C98.4 181.2 97.6 182.4 98.4 184C99.2 185.4 100.8 184.8 100.8 183.2C100.8 181.4 100 180.2 100.2 178.2C100.4 175 101.4 172.4 100.2 168.2Z'
/** Quanto o lábio de baixo desce em cada expressão do combate: o sangue vai com ele. */
const STAIN_DROP: Partial<Record<Expression, number>> = { smirk: 0, fierce: 3.4, weary: 1.4, closed: 1.4, pain: 4.4, shout: 13.6 }

type Props = { s: number; lure: boolean; censored: boolean; flesh: string; palette: FacePalette }
export function Head({ s, lure, censored, flesh, palette }: Props) {
  const def = useDef()
  const face = (expression: Expression, id: string, look = lure ? YAMA_FACE : HOLLOW, blink = false) => (
    <g>
      <Face look={look} palette={palette} expression={expression} blink={blink} id={id} />
      {!censored && !lure && s >= 1 && (
        <g transform={`${FACE_FIT} translate(0 ${STAIN_DROP[expression]})`}>
          <path d={SMEAR} fill={BLOOD.wet} opacity={0.7} />
          <path d={TRICKLE} fill={BLOOD.wet} opacity={0.85} />
          <circle cx="99.4" cy="183.4" r="1.1" fill={BLOOD.gleam} opacity={0.6} />
        </g>
      )}
    </g>
  )
  const layer = (key: string, art: ReactNode) => <g data-r={`face.${key}`} opacity={0}>{art}</g>
  return (
    <g>
      {lure ? (
        <g>
          {face('calm', 'yama-face')}
          {layer('sing', face('gasp', 'yama-sing', YAMA_FACE, true))}
          {layer('sultry', face('sultry', 'yama-sultry'))}
          {layer('laugh', face('gasp', 'yama-laugh', LAUGHING, true))}
          {layer('wink', face('wink', 'yama-wink'))}
          {!censored && layer('bite', face('bite', 'yama-bite'))}
          {layer('blink', face('calm', 'yama-blink', YAMA_FACE, true))}
          <g className="face-react face-hurt">{face('pain', 'yama-hurt-lure')}</g>
        </g>
      ) : (
        <g>
          {face(MOOD[s], 'yama-face')}
          {s < 4 && layer('laugh', face('shout', 'yama-cackle', CACKLING))}
          {s < 4 && layer('blink', face(MOOD[s], 'yama-blink', HOLLOW, true))}
          {s < 4 && (
            <g>
              <g className="face-react face-hurt">{face('pain', 'yama-hurt')}</g>
              <g className="face-react face-shout">{face('shout', 'yama-shout')}</g>
            </g>
          )}
          {/* A raiz da língua some no escuro da boca. */}
          <linearGradient id={def.id('yama-tongue')} gradientUnits="userSpaceOnUse" x1="0" y1="95" x2="0" y2="97.2">
            <stop offset="0" stopColor="#4A141E" />
            <stop offset="1" stopColor="#C86472" />
          </linearGradient>
          <path data-r="tongue" fill={def.url('yama-tongue')} stroke="#6E2232" strokeWidth={0.3} strokeLinejoin="round" />
        </g>
      )}
      <Crown flesh={flesh} />
      <g data-r="comb.hair" transform={`matrix(${COMB_SPOT.join(' ')})`}><CombArt /></g>
    </g>
  )
}
