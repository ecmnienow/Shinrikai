import { useEffect, useRef } from 'react'
import type { DragonEvent } from '../monsters/Dragon'
import { Citadel } from './pandemonium/Citadel'
import { Eruption } from './pandemonium/Eruption'
import { Fires } from './pandemonium/Fires'
import { Frame } from './pandemonium/Frame'
import { Hellmouth } from './pandemonium/Hellmouth'
import { Imps } from './pandemonium/Imps'
import { Lake } from './pandemonium/Lake'
import { BOX, H, LAVA, LEFT, TOP, W } from './pandemonium/layout'
import { Ledge } from './pandemonium/Ledge'
import { Maw } from './pandemonium/Maw'
import { Seams } from './pandemonium/Seams'
import { Sky } from './pandemonium/Sky'
import { Veins } from './pandemonium/Veins'
import { Volcano } from './pandemonium/Volcano'
import { Still } from './Still'

/** Cada lance se sente no lugar: o golpe faz o chão tremer, e o ataque dele acende o lago. */
function useJolt(event: DragonEvent | null) {
  const root = useRef<SVGGElement>(null)
  useEffect(() => {
    const g = root.current
    if (!event || !g) return
    g.classList.remove('pand-hit', 'pand-attack')
    void g.getBoundingClientRect()
    g.classList.add(`pand-${event.kind}`)
  }, [event])
  return root
}

/**
 * O Inferno de "Paradise Lost" (Milton, 1667), com a boca do inferno das iluminuras medievais: o lago de fogo líquido, o monte
 * que vomita fumaça, o Pandemônio no alto do penhasco e a rocha de magma em que o dragão pisa. As partes moram em pandemonium/,
 * na ordem de pintura.
 *
 * O calor que ele perde volta para o lugar: a cada faixa s o lago se rompe mais, o monte entra em erupção, as portas se abrem e
 * os demônios se agitam; quando ele cai, tudo se apaga. O que não se mexe é uma imagem só (Still); o resto vem por cima dela.
 */
export function Pandemonium({ s, event }: { s: number; event: DragonEvent | null }) {
  const root = useJolt(event)
  return (
    <g className="pandemonium" clipPath="url(#pand-frame)">
      <clipPath id="pand-frame"><rect x={LEFT} y={TOP} width={W} height={H} rx={12} /></clipPath>
      <g ref={root}>
        <radialGradient id="pand-flare">
          <stop offset="0" stopColor={LAVA.body} stopOpacity={0.5} />
          <stop offset=".45" stopColor={LAVA.deep} stopOpacity={0.25} />
          <stop offset="1" stopColor={LAVA.dull} stopOpacity={0} />
        </radialGradient>
        <Still name="pandemonium" box={[...BOX]}>
          <Sky />
          <Volcano />
          <Citadel />
          <Hellmouth />
          <Lake />
          <Ledge />
        </Still>
        <Eruption s={s} />
        <Seams s={s} />
        <Maw s={s} />
        <Imps s={s} />
        <Veins s={s} />
        <ellipse className="pand-flare" cx={318} cy={520} rx={430} ry={150} fill="url(#pand-flare)" />
      </g>
    </g>
  )
}

/** O que fica na frente dele: a moldura dos cantos e o fogo dela. */
export function PandemoniumFront({ s, event }: { s: number; event: DragonEvent | null }) {
  const root = useJolt(event)
  return (
    <g className="pandemonium" clipPath="url(#pand-frame)">
      <g ref={root}>
        <Still name="pandemonium-front" box={[...BOX]}><Frame /></Still>
        <Fires s={s} />
      </g>
    </g>
  )
}
