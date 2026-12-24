import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { STILL, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm, posture } from './arm'
import { combNudge, lureFace } from './bath'
import type { Side } from './clips'
import { drumming, fallen, gesture, shaking, type Marks, type Mood, type Pose } from './gestures'
import { drawHair, HEAD_TILT, headToBody } from './strands'
import { alive, drawHand, handAxes, handPose, palmAt, palmOf, type HandPose } from './hand'
import { drawLife, type Limb } from './life'
import { clamp, dot, minus, pen, size, times, unit, type Pen, type V3 } from './kin'
import { drawSerpent } from './coils'
import { drawTorso } from './torso'
import { drawWater } from './water'

/*
 * Rig da Nure-onna: a cada quadro calcula a pose inteira a partir do relógio do svg (tronco, cabeça, braços, dedos,
 * cabelo, serpente e água) e a entrega aos traços marcados com data-r. O braço sabe onde o cabelo está, o cabelo sabe
 * onde a mão está e a água sai das duas coisas, o que quadros de SMIL prontos não permitiriam.
 */
const SIDE = { near: 1, far: -1 } as const
// A lanterna fica à esquerda, no alto; a lua, à direita.
export const LIGHTS: Record<Side, Pt> = { near: [-0.5, -0.86], far: [0.42, -0.9] }
const SEED: Record<Side, number> = { near: 3, far: 8 }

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
const limb = (side: Side, mood: Mood, t: number) => limbOf(side, (at) => gesture(side, mood, at), t, {
  calm: mood.s === 4 ? 1 - fallen(t, mood.marks) : 1,
  shake: shaking(mood),
  drum: side === 'far' ? drumming(mood, t) : 0,
})
/** Braços em instantes passados, de onde as gotas se soltaram: cada um é pedido por muitos quadros seguidos. */
const memory = new WeakMap<Mood, Map<string, Limb>>()
function limbAt(side: Side, mood: Mood, t: number) {
  if (!memory.has(mood)) memory.set(mood, new Map())
  const seen = memory.get(mood)!
  const key = `${side}${t.toFixed(3)}`
  const known = seen.get(key)
  if (known) return known
  if (seen.size > 60) seen.clear()
  const then = limb(side, mood, t)
  seen.set(key, then)
  return then
}

/** Boca no espaço da cabeça, de onde sai a língua. */
export const MOUTH: Pt = [351.4, 100.8]
const CLAW = [0, 0, 0.8, 1, 0.8]
const SCALES = [0, 0.3, 0.7, 1, 1]
const FIN = [0, 0, 1, 0.55, 0.15]
/** Pinta a pose do instante t; turn é a contagem de quadros, para revezar o que muda devagar, e 0 pinta tudo. */
function draw(ink: Pen, mood: Mood, t: number, turn: number) {
  const { s, lure } = mood
  const hands: Partial<Record<Side, HandPose>> = {}
  const limbs: Partial<Record<Side, Limb>> = {}
  const grips: Partial<Record<Side, Pt>> = {}
  const shrugs: Record<Side, Pt> = { near: [0, 0], far: [0, 0] }
  for (const side of ['near', 'far'] as const) {
    if (!ink.has(`${side}.skin`)) continue
    const now = limb(side, mood, t)
    const { bones, hand, shift } = now
    limbs[side] = now
    hands[side] = hand
    shrugs[side] = shift
    const [gx, gy] = palmOf(hand, 8.4, 0, 3.4)
    grips[side] = [gx, gy]
    // A nadadeira se eriça na fúria e bate de leve com o braço.
    const open = lure ? 0 : FIN[s] * (0.75 + 0.25 * Math.sin(t * 1.9 + SEED[side]))
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: 0.86 + 0.18 * Math.abs(hand.axes[2][2]), scales: lure ? 0 : SCALES[s], fin: open })
    drawHand(ink, `${side}.hand`, hand, LIGHTS[side], lure ? 0 : CLAW[s])
  }
  // Fora dos trancos, a cabeleira e a cauda andam menos de um décimo de unidade por quadro: vão em quadros alternados.
  const { attack, hit, reveal, hide, worse, better, dead } = mood.marks
  const busy = turn === 0 || t - Math.max(attack, hit, reveal, hide, worse, better, dead) < 2.6
  const { frame } = drawHair(ink, mood, t, grips, busy || turn % 2 === 0)
  ink.turn('torso', frame.sway, frame.drop)
  ink.turn('head', frame.head)
  // A língua sai da boca onde a cabeça estiver.
  const [mouth, rest] = [headToBody(MOUTH, frame.head), headToBody(MOUTH, HEAD_TILT[s])]
  ink.move('tongue', `translate(${(mouth[0] - rest[0]).toFixed(2)} ${(mouth[1] - rest[1]).toFixed(2)})`)
  drawTorso(ink, mood, t, frame, shrugs)
  const past = (side: Side) => (time: number) => limbAt(side, mood, time)
  const [near, far] = [past('near'), past('far')]
  drawWater(ink, mood, t, hands, { near: (time) => near(time).hand, far: (time) => far(time).hand })
  drawLife(ink, mood, t, limbs, { near, far })
  drawSerpent(ink, mood, t, { tail: busy || turn % 2 === 1, coils: turn % 4 === 1 || turn === 0 || t - dead < 1.4 })
  if (lure) {
    const { wash, sly, plea } = lureFace(t)
    ink.fade('face.wash', wash)
    ink.fade('face.sly', sly)
    ink.fade('face.plea', plea)
    ink.move('comb', mood.caress ? '' : `rotate(${combNudge(t).toFixed(2)} 372 50)`)
  }
}

