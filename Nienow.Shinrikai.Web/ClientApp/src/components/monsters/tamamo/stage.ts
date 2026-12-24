import { useRef, type RefObject } from 'react'
import type { DragonEvent } from '../Dragon'
import type { Clip, Side } from '../nure/clips'
import { blend, read, type Beat, type Marks, type Pose } from '../nure/gestures'
import { ramp, type Pen } from '../nure/kin'
import { useClock } from '../nure/rig'

/*
 * Em que pé está a luta para os braços de quem tem a isca de 24 s (Tamamo-no-Mae e Jorōgumo): a faixa, de onde ela veio, os marcos
 * do relógio e o ciclo do rosto; e como o gesto parado, a passagem de faixa e as reações se somam numa pose só.
 */
export type Stage = { s: number; lure: boolean; bare: boolean }
/** from é a faixa de que ela veio; loop, os segundos do ciclo de 24 s da isca, que o rosto, a cabeça e os seios seguem em CSS. */
export type Act = Stage & { marks: Marks; from: Stage; loop: (t: number) => number }
export const LURE_CYCLE = 24

/** Quanto ela já passou da faixa anterior para a de agora. */
const settled = ({ marks: { worse, better, reveal, hide, dead } }: Act, t: number) => ramp(t - Math.max(worse, better, reveal, hide, dead), 0, 0.7)
/** O que o instante t tem da faixa de antes e da de agora. */
export const passing = (act: Act, t: number, of: (stage: Stage) => number) => {
  const u = settled(act, t)
  return u < 1 ? of(act.from) * (1 - u) + of(act) * u : of(act)
}
export type Beats = Record<'reveal' | 'better' | 'worse' | 'hit' | 'attack', Beat>
/** Reações correndo em t; o golpe que a revela não conta, senão a defesa apagaria a revelação. */
export const running = (act: Act, beats: Beats, t: number) => (Object.keys(beats) as (keyof Beats)[]).filter((name) => {
  const u = t - act.marks[name]
  return act.s < 4 && u >= 0 && u < beats[name].near.length && !(name === 'hit' && act.marks.hit === act.marks.reveal)
})
/** Pose de um braço no instante t: o gesto da faixa (idle) e, por cima, as reações que estiverem correndo. */
export function layered(side: Side, act: Act, t: number, idle: (stage: Stage) => Pose, beats: Beats): Pose {
  const u = settled(act, t)
  let pose = idle(act)
  if (u < 1) pose = blend(side, idle(act.from), pose, u)
  running(act, beats, t).forEach((name) => {
    const at = t - act.marks[name]
    pose = blend(side, pose, read(side, beats[name][side] as Clip, at), beats[name].weight(at))
  })
  return pose
}

/** Liga os braços ao svg. */
export function useAct(svg: RefObject<SVGSVGElement | null>, { event, ...now }: Stage & { event: DragonEvent | null }, end: number, paint: (ink: Pen, act: Act, t: number) => void) {
  const stage = useRef({ now, from: now })
  // Quanto o ciclo está adiante do relógio do svg; guardado, porque ao sair da isca os braços ainda partem dele.
  const shift = useRef(0)
  useClock(svg, { ...now, event, end }, (marks) => {
    const { now: was } = stage.current
    if (was.s !== now.s || was.lure !== now.lure || was.bare !== now.bare) stage.current = { now, from: was }
    // O rosto, a cabeça e os seios seguem o ciclo da isca em CSS, que não começa no mesmo instante que o relógio do svg.
    const cycle = svg.current?.getAnimations({ subtree: true }).find((anim) => (anim as CSSAnimation).animationName === 'tamamo-shy')
    const act: Act = { ...now, marks, from: stage.current.from, loop: (t) => t + shift.current }
    return (ink, t) => {
      if (cycle) shift.current = Number(cycle.currentTime ?? 0) / 1000 - t
      paint(ink, act, t)
    }
  })
}
