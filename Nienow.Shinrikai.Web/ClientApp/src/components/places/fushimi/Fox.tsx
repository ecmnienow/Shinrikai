import { num, type Pt } from '../../battle/art'
import { Bite, FoxBody } from './FoxBody'
import { on, SNOW, SNOW_SHADE, type Season } from './layout'
import { Pedestal } from './Pedestal'
import { Bib, Offering, type Held } from './Regalia'

export type { Held } from './Regalia'

// Neve pousada no que está virado para cima: coroa, focinho, nuca, dorso, anca, línguas da cauda e o cordão.
const DRIFT =
  'M18 -200C22 -214 42 -222 56 -214C66 -210 74 -200 86 -196C96 -192 108 -190 114 -187C104 -186 94 -187 84 -190C72 -193 66 -203 56 -205C44 -208 30 -204 18 -200Z' +
  'M8 -166C2 -152 -10 -138 -20 -126C-36 -106 -52 -84 -60 -58C-54 -72 -46 -80 -38 -88C-30 -100 -20 -104 -14 -116C-4 -124 8 -138 12 -154Z' +
  'M-52 -62C-38 -82 -8 -82 7 -58C-4 -68 -14 -66 -24 -70C-34 -70 -44 -66 -52 -62ZM-124 -116C-108 -114 -101 -104 -100 -88C-106 -98 -112 -104 -124 -116ZM-116 -162C-100 -158 -90 -148 -88 -126C-94 -140 -102 -150 -116 -162Z' +
  'M-83 -230C-76 -206 -62 -194 -59 -166C-68 -182 -84 -196 -83 -230ZM-57 -190C-44 -176 -42 -160 -46 -144C-48 -160 -54 -172 -57 -190ZM30 -4C36 -20 50 -22 60 -17C68 -14 70 -8 68 -4C62 -12 44 -14 30 -4Z'
const DRIFT_EDGE =
  'M18 -200C30 -204 44 -208 56 -205C66 -203 72 -193 84 -190M-60 -58C-54 -72 -46 -80 -38 -88C-30 -100 -20 -104 -14 -116C-4 -124 8 -138 12 -154M-52 -62C-44 -66 -34 -70 -24 -70C-14 -66 -4 -68 7 -58M-124 -116C-112 -104 -106 -98 -100 -88M-116 -162C-102 -150 -94 -140 -88 -126'

/**
 * Kitsune de pedra, o mensageiro de Inari, sentado de perfil sobre o pedestal e com o babador vermelho dos devotos. Na
 * boca leva um dos símbolos do santuário: a espiga de arroz, a chave do celeiro ou a joia (hōju). Desenhado com o pé do
 * pedestal em (0, 0), 210 unidades de altura; fine é a do primeiro plano. O sol vem sempre da esquerda, espelhada ou não.
 */
export function Fox({ s, foot: [x, y], k, flip = 1, held, fine = false }: { s: Season; foot: Pt; k: number; flip?: 1 | -1; held: Held; fine?: boolean }) {
  const id = `fi-fox-${held}${fine ? '-fine' : ''}`
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${num(k * flip * 100)} ${num(k * 100)}) scale(0.01)`}>
      <Pedestal s={s} id={id} side={fine ? 14 : flip > 0 ? 9 : 2} mirror={flip} fine={fine} />
      <g transform="translate(0 -85.5) scale(0.48)">
        <path d="M-96 9C-60 6 40 6 66 8L90 -7C108 -8 110 -2 96 6C80 14 -70 16 -96 9Z" fill="#221C2C" opacity="0.42" />
        <FoxBody s={s} id={id} lit={flip} fine={fine} />
        <Bib s={s} id={id} fine={fine} />
        <Offering held={held} s={s} fine={fine} />
        {fine && <Bite s={s} />}
        <g opacity={on(s, 3)}>
          <path d={DRIFT} fill={SNOW} />
          <path d={DRIFT_EDGE} fill="none" stroke={SNOW_SHADE} strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}
