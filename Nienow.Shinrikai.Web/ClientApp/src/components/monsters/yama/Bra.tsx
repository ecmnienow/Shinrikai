import { useMemo } from 'react'
import { pt, shade, useDef, type Pt } from '../../battle/art'
import { FERN } from './look'
import { Blade, DEEP, Vine, type Frond } from './Skirt'

/*
 * Sutiã de urajiro da versão censurada, do mesmo feitio da saia (Skirt.tsx): em cada seio, três frondes amarradas no alto
 * pela alça de cipó (strap, do rig) abrem as pinas sobre o bojo; entre os dois, o cipó que une os bojos dá um nó.
 */
type Leaf = { c: Pt[]; open: number; lit: [number, number] }
// Frondes de um bojo no espaço do seio (u para fora, v para baixo), na ordem de pintura: as dos lados e as do meio, por cima,
// abrindo em leque pela curva do seio. A luz é [seio de cá, seio de lá]: a tarde vem da esquerda, então no de lá a fronde de
// fora fica na sombra.
const CUP: Leaf[] = [
  { c: [[3, -14.6], [-1.5, -9], [-9, 1], [-12, 13]], open: 8, lit: [0.6, 0.6] },
  { c: [[3, -14.6], [9, -9.4], [16.5, 0], [16.8, 11]], open: 8, lit: [0.9, 0.35] },
  { c: [[3, -14.6], [1.5, -7], [-2.5, 4], [-4, 16.5]], open: 6, lit: [0.68, 0.55] },
  { c: [[3, -14.6], [5, -7], [8.5, 4], [9, 16]], open: 6, lit: [0.8, 0.45] },
]
// Fundo do bojo, só visível nas frestas entre os folíolos: fica por dentro das pontas, que afinam.
const BED: Pt[] = [[3, -12.6], [11, -4], [13.4, 5], [9, 9.6], [2.6, 9], [-4, 10], [-9, 7.6], [-6.6, -2]]
// Amarração no alto, onde a alça prende os pecíolos: duas voltas de cipó.
const WRAPS: Pt[][] = [[[0.4, -14.4], [2, -13.4], [4, -13.4], [5.6, -14.2]], [[0.8, -13], [2.2, -12], [3.8, -12], [5.2, -12.8]]]
// Amarra das costas: prende o canto de baixo e de fora do bojo e contorna o seio subindo um pouco rumo às costas, como a volta
// em torno do tronco vista de cima; o seio passa da silhueta das costelas, então é atrás dele que a amarra some.
const TIE: Pt[] = [[10.4, 12.6], [13.8, 13.8], [16.6, 11.8], [18.6, 7.6]]

/** Bojo de folhas sobre o seio de centro c; side é -1 no de cá e 1 no de lá. */
export function Cup({ c: [x, y], side, cold }: { c: Pt; side: number; cold: boolean }) {
  const def = useDef()
  const at = useMemo(() => ([u, v]: Pt): Pt => [x + side * u, y + v], [x, y, side])
  const tie = useMemo(() => TIE.map(at), [at])
  const fronds = useMemo(() => CUP.map(({ c, open, lit }): Frond => ({
    c: c.map(at), open: open * -side, lit: lit[side < 0 ? 0 : 1], mist: side > 0 && lit[1] < 0.4 ? 0.25 : undefined,
  })), [at, side])
  return (
    <g>
      <path d={`M${BED.map((p) => pt(at(p))).join('L')}Z`} fill={DEEP} strokeLinejoin="round" />
      {fronds.map((frond, i) => <Blade key={i} f={frond} dry={cold ? 0.06 : 0} torn={0} seed={i * 131 + (side > 0 ? 61 : 0)} />)}
      {WRAPS.map((wrap, i) => <Vine key={i} c={wrap.map(at)} w={1.1} />)}
      {/* O recorte é o do seio (Bust.tsx): onde ele acaba, a amarra já passou para trás. */}
      <g clipPath={def.url(`yama-bust-${side < 0 ? 'near' : 'far'}`)}><Vine c={tie} w={1.1} /></g>
    </g>
  )
}

// Cipó entre os bojos: a ponte, o nó no meio e as duas pontas soltas, cortadas, com as fibras abertas.
const BRIDGE: Pt[] = [[357.6, 168.8], [360, 171.2], [364, 171.2], [366.4, 168.8]]
const TAILS: Pt[][] = [[[361.2, 171.6], [360.6, 173.6], [359.8, 175.4], [359.4, 177]], [[362.8, 171.6], [363.6, 173.6], [364.6, 175.2], [365.2, 176.6]]]
const FRAY = 'M359.4 177l-0.5 1.1M359.4 177l0.2 1.2M365.2 176.6l-0.1 1.2M365.2 176.6l0.6 1'

export function Knot() {
  return (
    <g>
      <Vine c={BRIDGE} w={1.3} />
      {TAILS.map((tail, i) => <Vine key={i} c={tail} w={1} />)}
      <path d={FRAY} fill="none" stroke={FERN.cordLight} strokeWidth={0.3} strokeLinecap="round" />
      {/* O nó: duas voltas que se cruzam, a de cima pegando a luz da tarde. */}
      <ellipse cx="362" cy="171.2" rx="1.9" ry="1.5" fill={FERN.cord} stroke={shade(FERN.cord, 0.55)} strokeWidth={0.35} />
      <path d="M360.6 170.4Q362 172.6 363.4 171.8M361 172.2Q362.4 170.2 363.6 170.6" fill="none" stroke={shade(FERN.cord, 0.55)} strokeWidth={0.35} />
      <path d="M360.8 170.6Q361.6 170 362.6 170.2" fill="none" stroke={FERN.cordLight} strokeWidth={0.45} strokeLinecap="round" />
    </g>
  )
}
