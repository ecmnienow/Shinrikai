import type { ArmBones } from '../body/arm'
import type { Side } from '../body/clips'
import { fix, type V3 } from '../body/kin'

/*
 * O braço comum (body/arm.ts: 46 + 38,5 + mão de 27, ombros em (332, 136) e (389, 137)) no corpo da Hone-onna, que é menor e está de
 * três quartos: cada braço vai para o ombro dela com o mesmo encolhimento. near é o que se estende para o aluno e far, o da
 * lanterna. Os gestos e o pano são medidos na cena; a mão e os ossos, no espaço do rig.
 */
const K = 0.957
const SEATS: Record<Side, [rig: V3, scene: V3]> = { near: [[332, 136, 0], [360, 102, 0]], far: [[389, 137, 0], [399, 103, 0]] }
export const FIT = Object.fromEntries(Object.entries(SEATS).map(([side, [[x, y], [sx, sy]]]) => [side, `translate(${fix(sx - K * x)} ${fix(sy - K * y)}) scale(${K})`])) as Record<Side, string>
export const toScene = (side: Side, v: V3): V3 => {
  const [rig, scene] = SEATS[side]
  return v.map((n, i) => scene[i] + K * (n - rig[i])) as V3
}
export const toRig = (side: Side, v: V3): V3 => {
  const [rig, scene] = SEATS[side]
  return v.map((n, i) => rig[i] + (n - scene[i]) / K) as V3
}
export const inScene = (side: Side, { shoulder, elbow, wrist, ...rest }: ArmBones): ArmBones =>
  ({ ...rest, shoulder: toScene(side, shoulder), elbow: toScene(side, elbow), wrist: toScene(side, wrist) })
