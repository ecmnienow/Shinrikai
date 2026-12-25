import { useRef } from 'react'
import { DefsScope, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { NightVeil } from '../night'
import { useSeason } from '../season'
import { Hills, LeftForest, LeftGround, RightForest } from './Forest'
import { Front } from './Front'
import { Boulders, Gorge } from './Gorge'
import { BackRock, Granite, GraniteWet, RightRock } from './Granite'
import { H, W, type Season } from './layout'
import { Life } from './Life'
import { Lights, Tint } from './Night'
import { Sky } from './Sky'
import { Water } from './Water'
import { Weather } from './Weather'

/**
 * Yakushima: a Senpiro-no-taki vista do mirante, nas quatro estações. Svgs empilhados, um por plano do compositor: 0 céu,
 * 1 céu da noite, 2 terra (morros, encostas, granito e paredão), 3 água, 4 blocos e primeiro plano, 5 aves e insetos, 6 clima,
 * 7 tinta da noite, 8 luzes. Os que têm data-freeze trocam de estação por baixo de cópias paradas; a troca passa pela noite (useSeason).
 */
export function Yakushima({ season }: { season: Season }) {
  const scope = useScope()
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const { s, prev, night } = useSeason(season, root)
  const view = `0 0 ${W} ${H}`
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className={night ? 'yakushima night' : 'yakushima'}>
        <svg data-freeze viewBox={view} role="img" aria-label="Cachoeira Senpiro-no-taki, em Yakushima">
          <Sky s={s} />
        </svg>
        <svg className="yakushima-layer place-night" viewBox={view} aria-hidden="true">
          <NightVeil />
        </svg>
        <svg data-freeze className="yakushima-layer" viewBox={view} aria-hidden="true">
          <Hills s={s} />
          <BackRock s={s} />
          <RightForest s={s} />
          <RightRock s={s} />
          <LeftGround s={s} />
          <Granite s={s} />
          <GraniteWet s={s} />
          <Gorge s={s} />
          <LeftForest s={s} />
        </svg>
        <svg data-freeze className="yakushima-layer" viewBox={view} aria-hidden="true">
          <Water s={s} />
        </svg>
        <svg data-freeze className="yakushima-layer" viewBox={view} aria-hidden="true">
          <Boulders s={s} />
          <Front s={s} />
        </svg>
        <svg className="yakushima-layer place-day" viewBox={view} aria-hidden="true">
          <Life s={s} prev={prev} />
        </svg>
        <svg className="yakushima-layer" viewBox={view} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
        <svg className="yakushima-layer place-night place-night-tint" viewBox={view} aria-hidden="true">
          <Tint />
        </svg>
        <svg className="yakushima-layer place-night place-night-lights" viewBox={view} aria-hidden="true">
          <Lights s={s} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
