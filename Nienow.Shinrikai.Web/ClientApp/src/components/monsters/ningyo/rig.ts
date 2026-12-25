import { useMemo, type RefObject } from 'react'
import { add, angleOf, dist, polar, STILL, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm, type ArmBones } from '../body/arm'
import type { Side } from '../body/clips'
import { drawHand, drawSplitHand, palmOf, slim, tipOf, type HandPose } from '../body/hand'
import { clamp, cut, disc, fix, flat, minus, mix3, p2, plateau, plus, ramp, redraw, size, type Pen, type V3 } from '../body/kin'
import { between, sinceLast } from '../body/pose'
import { LIGHTS, limbOf, pinCycles, useClock, type Limb } from '../body/rig'
import { brush } from '../face/pen'
import { brushesOf } from '../hair/brushes'
import { combed, combIn, veil } from './comb'
import { NINGYO_HAIR } from './hair'
import { COMB_SHEDS, drumming, fallen, gestureOf, LAP, lockAt, pearlHeld, swayOf, trembling, type Act } from './gestures'

/*
 * Rig dos braços da ningyo: ossos, mãos em 3D e movimento são os comuns (body/), com a coreografia dela
 * (gestures.ts), o pente e a mecha (comb.ts), as pintas luminosas, as escamas e a água que cai dos dedos. O tronco balança
 * por CSS, com os braços dentro dele.
 */
/** Por faixa: garras (unhas de moça até 50%), o quanto as escamas sobem pelo antebraço e o quanto a nadadeira se abre. */
const CLAW = [0, 0.12, 1, 1.15, 1]
const SCALES = [0, 0, 0.65, 1, 1]
const FIN = [0.75, 0.8, 1, 0.55, 0.15]
export const LUMENS = [0.25, 0.4, 0.55, 0.7, 0.85]
/** Linha d'água no espaço do tronco. */
const SEA = 268
/**
 * Altura da linha em que a pele troca de cor: sobe da cauda à cabeça quando ela se revela e desce do rosto quando volta a ser
 * moça. Acima dela a pele é sempre a da moça e, abaixo, a do peixe.
 */
const waveAt = ({ lure, marks: { reveal, hide } }: Act, t: number) => clamp(lure ? 44 + 131 * (t - hide - 0.1) : 212 - 100 * (t - reveal - 0.25), 20, 230)

/** O pulso de cada mão pousada: na laje e, no golpe, no flanco. */
const TOUCHES: Record<Side, V3[]> = { near: [[290, 206, 19], [325, 173, 38]], far: [[415, 213, 4], [419, 210, 12], [377, 160, 42]] }

/** Ombro que sobe com o braço: inteiro na ponta da clavícula, nada no esterno nem na cintura. */
const pull = (side: Side, [x, y]: Pt) => (side === 'near' ? ramp(-x, -357, -335) : ramp(x, 366, 389)) * Math.exp(-(((y - 130) / 24) ** 2))

/** Inclinação da cabeça enquanto ela canta, a mesma de ningyo-croon no CSS, que leva a raiz da mecha. */
const croon = (t: number) => (STILL ? 0 : -5) * (1 - ramp((t % LAP) / LAP, 0.42, 0.48) + ramp((t % LAP) / LAP, 0.96, 1))
/** Alto do pescoço, em volta do qual a cabeça gira (.ningyo-head, no CSS), e a inclinação dela em cada faixa. */
export const HEAD_PIVOT: Pt = [362, 100]
export const HEAD_TILT = [0, 0, -3, -9, -8]
const ROOT: Pt = [333, 74]
const temple = (deg: number) => add(HEAD_PIVOT, polar(dist(HEAD_PIVOT, ROOT), angleOf(HEAD_PIVOT, ROOT) + deg))

/** Pintas do antebraço, na borda de cima dele, e as escamas do alto do braço, em duas fileiras. */
function marks(ink: Pen, side: Side, { shoulder, elbow, wrist }: ArmBones) {
  /** Ponto a t do osso, k acima do eixo dele na tela. */
  const on = (a: V3, b: V3) => {
    const [x, y] = polar(1, angleOf([a[0], a[1]], [b[0], b[1]]) + (b[0] < a[0] ? 90 : -90))
    return (t: number, k: number) => p2(plus(mix3(a, b, t), [x * k, y * k, 0]))
  }
  const [upper, fore] = [on(shoulder, elbow), on(elbow, wrist)]
  LUMENS.forEach((t, i) => ink.move(`${side}.lumen.${i}`, `translate(${fore(t, 2.4)})`))
  ink.d(`${side}.plates`, Array.from({ length: 11 }, (_, i) => {
    const [t, k] = [0.24 + i * 0.066, i % 2 ? -1.4 : -3.6]
    return `M${upper(t, k + 1.2)}Q${upper(t + 0.045, k)} ${upper(t, k - 1.2)}`
  }).join(''))
}

