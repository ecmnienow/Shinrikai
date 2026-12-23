import { useContext } from 'react'
import { Censored, pt, STILL } from '../../battle/art'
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
 * Asa podre, sob os ossos dela e recortada pela membrana que bate: a carne crua na beira de cada rasgo e de cada furo, a
 * que ainda cobre os dedos e as veias roxas; na de cá, os mortos.
 */
export function WingGore({ id, far }: { id: string; far: boolean }) {
  const { n } = useContext(Wounded)
  if (useContext(Censored)) return null
  const clip = `url(#${id}-clip)`
  const limp = id.includes('limp')
  return (
    <g>
      <g fill="none" clipPath={clip} opacity={far && !limp ? 0.5 : 1}>
        <use href={`#${id}-veins`} stroke="#2A0820" strokeWidth={1.5} opacity={0.6} />
        <use href={`#${id}-bones`} stroke="#4E1511" strokeWidth={6} opacity={0.65} />
        <use href={`#${id}-membrane`} stroke={CLOT} strokeWidth={8} opacity={0.45} />
        <use href={`#${id}-membrane`} stroke="#5E1712" strokeWidth={3.6} opacity={0.85} />
        <use href={`#${id}-membrane`} stroke="#A8402E" strokeWidth={1.2} strokeDasharray="9 13 3 8" opacity={0.6} />
      </g>
      {!far && !limp && HOOKS.filter(([, , until]) => n < until).map(([finger, u, , pose]) => <Hook key={finger} finger={finger} u={u} pose={pose} />)}
    </g>
  )
}
