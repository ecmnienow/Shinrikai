import { useRef } from 'react'
import { DefsScope, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { NightVeil } from '../night'
import { useSeason } from '../season'
import { Front } from './Front'
import { Lake } from './Lake'
import { LakeLife } from './LakeLife'
import { H, SEASONS, W, type Season } from './layout'
import { Mountains } from './Mountains'
import { Lights, Tint } from './Night'
import { Ship } from './Ship'
import { Sky } from './Sky'
import { Train } from './Train'
import { Grove, Village } from './Village'
import { Weather } from './Weather'

/**
 * Flüelen, no Urnersee (o braço sul do lago dos Quatro Cantões), na Suíça, nas quatro estações: a linha do Gotthard na
 * margem, o vapor de rodas cruzando o lago e o Gitschen do outro lado da água.
 *
 * Onze svgs empilhados, cada um um plano do compositor, para o que anima num não repintar a terra dos outros: o céu; a
 * terra (montanhas, vale, lago e reflexo, vila, porto e linha), que não anima; a vida do lago (brilho, veleiros, aves);
 * o vapor; o bosque da orla, que esconde o cais; o trem; a frente (as casas de cá da linha, a fileira de árvores e as
 * copas do primeiro plano) e o clima. Os de data-freeze trocam de estação por baixo de cópias paradas, que somem em
 * FADE_MS; o vapor e o trem nunca são congelados e passam em todas as estações, de dia e de noite (a tinta da noite os
 * escurece e as luzes deles acendem por cima). A troca passa pela noite (useSeason), quando os bichos somem; o véu do
 * céu, a tinta e as luzes são os três svgs place-night.
 */
export function Fluelen({ season }: { season: Season }) {
  const scope = useScope()
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const { s, prev, night } = useSeason(season, root)
  const view = `0 0 ${W} ${H}`
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className={night ? 'fluelen night' : 'fluelen'}>
        <svg data-freeze viewBox={view} role="img" aria-label={`Trem e vapor no lago em Flüelen, Suíça, ${SEASONS[s].toLowerCase()}`}>
          <Sky s={s} />
        </svg>
        <svg className="fluelen-layer place-night" viewBox={view} aria-hidden="true">
          <NightVeil />
        </svg>
        <svg data-freeze className="fluelen-layer" viewBox={view} aria-hidden="true">
          <Mountains s={s} />
          <Lake s={s} />
          <Village s={s} />
        </svg>
        <svg data-freeze className="fluelen-layer place-day" viewBox={view} aria-hidden="true">
          <LakeLife s={s} />
        </svg>
        <svg className="fluelen-layer fluelen-moving" viewBox={view} aria-hidden="true">
          <Ship s={s} />
        </svg>
        <svg data-freeze className="fluelen-layer" viewBox={view} aria-hidden="true">
          <Grove s={s} />
        </svg>
        <svg className="fluelen-layer fluelen-moving" viewBox={view} aria-hidden="true">
          <Train s={s} />
        </svg>
        <svg data-freeze className="fluelen-layer" viewBox={view} aria-hidden="true">
          <Front s={s} />
        </svg>
        <svg className="fluelen-layer fluelen-weather" viewBox={view} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
        <svg className="fluelen-layer place-night place-night-tint" viewBox={view} aria-hidden="true">
          <Tint />
        </svg>
        <svg className="fluelen-layer place-night place-night-lights" viewBox={view} aria-hidden="true">
          <Lights s={s} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
