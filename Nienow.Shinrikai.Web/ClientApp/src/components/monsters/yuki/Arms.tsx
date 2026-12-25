import type { ReactNode } from 'react'
import { useDef, type Pt } from '../../battle/art'
import type { Side } from '../body/clips'
import { ForearmArt, HandArt, type LimbLook } from '../body/Limbs'
import { EDGE, ICE, SLEEVE_SPOTS } from './look'

/*
 * Braços da mulher das neves: os comuns (body/Limbs.tsx), que o rig (rig.ts) preenche a cada quadro, com a manga branca por
 * cima. O tubo do ombro (UpperSleeve) fica no tronco, sob o cabelo; o antebraço e o que pende dele (LowerArm) passam na frente.
 */
const FOLD = '#6E86A3'
/** Barra rasgada, na caixa da pintura da manga (body/sleeve.ts): dois rasgos que sobem, os farrapos entre eles e o retalho que falta. */
const RAGS: Pt[] = [[322, 218], [314, 221], [309, 208], [305, 190], [302, 209], [297, 223], [292, 214], [288, 219], [283, 203], [277, 200], [272, 207], [268, 196], [265, 178], [262, 199], [257, 214], [252, 209], [246, 213]]
const RAG_LINE = RAGS.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
const RAG_CLIP = `M130 -900H440V232H330${RAG_LINE.replace('M', 'L')}L240 232H130Z`

/** O pano sempre a prumo: quando ela deita, este grupo desfaz o giro do tronco. */
const Hang = ({ children }: { children: ReactNode }) => <g data-r="hang">{children}</g>

/** Contorno do braço de cima, que vai atrás do tronco: é a silhueta dele fora do corpo. */
export const SleeveEdge = ({ side }: { side: Side }) => (
  <Hang><path data-r={`${side}.sleeve.tube`} fill="none" stroke={EDGE} strokeWidth={1.4} strokeOpacity={0.6} /></Hang>
)

/** Relevo do tubo do braço, comum ao braço de cima e ao cotovelo. */
const TubeShade = ({ id }: { id: string }) => (
  <g data-r={`${id}.relief`}>
    <path data-r={`${id}.under`} fill={FOLD} opacity={0.22} />
    <path data-r={`${id}.over`} fill="none" stroke="#FFFFFF" strokeWidth={2.4} opacity={0.6} />
    <path data-r={`${id}.creases`} fill="none" stroke={FOLD} strokeWidth={0.8} opacity={0.4} />
  </g>
)

export function UpperSleeve({ side, cloth }: { side: Side; cloth: string }) {
  const def = useDef()
  const id = `${side}.sleeve`
  const [x, y] = side === 'near' ? [332, 136] : [389, 137]
  return (
    <g strokeLinecap="round">
      <clipPath id={def.id(`yuki-${side}-tube`)}><path data-r={`${id}.tube`} /></clipPath>
      {/* No ombro o pano tem o mesmo degradê do tronco (yuki-cloth), que se perde a caminho do cotovelo. */}
      <linearGradient id={def.id(`yuki-${side}-tone`)} gradientUnits="userSpaceOnUse" x1="319" y1="0" x2="400" y2="0">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
        <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset="1" stopColor="#4F6A8C" stopOpacity={0.32} />
      </linearGradient>
      <radialGradient id={def.id(`yuki-${side}-fade`)}>
        <stop offset=".3" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>
      <mask id={def.id(`yuki-${side}-shoulder`)} maskUnits="userSpaceOnUse" x={x - 32} y={y - 32} width="64" height="64"><circle cx={x} cy={y} r="32" fill={def.url(`yuki-${side}-fade`)} /></mask>
      {/* Por cima do tronco o contorno para antes do ombro, para não riscar a emenda. */}
      <clipPath id={def.id(`yuki-${side}-below`)}><path clipRule="evenodd" d={`M0 0H680V400H0ZM${x - 15} ${y}a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z`} /></clipPath>
      <g clipPath={def.url(`yuki-${side}-below`)}><SleeveEdge side={side} /></g>
      <Hang>
        <path data-r={`${id}.tube`} fill={cloth} />
        <g clipPath={def.url(`yuki-${side}-tube`)}>
          <path d="M230 60H500V300H230Z" fill={def.url(`yuki-${side}-tone`)} mask={def.url(`yuki-${side}-shoulder`)} />
          <TubeShade id={id} />
          <path data-r={`${id}.seam`} fill="none" stroke={FOLD} strokeWidth={0.6} />
        </g>
      </Hang>
    </g>
  )
}

