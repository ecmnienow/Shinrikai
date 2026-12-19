import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DefsScope, scoped, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { freeze } from '../season'
import { Boats } from './Boats'
import { Bridge, BridgeFront } from './Bridge'
import { Gorge } from './Gorge'
import { FADE_MS, FLIP, H, RIVER_D, SEASONS, W, type Season } from './layout'
import { River, RiverLife, RiverSurface, RiverSwirls } from './River'
import { Shore } from './Shore'
import { Sky } from './Sky'
import { Train, TRAIN_KEYS } from './Train'
import { Weather } from './Weather'

// Quanto o rio espelha a garganta por estação: a água verde do verão espelha mais; a neve que cai no inverno turva.
const MIRROR = [0.62, 0.7, 0.72, 0.5]
// A ponte e o trem, mais perto e mais escuros contra o céu, espelham mais nítidos que a mata.
const BRIDGE_MIRROR = [0.7, 0.78, 0.8, 0.62]

/*
 * A troca de estação só começa com o trem parado na estação, se o esmaecer inteiro couber antes da partida, ou escondido
 * no túnel: com ele andando, a cópia que some e o trem são pintados no mesmo quadro e a troca engasga. Devolve quantos ms
 * ainda esperar.
 */
const [, STOPS, LEAVES, , HIDES] = TRAIN_KEYS
function trainWait(root: HTMLElement) {
  const run = root.getAnimations({ subtree: true }).find((a) => a instanceof CSSAnimation && a.animationName === 'sg-train-run')
  const timing = run?.effect?.getComputedTiming()
  if (timing?.progress == null) return 0
  const period = Number(timing.duration)
  const t = timing.progress * period
  if (t >= HIDES * period || (t >= STOPS * period && t <= LEAVES * period - FADE_MS)) return 0
  return (t < STOPS * period ? STOPS : HIDES) * period - t
}

/**
 * Sagano Torokko (o trem romântico de Sagano) na garganta do Hozu, entre Arashiyama e Kameoka, nas quatro estações.
 *
 * Oito svgs empilhados: o céu; a terra (garganta, ponte, a água e o reflexo delas), que não anima; o rio em três (pedras
 * e corredeiras, redemoinhos e insetos, bichos); o que se move (o trem e os barcos do Hozugawa kudari); a frente (as
 * bocas dos túneis, a borda da plataforma e a margem de onde se olha) e o clima. Cada um é um plano do compositor: a
 * garganta tem milhares de
 * copas em caminhos que cobrem a tela toda, e qualquer ave ou espuma animada no mesmo svg a repintaria (e ao reflexo
 * filtrado dela) a cada quadro, à metade da fluidez. Céu, terra, rio e frente trocam de estação de uma vez por baixo de
 * cópias paradas, que somem em FADE_MS; o trem e os barcos nunca são congelados, então seguem andando pela troca sem
 * fantasma e passam em todas as estações (as poucas cores deles mudam por transição). O clima é como o do Kinkaku-ji.
 *
 * O reflexo é a própria garganta e a ponte espelhadas em torno de WATER e onduladas por um filtro fixo; por isso nada
 * dentro delas anima. O trem se espelha à parte, na camada dele.
 */
export function Sagano({ season }: { season: Season }) {
  const scope = useScope()
  const def = scoped(scope)
  const [s, setS] = useState(season)
  const [prev, setPrev] = useState<Season | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const [retry, setRetry] = useState(0)
  useLayoutEffect(() => {
    if (season === s || root.current == null) return
    const wait = trainWait(root.current)
    if (wait > 0) {
      const timer = setTimeout(() => setRetry((k) => k + 1), wait)
      return () => clearTimeout(timer)
    }
    root.current.querySelectorAll<SVGSVGElement>(':scope > svg[data-freeze]:not(.place-leaving)').forEach((layer) => freeze(layer))
    setPrev(s)
    setS(season)
  }, [season, s, retry])
  useEffect(() => {
    if (prev == null) return
    const timer = setTimeout(() => setPrev(null), FADE_MS + 500)
    return () => clearTimeout(timer)
  }, [prev])
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className="sagano">
        <svg data-freeze viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sagano Torokko na garganta do Hozu, ${SEASONS[s].toLowerCase()}`}>
          <Sky s={s} />
        </svg>
        <svg data-freeze className="sagano-layer" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            {/* A correnteza estica o reflexo na vertical e o quebra mais que a água parada de um lago. */}
            <filter id={def.id('sg-ripple')} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.004 0.1" numOctaves={2} seed={11} />
              <feDisplacementMap in="SourceGraphic" scale={12} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id={def.id('sg-bridge-ripple')} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.005 0.12" numOctaves={2} seed={11} />
              <feDisplacementMap in="SourceGraphic" scale={8} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <clipPath id={def.id('sg-water')}>
              <path d={RIVER_D} />
            </clipPath>
            {/* Perto de quem olha a água espelha menos e deixa ver o fundo verde e as pedras. */}
            <linearGradient id={def.id('sg-mirror-fade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0.3} />
            </linearGradient>
            <mask id={def.id('sg-mirror-mask')} maskUnits="userSpaceOnUse" x="0" y="440" width={W} height={H - 440}>
              <rect y="440" width={W} height={H - 440} fill={def.url('sg-mirror-fade')} />
            </mask>
          </defs>
          <RiverSurface s={s} />
          <g clipPath={def.url('sg-water')} mask={def.url('sg-mirror-mask')}>
            <g filter={def.url('sg-ripple')} opacity={MIRROR[s]}>
              <use href={`#${def.id('sg-gorge')}`} transform={FLIP} />
            </g>
          </g>
          <g clipPath={def.url('sg-water')} mask={def.url('sg-mirror-mask')}>
            <g filter={def.url('sg-bridge-ripple')} opacity={BRIDGE_MIRROR[s]}>
              <use href={`#${def.id('sg-bridge')}`} transform={FLIP} />
            </g>
          </g>
          <g id={def.id('sg-gorge')}>
            <Gorge s={s} />
          </g>
          <g id={def.id('sg-bridge')}>
            <Bridge s={s} />
          </g>
        </svg>
        <svg data-freeze className="sagano-layer" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <River s={s} />
        </svg>
        <svg data-freeze className="sagano-layer" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <RiverSwirls s={s} />
        </svg>
        <svg data-freeze className="sagano-layer" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <RiverLife s={s} />
        </svg>
        <svg className="sagano-layer sagano-moving" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <Train s={s} />
          <Boats s={s} />
        </svg>
        <svg data-freeze className="sagano-layer" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <BridgeFront s={s} />
          <Shore s={s} />
        </svg>
        <svg className="sagano-layer sagano-weather" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
