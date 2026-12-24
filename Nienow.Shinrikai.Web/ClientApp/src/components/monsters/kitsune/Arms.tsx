import type { ReactNode } from 'react'
import { useDef } from '../../battle/art'
import type { Side } from '../nure/clips'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from '../nure/Limbs'
import { Lantern, Moths, Pole } from './Charms'
import { EDGE } from './coat'
import { Hem, SleevePaint } from './Kimono'
import { FOLD, SILK } from './silk'

/*
 * Braços da moça da estrada: os da Nure-onna (nure/Limbs.tsx), que o rig (rig.ts) preenche a cada quadro, com a manga de
 * furisode por cima. Tudo aqui está no espaço do tronco dela lá; InArms o leva ao ombro deste corpo.
 */
export const WOMAN_SKIN = '#F8E2D4'
const LOOKS: Record<Side, LimbLook> = {
  near: { skin: WOMAN_SKIN, tone: '#A88C80', flesh: '#C98A80', glow: '#CFE6FF', nail: '#F2DEDA', blush: '#F29A9E', vein: '#8AA0C0' },
  far: { skin: WOMAN_SKIN, tone: '#A88C80', flesh: '#C98A80', glow: '#FFFFFF', nail: '#F2DEDA', blush: '#F29A9E', vein: '#8AA0C0' },
}
/** Tamanho do braço no corpo realista, em que a cabeça é menor. */
export const REAL_ARMS = 0.8
// Do ombro do rig, em (332, 136) e (389, 137), para o do corpo posto (Kitsune.tsx, pose e toReal).
const FIT: Record<Side, [sd: string, real: string]> = {
  near: ['translate(-2.9 1)', `translate(329 114) scale(${REAL_ARMS}) translate(-332 -136)`],
  far: ['translate(-2.9 -1)', `translate(385.6 113) scale(${REAL_ARMS}) translate(-389 -137)`],
}
/** kept: o braço já vem no lugar, e o mapa do corpo realista não mexe no que muda a cada quadro. */
export const InArms = ({ side, real, children }: { side: Side; real: boolean; children: ReactNode }) => <g className="kept" transform={FIT[side][Number(real)]}>{children}</g>

/** Contorno da manga, que vai atrás do tronco: por cima dele, riscaria a emenda do ombro. */
export const SleeveEdge = ({ side }: { side: Side }) => (
  <g className="garment" fill={EDGE} stroke={EDGE} strokeWidth={1.4} strokeLinejoin="round">
    <path data-r={`${side}.sleeve.tube`} />
    <path data-r={`${side}.sleeve.bag`} />
  </g>
)

/** Avesso vermelho da boca, com a manga de baixo (juban), atrás do antebraço que sai dela. */
const SleeveMouth = ({ id }: { id: string }) => (
  <g className="garment">
    <path data-r={`${id}.inside`} fill="#7A2214" stroke="#4E140A" strokeWidth={0.6} strokeLinejoin="round" />
    <path data-r={`${id}.juban`} fill="none" stroke="#F4F1F6" strokeWidth={1.1} strokeLinecap="round" />
  </g>
)

/**
 * O pano da manga com a pintura, as dobras e as barras. fore é só o que pende do antebraço, com contorno próprio, para passar na
 * frente do corpo sem levar junto o ombro.
 */
