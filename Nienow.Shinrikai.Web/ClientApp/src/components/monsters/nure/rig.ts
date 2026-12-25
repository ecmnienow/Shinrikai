import type { RefObject } from 'react'
import type { Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm } from '../body/arm'
import { toSkull } from '../face/skull'
import { combNudge, lureFace } from './bath'
import type { Side } from '../body/clips'
import { drumming, fallen, gesture, shaking, type Mood } from './gestures'
import { drawHair, HEAD_TILT, headToBody } from './strands'
import { drawHand, palmOf, slim, type HandPose } from '../body/hand'
import { drawLife } from './life'
import type { Pen } from '../body/kin'
import { sinceLast, type Band } from '../body/pose'
import { LIGHTS, limbOf, SEED, useClock, type Limb } from '../body/rig'
import { drawSerpent } from './coils'
import { drawTorso } from './torso'
import { drawWater } from './water'

/*
 * Rig da Nure-onna: a cada quadro calcula a pose inteira a partir do relógio do svg (tronco, cabeça, braços, dedos,
 * cabelo, serpente e água) e a entrega aos traços marcados com data-r. O braço sabe onde o cabelo está, o cabelo sabe
 * onde a mão está e a água sai das duas coisas, o que quadros de SMIL prontos não permitiriam.
 */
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

/** Meio da boca aberta no espaço da cabeça, de onde sai a língua. */
export const MOUTH: Pt = [350.4, 97.3]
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
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: slim(hand), scales: lure ? 0 : SCALES[s], fin: open })
    drawHand(ink, `${side}.hand`, hand, LIGHTS[side], lure ? 0 : CLAW[s])
  }
  // Fora dos trancos, a cabeleira e a cauda andam menos de um décimo de unidade por quadro: vão em quadros alternados.
  const busy = turn === 0 || sinceLast(mood.marks, t) < 2.6
  const { frame } = drawHair(ink, mood, t, grips, busy || turn % 2 === 0, toSkull)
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
  drawSerpent(ink, mood, t, { tail: busy || turn % 2 === 1, coils: turn % 4 === 1 || turn === 0 || t - mood.marks.dead < 1.4 })
  if (lure) {
    const { wash, sly, plea } = lureFace(t)
    ink.fade('face.wash', wash)
    ink.fade('face.sly', sly)
    ink.fade('face.plea', plea)
    ink.move('comb', mood.caress ? '' : `rotate(${combNudge(t).toFixed(2)} 372 50)`)
  }
}

export const useRig = (svg: RefObject<SVGSVGElement | null>, { s, lure, caress, event }: Band & { caress: boolean; event: DragonEvent | null }) =>
  useClock(svg, { s, lure, caress: lure && caress }, { event, end: 2.1 }, (mood) => (ink, t, turn) => draw(ink, mood, t, turn))
