import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { STILL } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { WOUNDS } from './detail/wounds'
import { brush, type Ink } from './ink'
import type { Hurts, Marks, Mood } from './motion'

const LONG_AGO = -1e6
const RESTING: Marks = { attack: LONG_AGO, hit: LONG_AGO, worse: LONG_AGO, better: LONG_AGO, dead: LONG_AGO }
/** Segundos até o corpo caído parar de vez. */
const FALLEN = 7

/**
 * Pinta o dragão a cada quadro, no relógio do svg. Golpe, ataque, troca de faixa e queda são anotados na hora em que
 * chegam; o primeiro quadro de cada estado já sai certo. Com movimento reduzido há um quadro só por estado, na pose em que
 * o corpo termina.
 */
export function useClock(svg: RefObject<SVGSVGElement | null>, s: number, hurt: number, event: DragonEvent | null, paint: (ink: Ink, mood: Mood, t: number) => void) {
  const marks = useRef(RESTING)
  // O primeiro ataque fecha a conta em 3: a sequência começa pelas garras.
  const strike = useRef(2)
  const seen = useRef<{ s: number; hurt: number; id?: number }>({ s, hurt })
  const wounds = useRef<Hurts>({ hurt, since: [], shut: [] })
  const draw = useRef<(t: number) => void>()
  useLayoutEffect(() => {
    const root = svg.current!
    const now = root.getCurrentTime()
    const was = seen.current
    const next = { ...marks.current }
    if (event && was.id !== event.id) {
      next[event.kind] = now
      if (event.kind === 'attack') strike.current++
    }
    if (was.s !== s) next[s === 4 ? 'dead' : s > was.s ? 'worse' : 'better'] = now
    marks.current = next
    const turned = (times: number[], from: number, to: number) => WOUNDS.map((_, i) => (i >= from && i < to ? now : times[i] ?? LONG_AGO))
    wounds.current = { hurt, since: turned(wounds.current.since, was.hurt, hurt), shut: turned(wounds.current.shut, hurt, was.hurt) }
    seen.current = { s, hurt, id: event?.id }
    const ink = brush(root)
    const mood: Mood = { s, marks: STILL ? RESTING : next, strike: strike.current, wounds: STILL ? { hurt, since: WOUNDS.map(() => LONG_AGO), shut: WOUNDS.map(() => LONG_AGO) } : wounds.current }
    let settled = false
    draw.current = (t) => {
      if (settled) return
      // A pose final é pintada antes de parar, mesmo que o relógio tenha saltado (aba escondida durante a queda).
      settled = s === 4 && t - mood.marks.dead > FALLEN
      paint(ink, mood, t)
    }
    draw.current(STILL ? 0 : now)
  }, [svg, s, hurt, event, paint])
  useEffect(() => {
    if (STILL) return
    let frame = 0
    const tick = () => {
      frame = requestAnimationFrame(tick)
      draw.current?.(svg.current!.getCurrentTime())
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [svg])
}
