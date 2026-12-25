import { useRef, type CSSProperties } from 'react'
import { Censored, DefsScope, scoped, shade, steadyLoops, useDef, useScope } from '../battle/art'
import { Watari, WatariFront } from '../scenes/Watari'
import { stageOf, type DragonEvent } from './Dragon'
import { GLOW, NOTCH, useShift, useTurnOn } from './NureOnna'
import { Crown, Fringe, HairMass } from './nure/Hair'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from './body/Limbs'
import { Face } from './face/Face'
import { FACE_FIT } from './face/features'
import { JawShade } from './face/Neck'
import type { Expression } from './parts/Face'
import { LURE } from './TamamoNoMae'
import { Bundle } from './ubume/Bundle'
import { FleshDefs } from './ubume/flesh'
import { FaceWounds, FLAYED_AT, SCALP_AT, ScalpWound } from './ubume/Head'
import { BLOOD, BONE, CLOUD_LIGHT, CORPSE_FACE, DEAD_FACE, FLESH, KIMONO, LAMP, LIVE_FACE, LURE_SKIN, SHROUD, SKIN, UBUME_FACE, VEIN, type Cloth } from './ubume/look'
import { PondHands, Smears, Surge } from './ubume/Pond'
import { FLASH } from './ubume/gestures'
import { TORN_AT, useUbume } from './ubume/rig'
import { Ladle, Mend, Release, Rupture, Splash } from './ubume/Strikes'
import { Belly, Flank, Forearm, RIBS_AT, Spatter, Throat, THROAT_AT } from './ubume/Trunk'

const HEAD = 'translate(350 109) scale(1.14) translate(-350 -104)'
const MOOD: Expression[] = ['plea', 'weary', 'fierce', 'weary', 'closed']
/** Degrau em que a mão de lá perde a pele. */
const GLOVE_AT = 10
const RAW: Pick<LimbLook, 'skin' | 'tone' | 'flesh' | 'glow' | 'nail'> = { skin: '#8E2229', tone: '#2C0408', flesh: FLESH.dark, glow: BLOOD.gleam, nail: BONE.skin }

/** front: a manga passa na frente do corpete, o que a de lá faz sempre e a de cá, com o bebê no colo. */
function Sleeve({ side, cloth, motif, stained, front = false }: { side: 'near' | 'far'; cloth: Cloth; motif: boolean; stained: boolean; front?: boolean }) {
  const def = useDef()
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Na frente do corpete o contorno para antes do ombro, para não riscar a emenda. */}
      {front && <path data-r={`${side}.sleeve`} fill={cloth.edge} stroke={cloth.edge} strokeWidth={1.3} clipPath={def.url(`ubume-${side}-shoulder`)} />}
      <path data-r={`${side}.sleeve`} fill={cloth.skin} stroke={front ? 'none' : cloth.edge} strokeWidth={1.3} style={{ paintOrder: 'stroke' }} />
      {front && <path data-r={`${side}.sleeve`} fill={def.url('ubume-drape')} />}
      <path data-r={`${side}.sleeve.shade`} fill={cloth.shade} opacity={0.4} />
      {motif && <path data-r={`${side}.sleeve.motif`} fill="none" stroke={cloth.light} strokeWidth={0.5} opacity={0.75} clipPath={def.url(`ubume-${side}-cloth`)} />}
      {stained && <path data-r={`${side}.sleeve.stain`} fill={BLOOD.deep} opacity={0.88} />}
      <path data-r={`${side}.sleeve.folds`} fill="none" stroke={cloth.shade} strokeWidth={0.8} opacity={0.7} />
      <path data-r={`${side}.sleeve.lights`} fill="none" stroke={side === 'near' ? LAMP : cloth.light} strokeWidth={0.8} opacity={side === 'near' ? 0.3 : 0.4} />
      <path data-r={`${side}.sleeve.cuff`} fill="none" stroke={cloth.edge} strokeWidth={0.8} />
    </g>
  )
}

