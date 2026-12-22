import { useContext, type ReactNode } from 'react'
import { num } from '../battle/art'
import { ClockContext } from '../monsters/Dragon'
import { Castle, CASTLE_DEFS } from './graveyard/Castle'
import { HILL_DEFS, HILL_LAYER } from './graveyard/Hill'
import { GROUND_DEFS, OSSUARY, SOIL } from './graveyard/Ground'
import { H, W, WIDE, yard } from './graveyard/layout'
import { RANGE_DEFS, RANGE_LAYER, WOOD_LAYER } from './graveyard/Range'
import { CLOUD_LAYER, Dawn, Sky, SKY_DEFS } from './graveyard/Sky'
import { Drift, Hands, HIGH_FOG, LOW_FOG, Rifts, Spirits, SPIRIT_DEFS } from './graveyard/Spirits'
import { TOMB_DEFS } from './graveyard/Tombs'
import { NEAR_TREE, TREE_DEFS, Trees } from './graveyard/Trees'
import { Yard, YARD_BACK, YARD_DEFS } from './graveyard/Yard'

/**
 * Camada que corre para a direita (o dragão anda para a esquerda) a factor da velocidade do chão: as duas cópias
 * emendadas cobrem a tela enquanto ela corre uma largura inteira. Parado (speed 0), fica onde está. Também a usam os
 * cenários dos outros dragões. width é a largura de uma volta, para um plano que demora mais a se repetir.
 */
export function Layer({ speed, factor, width = W, children }: { speed: number; factor: number; width?: number; children: ReactNode }) {
  // No relógio do dragão: muda de velocidade e para sem saltar (parada, fica onde estava).
  const clock = useContext(ClockContext)
  const channel = `graveyard-${factor}-${width}`
  const dur = speed > 0 ? Number(num(width / (speed * factor))) : 0
  const begin = clock.run(channel, dur)
  return (
    <g transform={`translate(${num(width * (clock.phase(channel) - 1))} 0)`}>
      {dur > 0 && <animateTransform key={speed} attributeName="transform" type="translate" from={`${-width} 0`} to="0 0" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />}
      {children}
      <g transform={`translate(${width} 0)`}>{children}</g>
    </g>
  )
}

/**
 * Cemitério à noite por onde o dragão de ossos caminha, com as partes em graveyard/, na ordem de pintura: o céu com a
 * lua esverdeada, a serra, a mata com a aldeia, o castelo, o morro com a abadia e o colosso, o pátio dos túmulos e o
 * chão do ossário. As camadas correm em parallax (mais devagar quanto mais longe) na velocidade dos pés, que cai com o
 * dano. A cada faixa s a alma do dragão vaza para o cemitério: os corvos fogem e as janelas do castelo se apagam uma a
 * uma, a cripta e o túmulo rachado acendem, o chão abre em fendas verdes, as almas saem das covas e, na última, mãos de osso rompem a terra.
 * Derrotado, tudo para, o horizonte clareia e as almas sobem libertas. Num svg interno, que recorta o cenário no quadro
 * e não desce com o corpo na derrota.
 */
export function Graveyard({ speed, s = 0 }: { speed: number; s?: number }) {
  const state = yard(s)
  return (
    <svg overflow="hidden">
      <defs>
        {SKY_DEFS}
        {RANGE_DEFS}
        {CASTLE_DEFS}
        {HILL_DEFS}
        {TREE_DEFS}
        {TOMB_DEFS}
        {YARD_DEFS}
        {GROUND_DEFS}
        {SPIRIT_DEFS}
        <clipPath id="graveyard-frame"><rect width={W} height={H} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#graveyard-frame)">
        <Sky dawn={state.dawn} />
        <Layer speed={speed} factor={0.05}>{CLOUD_LAYER}</Layer>
        <Layer speed={speed} factor={0.08}>{RANGE_LAYER}</Layer>
        <Layer speed={speed} factor={0.12}>{WOOD_LAYER}</Layer>
        <Layer speed={speed} factor={0.16}><g transform="translate(24 0)"><Castle {...state} /></g></Layer>
        <Layer speed={speed} factor={0.28}>{HILL_LAYER}</Layer>
        {state.dawn && <Dawn k={0.3} />}
        <Layer speed={speed} factor={0.45} width={WIDE}>
          {YARD_BACK}
          <Trees s={s} />
          <Spirits {...state} />
          <Yard s={state.dawn ? 0 : s} />
          {state.hands && <Hands />}
        </Layer>
        <Layer speed={speed} factor={0.7}>{HIGH_FOG}</Layer>
        <Layer speed={speed} factor={1} width={WIDE}>
          {NEAR_TREE}
          {SOIL}
          <Rifts {...state} />
          {OSSUARY}
        </Layer>
        <Layer speed={speed} factor={0.85}>{LOW_FOG}</Layer>
        {!state.dawn && <Drift />}
      </g>
    </svg>
  )
}