const NEVER = -1e6
const RESTING: Marks = { attack: NEVER, hit: NEVER, reveal: NEVER, hide: NEVER, worse: NEVER, better: NEVER, dead: NEVER }
/** end é quantos segundos depois da derrota não há mais o que mover. */
type Stage = { s: number; lure: boolean; event: DragonEvent | null; end?: number }
/** Pinta o instante t; turn conta os quadros, e 0 é o primeiro depois de um render, em que tudo tem de sair. */
type Paint = (ink: Pen, t: number, turn: number) => void
/**
 * Liga um rig ao svg. Os marcos (golpe, ataque, revelação, troca de faixa e queda) são anotados no próprio render em que
 * chegam, para o primeiro quadro já sair certo; montada já derrotada, ela aparece caída. Com movimento reduzido, desenha
 * um quadro só por render. pose recebe os marcos a cada render e devolve quem pinta.
 */
export function useClock(svg: RefObject<SVGSVGElement | null>, { s, lure, event, end = Infinity }: Stage, pose: (marks: Marks, strike: number) => Paint) {
  const marks = useRef<Marks>(RESTING)
  // O primeiro ataque fecha a conta em 3: a sequência começa pelo bote de garras.
  const strikes = useRef(2)
  const seen = useRef<{ s: number; lure: boolean; id?: number }>({ s, lure })
  const live = useRef<{ ink: Pen; paint: Paint } | null>(null)
  useLayoutEffect(() => {
    const root = svg.current
    if (!root) return
    const now = root.getCurrentTime()
    const was = seen.current
    const next = { ...marks.current }
    if (event && was.id !== event.id) {
      next[event.kind] = now
      if (event.kind === 'attack') strikes.current++
    }
    if (was.lure !== lure) next[lure ? 'hide' : 'reveal'] = now
    else if (was.s !== s) next[s === 4 ? 'dead' : s > was.s ? 'worse' : 'better'] = now
    marks.current = next
    seen.current = { s, lure, id: event?.id }
    // Os elementos mudam a cada render (o golpe remonta o grupo): os traços são recolhidos de novo e já saem preenchidos.
    live.current = { ink: pen(root), paint: pose(next, strikes.current) }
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
      const rested = seen.current.s === 4 && now - marks.current.dead > end
      if (!rested || !still) live.current.paint(live.current.ink, now, rested ? 0 : count)
      still = rested
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [svg, end])
}

export const useRig = (svg: RefObject<SVGSVGElement | null>, { caress, ...stage }: Stage & { caress: boolean }) =>
  useClock(svg, { ...stage, end: 2.1 }, (marks, strike) => {
    const { s, lure } = stage
    const mood: Mood = { s, lure, caress: lure && caress, marks, strike }
    return (ink, t, turn) => draw(ink, mood, t, turn)
  })
