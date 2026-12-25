import { useRef } from 'react'
import { Censored, DefsScope, scoped, shade, steadyLoops, useScope } from '../battle/art'
import { Shiratani, ShirataniFront } from '../scenes/Shiratani'
import { stageOf, type DragonEvent } from './Dragon'
import { GLOW, useShift, useTurnOn } from './NureOnna'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from './body/Limbs'
import { FACE_FIT, tonesOf } from './face/features'
import { JawShade } from './face/Neck'
import { LURE } from './TamamoNoMae'
import { Bust, BustBehind, BustDefs, COLD_TEAT, Trunk, WAIST_SHADE, WARM_TEAT } from './yama/Bust'
import { Head } from './yama/Head'
import { Leg, LegCast, Pelvis, Thighs, Wake } from './yama/Legs'
import { CombArt, Fan, Lashes, Mass } from './yama/Mane'
import { COLD_FACE, DUSK, FERN, HAIR, HAIR_GROOVE, HEAD, LURE_FACE, LURE_SKIN, MIST, SKIN, YAMA_FACE } from './yama/look'
import { NeckRelief } from './yama/Neck'
import { useYamahime } from './yama/rig'
import { Shed, Skirt } from './yama/Skirt'
import { Better, Laugh, Reveal, Sakaki, Silence, Worse } from './yama/Strikes'

/**
 * Yamahime (山姫), a princesa da montanha, no vale de Shiratani Unsuikyō, em Yakushima, num entardecer de outono
 * (`Shiratani`), com o mesmo contrato das outras criaturas. Acima de 87,5% da vida é a isca: uma moça nua, de saia de
 * samambaia, sentada numa pedra musguda com os pés no riacho, penteando o cabelo que é mais comprido que ela e escorre pela
 * pedra até a água. Num ciclo ela penteia cantando de olhos fechados e prende o pente no cabelo; no outro nota o aluno,
 * sorri, ri por trás da mão e o chama. Quem ri de volta tem o sangue bebido: o bote dela é o riso, e o cabelo é que bebe.
 *
 * Revelada, parte da cabeleira se ergue num leque vivo atrás dela; no bote três mechas disparam por cima da cabeça até o
 * aluno e o sangue sobe por elas. A 50% as mechas têm nós, a 25% o ramo de sakaki do aluno já cortou duas (o rio as leva) e
 * a saia se rasga. Calada pelo sakaki, ela baixa a cabeça, o cabelo volta à água e a névoa desce.
 *
 * O corpo é o da Nure-onna (body/ e nure/) com a coreografia, as pernas e o cabelo dela (yama/). Censurada (censored), usa
 * sutiã de samambaia como a saia, não há carícia nem sangue: o que sobe pelas mechas é o ki do aluno, uma luz fria.
 */
