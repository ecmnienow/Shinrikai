import { useRef, type RefObject } from 'react'
import type { DragonEvent } from '../Dragon'
import type { Side } from './clips'
import type { Pen } from './kin'
import { between, playing, reacting, resting, type Beat, type Cue, type Fight, type Pose } from './pose'
import { useClock } from './rig'

/*
 * A luta de quem tem a isca de 24 s (Tamamo-no-Mae e Jorōgumo): o rosto, a cabeça e os seios correm em CSS, e os braços seguem o
 * relógio deles.
 */
export type Stage = { s: number; lure: boolean; bare: boolean }
/** loop, os segundos do ciclo da isca, que o CSS conta de quando ela montou. */
export type Act = Fight<Stage> & { loop: (t: number) => number }
export const LURE_CYCLE = 24
/** Segundos para passar de uma faixa a outra. */
const OVER = 0.7

export type Beats = Record<'reveal' | 'better' | 'worse' | 'hit' | 'attack', Beat>
const names = (beats: Beats) => Object.keys(beats) as (keyof Beats)[]
/** O golpe que a revela não conta, senão a defesa apagaria a revelação. */
const cueOf = ({ s, marks }: Act, beats: Beats, name: keyof Beats): Cue => [beats[name], marks[name], s < 4 && !(name === 'hit' && marks.hit === marks.reveal)]
export const running = (act: Act, beats: Beats, t: number) => names(beats).filter((name) => playing(cueOf(act, beats, name), t))
export const passing = (act: Act, t: number, of: (stage: Stage) => number) => between(act, t, OVER, of)
/** Pose de um braço no instante t: o gesto da faixa (idle) e, por cima, as reações. */
export const layered = (side: Side, act: Act, t: number, idle: (stage: Stage) => Pose, beats: Beats) =>
  reacting(side, resting(side, act, t, OVER, idle), t, names(beats).map((name) => cueOf(act, beats, name)))

export function useAct(svg: RefObject<SVGSVGElement | null>, { event, ...now }: Stage & { event: DragonEvent | null }, end: number, paint: (ink: Pen, act: Act, t: number) => void) {
  // Quanto o ciclo está adiante do relógio do svg; guardado, porque ao sair da isca os braços ainda partem dele.
  const shift = useRef(0)
  useClock(svg, now, { event, end }, (fight) => {
    const cycle = svg.current?.getAnimations({ subtree: true }).find((anim) => (anim as CSSAnimation).animationName === 'tamamo-shy')
    const act: Act = { ...fight, loop: (t) => t + shift.current }
    return (ink, t) => {
      if (cycle) shift.current = Number(cycle.currentTime ?? 0) / 1000 - t
      paint(ink, act, t)
    }
  })
}
