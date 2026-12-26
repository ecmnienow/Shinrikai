import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { STILL, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { posture } from './arm'
import type { Side } from './clips'
import { alive, handAxes, handPose, palmAt } from './hand'
import { clamp, dot, minus, pen, size, times, unit, type Pen, type V3 } from './kin'
import type { Band, Fight, Marks, Pose } from './pose'

/*
 * O que todo rig das personagens femininas tem: o braço calculado a partir da pose e o relógio que, a cada quadro, manda pintar os
 * traços marcados com data-r.
 */
const SIDE = { near: 1, far: -1 } as const
/** De onde vem a luz em cada braço, para quem não tem a própria: à esquerda, no alto, uma lanterna; à direita, a lua. */
export const LIGHTS: Record<Side, Pt> = { near: [-0.5, -0.86], far: [0.42, -0.9] }
export const SEED: Record<Side, number> = { near: 3, far: 8 }

/** Braço e mão no instante t: a pose do gesto (poseAt) mais o que o corpo faz sozinho. */
export function limbOf(side: Side, poseAt: (t: number) => Pose, t: number, { calm = 1, shake = 0, drum = 0 }) {
  const pose = poseAt(t)
  // Velocidade do pulso: a mão e os dedos ficam para trás no começo do movimento e passam do ponto no fim.
  const before = poseAt(t - 0.07)
  const speed = times(minus(pose.wrist, before.wrist), 1 / 0.07)
  const { shift, ...bones } = posture(side, pose.wrist, pose.pole)
  const fore = unit(minus(bones.wrist, bones.elbow))
  const palm = palmAt(bones, side, pose.turn)
  const still = handAxes(fore, palm, pose.flex, pose.tilt, SIDE[side])
  const drag = clamp(-0.2 * dot(speed, still[2]), -24, 24)
  const axes = handAxes(fore, palm, pose.flex + drag, pose.tilt + clamp(-0.1 * dot(speed, still[1]), -12, 12), SIDE[side])
  const grip = alive(pose.grip, t, SEED[side], { calm, shake, drum })
  const trailing = grip.map((row, i) => (i < 4 ? [row[0] + drag * 0.55, row[1] + Math.abs(drag) * 0.2, row[2], row[3]] : row)) as typeof grip
  const tremor: V3 = [shake * 0.22 * Math.sin(t * 41 + SEED[side]), shake * 0.22 * Math.sin(t * 37 + 2), 0]
  const wrist: V3 = [bones.wrist[0] + tremor[0], bones.wrist[1] + tremor[1], bones.wrist[2]]
  return { bones: { ...bones, wrist }, hand: handPose(wrist, fore, axes, trailing), shift, speed: size(speed) }
}
export type Limb = ReturnType<typeof limbOf>

/**
 * Prende ao relógio do svg os ciclos em CSS de lap segundos (rosto, cabeça, gola): soltos, eles recomeçariam quando um golpe
 * remonta o grupo e se desencontrariam da mão.
 */
export const pinCycles = (svg: SVGSVGElement, lap: number) => svg.getAnimations({ subtree: true }).forEach((anim) => {
  if (anim.effect?.getTiming().duration === lap * 1000) anim.currentTime = svg.getCurrentTime() * 1000
})

const NEVER = -1e6
const RESTING: Marks = { attack: NEVER, hit: NEVER, reveal: NEVER, hide: NEVER, worse: NEVER, better: NEVER, dead: NEVER }
/** Pinta o instante t; turn conta os quadros, e 0 é o primeiro depois de um render, em que tudo tem de sair. */
type Paint = (ink: Pen, t: number, turn: number) => void
/**
 * Liga um rig ao svg. Os marcos (golpe, ataque, revelação, troca de faixa e queda) são anotados no próprio render em que
 * chegam, para o primeiro quadro já sair certo; montada já derrotada, ela aparece caída. Com movimento reduzido, desenha
 * um quadro só por render, já na pose final da faixa: o que aconteceu conta como passado. pose recebe a luta a cada render e
 * devolve quem pinta; end é quantos segundos depois da derrota não há mais o que mover.
 */
export function useClock<B extends Band>(svg: RefObject<SVGSVGElement | null>, band: B, { event, end = Infinity }: { event: DragonEvent | null; end?: number }, pose: (act: Fight<B>) => Paint) {
  const marks = useRef<Marks>(RESTING)
  // O primeiro ataque fecha a conta em 3, e a sequência de quem tem três golpes começa pelo primeiro.
  const strikes = useRef(2)
  const seen = useRef<{ band: B; from: B; id?: number }>({ band, from: band })
  const live = useRef<{ ink: Pen; paint: Paint } | null>(null)
  useLayoutEffect(() => {
    const root = svg.current
    if (!root) return
    const now = root.getCurrentTime()
    const { band: was, from: origin, id } = seen.current
    const next = { ...marks.current }
    if (event && id !== event.id) {
      next[event.kind] = now
      if (event.kind === 'attack') strikes.current++
    }
    const [turned, moved] = [was.lure !== band.lure, was.s !== band.s]
    if (turned) next[band.lure ? 'hide' : 'reveal'] = now
    else if (moved) next[band.s === 4 ? 'dead' : band.s > was.s ? 'worse' : 'better'] = now
    marks.current = next
    const from = turned || moved ? was : origin
    seen.current = { band, from, id: event?.id }
    // Os elementos mudam a cada render (o golpe remonta o grupo): os traços são recolhidos de novo e já saem preenchidos.
    live.current = { ink: pen(root), paint: pose({ ...band, marks: STILL ? RESTING : next, strike: strikes.current, from }) }
    live.current.paint(live.current.ink, STILL ? 0 : now, 0)
  })
  useEffect(() => {
    if (STILL) return
    let [frame, count, last, still] = [0, 0, -1, false]
    const tick = () => {
      frame = requestAnimationFrame(tick)
      const now = svg.current?.getCurrentTime() ?? 0
      if (!live.current || now === last) return
      last = now
      count++
      // Caída e parada: a última pose sai inteira antes de o rig parar, mesmo que a aba tenha ficado escondida durante a queda.
      const rested = seen.current.band.s === 4 && now - marks.current.dead > end
      if (!rested || !still) live.current.paint(live.current.ink, now, rested ? 0 : count)
      still = rested
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [svg, end])
}