export function Yamahime({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lure = hp > max * LURE
  const dead = s === 4
  const reveal = useTurnOn(!lure, 2600)
  const hide = useTurnOn(lure, 2200)
  const silence = useTurnOn(dead, 3200)
  const shed = useTurnOn(!lure && s === 3, 3000)
  const shift = useShift(lure ? -1 : s, 1700)
  const svg = useRef<SVGSVGElement>(null)
  useYamahime(svg, { s, lure, caress: !censored, event })
  const skin = lure ? LURE_SKIN : SKIN[s]
  const tone = shade(skin, 0.62)
  const flesh = lure ? '#D09088' : shade(skin, 0.74)
  const palette = lure ? LURE_FACE : { ...COLD_FACE, skin }
  const near: LimbLook = { skin, tone, flesh, glow: DUSK, nail: lure ? '#F4DEDA' : '#BCAEBE', vein: lure ? undefined : '#8C94B8', blush: lure ? '#F29A9E' : undefined }
  const far: LimbLook = { ...near, glow: MIST }
  const legs = { skin, tone, flesh, glow: DUSK, nail: near.nail, blush: near.blush }
  const teat = lure ? WARM_TEAT : COLD_TEAT
  const classes = ['yamahime', `s${s}`, lure ? 'lure' : '', dead ? 'dead' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide && !dead ? `shift-${shift.dir}` : '']

  return (
    <Censored.Provider value={censored}>
      <DefsScope.Provider value={scope}>
        <svg ref={svg} className={classes.join(' ')} viewBox="0 0 680 330" role="img" aria-label={`Yamahime com ${hp} de ${max} pontos de vida`}>
          <defs>
            <BustDefs tone={tone} teat={teat} />
            <radialGradient id={def.id('yama-blush')}>
              <stop offset="0" stopColor={lure ? '#F2A0A4' : '#A4A0C4'} stopOpacity={lure ? 0.28 : 0.18} />
              <stop offset="1" stopColor={lure ? '#F2A0A4' : '#A4A0C4'} stopOpacity={0} />
            </radialGradient>
            {/* A tarde ilumina o lado de cá; o de lá fica na sombra fria da névoa. Em coordenadas do cenário, para o tronco, os seios e o
                quadril casarem na emenda. */}
            <linearGradient id={def.id('yama-skin')} gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="400" y2="0">
              <stop offset="0" stopColor={DUSK} stopOpacity={0.16} />
              <stop offset=".35" stopColor={tone} stopOpacity={0} />
              <stop offset=".8" stopColor={tone} stopOpacity={0.08} />
              <stop offset="1" stopColor={shade(tone, 0.7)} stopOpacity={0.34} />
            </linearGradient>
            <clipPath id={def.id('yama-body-clip')}><path data-r="body.skin" /><path data-r="throat.skin" /></clipPath>
            {/* As coxas nascem sob o cordão da saia (o de yama/Skirt.tsx): acima dele é a barriga. */}
            <clipPath id={def.id('yama-below-cord')}><path d="M0 330V202H336.8C337.4 209.4 387.6 209.4 388.2 202H680V330Z" /></clipPath>
          </defs>

          <Shiratani s={s} lure={lure} event={event} />

          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            {/* Cabeleira longa atrás de tudo: pela pedra até o rio, o leque e as mechas do bote, no espaço do cenário. */}
            <Mass id="tresses" />
            {!lure && <Fan censored={censored} cut={s === 3} />}
            {!lure && <Lashes censored={censored} />}

            <g className="yama-upper" data-r="torso">
              <Mass id="hair.back" />
              <ArmArt id="far" look={far} />
              <Mass id="hair.far" />
              <ArmArt id="near" look={near} />
              <path data-r="shoulder.near" fill={skin} />
              <BustBehind skin={skin} tone={tone} />
              <path data-r="body.skin" fill={skin} />
              <path data-r="body.edge" fill="none" stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />
              {/* A pele do pescoço cobre a boca estreita do contorno do tronco. */}
              <path data-r="throat.skin" fill={skin} />
              <path data-r="throat.edge" fill="none" stroke={tone} strokeWidth={0.7} strokeOpacity={0.6} />
              <g clipPath={def.url('yama-body-clip')}>
                <rect x="310" y="80" width="100" height="130" fill={def.url('yama-skin')} />
                <NeckRelief palette={palette} />
                <g className="yama-head" data-r="head"><g transform={`${HEAD} ${FACE_FIT}`}><JawShade look={YAMA_FACE} color={tonesOf(palette).shadow} id={def.id('yama-jaw')} /></g></g>
                <path d={WAIST_SHADE} fill={shade(tone, 0.8)} opacity={0.12} />
                <Trunk tone={tone} flesh={flesh} lure={lure} />
                {censored && (
                  <g fill="none" strokeLinecap="round">
                    <path data-r="strap" stroke={flesh} strokeWidth={2} opacity={0.3} transform="translate(0.7 0.5)" />
                    <path data-r="strap" stroke={FERN.cord} strokeWidth={1.3} />
                    <path data-r="strap" stroke={FERN.cordLight} strokeWidth={0.5} strokeDasharray="0.6 0.9" />
                  </g>
                )}
              </g>
              <Bust tone={tone} flesh={flesh} teat={teat} cold={!lure} />
              <g className="yama-head" data-r="head">
                <g transform={HEAD}><Head s={s} lure={lure} censored={censored} flesh={flesh} palette={palette} /></g>
              </g>
            </g>

            {/* Quadril e pernas não balançam com o tronco; a saia cobre a emenda. */}
            <Pelvis skin={skin} tone={tone} />
            <g clipPath={def.url('yama-below-cord')}>
              <LegCast />
              <Leg side="far" look={{ ...legs, glow: GLOW }} />
              <Leg side="near" look={legs} />
              <Thighs look={legs} />
            </g>
            <Skirt s={s} />
            {/* A mecha que rasteja na água passa diante dos pés. */}
            {lure && <Lashes censored={censored} />}

            {/* Por cima de tudo: o antebraço e a mão de lá, a mecha da frente e a mão de cá, que a penteia, com o pente. */}
            <g className="yama-upper" data-r="torso">
              <ForearmArt id="far" look={far} />
              <HandArt id="far.hand" look={far} />
              <Mass id="hair.near" />
              <ForearmArt id="near" look={near} />
              <HandArt id="near.hand" look={near} />
              {/* O pente fica entre a palma e os dedos que fecham por cima dele (near.grip). */}
              <g data-r="comb.hand" opacity={0}><CombArt /></g>
              {/* Preso no cabelo, as mechas de cima passam sobre os dentes, no espaço do pente, e só a lombada fica de fora. */}
              <g data-r="comb.veil" opacity={0} stroke={HAIR_GROOVE} strokeWidth={0.6} strokeLinejoin="round">
                {[-5.6, -2.8, 0, 2.8, 5.6].map((x, i) => (
                  <path key={x} fill={HAIR[1 + (i % 2)]} d={`M${x - 2} 0.3C${x - 2} 3 ${x - 1} 5.4 ${x + 0.6} ${7 + (i % 2)}C${x + 1.2} 5.2 ${x + 2} 3 ${x + 2} 0.3C${x + 0.8} -0.1 ${x - 0.8} -0.1 ${x - 2} 0.3Z`} />
                ))}
              </g>
              <HandArt id="near.grip" look={near} />
            </g>

            {event?.kind === 'hit' && !dead && <Sakaki />}
            {event?.kind === 'attack' && !dead && <Laugh lure={lure} />}
          </g>

          {shed && <Shed />}
          <ShirataniFront s={s} lure={lure} event={event} />
          <Wake />

          {reveal && <Reveal />}
          {shift?.dir === 'worse' && !reveal && !dead && <g key={shift.n}><Worse /></g>}
          {shift?.dir === 'better' && !hide && <g key={shift.n}><Better /></g>}
          {silence && <Silence />}
        </svg>
      </DefsScope.Provider>
    </Censored.Provider>
  )
}