/** Antebraço nu, o que está gravado nele (marks) e o pano que pende do cotovelo; torn é a manga rasgada e motif, o traçado do estampado. */
export function LowerArm({ side, cloth, look, torn, motif, marks, children }: { side: Side; cloth: string; look: LimbLook; torn: boolean; motif: string; marks?: ReactNode; children?: ReactNode }) {
  const def = useDef()
  const id = `${side}.sleeve`
  const clip = `yuki-${side}-bag`
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Hang>
        <path data-r={`${id}.inside`} fill="#9DB4CE" stroke={EDGE} strokeWidth={0.5} />
        <path data-r={`${id}.juban`} fill="none" stroke="#FFFFFF" strokeWidth={1.1} />
      </Hang>
      <ForearmArt id={side} look={look} />
      {marks}
      <Hang>
        <path data-r={`${id}.cast`} fill="none" stroke="#4F6A8C" strokeWidth={3} opacity={0.2} />
        <clipPath id={def.id(clip)}><path data-r={`${id}.bag`} /></clipPath>
        <clipPath id={def.id(`${clip}-edge`)}><path data-r={`${id}.outside`} clipRule="evenodd" /></clipPath>
        <clipPath id={def.id(`${clip}-rags`)}><path data-r={`${id}.rags`} d={RAG_CLIP} /></clipPath>
        <g clipPath={torn ? def.url(`${clip}-rags`) : undefined}>
          <path data-r={`${id}.bag`} fill="none" stroke={EDGE} strokeWidth={1.4} strokeOpacity={0.6} clipPath={def.url(`${clip}-edge`)} />
          <path data-r={`${id}.bag`} fill={cloth} />
          <g clipPath={def.url(clip)}>
            <g data-r={`${id}.paint`}>
              <path d="M200 130H370V290H200Z" fill={def.url('yuki-bag')} />
            </g>
            <g fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5}>{SLEEVE_SPOTS[side].map((_, k) => <path key={k} data-r={`${id}.spot.${k}`} d={motif} />)}</g>
            <path data-r={`${id}.shade`} fill={FOLD} opacity={0.17} />
            <path data-r={`${id}.deep`} fill="#4F6A8C" opacity={0.18} />
            <path data-r={`${id}.light`} fill="#FFFFFF" opacity={0.6} />
            <TubeShade id={id} />
            {torn && <path data-r={`${id}.rags`} d={RAG_LINE} fill="none" stroke={EDGE} strokeWidth={1.8} opacity={0.8} />}
            <g data-r={`${id}.paint`}>{children}</g>
          </g>
          <clipPath id={def.id(`${clip}-tube`)}><path data-r={`${id}.tube`} /></clipPath>
          <path data-r={`${id}.crook`} fill={FOLD} clipPath={def.url(`${clip}-tube`)} />
          <path data-r={`${id}.hem`} fill="none" stroke="#FFFFFF" strokeWidth={1.5} opacity={0.8} />
          <path data-r={`${id}.lip`} fill="none" stroke={EDGE} strokeWidth={3} strokeOpacity={0.5} />
          <path data-r={`${id}.lip`} fill="none" stroke="#E4F0FA" strokeWidth={2.2} />
        </g>
      </Hang>
      <HandArt id={`${side}.hand`} look={look} />
    </g>
  )
}

/** Rachadura no gelo: o brilho largo por baixo e o fio escuro por cima. */
export const Crack = ({ d }: { d: string }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#E6F6FF" strokeWidth={2.6} opacity={0.8} />
    <path d={d} stroke={ICE} strokeWidth={0.9} />
  </g>
)