function Skirt({ cloth, motif, stained }: { cloth: Cloth; motif: boolean; stained: boolean }) {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path data-r="skirt.skin" fill={cloth.skin} />
      <path data-r="skirt.skin" fill={def.url('ubume-drape')} />
      {motif && <path data-r="skirt.motif" stroke={cloth.light} strokeWidth={0.5} opacity={0.75} />}
      {stained && (
        <g data-r="stain">
          <path data-r="stain.0" fill="#8E3034" opacity={0.6} />
          <path data-r="stain.1" fill={BLOOD.wet} opacity={0.82} />
          <path data-r="stain.2" fill={BLOOD.deep} opacity={0.9} />
          <path data-r="stain.runs" stroke={BLOOD.dry} strokeWidth={2} opacity={0.75} />
          <path data-r="stain.fresh" stroke={BLOOD.gleam} strokeWidth={1.1} opacity={0.8} />
        </g>
      )}
      <path data-r="skirt.folds" stroke={stained ? '#2E1518' : cloth.shade} strokeWidth={0.9} opacity={0.6} />
      <path data-r="skirt.lights" stroke={cloth.light} strokeWidth={0.9} opacity={0.4} />
      <path data-r="skirt.lap" stroke={cloth.edge} strokeWidth={0.8} opacity={0.65} />
      <path data-r="skirt.edge" stroke={cloth.edge} strokeWidth={0.9} />
    </g>
  )
}

function Bodice({ cloth, motif }: { cloth: Cloth; motif: boolean }) {
  const def = useDef()
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path data-r="robe.skin" fill={cloth.skin} />
      <path data-r="robe.skin" fill={def.url('ubume-drape')} />
      {motif && <path data-r="robe.motif" stroke={cloth.light} strokeWidth={0.5} opacity={0.75} />}
      <path data-r="robe.soft" stroke={cloth.shade} strokeWidth={4} opacity={0.17} />
      <path data-r="robe.folds" stroke={cloth.shade} strokeWidth={0.8} opacity={0.65} />
      <path data-r="robe.lights" stroke={cloth.light} strokeWidth={0.9} opacity={0.45} />
      <path data-r="robe.edge" stroke={cloth.edge} strokeWidth={0.9} />
      {(['under', 'over'] as const).map((part) => (
        <g key={part}>
          <path data-r={`collar.${part}`} stroke={cloth.edge} strokeWidth={6.6} strokeLinecap="butt" />
          <path data-r={`collar.${part}`} stroke={cloth.collar} strokeWidth={5.4} strokeLinecap="butt" />
          <path data-r={`collar.${part}`} stroke={cloth.shade} strokeWidth={0.6} opacity={0.6} strokeLinecap="butt" />
        </g>
      ))}
    </g>
  )
}

/** Faixa da cintura: o obi estreito da moça ou o cordão da mortalha, com as pontas molhadas. */
function Sash({ cloth, wide }: { cloth: Cloth; wide: boolean }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {wide ? (
        <g>
          <path d="M334 181.6C348 186 376 186 390 181.4L390.6 194.4C376 199 348 199 333.4 194.8Z" fill={cloth.sash} stroke={cloth.edge} strokeWidth={0.9} />
          <path d="M334.4 185.4C348 189.4 376 189.4 390 185M334 190.6C348 195 376 195 390.4 190.4" fill="none" stroke={cloth.sashShade} strokeWidth={0.8} opacity={0.7} />
          <path d="M336 183.4C350 187.4 374 187.4 388 183" fill="none" stroke="#E8C48A" strokeWidth={0.8} opacity={0.6} />
          {/* Cordão por cima, atado do lado de cá. */}
          <path d="M333.8 188.4C348 192.4 376 192.4 390.4 188" fill="none" stroke="#7A2430" strokeWidth={2} />
          <path d="M350 191.4q-3.6 -3 -6.6 -0.4q3 3 6.6 0.4q3.6 -2.6 6.6 0.4q-3.4 2.6 -6.6 -0.4M349.4 192.4q-1.6 7 -4 12M351 192.4q1 7 0 13" fill="none" stroke="#9A3440" strokeWidth={1.5} />
        </g>
      ) : (
        <g>
          <path d="M334.6 186.4C348 190.4 376 190.4 389.6 186.2L390 191.4C376 195.8 348 195.8 334.2 191.8Z" fill={cloth.sash} stroke={cloth.edge} strokeWidth={0.8} />
          <path d="M336 189.2C350 193 374 193 388.6 188.8" fill="none" stroke={cloth.sashShade} strokeWidth={0.7} opacity={0.8} />
          <path d="M344 192q-4 -4.4 -7 -0.6q2.6 3.6 7 0.6q4.6 -3 6.6 1q-3 2.6 -6.6 -1M343.4 193q-3.4 9 -5 19M345 193q0.4 9 -0.6 21" fill="none" stroke={cloth.edge} strokeWidth={2.8} />
          <path d="M344 192q-4 -4.4 -7 -0.6q2.6 3.6 7 0.6q4.6 -3 6.6 1q-3 2.6 -6.6 -1M343.4 193q-3.4 9 -5 19M345 193q0.4 9 -0.6 21" fill="none" stroke={cloth.sash} strokeWidth={1.7} />
        </g>
      )}
    </g>
  )
}