// Escamas no dorso da mão (a partir de 50%), em fileiras desencontradas com a borda solta para os dedos.
const BACK: Pt[] = [[3, 1.6], [3.2, -1], [5.4, 2.8], [5.6, 0.4], [5.6, -2], [7.8, 1.6], [7.9, -0.8], [7.6, -3]]
function handScales(ink: Pen, key: string, hand: HandPose) {
  const at = (x: number, y: number) => p2(palmOf(hand, x, y, -2.2))
  ink.d(key, BACK.map(([x, y]) => `M${at(x - 0.8, y - 0.95)}Q${at(x + 1.1, y)} ${at(x - 0.8, y + 0.95)}`).join(''))
  ink.fade(key, 0.75 * clamp(-hand.axes[2][2] * 1.6))
}

/** Uma gota solta em from há age segundos: junta, pesa e cai a prumo até o mar. */
const falling = ([x, y]: V3, age: number) => {
  const fall = 210 * Math.max(0, age - 0.16) ** 2
  return y + fall > SEA ? '' : disc(x, y + 1 + fall, 0.45 + 0.5 * clamp(age / 0.16))
}

type Past = (side: Side, t: number) => Limb
/** A água cai de onde a mão estava quando a gota se soltou: dos dentes do pente e do cotovelo, na isca; das pontas dos dedos, revelada. */
function drops(ink: Pen, { lure }: Act, t: number, past: Past) {
  const every = (period: number, phase: number, from: (born: number) => V3) => {
    const born = Math.floor((t + phase) / period) * period - phase
    return t - born < 1 ? falling(from(born), t - born) : ''
  }
  const elbow = (born: number): V3 => plus(past('near', born).bones.elbow, [0, 5, 0])
  const tip = (side: Side, i: number) => (born: number) => tipOf(past(side, born).hand, i)
  ink.d('drops', lure
    ? COMB_SHEDS.map((shed, i) => {
      const age = (((t - shed) % LAP) + LAP) % LAP
      return age < 1 ? falling(combIn(past('near', t - age).hand).at(25, (i % 5) * 3 - 6), age) : ''
    }).join('') + every(2.3, 0.4, elbow)
    : every(1.9, 0, tip('near', 0)) + every(2.5, 1.1, tip('near', 2)) + every(3.1, 0.6, elbow) + every(2.7, 1.7, tip('far', 1)))
}

// O que muda de forma com os ombros, em desenho parado: o contorno do tronco, o trapézio e as clavículas (Ningyo.tsx).
type Cuts = [key: string, parts: ReturnType<typeof cut>][]

