import { useContext } from 'react'
import { Censored, pt, STILL, useDef } from '../../battle/art'
import { ClockContext, fingerAt, WING_EVERY, WING_TIMES, wingCyclePoses, wingJoints, type WingPose } from '../Dragon'
import { Hooked } from './Dead'
import { CLOT } from './flesh'
import { Wounded } from './wounded'

// Mortos nas asas (Völuspá 66): o dedo em que cada um está, a fração dele, o degrau em que cai e a pose.
const HOOKS: [number, number, number, number][] = [[2, 0.84, 9, 0], [1, 0.8, 4, 2], [3, 0.92, 7, 1]]

// O ponto do dedo em cada quadro do ciclo da asa, no mesmo relógio da membrana.
function Hook({ finger, u, pose: held }: { finger: number; u: number; pose: number }) {
  const { s } = useContext(Wounded)
  const clock = useContext(ClockContext)
  const at = (pose: WingPose) => {
    const { wrist, tips } = wingJoints(pose)
    return pt(fingerAt(wrist, tips[finger], u))
  }
  const poses = wingCyclePoses(s)
  const dur = WING_EVERY[s]
  return (
    <g transform={`translate(${at(poses[0])})`}>
      {dur > 0 && !STILL && <animateTransform key={dur} attributeName="transform" type="translate" values={poses.map(at).join(';')} keyTimes={WING_TIMES} dur={`${dur}s`} begin={clock.run('wing', dur)} repeatCount="indefinite" />}
      <Hooked pose={held} delay={held * 0.8} />
    </g>
  )
}

/**
 * Pele da asa, sob os ossos (as formas são de membrane.ts): o couro com a luz de cima, o bojo entre os dedos, a sombra que
 * cada dedo faz nela, as pregas e os vasos; e a carne: a que ainda reveste os ossos e a beira ressecada dos rasgos. Na de
 * cá, os mortos. A de lá, atrás, leva só o volume.
 */
export function WingSkin({ id, far }: { id: string; far: boolean }) {
  const { n } = useContext(Wounded)
  const def = useDef()
  const censored = useContext(Censored)
  const limp = id.includes('limp')
  const behind = far && !limp
  const clip = `${id}-skin-${far ? 'far' : 'near'}`
  return (
    <g>
      <clipPath id={clip}><use href={`#${id}-membrane`} clipRule="evenodd" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <use href={`#${id}-membrane`} fill={def.url('lich-wing')} fillRule="evenodd" opacity={behind ? 0.35 : 1} />
        {!behind && <use href={`#${id}-swell`} fill="#C98A68" opacity={0.13} />}
        <use href={`#${id}-billow`} fill="#0C0706" opacity={0.26} />
        {!behind && (
          <>
            <use href={`#${id}-crease`} fill="#0C0706" opacity={0.32} />
            <use href={`#${id}-folds`} fill="#0C0706" opacity={0.3} />
            <use href={`#${id}-folds`} fill="#E0B08E" opacity={0.12} transform="translate(-0.7 -1.3)" />
            <use href={`#${id}-vessels`} fill="none" stroke={censored ? '#1C1512' : '#3A0E1C'} strokeWidth={1} strokeLinecap="round" opacity={0.5} />
          </>
        )}
        {(behind ? ['scorch'] : ['trail', 'singe', 'scorch']).map((band) => <use key={band} href={`#${id}-${band}`} fill={censored ? '#120F0B' : '#3A0B0A'} opacity={0.2} />)}
        {!censored && (
          <>
            {!behind && <use href={`#${id}-meat`} fill={CLOT} opacity={0.55} transform="translate(0.6 1.4)" />}
            <use href={`#${id}-meat`} fill={behind ? '#3E120E' : def.url('lich-wing-meat')} />
          </>
        )}
        {/* Espessura do couro nos furos e na beira: escuro por dentro, com um fio de carne. */}
        {!behind && <use href={`#${id}-membrane`} fill="none" stroke="#0E0605" strokeWidth={3} opacity={0.45} />}
        <use href={`#${id}-membrane`} fill="none" stroke={censored ? '#5E5140' : '#8A3426'} strokeWidth={0.9} opacity={behind ? 0.3 : 0.55} />
      </g>
      {!censored && !far && !limp && HOOKS.filter(([, , until]) => n < until).map(([finger, u, , pose]) => <Hook key={finger} finger={finger} u={u} pose={pose} />)}
    </g>
  )
}

/** Ossos da asa por cima da pele, roliços, com a garra do polegar. */
export function WingBones({ id, far }: { id: string; far: boolean }) {
  const behind = far && !id.includes('limp')
  return (
    <g>
      {/* O contorno vai por baixo de todos, para as juntas não ficarem riscadas. */}
      <use href={`#${id}-bones`} fill="none" stroke="#1A110C" strokeWidth={1.5} strokeLinejoin="round" />
      <use href={`#${id}-bones`} fill={behind ? '#4A4032' : '#94856A'} />
      <use href={`#${id}-shade`} fill="#22150F" opacity={0.55} />
      {!behind && <use href={`#${id}-light`} fill="#F6E8C8" opacity={0.6} />}
      <use href={`#${id}-thumb`} fill="url(#dragon-claw)" stroke="#3A2A22" strokeWidth={0.6} />
    </g>
  )
}

export function WingDefs() {
  const def = useDef()
  return (
    <>
      {/* Couro velho: a luz fria pega no alto, perto do pulso, atravessa a pele avermelhada e morre junto do corpo. */}
      <linearGradient id={def.id('lich-wing')} gradientUnits="userSpaceOnUse" x1="350" y1="30" x2="470" y2="200">
        <stop offset="0" stopColor="#8E6A54" />
        <stop offset=".3" stopColor="#6A4438" />
        <stop offset=".62" stopColor="#3E2A26" />
        <stop offset="1" stopColor="#1A1614" />
      </linearGradient>
      <linearGradient id={def.id('lich-wing-meat')} gradientUnits="userSpaceOnUse" x1="350" y1="30" x2="470" y2="200">
        <stop offset="0" stopColor="#7A2E22" />
        <stop offset=".5" stopColor="#541C15" />
        <stop offset="1" stopColor="#2E0E0B" />
      </linearGradient>
    </>
  )
}
