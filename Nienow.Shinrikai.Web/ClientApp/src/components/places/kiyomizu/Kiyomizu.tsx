import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DefsScope, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { freeze } from '../season'
import { City } from './City'
import { Front } from './Front'
import { Hall } from './Hall'
import { FADE_MS, H, SEASONS, W, type Season } from './layout'
import { Otowa, OtowaLife } from './Otowa'
import { StagePeople } from './People'
import { Precinct } from './Precinct'
import { Sky } from './Sky'
import { SlopeBack, SlopeFront } from './Slope'
import { Stage, StageRail } from './Stage'
import { Weather } from './Weather'

/**
 * Kiyomizu-dera (Otowa-san), em Higashiyama, Quioto, visto do Okunoin nas quatro estações: o Hondō e o palco sobre os
 * pilares, o pagode e a cidade ao fundo, o vale de bordos e a cascata Otowa embaixo.
 *
 * Oito svgs empilhados, cada um um plano do compositor, para o que anima num não repintar a mata e o salão pesados dos
 * outros: o céu; o fundo (cidade, recinto, mata e salão), que não anima; os visitantes do palco; o meio (guarda-corpo
 * da frente, copas do vale e a clareira da cascata), que também não anima; a água e a fila da cascata; o primeiro plano
 * e o clima. Os que têm data-freeze trocam de estação de uma vez por baixo de cópias paradas, que somem em FADE_MS; as
 * pessoas nunca são congeladas, então seguem andando pela troca sem fantasma (as roupas mudam por transição). O clima é
 * como o do Kinkaku-ji.
 */
export function Kiyomizu({ season }: { season: Season }) {
  const scope = useScope()
  const [s, setS] = useState(season)
  const [prev, setPrev] = useState<Season | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  useLayoutEffect(() => {
    if (season === s || root.current == null) return
    root.current.querySelectorAll<SVGSVGElement>(':scope > svg[data-freeze]:not(.place-leaving)').forEach((layer) => freeze(layer))
    setPrev(s)
    setS(season)
  }, [season, s])
  useEffect(() => {
    if (prev == null) return
    const timer = setTimeout(() => setPrev(null), FADE_MS + 500)
    return () => clearTimeout(timer)
  }, [prev])
  const view = `0 0 ${W} ${H}`
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className="kiyomizu">
        <svg data-freeze viewBox={view} role="img" aria-label={`Kiyomizu-dera visto do Okunoin, ${SEASONS[s].toLowerCase()}`}>
          <Sky s={s} />
        </svg>
        <svg data-freeze className="kiyomizu-layer" viewBox={view} aria-hidden="true">
          <City s={s} />
          <Precinct s={s} />
          <SlopeBack s={s} />
          <Hall s={s} />
          <Stage s={s} />
        </svg>
        <svg className="kiyomizu-layer kiyomizu-moving" viewBox={view} aria-hidden="true">
          <StagePeople s={s} />
        </svg>
        <svg data-freeze className="kiyomizu-layer" viewBox={view} aria-hidden="true">
          <StageRail s={s} />
          <SlopeFront s={s} />
          <Otowa s={s} />
        </svg>
        <svg className="kiyomizu-layer kiyomizu-moving" viewBox={view} aria-hidden="true">
          <OtowaLife s={s} />
        </svg>
        <svg data-freeze className="kiyomizu-layer" viewBox={view} aria-hidden="true">
          <Front s={s} />
        </svg>
        <svg className="kiyomizu-layer kiyomizu-weather" viewBox={view} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
