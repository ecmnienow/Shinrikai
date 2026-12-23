import { useContext } from 'react'
import { Censored } from '../battle/art'
import { Layer } from './Graveyard'
import { H, W, WIDE } from './graveyard/layout'
import { Bank, BANK_DEFS, BANK_WIDTH } from './nastrond/Bank'
import { Hall, HALL_DEFS, Queue } from './nastrond/Hall'
import { Hvergelmir, HVERGELMIR_WIDTH, PLAIN, WELL_DEFS } from './nastrond/Hvergelmir'
import { VENOM } from './nastrond/layout'
import { Naglfar, SHIP_DEFS } from './nastrond/Naglfar'
import { GATE_DEFS, GATE_LAYER } from './nastrond/Nagrind'
import { OMEN_DEFS, Reaction, Release } from './nastrond/Omens'
import { HIGH_LAYER, LowRange, RANGE_DEFS } from './nastrond/Range'
import { Root, ROOT_DEFS } from './nastrond/Root'
import { RIVER_DEFS, Slidr } from './nastrond/Slidr'
import { Air, CLOUD_LAYER, mist, PILLAR_LAYER, Sky, SKY_DEFS, VAULT_LAYER, VIGNETTE } from './nastrond/Sky'
import { Stream, STREAM_DEFS } from './nastrond/Stream'
import { Still } from './Still'

export { Carrion, Crow, Flying } from './nastrond/Birds'
export { Shroud } from './nastrond/Bank'
export { Foreground, Surface } from './nastrond/Stream'
export { WATERLINE } from './nastrond/layout'

/**
 * Náströnd, a margem dos mortos, por onde o dracolich caminha (lore.ts). As partes moram em nastrond/, na ordem de
 * pintura: o avesso do mundo sob o teto de raízes, o portão dos cadáveres (Nágrind), os montes de Niðafjöll com a
 * queda do Slíðr, a raiz roída com os enforcados, o Naglfar no estaleiro, o salão tecido de serpentes e o caldeirão de
 * Hvergelmir, o rio de espadas com os condenados, a margem com a despensa dele e o rio em que ele vadeia. As camadas correm em parallax no relógio do dragão (Layer).
 *
 * A cada faixa s o rio se enche do sangue dele, chegam mais corvos e lobos, cordas arrebentam e derrubam enforcados, e a
 * porta do salão se acende com os que vêm ver; a cada lance ele treme ou se acende (Omens); derrotado, os condenados
 * erguem os braços e as almas sobem. Censurado, ficam os ossos, as
 * mortalhas e o veneno, sem carne nem sangue. Speed 0 deixa as camadas paradas, como na isca.
 */
export function Nastrond({ s, speed }: { s: number; speed: number }) {
  const censored = useContext(Censored)
  return (
    <svg overflow="hidden">
      <defs>
        {SKY_DEFS}
        {RANGE_DEFS}
        {ROOT_DEFS}
        {HALL_DEFS}
        {SHIP_DEFS}
        {RIVER_DEFS}
        {BANK_DEFS}
        {STREAM_DEFS}
        {GATE_DEFS}
        {WELL_DEFS}
        {OMEN_DEFS}
        <radialGradient id="nastrond-fog">
          <stop offset="0" stopColor="#B4DBA8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#B4DBA8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="nastrond-bank-fog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8D29C" stopOpacity={0} />
          <stop offset=".5" stopColor="#A8D29C" stopOpacity={0.4} />
          <stop offset="1" stopColor="#A8D29C" stopOpacity={0} />
        </linearGradient>
        {/* Véu entre o plano do meio e o dragão: é a distância que o destaca. */}
        <linearGradient id="nastrond-veil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6E9E7A" stopOpacity={0} />
          <stop offset=".5" stopColor="#6E9E7A" stopOpacity={0.24} />
          <stop offset="1" stopColor="#8CBD8C" stopOpacity={0.36} />
        </linearGradient>
        <radialGradient id="nastrond-bubble" cx=".35" cy=".35">
          <stop offset="0" stopColor="#D8FFC8" stopOpacity={0.9} />
          <stop offset=".6" stopColor={VENOM} stopOpacity={0.35} />
          <stop offset="1" stopColor={VENOM} stopOpacity={0.1} />
        </radialGradient>
        <clipPath id="nastrond-frame"><rect width={W} height={H} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#nastrond-frame)">
        <Still name={`nastrond-sky${censored ? 'c' : ''}`} box={[0, 0, W, H]}><Sky censored={censored} /></Still>
        <Layer speed={speed} factor={0.04}><Still name="nastrond-pillars" box={[0, 0, W, 280]}>{PILLAR_LAYER}</Still></Layer>
        <Layer speed={speed} factor={0.05}><Still name="nastrond-clouds" box={[0, 0, W, 180]}>{CLOUD_LAYER}</Still></Layer>
        <Layer speed={speed} factor={0.08}><Still name="nastrond-high" box={[0, 90, W, 190]}>{HIGH_LAYER}</Still></Layer>
        <Layer speed={speed} factor={0.1}><Still name="nastrond-gate-far" box={[0, 40, W, 240]}>{GATE_LAYER}</Still></Layer>
        <Layer speed={speed} factor={0.12}><LowRange censored={censored} /></Layer>
        <Air />
        <Layer speed={speed} factor={0.15}><Still name="nastrond-vault" box={[0, 0, W, 130]}>{VAULT_LAYER}</Still></Layer>
        <Layer speed={speed} factor={0.22}><Root s={s} censored={censored} /></Layer>
        <Still name="nastrond-shade" box={[0, 0, W, H]}>
          {VIGNETTE}
          {mist(262, 10, 0.5, 5300)}
        </Still>
        <Layer speed={speed} factor={0.35} width={HVERGELMIR_WIDTH}>
          <Still name="nastrond-plain" box={[0, 262, HVERGELMIR_WIDTH, 40]}>{PLAIN}</Still>
          <Naglfar s={s} censored={censored} />
          <Hall s={s} censored={censored} />
          <Queue censored={censored} />
          <Hvergelmir censored={censored} />
        </Layer>
        <rect y={90} width={W} height={186} fill="url(#nastrond-veil)" />
        {s === 4 && <Release />}
        <Layer speed={speed} factor={0.48}><Slidr s={s} censored={censored} /></Layer>
        <g opacity={0.6 + s * 0.08}><Still name="nastrond-mist" box={[0, 266, W, 36]}>{mist(284, 7, 1, 5320)}</Still></g>
        <Layer speed={speed} factor={0.75} width={BANK_WIDTH}><Bank s={s} censored={censored} /></Layer>
        <rect y={190} width={W} height={112} fill="url(#nastrond-veil)" opacity={0.62} />
        <Reaction censored={censored} />
        <Layer speed={speed} factor={1} width={WIDE}><Stream s={s} censored={censored} /></Layer>
      </g>
    </svg>
  )
}
