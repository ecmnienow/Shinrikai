import { useRef } from 'react'
import { DefsScope, scoped, useScope } from '../../battle/art'
import { useBake } from '../bake'
import { useSeason } from '../season'
import { Hills } from './Hills'
import { H, SEASONS, SHORE, W, type Season } from './layout'
import { Lights, Tint } from './Night'
import { Pavilion, PavilionGleam } from './Pavilion'
import { Pond, PondSurface } from './Pond'
import { GoldGlow, GoldRipples } from './Reflection'
import { Shore } from './Shore'
import { Sky } from './Sky'
import { Weather } from './Weather'

// Quanto o lago espelha o fundo por estação: no inverno a neve que cai na água turva o reflexo.
const MIRROR = [0.72, 0.78, 0.82, 0.6]
// O ouro espelha mais que a mata, e na água parada da neve fica nítido.
const GOLD_MIRROR = [0.88, 0.94, 0.95, 0.9]
const FLIP = `matrix(1 0 0 -1 0 ${2 * SHORE})`

/**
 * Kinkaku-ji (Rokuon-ji), em Kitayama, Quioto: o pavilhão dourado sobre o Kyōko-chi, com o monte Kinugasa atrás, nas
 * quatro estações. Na troca de estação a cena muda de uma vez por baixo de uma cópia parada da anterior, que some em
 * FADE_MS; o clima fica num svg à parte, por cima das duas, e a sua camada da estação que sai continua caindo até sumir.
 * A troca passa pela noite (useSeason), em dois svgs place-night: a tinta, que aqui escurece também o céu, e as luzes.
 *
 * O reflexo é o próprio fundo (morros e pavilhão) espelhado em torno da margem e ondulado por um filtro fixo. Por isso
 * nada dentro do fundo anima sem parar: cada quadro dele obrigaria a refazer o filtro do lago inteiro.
 */
export function Kinkakuji({ season }: { season: Season }) {
  const scope = useScope()
  const def = scoped(scope)
  const root = useRef<HTMLDivElement>(null)
  useBake(root)
  const { s, prev, night } = useSeason(season, root)
  return (
    <DefsScope.Provider value={scope}>
      <div ref={root} className={night ? 'kinkakuji night' : 'kinkakuji'}>
        <svg data-freeze viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Kinkaku-ji, ${SEASONS[s].toLowerCase()}`}>
          <defs>
            <filter id={def.id('kk-ripple')} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.003 0.09" numOctaves={2} seed={7} />
              <feDisplacementMap in="SourceGraphic" scale={9} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            {/* O reflexo do pavilhão ondula menos (está junto da margem) e o ouro sai mais saturado, como folha de ouro na água. */}
            <filter id={def.id('kk-gold-ripple')} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.004 0.11" numOctaves={2} seed={7} />
              <feDisplacementMap in="SourceGraphic" scale={6} xChannelSelector="R" yChannelSelector="G" />
              <feColorMatrix type="saturate" values="1.3" />
            </filter>
            <clipPath id={def.id('kk-water')}>
              <rect y={SHORE} width={W} height={H - SHORE} />
            </clipPath>
            {/* Perto de quem olha a água espelha menos e deixa ver mais o fundo do lago. */}
            <linearGradient id={def.id('kk-mirror-fade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0.45} />
            </linearGradient>
            <linearGradient id={def.id('kk-gold-fade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0.75} />
            </linearGradient>
            <mask id={def.id('kk-gold-mask')} maskUnits="userSpaceOnUse" x="0" y={SHORE} width={W} height={H - SHORE}>
              <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-gold-fade')} />
            </mask>
            <mask id={def.id('kk-mirror-mask')} maskUnits="userSpaceOnUse" x="0" y={SHORE} width={W} height={H - SHORE}>
              <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-mirror-fade')} />
            </mask>
          </defs>
          <Sky s={s} />
          <PondSurface s={s} />
          <g clipPath={def.url('kk-water')} mask={def.url('kk-mirror-mask')}>
            <g filter={def.url('kk-ripple')} opacity={MIRROR[s]}>
              <use href={`#${def.id('kk-hills')}`} transform={FLIP} />
            </g>
          </g>
          <g clipPath={def.url('kk-water')} mask={def.url('kk-gold-mask')}>
            <g filter={def.url('kk-gold-ripple')} opacity={GOLD_MIRROR[s]}>
              <use href={`#${def.id('kk-pavilion')}`} transform={FLIP} />
            </g>
          </g>
          <GoldGlow s={s} />
          <g id={def.id('kk-hills')}>
            <Hills s={s} />
          </g>
          <g id={def.id('kk-pavilion')}>
            <Pavilion s={s} />
          </g>
          <PavilionGleam s={s} />
          <Pond s={s} />
          <GoldRipples s={s} />
          <Shore s={s} />
        </svg>
        <svg className="kinkakuji-layer kinkakuji-weather" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <Weather s={s} prev={prev} />
        </svg>
        <svg className="kinkakuji-layer place-night place-night-tint" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <Tint />
        </svg>
        <svg className="kinkakuji-layer place-night place-night-lights" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <Lights s={s} />
        </svg>
      </div>
    </DefsScope.Provider>
  )
}