function SleeveCloth({ side, fore = false }: { side: Side; fore?: boolean }) {
  const def = useDef()
  const id = `${side}.sleeve`
  const clip = `nogi-${side}-sleeve${fore ? '-fore' : ''}`
  return (
    <g className="garment" strokeLinecap="round" strokeLinejoin="round">
      {fore && (
        <>
          <clipPath id={def.id(`${clip}-edge`)}><path data-r={`${id}.outside`} clipRule="evenodd" /></clipPath>
          <path data-r={`${id}.bag`} fill="none" stroke={EDGE} strokeWidth={1.4} clipPath={def.url(`${clip}-edge`)} />
        </>
      )}
      <clipPath id={def.id(clip)}>{!fore && <path data-r={`${id}.tube`} />}<path data-r={`${id}.bag`} /></clipPath>
      {!fore && <path data-r={`${id}.tube`} fill={SILK} />}
      <path data-r={`${id}.bag`} fill={SILK} />
      <g clipPath={def.url(clip)}>
        <g data-r={`${id}.paint`}><SleevePaint side={side} /></g>
        <path data-r={`${id}.shade`} fill={FOLD} opacity={0.2} />
        <path data-r={`${id}.deep`} fill="#3E4066" opacity={0.24} />
        <path data-r={`${id}.light`} fill="#FFFFFF" opacity={0.42} />
        <g data-r={`${id}.relief`}>
          <path data-r={`${id}.under`} fill={FOLD} opacity={0.26} />
          <path data-r={`${id}.over`} fill="none" stroke="#FFFFFF" strokeWidth={2.4} opacity={0.5} />
          <path data-r={`${id}.creases`} fill="none" stroke={FOLD} strokeWidth={0.8} opacity={0.45} />
        </g>
        {!fore && <path data-r={`${id}.seam`} fill="none" stroke={FOLD} strokeWidth={0.6} />}
        {side === 'near' ? <path d="M200 60H340V290H200Z" fill={def.url('nogi-lamp')} /> : <path d="M330 40H480V290H330Z" fill="#4A4668" opacity={0.14} />}
      </g>
      {fore && (
        <>
          <clipPath id={def.id(`${clip}-tube`)}><path data-r={`${id}.tube`} /></clipPath>
          <path data-r={`${id}.crook`} fill={FOLD} clipPath={def.url(`${clip}-tube`)} />
        </>
      )}
      <Hem data-r={`${id}.hem`} w={2.6} />
      <Hem data-r={`${id}.lip`} w={1.8} />
    </g>
  )
}

const Forearm = ({ side }: { side: Side }) => (
  <>
    <SleeveMouth id={`${side}.sleeve`} />
    <ForearmArt id={side} look={LOOKS[side]} />
    <path className="garment" data-r={`${side}.sleeve.cast`} fill="none" stroke="#7A4A46" strokeWidth={3} opacity={0.22} />
  </>
)

/** Braço nu, que o quimono cobre; vai atrás do tronco, e ShoulderSkin apaga, por cima, a borda do tronco na emenda do ombro. */
export const BareArm = ({ side }: { side: Side }) => <ArmArt id={side} look={LOOKS[side]} />
export function ShoulderSkin({ side }: { side: Side }) {
  const def = useDef()
  return (
    <>
      <clipPath id={def.id(`nogi-${side}-shoulder`)}><circle cx={side === 'near' ? 332 : 389} cy="136" r="13" /></clipPath>
      <path data-r={`${side}.skin`} fill={WOMAN_SKIN} clipPath={def.url(`nogi-${side}-shoulder`)} />
    </>
  )
}

/** Braço de cá: a vara passa entre a palma (near.hand) e os dedos que se fecham nela (near.grip), e a lanterna pende da ponta. */
export function LanternArm({ real }: { real: boolean }) {
  return (
    <>
      <Forearm side="near" />
      <HandArt id="near.hand" look={LOOKS.near} />
      <g data-r="pole"><Pole /></g>
      <g data-r="lantern">
        <g transform={real ? `scale(${1 / REAL_ARMS})` : undefined}>
          <g className="nogitsune-lantern-gust"><g className="nogitsune-lantern"><Lantern /></g></g>
          <Moths />
        </g>
      </g>
      <HandArt id="near.grip" look={LOOKS.near} />
      <SleeveCloth side="near" />
    </>
  )
}

/** Braço de lá no lugar dele, atrás do seio e do laço da faixa. */
export function FarArm() {
  return (
    <>
      <Forearm side="far" />
      <SleeveCloth side="far" />
    </>
  )
}

/**
 * A mão de lá, sempre na frente, e o que pende do antebraço (far.front), só enquanto o gesto passa na frente do corpo. children é a
 * mecha que ela segura, entre a palma (far.hand) e os dedos que a prendem (far.grip).
 */
export function FarHand({ children }: { children?: ReactNode }) {
  return (
    <>
      <g data-r="far.front">
        <Forearm side="far" />
        <SleeveCloth side="far" fore />
      </g>
      <HandArt id="far.hand" look={LOOKS.far} />
      {children}
      <HandArt id="far.grip" look={LOOKS.far} />
    </>
  )
}
