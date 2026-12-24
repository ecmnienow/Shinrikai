import type { ReactNode } from 'react'
import { shade, useDef } from '../../battle/art'
import type { Side } from '../nure/clips'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from '../nure/Limbs'
import { HAND_BONES } from './bones'
import { RIPS } from './rot'
import { FIT } from './space'

/*
 * Peças vazias dos braços da Hone-onna: cada data-r é preenchido pelo rig (rig.ts) a cada quadro. De trás para a frente, o ombro
 * nu ou o úmero, a manga do ombro com a bolsa que pende dela, o antebraço e a mão, o punho do juban e o trecho da manga do
 * cotovelo à boca, que passa por cima deles.
 */
export type ArmLook = {
  limb: LimbLook
  /** Pano, contorno, forro e contorno do forro. */
  kimono: string
  edge: string
  juban: string
  jubanEdge: string
  bone: string
  boneEdge: string
  /** Sem censura, a carne debaixo da pele e os tendões; censurada, só a pele seca. */
  raw: boolean
  /** Isca ou faixa do combate, que decide o que há embaixo da manga: carne inteira (0), ou osso com o resto dela. */
  bony: boolean
  /** A manga rasgada no cotovelo, por onde se vê o osso: 0 inteira, 1 e 2. */
  rip: number
}
type Props = { side: Side; look: ArmLook }

function Bones({ id, count, look: { bone, boneEdge } }: { id: string; count: number; look: ArmLook }) {
  return Array.from({ length: count }, (_, i) => (
    <g key={i} strokeLinecap="round" strokeLinejoin="round">
      <path data-r={`${id}.${i}.body`} fill={shade(bone, 0.74)} stroke={boneEdge} strokeWidth={0.6} style={{ paintOrder: 'stroke' }} />
      <path data-r={`${id}.${i}.face`} fill={bone} />
      <path data-r={`${id}.${i}.gleam`} fill="none" stroke="#FFFFFF" strokeWidth={0.22} opacity={0.5} />
      <path data-r={`${id}.${i}.groove`} fill="none" stroke={boneEdge} strokeWidth={0.18} opacity={0.55} />
    </g>
  ))
}

/** Carne que sobrou: a pele do braço (fore, só a do antebraço) recortada na borda, com o músculo que se desfia por baixo dela e as abas que descolam. */
function Flesh({ id, look: { limb, raw }, fore = false }: { id: string; look: ArmLook; fore?: boolean }) {
  const def = useDef()
  const clip = def.id(`hone-${id.replace(/\./g, '-')}`)
  const part = (name: string) => ({ 'data-r': `${id}.${name}` })
  const [deep, live, inside] = raw ? ['#54241F', '#A46A54', '#7E463A'] : ['#8C8676', '#C9C2AE', shade(limb.skin, 0.72)]
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path {...part('fibres')} stroke={deep} strokeWidth={raw ? 1 : 0.6} opacity={raw ? 1 : 0.6} />
      <path {...part('fibres')} stroke={live} strokeWidth={0.3} opacity={0.85} />
      <path {...part('under')} fill={inside} stroke={shade(limb.tone, 0.8)} strokeWidth={0.22} />
      <clipPath id={clip}><path {...part('clip')} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <path {...part(fore ? 'front' : 'skin')} fill={limb.skin} stroke={limb.tone} strokeWidth={0.9} style={{ paintOrder: 'stroke' }} />
        {!fore && <path {...part('core')} fill={limb.flesh} opacity={0.18} />}
        <path {...part(fore ? 'foreshade' : 'shade')} fill={limb.flesh} opacity={0.24} />
        <path {...part(fore ? 'forelit' : 'lit')} stroke={limb.glow} strokeWidth={1.2} opacity={0.28} />
        <path {...part('lines')} stroke={limb.tone} strokeWidth={0.55} opacity={0.55} />
        <path {...part('dimple')} stroke={limb.tone} strokeWidth={0.5} opacity={0.45} />
        <path {...part('veins')} stroke={limb.vein} strokeWidth={0.5} opacity={0.5} />
        <path {...part('dry')} stroke={limb.tone} strokeWidth={0.28} opacity={0.6} />
      </g>
      <path {...part('flaps')} fill={shade(limb.skin, 0.86)} stroke={shade(limb.tone, 0.9)} strokeWidth={0.2} />
      <path {...part('curls')} fill={inside} />
    </g>
  )
}