/** Mão de cá: espalmada por baixo do que ela carrega ou fechada no pano vazio, com o sangue dela. */
function NearHand({ look, bloody }: { look: LimbLook; bloody: boolean }) {
  return (
    <g>
      <HandArt id="near.hand" look={look} />
      {bloody && <path data-r="near.blood" fill={BLOOD.wet} opacity={0.6} />}
      {bloody && <path data-r="near.blood.drip" fill={BLOOD.wet} />}
    </g>
  )
}

/** Hitaikakushi: o triângulo de pano branco com que se vai para o caixão, sob a franja. */
function Triangle({ stained }: { stained: boolean }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M337.4 68.9C346 66.7 362 66.8 380.3 70.8" fill="none" stroke="#4A464C" strokeWidth={2} />
      <path d="M337.4 68.7C346 66.5 362 66.6 380.3 70.6" fill="none" stroke="#E6E0D4" strokeWidth={1.2} />
      <path d="M344.4 68.1L353.8 57L364.4 68.3C358 70.3 350 70.3 344.4 68.1Z" fill="#EFEAE0" stroke="#4A464C" strokeWidth={0.7} />
      <path d="M354.4 59.3L361.8 67.6C359 68.7 356 69.1 353.6 69.2Z" fill="#77737A" opacity={0.28} />
      {stained && <path d="M357 69.2C356 67 359.4 65.7 359 63C361.4 65 363.6 66.8 364.2 68.3C362 69 359.4 69.5 357 69.2Z" fill={BLOOD.wet} opacity={0.85} />}
    </g>
  )
}

/**
 * Ubume da batalha: a morta de parto que volta com o filho nos braços, no vau de Watari, em Mino (`Watari`), com o mesmo
 * contrato das outras criaturas. Acima de 87,5% da vida é a isca: viva, de quimono de algodão, na garoa, ela pede ao aluno
 * que segure o bebê. Ao se revelar está de mortalha branca, cruzada como a dos mortos, e sangra da cintura para baixo.
 *
 * O dano vai em doze degraus (n): a costura do ventre arrebenta e as vísceras descem até o rio (3 a 9), a bochecha se rasga (4),
 * a manga e a pele do antebraço saem (5), as costelas aparecem e as mortas do Lago de Sangue saem da água para puxá-la (6), o
 * couro cabeludo (7), a garganta (8), metade do rosto (9), o olho (10) e a mandíbula (11). O que ela carrega nunca se fere: vira
 * a pedra que pesa (≤75%) e depois só o pano com folhas, como no Konjaku (≤25%). Derrotada, o pano do rito está branco, a água
 * leva o sangue e ela fica inteira, com o filho no colo.
 *
 * O corpo é o da Nure-onna (body/ e nure/) com a coreografia e a roupa dela (ubume/). Censurada (censored), ela briga de mortalha
 * limpa e molhada, inteira, com os mesmos gestos, e o rio só escurece.
 */
