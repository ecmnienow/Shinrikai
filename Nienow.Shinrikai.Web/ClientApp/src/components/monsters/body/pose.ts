import { posture } from './arm'
import type { Clip, Side } from './clips'
import { mixGrip, turnOnScreen, type Grip } from './hand'
import { lerp, mix3, ramp, type V3 } from './kin'

/*
 * Pose de um braço e como ela se compõe a cada instante: o repouso da faixa, a passagem de uma faixa a outra e as reações que correm
 * por cima. A coreografia, o que cada uma faz com as mãos, fica no gestures.ts dela.
 */
export type Pose = { wrist: V3; pole: V3; turn: number; flex: number; tilt: number; grip: Grip }
/** Marcos do relógio do svg em que cada coisa começou; muito antes do começo quando já estava assim desde a montagem. */
export type Marks = { attack: number; hit: number; reveal: number; hide: number; worse: number; better: number; dead: number }
/** Em que pé ela está: a faixa de dano (0 intacta, 4 derrotada) e se ainda é a isca. */
export type Band = { s: number; lure: boolean }
/** O que o rig sabe da luta: a faixa de agora, a de que ela veio, os marcos e a conta dos ataques, que se revezam. */
export type Fight<B extends Band = Band> = B & { marks: Marks; strike: number; from: B }

/** Gesto de uma vez só, contado do evento; weight diz quanto ele manda no braço a cada instante. */
export type Beat = Record<Side, Clip> & { weight: (t: number) => number }
/** Reação: o gesto, o marco de que ele conta e se vale na faixa de agora. */
export type Cue = [beat: Beat, from: number, on: boolean]

export const read = (side: Side, { arm, grip, anatomic }: Clip, t: number): Pose => {
  const [x, y, z, px, py, pz, spin, flex, tilt] = arm(t)
  const [wrist, pole]: [V3, V3] = [[x, y, z], [px, py, pz]]
  return { wrist, pole, turn: anatomic ? spin : turnOnScreen(posture(side, wrist, pole), side, spin), flex, tilt, grip: grip(t) }
}
export const blend = (side: Side, a: Pose, b: Pose, u: number): Pose => {
  if (u <= 0) return a
  const [x, y, z] = mix3(a.wrist, b.wrist, u)
  // De uma pose a outra, a mão que passaria rente ao ombro faz a volta por fora: ali o cotovelo não teria para onde ir.
  const near = 1 - ramp(Math.hypot(x - (side === 'near' ? 332 : 389), y - 136, z), 20, 56)
  const round = (side === 'near' ? -1 : 1) * 52 * near * 4 * u * (1 - u)
  return {
    wrist: [x + round, y, z],
    pole: mix3(a.pole, b.pole, u),
    turn: lerp(a.turn, b.turn, u),
    flex: lerp(a.flex, b.flex, u),
    tilt: lerp(a.tilt, b.tilt, u),
    grip: mixGrip(a.grip, b.grip, u),
  }
}

/** Há quanto tempo aconteceu a última coisa: logo depois dela o rig pinta tudo em todo quadro. */
export const sinceLast = (marks: Marks, t: number) => t - Math.max(...Object.values(marks))
/** Quanto ela já passou da faixa anterior para a de agora, em over segundos. */
export const settled = ({ worse, better, reveal, hide, dead }: Marks, t: number, over: number) => ramp(t - Math.max(worse, better, reveal, hide, dead), 0, over)
/** Um valor que muda com a faixa (of), a caminho do de agora. */
export const between = <B extends Band>(act: Fight<B>, t: number, over: number, of: (band: B) => number) => lerp(of(act.from), of(act), settled(act.marks, t, over))
/** Repouso (idle) da faixa de agora, vindo do da faixa de antes. */
export function resting<B extends Band>(side: Side, act: Fight<B>, t: number, over: number, idle: (band: B) => Pose) {
  const u = settled(act.marks, t, over)
  return u < 1 ? blend(side, idle(act.from), idle(act), u) : idle(act)
}
export const playing = ([beat, from, on]: Cue, t: number) => on && t >= from && t - from < beat.near.length
/** Põe por cima da pose, na ordem, as reações que estiverem correndo. */
export const reacting = (side: Side, pose: Pose, t: number, cues: Cue[]) =>
  cues.reduce((now, cue) => {
    const [beat, from] = cue
    return playing(cue, t) ? blend(side, now, read(side, beat[side], t - from), beat.weight(t - from)) : now
  }, pose)