/** O alto do braço, que só aparece onde a manga da lanterna escorregou (far.bared) ou rasgou (Rip): a pele do ombro ou o úmero com o que sobrou de carne. */
function Upper({ side, look }: Props) {
  const def = useDef()
  const id = def.id(`hone-${side}-upper`)
  return (
    <>
      <defs>
        <g id={id} transform={FIT[side]}>
          {look.bony ? <g data-r={`${side}.bones`}><Bones id={`${side}.bone.upper`} count={1} look={look} /><Flesh id={`${side}.flesh.up`} look={look} /></g> : side === 'far' && <ArmArt id="far" look={look.limb} />}
        </g>
      </defs>
      {/* Nu, o ombro emenda na pele do tronco sem contorno; censurada, o que está ao lado dele é o juban. */}
      {side === 'far' && (
        <g data-r="far.bared">
          <use href={`#${id}`} />
          {look.raw && <g clipPath={def.url('hone-torso-clip')}><circle cx="397.6" cy="104.4" r="9.6" fill={def.url('hone-skin-joint')} /></g>}
        </g>
      )}
    </>
  )
}

function Lower({ side, look, children }: Props & { children?: ReactNode }) {
  const def = useDef()
  const { limb, raw } = look
  if (!look.bony) {
    return (
      <>
        <g transform={FIT[side]}>
          <ForearmArt id={side} look={limb} />
          <HandArt id={`${side}.hand`} look={limb} />
        </g>
        {children}
        {side === 'far' && <g transform={FIT.far}><HandArt id="far.grip" look={limb} /></g>}
      </>
    )
  }
  const cords = raw && (
    <g fill="none">
      <path data-r={`${side}.flesh.cords`} stroke="#6A3228" strokeWidth={0.5} opacity={0.85} />
      <path data-r={`${side}.flesh.cords`} stroke="#D8B498" strokeWidth={0.2} opacity={0.8} />
    </g>
  )
  return (
    <>
      <g transform={FIT[side]}>
        <g id={def.id(`hone-${side}-fore`)} data-r={`${side}.bones`}>
          <Bones id={`${side}.bone.fore`} count={2} look={look} />
          {cords}
          <Flesh id={`${side}.flesh.low`} look={look} fore />
        </g>
        <g data-r={`${side}.bones`}>
          {side === 'near' ? <Bones id="near.bone.hand" count={HAND_BONES.root + HAND_BONES.rays} look={look} /> : <Bones id="far.bone.root" count={HAND_BONES.root} look={look} />}
        </g>
      </g>
      {children}
      {side === 'far' && <g transform={FIT.far}><g data-r="far.bones"><Bones id="far.bone.rays" count={HAND_BONES.rays} look={look} /></g></g>}
    </>
  )
}

/** Pano podre em volta do cotovelo (rot.ts): o osso no escuro, a sombra da borda por dentro, a trama desfiada e as abas que pendem. */
function Rip({ side, look: { rip, kimono, edge } }: Props) {
  const def = useDef()
  if (!rip) return null
  const { d, fuzz, warp } = RIPS[rip - 1]
  const clip = `hone-${side}-rip`
  const place = `${side}.rip`
  const rot = `${side}.rot`
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g data-r={place}><ellipse cx={rip > 1 ? -10 : -4} rx={rip > 1 ? 16 : 11} ry="7" fill={def.url('hone-rot')} /></g>
      <clipPath id={def.id(clip)}><path data-r={place} d={d} /></clipPath>
      <g clipPath={def.url(clip)}>
        <rect width="680" height="330" fill="#120C10" />
        <use href={`#${def.id(`hone-${side}-upper`)}`} />
        <g transform={FIT[side]}><use href={`#${def.id(`hone-${side}-fore`)}`} /></g>
        <g data-r={place} stroke="#070408">
          <path d={d} strokeWidth={4} opacity={0.26} />
          <path d={d} strokeWidth={2} opacity={0.34} />
          <path d={d} strokeWidth={0.8} opacity={0.4} />
        </g>
      </g>
      <g data-r={place}>
        <path d={warp} stroke={shade(kimono, 0.6)} strokeWidth={0.2} />
        <path d={fuzz} stroke={shade(kimono, 0.7)} strokeWidth={0.2} />
      </g>
      <path data-r={`${rot}.flap`} fill={edge} opacity={0.24} transform="translate(0.9 1)" />
      <path data-r={`${rot}.flap`} fill={shade(kimono, 0.86)} />
      <path data-r={`${rot}.fold`} stroke={edge} strokeWidth={0.9} opacity={0.2} />
      <path data-r={`${rot}.back`} fill={shade(kimono, 0.56)} />
      <path data-r={`${rot}.threads`} stroke={shade(kimono, 0.68)} strokeWidth={0.22} />
    </g>
  )
}