export function Ubume({ hp, max, event, censored = false }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const scope = useScope()
  const def = scoped(scope)
  const s = stageOf(hp, max)
  const lost = Math.round(12 * (1 - hp / max))
  const lure = hp > max * LURE
  const freed = s === 4
  const reveal = useTurnOn(!lure, 2600)
  const hide = useTurnOn(lure, 2200)
  const release = useTurnOn(freed, 3400)
  const dying = useTurnOn(freed, FLASH * 1000)
  const shift = useShift(lure ? -1 : s, 1700)
  const svg = useRef<SVGSVGElement>(null)
  useUbume(svg, { s, lure, n: censored ? 0 : lost, event })
  // Caída, ela continua como estava até o auge do clarão, e só então aparece inteira.
  const [look, n] = dying ? [3, 11] : [s, Math.min(11, lost)]
  const alive = lure || (freed && !dying)
  const skin = lure ? LURE_SKIN : SKIN[look]
  const cloth = lure ? KIMONO : SHROUD
  const tone = shade(skin, 0.62)
  const flesh = alive ? '#C98A80' : tone
  // Na libertação as feridas ainda estão lá, e a água as leva.
  const gore = !censored && !lure && (!freed || release)
  const raw = gore && !alive
  const near: LimbLook = { skin, tone, flesh, glow: LAMP, nail: alive ? '#F2DEDA' : '#8A7E92', vein: alive ? undefined : VEIN, blush: alive ? '#F29A9E' : undefined }
  const far = { ...near, glow: CLOUD_LIGHT }
  const bare = raw && n >= GLOVE_AT
  const torn = raw && n >= TORN_AT
  // As costelas que se abrem levam junto o cordão, e o couro da cabeça, o triângulo: os dois caem no rio.
  const cordless = raw && n >= RIBS_AT
  const scalped = raw && n >= SCALP_AT
  const cordFalls = useTurnOn(cordless, 2400) && !freed
  const veilFalls = useTurnOn(scalped, 2400) && !freed
  const classes = ['ubume', `s${s}`, lure ? 'lure' : '', freed ? 'freed' : '', release ? 'release' : '', reveal ? 'reveal' : '', hide ? 'hide' : '', shift && !reveal && !hide && !freed ? `shift-${shift.dir}` : '']
  // Com o bebê no colo o braço de cá atravessa na frente do corpo; ele só volta para trás depois de recolhido.
  const nursed = alive || look === 0
  const loosened = useTurnOn(!nursed, 700)
  const inArms = nursed || loosened
  const nearArm = (
    <g>
      <path data-r="near.sleeve.inner" fill={cloth.inside} />
      <ForearmArt id="near" look={near} />
      <Sleeve side="near" cloth={cloth} motif={lure} stained={raw} front={inArms} />
    </g>
  )
  const farArm = (
    <g>
      {torn ? <g clipPath={def.url('ubume-outer')}><ArmArt id="far" look={far} /></g> : <path data-r="far.sleeve.inner" fill={cloth.inside} />}
      <ForearmArt id="far" look={bare ? { ...far, ...RAW } : far} />
      {torn && <g data-r="far.fore"><Forearm bare={bare} /></g>}
      {/* No combate só a parte fora do corpo volta para a frente: o ombro fica com o corpete, sob o sangue dele. */}
      <g clipPath={gore ? def.url('ubume-outer') : undefined}><Sleeve side="far" cloth={cloth} motif={lure} stained={raw} front /></g>
      <HandArt id="far.hand" look={bare ? { ...far, ...RAW } : far} />
      {raw && <path data-r="far.blood" fill={BLOOD.wet} opacity={0.62} />}
      {raw && <path data-r="far.blood.drip" fill={BLOOD.wet} />}
    </g>
  )
  const hold = (
    <g>
      {look !== 3 && <NearHand look={near} bloody={raw} />}
      <g data-r="baby"><Bundle s={look} lure={lure} /></g>
      {look === 3 && <NearHand look={near} bloody={raw} />}
    </g>
  )
  const face = (expression: Expression, id: string) => <Face look={alive ? UBUME_FACE : CORPSE_FACE} palette={alive ? LIVE_FACE : { ...DEAD_FACE, skin }} expression={expression} id={id} />

  return (
    <Censored.Provider value={censored}>
      <DefsScope.Provider value={scope}>
        <svg ref={svg} className={classes.join(' ')} viewBox="0 0 680 330" role="img" aria-label={`Ubume com ${hp} de ${max} pontos de vida`}>
          <defs>
            <FleshDefs />
            {/* Volume do pano: a sombra dos dois lados, mais funda no de lá, longe do candeeiro. */}
            <linearGradient id={def.id('ubume-drape')} gradientUnits="userSpaceOnUse" x1="326" y1="0" x2="402" y2="0">
              <stop offset="0" stopColor={cloth.shade} stopOpacity={0.5} />
              <stop offset=".16" stopColor={cloth.shade} stopOpacity={0.06} />
              <stop offset=".5" stopColor={cloth.shade} stopOpacity={0} />
              <stop offset="1" stopColor={cloth.shade} stopOpacity={0.72} />
            </linearGradient>
            <linearGradient id={def.id('ubume-chin')} gradientUnits="userSpaceOnUse" x1="0" y1="82" x2="0" y2="134">
              <stop offset="0" stopColor={tone} stopOpacity={0.12} />
              <stop offset=".34" stopColor={tone} stopOpacity={0.4} />
              <stop offset="1" stopColor={tone} stopOpacity={0} />
            </linearGradient>
            <clipPath id={def.id('ubume-fringe')}><path d="M320 40L362 43.9L357 58.1L356 68.8L353 109.3H320Z" /></clipPath>
            {/* Metade de lá, a que ainda tem pele: só ela grita quando a de cá é osso. */}
            <clipPath id={def.id('ubume-skinned')}><path d="M320 40H359.6V72.6L355.5 76.7V90L353.8 92.9V122H320Z" /></clipPath>
            <clipPath id={def.id('ubume-near-cloth')}><path data-r="near.sleeve" /></clipPath>
            <clipPath id={def.id('ubume-far-cloth')}><path data-r="far.sleeve" /></clipPath>
            <clipPath id={def.id('ubume-lap')}><path d="M250 160H470V330H250Z" /></clipPath>
            <clipPath id={def.id('ubume-far-shoulder')}><path clipRule="evenodd" d="M0 0H680V400H0ZM372 118H399V156H372Z" /></clipPath>
            <clipPath id={def.id('ubume-near-shoulder')}><path clipRule="evenodd" d="M0 0H680V400H0ZM325 118H350V154H325Z" /></clipPath>
            <clipPath id={def.id('ubume-trunk')}><path data-r="robe.skin" /><path data-r="skirt.skin" /></clipPath>
            <clipPath id={def.id('ubume-below-cord')}><path d="M300 172H430V330H300Z" /></clipPath>
            <clipPath id={def.id('ubume-outer')}><path d="M392 60H680V330H392Z" /></clipPath>
            <clipPath id={def.id('ubume-skin-clip')}><path data-r="body.skin" /><path data-r="throat.skin" /></clipPath>
          </defs>

          <Watari s={s} lure={lure} event={event} />
          {!censored && !alive && <g className={freed ? 'ubume-sink' : undefined}><PondHands n={n} front={false} /></g>}

          <g key={event?.id} ref={steadyLoops} className={event?.kind}>
            {!alive && <Surge />}
            <g className="ubume-lift">
              <g className="ubume-body" data-r="body">
                <g className="ubume-upper" data-r="torso">
                  <HairMass id="hair.back" />
                  <HairMass id="hair.far" />
                  {inArms ? <path data-r="near.sleeve" fill={cloth.edge} stroke={cloth.edge} strokeWidth={1.5} strokeLinejoin="round" /> : nearArm}

                  <ellipse cx="361" cy="117" rx="12.6" ry="6" fill={cloth.inside} />
                  <path data-r="throat.skin" fill={skin} stroke={tone} strokeWidth={0.6} strokeOpacity={0.5} />
                  <path data-r="body.skin" fill={skin} />
                  <g clipPath={def.url('ubume-skin-clip')} fill="none" strokeLinecap="round">
                    <rect x="310" y="78" width="100" height="58" fill={def.url('ubume-chin')} />
                    <g className="ubume-head" data-r="head"><g transform={`${HEAD} ${FACE_FIT}`} opacity={0.6}><JawShade look={UBUME_FACE} color={flesh} id={def.id('ubume-jaw')} /></g></g>
                    <path data-r="throat.muscles" fill={flesh} />
                    <path data-r="throat.light" stroke={GLOW} strokeWidth={0.6} opacity={0.14} />
                    <path data-r="clavicle" stroke={tone} strokeWidth={0.8} opacity={0.45} />
                    <path data-r="clavicle.light" stroke={GLOW} strokeWidth={0.6} opacity={0.4} />
                    <path d={NOTCH} fill={flesh} opacity={0.3} transform="translate(2.2 0)" />
                  </g>
                  <path data-r="far.sleeve" fill={cloth.edge} stroke={cloth.edge} strokeWidth={1.5} strokeLinejoin="round" />
                  <Bodice cloth={cloth} motif={lure} />
                  <path data-r="far.sleeve" fill={cloth.skin} />
                  <path data-r="far.sleeve" fill={def.url('ubume-drape')} />
                  {gore && (
                    <g className="ubume-wash">
                      {n >= THROAT_AT && <Throat />}
                      <Spatter n={n} />
                      {n >= RIBS_AT && <Flank n={n} />}
                    </g>
                  )}

                  <g className="ubume-upper" data-r="skirt">
                    <Skirt cloth={cloth} motif={lure} stained={!lure && !censored} />
                    {gore && <g className="ubume-wash"><Belly n={n} /></g>}
                  </g>
                  {!cordless && <g transform={lure ? undefined : 'translate(-14.5 -19) scale(1.04 1)'}><Sash cloth={cloth} wide={lure} /></g>}

                  <g className="ubume-head" data-r="head">
                    <g transform={HEAD}>
                      {face(lure ? 'plea' : MOOD[look], 'ubume-face')}
                      {!alive && (
                        <g>
                          <g className="face-react face-hurt">{face('pain', 'ubume-hurt')}</g>
                          <g className="face-react face-shout" clipPath={raw && n >= FLAYED_AT ? def.url('ubume-skinned') : undefined}>{face('shout', 'ubume-shout')}</g>
                        </g>
                      )}
                      {gore && <g className="ubume-wash"><FaceWounds n={n} /></g>}
                      {/* Com o couro aberto, o triângulo se foi com ele e a franja só sobra do lado de lá. */}
                      {!alive && !scalped && <Triangle stained={gore} />}
                      <Crown flesh={flesh} />
                      <g clipPath={scalped ? def.url('ubume-fringe') : undefined}><Fringe spent={false} /></g>
                      {gore && n >= SCALP_AT && <g className="ubume-wash"><ScalpWound /></g>}
                    </g>
                  </g>

                  {/* No colo, a mão de lá pousa por cima do bebê; fora dele, o que ela carrega passa na frente de tudo. */}
                  {!inArms && farArm}
                  {inArms && nearArm}
                  <HairMass id="hair.near" />
                  {/* A mecha cai por cima do ombro e some atrás do antebraço e do bebê: dali para baixo o braço é repintado. */}
                  {inArms && <g clipPath={def.url('ubume-lap')}>{nearArm}</g>}
                  {hold}
                  {inArms && farArm}
                </g>
              </g>
              {!alive && !censored && <g className={freed ? 'ubume-sink' : undefined}><PondHands n={n} front /></g>}
            </g>
            {!freed && <Ladle n={lure ? 0 : n} />}
            {!alive && <Smears />}
          </g>

          <WatariFront s={s} lure={lure} event={event} />

          {cordFalls && <g className="ubume-lost" style={{ '--fall': '118px' } as CSSProperties}><g transform="translate(-14.5 -19) scale(1.04 1)"><Sash cloth={cloth} wide={false} /></g></g>}
          {veilFalls && <g className="ubume-lost" style={{ '--fall': '226px' } as CSSProperties}><g transform={HEAD}><Triangle stained /></g></g>}
          {(reveal || (shift?.dir === 'worse' && !hide && !freed)) && <g key={shift?.n}>{censored ? <Splash /> : <Rupture n={n} />}</g>}
          {shift?.dir === 'better' && !reveal && <g key={shift.n}><Mend /></g>}
          {release && <Release />}
        </svg>
      </DefsScope.Provider>
    </Censored.Provider>
  )
}
