import { useRef } from 'react'
import { DefsScope, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { NightVeil } from '../night'
import { useSeason } from '../season'
import { Frame } from './Frame'
import { H, SEASONS, W, type Season } from './layout'
import { Butterflies, Life } from './Life'
import { Lights, Tint } from './Night'
import { Sky } from './Sky'
import { Terra } from './Terra'
import { VineyardLife } from './vines/VineyardLife'
import { Vineyard } from './Vineyard'
import { Weather } from './Weather'

/**
 * Caxias do Sul pela Réplica de Caxias 1885, no parque da Festa da Uva, nas quatro estações do hemisfério sul: a
 * igrejinha com o campanário separado, as casas de tábua da Rua Grande, as araucárias e o parreiral.
 *
 * Nove svgs empilhados, cada um um plano do compositor, para o que anima não repintar a terra: o céu; a terra; a vida (o
 * sino, a fumaça, o casal e as aves); o parreiral; a moldura, com a grimpa que balança; o clima; e os três da noite. Os de
 * data-freeze trocam de estação por baixo de cópias paradas; a troca passa pela noite (useSeason).
 */
export function Caxias({ season }: { season: Season }) {
  const scope = useScope()
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const { s, prev, night } = useSeason(season, root)
  const view = `0 0 ${W} ${H}`
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className={night ? 'caxias night' : 'caxias'}>
        <svg data-freeze viewBox={view} role="img" aria-label={`Réplica de Caxias 1885, em Caxias do Sul, com a igrejinha e o parreiral, ${SEASONS[s].toLowerCase()}`}>
          <Sky s={s} />
        </svg>
        <svg className="caxias-layer place-night" viewBox={view} aria-hidden="true">
          <NightVeil />
        </svg>
        <svg data-freeze className="caxias-layer" viewBox={view} aria-hidden="true">
          <Terra s={s} />
        </svg>
        <svg data-freeze className="caxias-layer" viewBox={view} aria-hidden="true">
          <Life s={s} />
        </svg>
        <svg data-freeze className="caxias-layer" viewBox={view} aria-hidden="true">
          <Vineyard s={s} />
        </svg>
        <svg data-freeze className="caxias-layer" viewBox={view} aria-hidden="true">
          <VineyardLife s={s} />
          <Frame s={s} />
          {s < 2 && <Butterflies />}
        </svg>
        <svg className="caxias-layer" viewBox={view} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
        <svg className="caxias-layer place-night place-night-tint" viewBox={view} aria-hidden="true">
          <Tint s={s} />
        </svg>
        <svg className="caxias-layer place-night place-night-lights" viewBox={view} aria-hidden="true">
          <Lights s={s} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