/** O braço inteiro; children é o que a mão segura, entre a palma e os dedos, e paint, a estampa numa caixa de 36 por 62 com a barra em y = 0; behind passa por trás do pulso, e chest, o que ela traz no peito, na frente do ombro da manga. */
export function SleevedArm({ side, look, paint, behind, chest, children }: Props & { paint: ReactNode; behind?: ReactNode; chest?: ReactNode; children?: ReactNode }) {
  const def = useDef()
  const id = `${side}.sleeve`
  const clip = `hone-${side}-sleeve`
  const { kimono, edge, juban, jubanEdge } = look
  const cloth = (part: string) => (
    <>
      <path data-r={`${id}.${part}`} fill={kimono} />
      <path data-r={`${id}.${part}`} fill={def.url('hone-limb')} opacity={0.5} />
    </>
  )
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Upper side={side} look={look} />
      {/* O pano do tronco clareia até a cor do da manga, para o ombro não emendar. */}
      <g clipPath={def.url('hone-torso-clip')}><circle data-r={`${side}.joint`} cx={side === 'near' ? 357.4 : 398.6} cy="106" r={side === 'near' ? 9 : 12} fill={def.url('hone-joint')} /></g>
      <path data-r={`${id}.rim.juban`} fill="none" stroke={juban} strokeWidth={2} />
      <g fill="none" stroke={edge} strokeWidth={1}>
        <path data-r={`${id}.edge`} />
        <path data-r={`${id}.bag`} />
      </g>
      <path data-r={`${id}.bag`} fill={kimono} />
      <path data-r={`${id}.tube`} fill={kimono} />
      <clipPath id={def.id(clip)}><path data-r={`${id}.bag`} /></clipPath>
      <g clipPath={def.url(clip)}>
        <g data-r={`${id}.paint`}>{paint}</g>
        <path data-r={`${id}.shade`} fill={edge} opacity={0.13} />
        <path data-r={`${id}.light`} fill="#FFFFFF" opacity={0.3} />
        <path data-r={`${id}.within`} fill={juban} />
      </g>
      <path data-r={`${id}.lining`} fill="none" stroke={juban} strokeWidth={1.3} />
      <path data-r={`${id}.under`} fill={edge} opacity={0.14} />
      <path data-r={`${id}.rim`} fill="none" stroke={shade(kimono, 0.8)} strokeWidth={2.2} />
      {chest}
      {behind}
      <Lower side={side} look={look}>{children}</Lower>
      <path data-r={`${id}.cuff`} fill={juban} stroke={jubanEdge} strokeWidth={0.4} />
      <path data-r={`${id}.cuff`} fill={def.url('hone-kanoko')} />
      <path data-r={`${id}.cuff.end`} fill="none" stroke="#F0C0C8" strokeWidth={0.5} strokeDasharray="0.6 1.4" opacity={0.8} />
      <path data-r={`${id}.sides`} fill="none" stroke={edge} strokeWidth={1} />
      {cloth('fore')}
      <path data-r={`${id}.creases`} fill="none" stroke={edge} strokeWidth={0.5} opacity={0.3} />
      <path data-r={`${id}.mouth`} fill="none" stroke={shade(kimono, 0.55)} strokeWidth={0.9} />
      <Rip side={side} look={look} />
    </g>
  )
}
