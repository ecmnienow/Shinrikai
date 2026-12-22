import { useDef } from '../../battle/art'
import { Bed } from './Bed'
import { Fox } from './Fox'
import { StoneLantern } from './Lantern'
import { GATE, p3, PALETTE, px, W, type P3, type Season } from './layout'
import { Paving } from './Paving'
import { Shade } from './Shade'
import { Tree } from './Trees'

export { StoneLantern } from './Lantern'

/** O pátio de granito diante da escadaria, com as lanternas de pedra (tōrō), as raposas do portão e as árvores dos lados. */
export const LANTERNS: P3[] = [[-0.5, 0, 33], [-0.4, 0, 25.5], [-0.2, 0, 19.5], [-17.2, 0, 34]]

export function Court({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-court-air')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.air[s]} stopOpacity="0.5" />
          <stop offset="0.45" stopColor={PALETTE.air[s]} stopOpacity="0" />
          <stop offset="1" stopColor="#2A2430" stopOpacity="0.34" />
        </linearGradient>
        <radialGradient id={def.id('fi-court-sun')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity="0.55" />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <Paving s={s} />
      <ellipse cx="410" cy="560" rx="380" ry="80" fill={def.url('fi-court-sun')} />
      <Shade s={s} />
      <path d={`M0 482H${W}V720H0Z`} fill={def.url('fi-court-air')} />
    </g>
  )
}

/** O que ladeia o pátio, por cima do portão: o canteiro e o arvoredo da esquerda, as lanternas e as raposas da escada. */
export function Grove({ s }: { s: Season }) {
  return (
    <g>
      <Bed s={s} />
      <Tree s={s} foot={p3([2.2, 0.5, 39])} h={170} seed={4500} sp="maple" far={0.08} />
      {LANTERNS.map((p, k) => <StoneLantern key={k} s={s} base={p3(p)} u={px(p[2]) * 1.15} />)}
      <Fox s={s} foot={p3([GATE.x - 6.2, 0, 35.5])} k={0.44} held="chave" />
      <Fox s={s} foot={p3([GATE.x + 6.2, 0, 35.5])} k={0.44} flip={-1} held="joia" />
    </g>
  )
}
