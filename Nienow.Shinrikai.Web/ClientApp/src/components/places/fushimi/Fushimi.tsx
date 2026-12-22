import { useRef } from 'react'
import { DefsScope, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { NightVeil } from '../night'
import { useSeason } from '../season'
import { Court, Grove } from './Court'
import { Front } from './Front'
import { H, SEASONS, W, type Season } from './layout'
import { Life } from './Life'
import { Lights, Tint } from './Night'
import { NightClouds } from './NightClouds'
import { Romon } from './Romon'
import { Sky } from './Sky'
import { SenbonTorii } from './Torii'
import { Forest, Mist } from './Trees'
import { Weather } from './Weather'

/**
 * Fushimi Inari Taisha, no pé do monte Inari, em Quioto, nas quatro estações: o Rōmon no alto da escadaria e o Senbon
 * Torii subindo a mata.
 *
 * Oito svgs empilhados, cada um um plano do compositor, para o que anima não repintar a mata: o céu; a terra (mata,
 * portão, pátio e portais), que não anima; a gente e os bichos; o primeiro plano; o clima; e os três da noite. Os de
 * data-freeze trocam de estação por baixo de cópias paradas; a troca passa pela noite (useSeason).
 */
export function Fushimi({ season }: { season: Season }) {
  const scope = useScope()
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const { s, prev, night } = useSeason(season, root)
  const view = `0 0 ${W} ${H}`
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className={night ? 'fushimi night' : 'fushimi'}>
        <svg data-freeze viewBox={view} role="img" aria-label={`Fushimi Inari Taisha, o portão e o túnel de torii, ${SEASONS[s].toLowerCase()}`}>
          <Sky s={s} />
        </svg>
        <svg className="fushimi-layer place-night" viewBox={view} aria-hidden="true">
          <NightVeil />
          <NightClouds s={s} />
        </svg>
        <svg data-freeze className="fushimi-layer" viewBox={view} aria-hidden="true">
          <Forest s={s} />
          <Mist s={s} />
          <Court s={s} />
          <Romon s={s} />
          <Grove s={s} />
          <SenbonTorii s={s} />
        </svg>
        <svg data-freeze className="fushimi-layer place-day" viewBox={view} aria-hidden="true">
          <Life s={s} />
        </svg>
        <svg data-freeze className="fushimi-layer" viewBox={view} aria-hidden="true">
          <Front s={s} />
        </svg>
        <svg className="fushimi-layer" viewBox={view} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
        <svg className="fushimi-layer place-night place-night-tint" viewBox={view} aria-hidden="true">
          <Tint />
        </svg>
        <svg className="fushimi-layer place-night place-night-lights" viewBox={view} aria-hidden="true">
          <Lights s={s} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