function draw(ink: Pen, act: Act, t: number, past: Past, shapes: Cuts) {
  const { s, lure, marks: { attack, reveal, hide } } = act
  const shrugs: Record<Side, Pt> = { near: [0, 0], far: [0, 0] }
  const down = fallen(act, t)
  for (const side of ['near', 'far'] as const) {
    const { bones, hand, shift } = limbOf(side, (time) => gestureOf(side, act, time), t, {
      calm: 1 - down, shake: trembling(act), drum: side === 'far' ? drumming(act, t) : 0,
    })
    // Em décimos: o contorno do tronco recorta tudo o que está nele, e refazê-lo por centésimos repintaria o corpo à toa.
    shrugs[side] = shift.map((v) => Math.round(v * 10) / 10) as Pt
    ink.move(`joint.${side}`, `translate(${p2(shrugs[side])})`)
    // A nadadeira do antebraço brota depois dos chifres, bate de leve e se eriça no bote.
    const open = lure ? 0 : ramp(t - reveal, 0.9, 1.9) * (FIN[s] * (0.8 + 0.2 * Math.sin(t * 1.9 + bones.axis[0])) + 0.35 * plateau(t - attack, 0, 0.2, 0.5, 1))
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: slim(hand), scales: lure ? 0 : SCALES[s], fin: open })
    if (!lure) {
      drawHand(ink, `${side}.hand`, hand, LIGHTS[side], CLAW[s])
      marks(ink, side, bones)
      handScales(ink, `${side}.hand.scales`, hand)
    } else if (side === 'far') drawHand(ink, 'far.hand', hand, LIGHTS.far, 0)
    else {
      // O polegar fica atrás do pente; a palma e os dedos, deitados sobre a costa dele, na frente.
      drawSplitHand(ink, 'near', hand, LIGHTS.near, 0, (slot, palm) => !(slot < palm))
      const comb = combIn(hand)
      const [along, pulled] = lockAt(t)
      const force = pulled * ramp(t - hide, 1.5, 2.2)
      Object.entries(combed(temple(croon(t)), comb.at(21, 0), along, force, swayOf(t))).forEach(([layer, d]) => ink.d(`lock.${layer}`, d))
      ink.move('comb', comb.matrix)
      ink.d('comb.veil', veil(comb))
      ink.fade('comb.veil', force)
      ink.fade('comb.held', ramp(t - hide, 1, 1.5))
    }
    // Só a mão que encosta deita sombra.
    ink.fade(`${side}.hand.cast`, 0.3 * Math.max(...TOUCHES[side].map((spot) => 1 - ramp(size(minus(hand.wrist, spot)), 7, 20))))
    if (side === 'far' && lure) {
      // A pérola vai com a ponta do indicador, que a encosta em (363,9; 142,2).
      const [held, [x, y]] = [pearlHeld(t), tipOf(hand, 0)]
      ink.move('pearl', `translate(${fix(held * (x - 363.9))} ${fix(held * (y - 142.2))})`)
    }
    // Quanto o cotovelo está erguido: abre a axila e leva o seio, que nunca chega a acompanhar o braço inteiro.
    if (side === 'near') {
      const raised = ramp(bones.shoulder[1] - bones.elbow[1], -40, 4)
      ink.fade('armpit', raised)
      ink.fade('armpit.fold', 0.4 * (1 - raised))
      ink.turn('bust.near', 0, lure ? 0 : -Math.round(20 * raised) / 10)
      const root = plus(bones.shoulder, [3, -12, 0])
      // Dois fios colados na pele: saem da mecha, contornam o ombro e morrem no braço.
      const cling = (from: number, k: number, drop: number) => brush([flat(plus(root, [from, 0, 0])), ...[0.03, 0.12, k].map((u, i) => flat(plus(mix3(bones.shoulder, bones.elbow, u), [0, drop - 5 + 2.4 * i, 0])))], (t) => 0.9 * (1 - t))
      const stuck = cling(0, 0.32, 0) + cling(4, 0.2, 3)
      ink.d('near.stuck', stuck)
      ink.d('near.stuck.lit', stuck)
    }
  }
  const warp = (p: Pt): Pt => {
    const [n, f] = [pull('near', p), pull('far', p)]
    return [p[0] + shrugs.near[0] * n + shrugs.far[0] * f, p[1] + shrugs.near[1] * n + shrugs.far[1] * f]
  }
  shapes.forEach(([key, parts]) => ink.d(key, redraw(parts, warp)))
  if (s < 4 || lure) drops(ink, act, t, past)
  else ink.d('drops', '')
}

/** shapes são os traços do tronco que os ombros levam, pelo nome do data-r. */
export const useNingyo = (svg: RefObject<SVGSVGElement | null>, { s, lure, event, shapes }: { s: number; lure: boolean; event: DragonEvent | null; shapes: Record<string, string> }) => {
  const cuts = useMemo(() => Object.entries(shapes).map(([key, d]): Cuts[number] => [key, cut(d)]), [shapes])
  useClock(svg, { s, lure }, { event, end: 2.1 }, (act) => {
    // O canto, a piscadela e a inclinação da cabeça, que têm de bater com a passada do pente.
    if (lure) pinCycles(svg.current!, LAP)
    const seen = new Map<string, Limb>()
    const past: Past = (side, time) => {
      const key = side + time.toFixed(3)
      if (seen.size > 40) seen.clear()
      if (!seen.has(key)) seen.set(key, limbOf(side, (at) => gestureOf(side, act, at), time, {}))
      return seen.get(key)!
    }
    // Só existem durante a metamorfose (Ningyo.tsx): os degradês da pele, no tronco e no espaço da cabeça.
    const waves = [...(svg.current?.querySelectorAll('[data-wave]') ?? [])]
    const comb = brushesOf(svg.current!, NINGYO_HAIR)
    const slash = palmOf(past('near', act.marks.attack + 0.43).hand)
    return (ink, t, turn) => {
      ink.move('slash', `translate(${p2(slash)})`)
      draw(ink, act, t, past, cuts)
      // Derrotada, de bruços, o cabelo fica deitado nas costas, como no desenho em pé.
      const up = 1 - fallen(act, t)
      const wind = between(act, t, 1, (band) => (band.lure ? 0.6 : 1 - 0.15 * band.s))
      const tilt = between(act, t, 0.5, (band) => (band.lure ? croon(t) : HEAD_TILT[band.s]))
      // No balanço lento, o cabelo se repinta um quadro sim, outro não.
      if (turn % 2 === 0 || sinceLast(act.marks, t) < 1.5) comb({ time: t, wind: up * wind, lean: (up * tilt * Math.PI) / 180, fallen: 0 })
      if (waves.length === 0) return
      const y = waveAt(act, t)
      const inHead = 104 + (y - 109) / 1.14
      waves.forEach((wave) => wave.setAttribute('gradientTransform', `translate(0 ${fix(y)})`))
      ink.move('meta.band', `translate(0 ${fix(y)})`)
      ink.move('meta.old', `translate(0 ${fix(inHead)})`)
    }
  })
}
