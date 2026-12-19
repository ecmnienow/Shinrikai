import { useRef } from 'react'
import { DefsScope, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { NightVeil } from '../night'
import { useSeason } from '../season'
import { City } from './City'
import { Front } from './Front'
import { Hall } from './Hall'
import { H, SEASONS, W, type Season } from './layout'
import { Lights, Tint } from './Night'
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
 * Dez svgs empilhados, cada um um plano do compositor, para o que anima num não repintar a mata e o salão pesados dos
 * outros: o céu; o fundo (cidade, recinto, mata e salão), que não anima; os visitantes do palco; o meio (guarda-corpo
 * da frente, copas do vale e a clareira da cascata), que também não anima; a água e a fila da cascata; o primeiro plano
 * e o clima. Os que têm data-freeze trocam de estação de uma vez por baixo de cópias paradas, que somem em FADE_MS; as
 * pessoas nunca são congeladas (as roupas mudam por transição). O clima é como o do Kinkaku-ji.
 *
 * A troca passa pela noite (useSeason): o véu do céu, a tinta e as luzes são os três svgs place-night.
 */
export function Kiyomizu({ season }: { season: Season }) {
  const scope = useScope()
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const { s, prev, night } = useSeason(season, root)
  const view = `0 0 ${W} ${H}`
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className={night ? 'kiyomizu night' : 'kiyomizu'}>
        <svg data-freeze viewBox={view} role="img" aria-label={`Kiyomizu-dera visto do Okunoin, ${SEASONS[s].toLowerCase()}`}>
          <Sky s={s} />
        </svg>
        <svg className="kiyomizu-layer place-night" viewBox={view} aria-hidden="true">
          <NightVeil />
        </svg>
        <svg data-freeze className="kiyomizu-layer" viewBox={view} aria-hidden="true">
          <City s={s} />
          <Precinct s={s} />
          <SlopeBack s={s} />
          <Hall s={s} />
          <Stage s={s} />
        </svg>
        <svg className="kiyomizu-layer kiyomizu-moving place-day" viewBox={view} aria-hidden="true">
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
        <svg className="kiyomizu-layer place-night place-night-tint" viewBox={view} aria-hidden="true">
          <Tint />
        </svg>
        <svg className="kiyomizu-layer place-night place-night-lights" viewBox={view} aria-hidden="true">
          <Lights s={s} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
